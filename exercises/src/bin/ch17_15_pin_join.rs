use std::future::Future;
use std::pin::Pin;
use std::task::{Context, Poll, Waker};

struct Join<A: Future, B: Future> {
    a: Pin<Box<A>>,
    b: Pin<Box<B>>,
    out_a: Option<A::Output>,
    out_b: Option<B::Output>,
}

fn join<A: Future, B: Future>(a: A, b: B) -> Join<A, B> {
    Join { a: Box::pin(a), b: Box::pin(b), out_a: None, out_b: None }
}

impl<A: Future, B: Future> Future for Join<A, B>
where
    A::Output: Unpin,
    B::Output: Unpin,
{
    type Output = (A::Output, B::Output);

    fn poll(mut self: Pin<&mut Self>, cx: &mut Context) -> Poll<Self::Output> {
        // poll the unfinished ones, then check both outputs
        Poll::Pending
    }
}

async fn ten() -> u8 {
    10
}

fn main() {
    let mut cx = Context::from_waker(Waker::noop());
    let mut j = join(ten(), ten());
    println!("{:?}", Pin::new(&mut j).poll(&mut cx));
}

#[cfg(test)]
mod tests {
    use super::*;

    use std::cell::RefCell;
    use std::rc::Rc;

    struct Steps {
        name: char,
        left: u32,
        done: bool,
        log: Rc<RefCell<String>>,
    }

    impl Future for Steps {
        type Output = char;
        fn poll(mut self: Pin<&mut Self>, cx: &mut Context) -> Poll<char> {
            assert!(!self.done, "polled after Ready");
            self.log.borrow_mut().push(self.name);
            if self.left == 0 {
                self.done = true;
                return Poll::Ready(self.name);
            }
            self.left -= 1;
            cx.waker().wake_by_ref();
            Poll::Pending
        }
    }

    fn run(a: u32, b: u32) -> ((char, char), String) {
        let log = Rc::new(RefCell::new(String::new()));
        let step = |name, left| Steps { name, left, done: false, log: log.clone() };
        let mut j = join(step('a', a), step('b', b));
        let mut cx = Context::from_waker(Waker::noop());
        for _ in 0..10 {
            if let Poll::Ready(out) = Pin::new(&mut j).poll(&mut cx) {
                let seen = log.borrow().clone();
                return (out, seen);
            }
        }
        panic!("join never finished");
    }

    #[test]
    fn both_make_progress_in_turn() {
        assert_eq!(run(1, 1), (('a', 'b'), "abab".to_string()));
    }

    #[test]
    fn a_finished_future_is_left_alone() {
        assert_eq!(run(0, 2), (('a', 'b'), "abbb".to_string()));
        assert_eq!(run(2, 0).1, "abaa");
    }
}
