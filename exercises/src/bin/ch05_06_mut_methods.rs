struct Account {
    cents: u64,
}

impl Account {
    fn add(&mut self, amount: u64) {}

    fn withdraw(&mut self, amount: u64) -> bool {
        false
    }
}

fn main() {
    let a = Account { cents: 0 };
    a.add(50);
    println!("{} {}", a.withdraw(20), a.cents);
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn adds_money() {
        let mut a = Account { cents: 5 };
        a.add(10);
        assert_eq!(a.cents, 15);
    }

    #[test]
    fn withdraws_everything() {
        let mut a = Account { cents: 10 };
        assert!(a.withdraw(10));
        assert_eq!(a.cents, 0);
    }

    #[test]
    fn refuses_too_much() {
        let mut a = Account { cents: 10 };
        assert!(!a.withdraw(11));
        assert_eq!(a.cents, 10);
    }
}
