use std::sync::mpsc::{self, Receiver, Sender};
use std::sync::{Arc, Mutex};
use std::thread::{self, JoinHandle};

type Job = Box<dyn FnOnce() + Send>;

fn worker(jobs: Arc<Mutex<Receiver<Job>>>) {
    loop {
        let next = jobs.lock().unwrap().recv();
        match next {
            Ok(job) => job(),
            Err(_) => break,
        }
    }
}

struct Pool {
    sender: Option<Sender<Job>>,
    workers: Vec<JoinHandle<()>>,
}

impl Pool {
    fn new(n: usize) -> Self {
        let (sender, receiver) = mpsc::channel::<Job>();
        let receiver = Arc::new(Mutex::new(receiver));
        let workers = Vec::new();
        // spawn n workers that share the receiver
        Pool { sender: Some(sender), workers }
    }

    fn run(&self, job: impl FnOnce() + Send + 'static) {
        // send the job
    }
}

impl Drop for Pool {
    fn drop(&mut self) {
        // close the channel, then join
    }
}

fn main() {
    let (tx, rx) = mpsc::channel();
    {
        let pool = Pool::new(3);
        for i in 1..=4 {
            let tx = tx.clone();
            pool.run(move || tx.send(i * i).unwrap());
        }
    }
    drop(tx);
    let mut out: Vec<u32> = rx.iter().collect();
    out.sort();
    println!("{out:?}");
}

#[cfg(test)]
mod tests {
    use super::*;

    use std::sync::atomic::{AtomicUsize, Ordering};
    use std::sync::Barrier;

    #[test]
    fn drop_waits_for_every_job() {
        let done = Arc::new(AtomicUsize::new(0));
        {
            let pool = Pool::new(2);
            for _ in 0..50 {
                let done = done.clone();
                pool.run(move || {
                    thread::sleep(std::time::Duration::from_millis(2));
                    done.fetch_add(1, Ordering::SeqCst);
                });
            }
        }
        assert_eq!(done.load(Ordering::SeqCst), 50);
    }

    #[test]
    fn jobs_run_side_by_side() {
        let meet = Arc::new(Barrier::new(2));
        let pool = Pool::new(2);
        for _ in 0..2 {
            let meet = meet.clone();
            pool.run(move || {
                meet.wait();
            });
        }
    }
}
