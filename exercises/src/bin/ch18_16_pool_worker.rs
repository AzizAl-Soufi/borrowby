use std::sync::mpsc::{self, Receiver};
use std::sync::{Arc, Mutex};

type Job = Box<dyn FnOnce() + Send>;

fn worker(jobs: Arc<Mutex<Receiver<Job>>>) {
    while let Ok(job) = jobs.lock().unwrap().recv() {
        job();
    }
}

fn main() {
    let (tx, rx) = mpsc::channel::<Job>();
    tx.send(Box::new(|| println!("scanned"))).unwrap();
    drop(tx);
    worker(Arc::new(Mutex::new(rx)));
}

#[cfg(test)]
mod tests {
    use super::*;

    use std::sync::Barrier;
    use std::time::Duration;

    #[test]
    fn two_workers_run_jobs_side_by_side() {
        let (tx, rx) = mpsc::channel::<Job>();
        let rx = Arc::new(Mutex::new(rx));
        let (done, results) = mpsc::channel();
        let meet = Arc::new(Barrier::new(2));
        for _ in 0..2 {
            let (meet, done) = (meet.clone(), done.clone());
            tx.send(Box::new(move || {
                meet.wait();
                done.send(()).unwrap();
            }))
            .unwrap();
        }
        for _ in 0..2 {
            let rx = rx.clone();
            std::thread::spawn(move || worker(rx));
        }
        for _ in 0..2 {
            assert!(results.recv_timeout(Duration::from_secs(2)).is_ok(), "jobs ran one at a time");
        }
    }

    #[test]
    fn returns_when_the_channel_closes() {
        let (tx, rx) = mpsc::channel::<Job>();
        let (done, results) = mpsc::channel();
        tx.send(Box::new(move || done.send(1).unwrap())).unwrap();
        drop(tx);
        worker(Arc::new(Mutex::new(rx)));
        assert_eq!(results.try_recv(), Ok(1));
    }
}
