use std::sync::Mutex;

struct Account {
    id: u32,
    cents: Mutex<u64>,
}

fn transfer(from: &Account, to: &Account, amount: u64) -> bool {
    let mut source = from.cents.lock().unwrap();
    let mut target = to.cents.lock().unwrap();
    *source -= amount;
    *target += amount;
    true
}

fn main() {
    let a = Account { id: 1, cents: Mutex::new(50) };
    let b = Account { id: 2, cents: Mutex::new(50) };
    println!("{}", transfer(&a, &b, 10));
}

#[cfg(test)]
mod tests {
    use super::*;

    use std::sync::mpsc::channel;
    use std::sync::Arc;
    use std::time::Duration;

    fn account(id: u32, cents: u64) -> Arc<Account> {
        Arc::new(Account { id, cents: Mutex::new(cents) })
    }

    fn within<T: Send + 'static>(job: impl FnOnce() -> T + Send + 'static) -> T {
        let (tx, rx) = channel();
        std::thread::spawn(move || tx.send(job()).unwrap());
        rx.recv_timeout(Duration::from_secs(2)).expect("deadlock or panic")
    }

    #[test]
    fn moves_money_both_ways() {
        let (a, b) = (account(1, 50), account(2, 50));
        assert!(transfer(&a, &b, 20));
        assert!(transfer(&b, &a, 5));
        assert_eq!((*a.cents.lock().unwrap(), *b.cents.lock().unwrap()), (35, 65));
    }

    #[test]
    fn refuses_an_overdraft() {
        let (a, b) = (account(1, 5), account(2, 0));
        assert!(!transfer(&a, &b, 6));
        assert_eq!((*a.cents.lock().unwrap(), *b.cents.lock().unwrap()), (5, 0));
        assert!(transfer(&a, &b, 5), "the whole balance may move");
    }

    #[test]
    fn same_account_returns_at_once() {
        let a = account(1, 5);
        assert!(!within(move || transfer(&a, &a, 1)));
    }

    #[test]
    fn opposite_directions_finish() {
        let (a, b) = (account(1, 10_000), account(2, 10_000));
        let (x, y) = (a.clone(), b.clone());
        within(move || {
            std::thread::scope(|s| {
                s.spawn(|| (0..2000).for_each(|_| assert!(transfer(&x, &y, 1))));
                s.spawn(|| (0..2000).for_each(|_| assert!(transfer(&y, &x, 1))));
            })
        });
        assert_eq!(*a.cents.lock().unwrap(), 10_000);
    }
}
