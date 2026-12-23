use std::sync::atomic::{AtomicUsize, Ordering};
use std::sync::Arc;
use std::task::{Wake, Waker};

struct Counter(AtomicUsize);

impl Wake for Counter {
    fn wake(self: Arc<Self>) {}
}

fn main() {
    let c = Arc::new(Counter(AtomicUsize::new(0)));
    Waker::from(c.clone()).wake();
    println!("{}", c.0.load(Ordering::SeqCst));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn counts_every_wake() {
        let c = Arc::new(Counter(AtomicUsize::new(0)));
        let w = Waker::from(c.clone());
        w.wake_by_ref();
        w.clone().wake();
        w.wake();
        assert_eq!(c.0.load(Ordering::SeqCst), 3);
    }
}
