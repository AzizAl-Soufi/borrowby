use std::sync::mpsc::{channel, Receiver, Sender};

struct Ask {
    code: String,
    reply: Sender<usize>,
}

fn serve(requests: Receiver<Ask>) {}

fn ask(tx: &Sender<Ask>, code: &str) -> Option<usize> {
    None
}

fn main() {
    let (tx, rx) = channel();
    let worker = std::thread::spawn(move || serve(rx));
    println!("{:?}", ask(&tx, "CL-4821"));
    drop(tx);
    worker.join().unwrap();
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn answers_each_caller() {
        let (tx, rx) = channel();
        let worker = std::thread::spawn(move || serve(rx));
        assert_eq!(ask(&tx, "CL-1"), Some(4));
        assert_eq!(ask(&tx, ""), Some(0));
        drop(tx);
        worker.join().unwrap();
    }

    #[test]
    fn a_caller_that_left_does_not_stop_the_worker() {
        let (tx, rx) = channel();
        let (reply, answer) = channel();
        drop(answer);
        tx.send(Ask { code: "x".into(), reply }).unwrap();
        let (reply, answer) = channel();
        tx.send(Ask { code: "ab".into(), reply }).unwrap();
        drop(tx);
        serve(rx);
        assert_eq!(answer.try_recv(), Ok(2));
    }

    #[test]
    fn no_worker_means_none() {
        let (tx, rx) = channel();
        drop(rx);
        assert_eq!(ask(&tx, "a"), None);
    }
}
