use std::future::Future;
use std::pin::Pin;

type Job = Pin<Box<dyn Future<Output = u32>>>;

fn jobs(weights: &[u32]) -> Vec<Job> {
    Vec::new()
}

fn main() {
    println!("{}", jobs(&[100, 200]).len());
}

#[cfg(test)]
mod tests {
    use super::*;

    use std::task::{Context, Poll, Waker};

    #[test]
    fn one_job_per_weight() {
        let mut cx = Context::from_waker(Waker::noop());
        let out: Vec<_> = jobs(&[100, 0, 7]).iter_mut().map(|j| j.as_mut().poll(&mut cx)).collect();
        assert_eq!(out, [Poll::Ready(150), Poll::Ready(50), Poll::Ready(57)]);
    }

    #[test]
    fn no_weights_no_jobs() {
        assert!(jobs(&[]).is_empty());
    }
}
