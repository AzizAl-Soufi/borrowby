use std::collections::VecDeque;
use std::sync::{Condvar, Mutex};

struct Bounded {
    cap: usize,
    state: Mutex<(VecDeque<u32>, bool)>,
    changed: Condvar,
}

impl Bounded {
    fn new(cap: usize) -> Self {
        Bounded { cap, state: Mutex::new((VecDeque::new(), false)), changed: Condvar::new() }
    }

    fn push(&self, item: u32) -> Result<(), u32> {
        todo!()
    }

    fn pop(&self) -> Option<u32> {
        todo!()
    }

    fn close(&self) {
        todo!()
    }
}

fn main() {
    let q = Bounded::new(2);
    println!("{:?} {:?}", q.push(1), q.pop());
    q.close();
}

#[cfg(test)]
mod tests {
    use super::*;

    use std::sync::mpsc::{channel, Receiver};
    use std::sync::Arc;
    use std::time::Duration;

    fn later<T: Send + 'static>(job: impl FnOnce() -> T + Send + 'static) -> Receiver<T> {
        let (tx, rx) = channel();
        std::thread::spawn(move || {
            let _ = tx.send(job());
        });
        rx
    }

    const SHORT: Duration = Duration::from_millis(50);
    const LONG: Duration = Duration::from_secs(2);

    #[test]
    fn keeps_arrival_order() {
        let q = Bounded::new(3);
        q.push(1).unwrap();
        q.push(2).unwrap();
        assert_eq!((q.pop(), q.pop()), (Some(1), Some(2)));
    }

    #[test]
    fn a_full_queue_blocks_the_pusher() {
        let q = Arc::new(Bounded::new(1));
        q.push(1).unwrap();
        let other = q.clone();
        let pushed = later(move || other.push(2));
        assert!(pushed.recv_timeout(SHORT).is_err());
        assert_eq!(q.pop(), Some(1));
        assert_eq!(pushed.recv_timeout(LONG), Ok(Ok(())));
        assert_eq!(q.pop(), Some(2));
    }

    #[test]
    fn an_empty_queue_blocks_the_consumer() {
        let q = Arc::new(Bounded::new(1));
        let other = q.clone();
        let got = later(move || other.pop());
        assert!(got.recv_timeout(SHORT).is_err());
        q.push(7).unwrap();
        assert_eq!(got.recv_timeout(LONG), Ok(Some(7)));
    }

    #[test]
    fn closed_queue_drains_then_ends() {
        let q = Bounded::new(2);
        q.push(4).unwrap();
        q.close();
        assert_eq!((q.pop(), q.pop()), (Some(4), None));
    }

    #[test]
    fn closed_queue_refuses_pushes() {
        let q = Bounded::new(2);
        q.close();
        assert_eq!(q.push(9), Err(9));
    }

    #[test]
    fn close_releases_a_blocked_pusher() {
        let q = Arc::new(Bounded::new(1));
        q.push(1).unwrap();
        let other = q.clone();
        let pushed = later(move || other.push(2));
        assert!(pushed.recv_timeout(SHORT).is_err());
        q.close();
        assert_eq!(pushed.recv_timeout(LONG), Ok(Err(2)));
    }

    #[test]
    fn close_releases_every_consumer() {
        let q = Arc::new(Bounded::new(1));
        let waiting: Vec<_> = (0..3)
            .map(|_| {
                let q = q.clone();
                later(move || q.pop())
            })
            .collect();
        assert!(waiting[0].recv_timeout(SHORT).is_err());
        q.close();
        for got in waiting {
            assert_eq!(got.recv_timeout(LONG), Ok(None));
        }
    }
}
