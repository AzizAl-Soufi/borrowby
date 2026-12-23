use std::collections::VecDeque;
use std::sync::{Condvar, Mutex};

#[derive(Default)]
struct State {
    items: VecDeque<u32>,
    closed: bool,
}

#[derive(Default)]
struct Queue {
    state: Mutex<State>,
    changed: Condvar,
}

impl Queue {
    fn push(&self, item: u32) {
        self.state.lock().unwrap().items.push_back(item);
    }

    fn close(&self) {
        self.state.lock().unwrap().closed = true;
    }

    fn pop(&self) -> Option<u32> {
        self.state.lock().unwrap().items.pop_front()
    }
}

fn main() {
    let q = Queue::default();
    std::thread::scope(|s| {
        s.spawn(|| {
            q.push(1);
            q.push(2);
            q.close();
        });
        while let Some(n) = q.pop() {
            println!("{n}");
        }
    });
}

#[cfg(test)]
mod tests {
    use super::*;

    use std::sync::mpsc::channel;
    use std::time::Duration;

    #[test]
    fn closed_queue_is_drained_first() {
        let q = Queue::default();
        q.push(4);
        q.push(5);
        q.close();
        assert_eq!([q.pop(), q.pop(), q.pop()], [Some(4), Some(5), None]);
    }

    #[test]
    fn pop_waits_for_a_push_and_close() {
        let q = std::sync::Arc::new(Queue::default());
        let (tx, rx) = channel();
        let consumer = q.clone();
        std::thread::spawn(move || {
            while let Some(n) = consumer.pop() {
                tx.send(n).unwrap();
            }
            tx.send(0).unwrap();
        });
        // An empty, open queue has nothing to say yet.
        assert!(rx.recv_timeout(Duration::from_millis(50)).is_err());
        q.push(7);
        assert_eq!(rx.recv_timeout(Duration::from_secs(2)), Ok(7));
        // Give the consumer time to fall asleep again, so that close must wake it.
        assert!(rx.recv_timeout(Duration::from_millis(50)).is_err());
        q.close();
        assert_eq!(rx.recv_timeout(Duration::from_secs(2)), Ok(0));
    }
}
