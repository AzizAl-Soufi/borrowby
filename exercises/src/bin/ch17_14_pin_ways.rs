use std::future::Future;
use std::task::{Context, Poll, Waker};

fn first_poll<F: Future>(job: F) -> Poll<F::Output> {
    let mut cx = Context::from_waker(Waker::noop());
    let mut job = job;
    job.poll(&mut cx)
}

async fn locker() -> u32 {
    12
}

fn main() {
    println!("{:?}", first_poll(locker()));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn polls_an_async_future() {
        assert_eq!(first_poll(locker()), Poll::Ready(12));
        assert_eq!(first_poll(async { "ok" }), Poll::Ready("ok"));
    }

    #[test]
    fn reports_a_pending_one() {
        assert_eq!(first_poll(std::future::pending::<u8>()), Poll::Pending);
    }
}
