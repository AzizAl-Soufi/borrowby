use std::collections::VecDeque;
use std::future::Future;
use std::pin::Pin;
use std::sync::{Arc, Mutex};
use std::task::{Context, Poll, Wake, Waker};

type Job = Pin<Box<dyn Future<Output = ()>>>;

fn run(jobs: Vec<Job>) -> usize {
    todo!()
}

fn main() {
    let jobs: Vec<Job> = vec![Box::pin(async {})];
    println!("{}", run(jobs));
}

#[cfg(test)]
mod tests {
    use super::*;

    use std::cell::RefCell;
    use std::rc::Rc;

    struct Steps {
        name: char,
        left: u32,
        wake: bool,
        log: Rc<RefCell<String>>,
    }

    impl Future for Steps {
        type Output = ();
        fn poll(mut self: Pin<&mut Self>, cx: &mut Context) -> Poll<()> {
            self.log.borrow_mut().push(self.name);
            assert!(self.log.borrow().len() < 50, "polled too often");
            if self.left == 0 {
                return Poll::Ready(());
            }
            self.left -= 1;
            if self.wake {
                cx.waker().wake_by_ref();
            }
            Poll::Pending
        }
    }

    fn go(plan: &[(char, u32, bool)]) -> (usize, String) {
        let log = Rc::new(RefCell::new(String::new()));
        let jobs: Vec<Job> = plan
            .iter()
            .map(|&(name, left, wake)| Box::pin(Steps { name, left, wake, log: log.clone() }) as Job)
            .collect();
        let stuck = run(jobs);
        let seen = log.borrow().clone();
        (stuck, seen)
    }

    #[test]
    fn nothing_to_do() {
        assert_eq!(go(&[]), (0, String::new()));
    }

    #[test]
    fn ready_jobs_run_once() {
        assert_eq!(go(&[('a', 0, true), ('b', 0, true)]), (0, "ab".to_string()));
    }

    #[test]
    fn woken_jobs_take_turns() {
        assert_eq!(go(&[('a', 2, true), ('b', 1, true)]), (0, "ababa".to_string()));
    }

    #[test]
    fn an_unwoken_job_is_left_alone() {
        assert_eq!(go(&[('a', 3, false), ('b', 2, true)]), (1, "abbb".to_string()));
    }

    #[test]
    fn counts_every_stuck_job() {
        assert_eq!(go(&[('a', 1, false), ('b', 1, false)]), (2, "ab".to_string()));
    }

    struct Double(bool);

    impl Future for Double {
        type Output = ();
        fn poll(mut self: Pin<&mut Self>, cx: &mut Context) -> Poll<()> {
            assert!(!self.0, "polled after Ready");
            self.0 = true;
            cx.waker().wake_by_ref();
            Poll::Ready(())
        }
    }

    #[test]
    fn finished_jobs_are_skipped() {
        assert_eq!(run(vec![Box::pin(Double(false))]), 0);
    }
}
