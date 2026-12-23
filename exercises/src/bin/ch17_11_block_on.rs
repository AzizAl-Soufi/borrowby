use std::future::Future;
use std::pin::pin;
use std::sync::Arc;
use std::task::{Context, Poll, Wake, Waker};
use std::thread::{self, Thread};

struct Unpark(Thread);

impl Wake for Unpark {
    fn wake(self: Arc<Self>) {
        self.0.unpark();
    }
}

fn block_on<F: Future>(future: F) -> F::Output {
    let waker = Waker::from(Arc::new(Unpark(thread::current())));
    let mut cx = Context::from_waker(&waker);
    let mut future = pin!(future);
    match future.as_mut().poll(&mut cx) {
        Poll::Ready(value) => value,
        Poll::Pending => panic!("not ready"),
    }
}

fn main() {
    println!("{}", block_on(async { 6 * 7 }));
}

#[cfg(test)]
mod tests {
    use super::*;

    use std::pin::Pin;

    struct Yield(u32);

    impl Future for Yield {
        type Output = u32;
        fn poll(mut self: Pin<&mut Self>, cx: &mut Context) -> Poll<u32> {
            if self.0 == 0 {
                return Poll::Ready(7);
            }
            self.0 -= 1;
            cx.waker().wake_by_ref();
            Poll::Pending
        }
    }

    struct FromThread {
        started: bool,
        rx: std::sync::mpsc::Receiver<u32>,
        tx: std::sync::mpsc::Sender<u32>,
    }

    impl Future for FromThread {
        type Output = u32;
        fn poll(mut self: Pin<&mut Self>, cx: &mut Context) -> Poll<u32> {
            if let Ok(v) = self.rx.try_recv() {
                return Poll::Ready(v);
            }
            if !self.started {
                self.started = true;
                let (tx, waker) = (self.tx.clone(), cx.waker().clone());
                thread::spawn(move || {
                    tx.send(9).unwrap();
                    waker.wake();
                });
            }
            Poll::Pending
        }
    }

    #[test]
    fn polls_again_after_a_wake() {
        assert_eq!(block_on(Yield(5)), 7);
    }

    #[test]
    fn waits_for_another_thread() {
        let (done, result) = std::sync::mpsc::channel();
        thread::spawn(move || {
            let (tx, rx) = std::sync::mpsc::channel();
            done.send(block_on(FromThread { started: false, rx, tx })).unwrap();
        });
        assert_eq!(result.recv_timeout(std::time::Duration::from_secs(2)), Ok(9));
    }
}
