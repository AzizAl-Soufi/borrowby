use std::future::Future;
use std::pin::Pin;
use std::task::{Context, Poll, Waker};

struct Limit<F: Future> {
    job: Option<Pin<Box<F>>>,
    left: u32,
}

fn limit<F: Future>(job: F, polls: u32) -> Limit<F> {
    Limit { job: Some(Box::pin(job)), left: polls }
}

impl<F: Future> Future for Limit<F> {
    type Output = Option<F::Output>;

    fn poll(mut self: Pin<&mut Self>, cx: &mut Context) -> Poll<Self::Output> {
        todo!()
    }
}

fn main() {
    let mut cx = Context::from_waker(Waker::noop());
    let mut f = limit(async { 1 }, 1);
    println!("{:?}", Pin::new(&mut f).poll(&mut cx));
}

#[cfg(test)]
mod tests {
    use super::*;

    use std::cell::Cell;
    use std::rc::Rc;
    use std::sync::atomic::{AtomicUsize, Ordering};
    use std::sync::Arc;
    use std::task::Wake;

    struct Count(AtomicUsize);

    impl Wake for Count {
        fn wake(self: Arc<Self>) {
            self.0.fetch_add(1, Ordering::SeqCst);
        }
    }

    struct Job {
        left: u32,
        polls: Rc<Cell<u32>>,
        _alive: Rc<()>,
    }

    impl Future for Job {
        type Output = u8;
        fn poll(mut self: Pin<&mut Self>, cx: &mut Context) -> Poll<u8> {
            self.polls.set(self.polls.get() + 1);
            if self.left == 0 {
                return Poll::Ready(5);
            }
            self.left -= 1;
            cx.waker().wake_by_ref();
            Poll::Pending
        }
    }

    fn setup(left: u32, budget: u32) -> (Limit<Job>, Rc<Cell<u32>>, Rc<()>) {
        let polls = Rc::new(Cell::new(0));
        let alive = Rc::new(());
        let job = Job { left, polls: polls.clone(), _alive: alive.clone() };
        (limit(job, budget), polls, alive)
    }

    fn poll<F: Future>(f: &mut Limit<F>) -> Poll<Option<F::Output>> {
        Pin::new(f).poll(&mut Context::from_waker(Waker::noop()))
    }

    #[test]
    fn a_quick_job_gives_its_value() {
        let (mut f, _, _) = setup(0, 3);
        assert_eq!(poll(&mut f), Poll::Ready(Some(5)));
    }

    #[test]
    fn the_last_allowed_poll_still_counts() {
        let (mut f, _, _) = setup(2, 3);
        assert_eq!(poll(&mut f), Poll::Pending);
        assert_eq!(poll(&mut f), Poll::Pending);
        assert_eq!(poll(&mut f), Poll::Ready(Some(5)));
    }

    #[test]
    fn gives_up_on_the_last_poll() {
        let (mut f, polls, _) = setup(5, 2);
        assert_eq!(poll(&mut f), Poll::Pending);
        assert_eq!(poll(&mut f), Poll::Ready(None));
        assert_eq!(polls.get(), 2);
    }

    #[test]
    fn zero_budget_never_polls() {
        let (mut f, polls, _) = setup(0, 0);
        assert_eq!(poll(&mut f), Poll::Ready(None));
        assert_eq!(polls.get(), 0);
    }

    #[test]
    fn giving_up_drops_the_job() {
        let (mut f, _, alive) = setup(5, 1);
        assert_eq!(poll(&mut f), Poll::Ready(None));
        assert_eq!(Rc::strong_count(&alive), 1);
    }

    #[test]
    fn passes_the_waker_on() {
        let (mut f, _, _) = setup(1, 3);
        let count = Arc::new(Count(AtomicUsize::new(0)));
        let waker = Waker::from(count.clone());
        let out = Pin::new(&mut f).poll(&mut Context::from_waker(&waker));
        assert_eq!(out, Poll::Pending);
        assert_eq!(count.0.load(Ordering::SeqCst), 1);
    }
}
