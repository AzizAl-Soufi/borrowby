use std::future::Future;
use std::pin::Pin;
use std::task::{Context, Poll, Waker};

struct Countdown(u32);

impl Future for Countdown {
    type Output = &'static str;

    fn poll(self: Pin<&mut Self>, cx: &mut Context) -> Poll<Self::Output> {
        Poll::Ready("liftoff")
    }
}

fn main() {
    let mut cx = Context::from_waker(Waker::noop());
    let mut f = Countdown(2);
    for _ in 0..3 {
        println!("{:?}", Pin::new(&mut f).poll(&mut cx));
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    use std::sync::atomic::{AtomicUsize, Ordering};
    use std::sync::Arc;
    use std::task::Wake;

    struct Counter(AtomicUsize);

    impl Wake for Counter {
        fn wake(self: Arc<Self>) {
            self.0.fetch_add(1, Ordering::SeqCst);
        }
    }

    #[test]
    fn pends_n_times_and_wakes_each_time() {
        let count = Arc::new(Counter(AtomicUsize::new(0)));
        let waker = Waker::from(count.clone());
        let mut cx = Context::from_waker(&waker);
        let mut f = Countdown(3);
        for woken in 1..=3 {
            assert_eq!(Pin::new(&mut f).poll(&mut cx), Poll::Pending);
            assert_eq!(count.0.load(Ordering::SeqCst), woken);
        }
        assert_eq!(Pin::new(&mut f).poll(&mut cx), Poll::Ready("liftoff"));
    }

    #[test]
    fn zero_is_ready_at_once() {
        let mut cx = Context::from_waker(Waker::noop());
        let mut f = Countdown(0);
        assert_eq!(Pin::new(&mut f).poll(&mut cx), Poll::Ready("liftoff"));
    }
}
