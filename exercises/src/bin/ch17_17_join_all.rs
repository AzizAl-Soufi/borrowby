use std::future::Future;
use std::pin::Pin;
use std::task::{Context, Poll, Waker};

type Job = Pin<Box<dyn Future<Output = u32>>>;

enum Slot {
    Wait(Job),
    Done(u32),
}

struct JoinAll {
    slots: Vec<Slot>,
}

fn join_all(jobs: Vec<Job>) -> JoinAll {
    JoinAll { slots: jobs.into_iter().map(Slot::Wait).collect() }
}

impl Future for JoinAll {
    type Output = Vec<u32>;

    fn poll(mut self: Pin<&mut Self>, cx: &mut Context) -> Poll<Vec<u32>> {
        Poll::Ready(Vec::new())
    }
}

fn main() {
    let jobs: Vec<Job> = vec![Box::pin(async { 1 }), Box::pin(async { 2 })];
    let mut all = join_all(jobs);
    let mut cx = Context::from_waker(Waker::noop());
    println!("{:?}", Pin::new(&mut all).poll(&mut cx));
}

#[cfg(test)]
mod tests {
    use super::*;

    use std::cell::RefCell;
    use std::rc::Rc;

    struct Steps {
        value: u32,
        left: u32,
        done: bool,
        log: Rc<RefCell<Vec<u32>>>,
    }

    impl Future for Steps {
        type Output = u32;
        fn poll(mut self: Pin<&mut Self>, cx: &mut Context) -> Poll<u32> {
            assert!(!self.done, "polled after Ready");
            self.log.borrow_mut().push(self.value);
            if self.left == 0 {
                self.done = true;
                return Poll::Ready(self.value);
            }
            self.left -= 1;
            cx.waker().wake_by_ref();
            Poll::Pending
        }
    }

    fn run(plan: &[(u32, u32)]) -> (Vec<u32>, Vec<u32>) {
        let log = Rc::new(RefCell::new(Vec::new()));
        let jobs: Vec<Job> = plan
            .iter()
            .map(|&(value, left)| Box::pin(Steps { value, left, done: false, log: log.clone() }) as Job)
            .collect();
        let mut all = join_all(jobs);
        let mut cx = Context::from_waker(Waker::noop());
        for _ in 0..20 {
            if let Poll::Ready(out) = Pin::new(&mut all).poll(&mut cx) {
                let seen = log.borrow().clone();
                return (out, seen);
            }
        }
        panic!("join_all never finished");
    }

    #[test]
    fn keeps_input_order() {
        assert_eq!(run(&[(1, 3), (2, 0), (3, 1)]).0, [1, 2, 3]);
    }

    #[test]
    fn all_progress_together() {
        assert_eq!(run(&[(1, 1), (2, 2)]).1, [1, 2, 1, 2, 2]);
    }

    #[test]
    fn empty_is_ready() {
        assert_eq!(run(&[]).0, Vec::<u32>::new());
    }
}
