use std::future::Future;
use std::pin::Pin;
use std::task::{Context, Poll, Waker};

struct Stamp {
    code: String,
    hub: String,
}

impl Future for Stamp {
    type Output = String;

    fn poll(self: Pin<&mut Self>, _cx: &mut Context) -> Poll<String> {
        Poll::Pending
    }
}

fn main() {
    let mut f = Stamp { code: "CL-1".into(), hub: "NORTH".into() };
    let mut cx = Context::from_waker(Waker::noop());
    println!("{:?}", Pin::new(&mut f).poll(&mut cx));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn is_ready_with_the_stamp() {
        let mut f = Stamp { code: "LOC-9".into(), hub: "EAST".into() };
        let mut cx = Context::from_waker(Waker::noop());
        assert_eq!(Pin::new(&mut f).poll(&mut cx), Poll::Ready("LOC-9@EAST".to_string()));
    }
}
