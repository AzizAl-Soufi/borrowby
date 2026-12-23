async fn price() -> u32 {
    40
}

async fn note(log: &mut Vec<String>) {
    log.push(String::from("priced"));
}

async fn total(log: &mut Vec<String>) -> u32 {
    let sum = price() + 2;
    note(log);
    sum
}

fn main() {
    let mut log = Vec::new();
    drop(total(&mut log));
}

#[cfg(test)]
mod tests {
    use super::*;

    use std::task::{Context, Poll, Waker};

    #[test]
    fn adds_the_fee_and_writes_the_note() {
        let mut log = Vec::new();
        {
            let mut job = std::pin::pin!(total(&mut log));
            let mut cx = Context::from_waker(Waker::noop());
            assert_eq!(std::future::Future::poll(job.as_mut(), &mut cx), Poll::Ready(42));
        }
        assert_eq!(log, ["priced"]);
    }
}
