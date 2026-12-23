use std::sync::{Condvar, Mutex};

fn take(free: &Mutex<u32>, changed: &Condvar) -> u32 {
    let slots = free.lock().unwrap();
    while *slots == 0 {
        let _woken = changed.wait(slots).unwrap();
    }
    *slots -= 1;
    *slots
}

fn main() {
    println!("{}", take(&Mutex::new(2), &Condvar::new()));
}

#[cfg(test)]
mod tests {
    use super::*;

    use std::sync::mpsc::channel;
    use std::sync::Arc;
    use std::time::Duration;

    #[test]
    fn takes_a_free_slot() {
        let free = Mutex::new(3);
        assert_eq!(take(&free, &Condvar::new()), 2);
        assert_eq!(*free.lock().unwrap(), 2);
    }

    #[test]
    fn waits_for_a_slot() {
        let pair = Arc::new((Mutex::new(0), Condvar::new()));
        let (tx, rx) = channel();
        let other = pair.clone();
        std::thread::spawn(move || tx.send(take(&other.0, &other.1)).unwrap());
        assert!(rx.recv_timeout(Duration::from_millis(50)).is_err());
        *pair.0.lock().unwrap() = 1;
        pair.1.notify_one();
        assert_eq!(rx.recv_timeout(Duration::from_secs(2)), Ok(0));
    }
}
