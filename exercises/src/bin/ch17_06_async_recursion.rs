async fn hops(n: u32) -> u32 {
    if n == 0 {
        return 0;
    }
    hops(n - 1).await + 1
}

fn main() {
    drop(hops(3));
}

#[cfg(test)]
mod tests {
    use super::*;

    use std::future::Future;
    use std::task::{Context, Poll, Waker};

    fn run(n: u32) -> Poll<u32> {
        let mut job = std::pin::pin!(hops(n));
        job.as_mut().poll(&mut Context::from_waker(Waker::noop()))
    }

    #[test]
    fn counts_each_hop() {
        assert_eq!(run(0), Poll::Ready(0));
        assert_eq!(run(5), Poll::Ready(5));
    }
}
