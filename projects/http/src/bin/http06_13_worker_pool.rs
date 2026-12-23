use std::panic::{AssertUnwindSafe, catch_unwind};
use std::sync::mpsc::{self, Receiver, SyncSender};
use std::sync::{Arc, Mutex};
use std::thread::{self, JoinHandle};

type Job = Box<dyn FnOnce() + Send>;

struct Pool {
    // Your fields.
}

impl Pool {
    fn new(size: usize, queue: usize) -> Pool {
        todo!()
    }

    fn execute(&self, job: impl FnOnce() + Send + 'static) -> Result<(), Job> {
        todo!()
    }
}

impl Drop for Pool {
    fn drop(&mut self) {
        // Wait for the jobs.
    }
}

fn main() {
    let (sender, receiver) = mpsc::channel();
    let pool = Pool::new(2, 4);
    for number in 1..=3 {
        let sender = sender.clone();
        if pool.execute(move || sender.send(number).unwrap()).is_err() {
            println!("busy");
        }
    }
    drop(pool);
    println!("{}", receiver.try_iter().sum::<u32>());
}

#[cfg(test)]
mod tests {
    use super::*;

    use std::sync::mpsc::Sender;
    use std::time::Duration;

    const PATIENCE: Duration = Duration::from_secs(2);

    // A job that reports that it started and then waits until the test lets it go.
    fn held(pool: &Pool) -> Sender<()> {
        let (open, gate) = mpsc::channel();
        let (started, running) = mpsc::channel();
        let accepted = pool.execute(move || {
            started.send(()).unwrap();
            let _ = gate.recv_timeout(PATIENCE);
        });
        assert!(accepted.is_ok());
        running.recv_timeout(PATIENCE).expect("the job never started");
        open
    }

    fn report(pool: &Pool, number: u32) -> Receiver<u32> {
        let (sender, receiver) = mpsc::channel();
        assert!(pool.execute(move || sender.send(number).unwrap()).is_ok());
        receiver
    }

    #[test]
    fn runs_a_job() {
        let pool = Pool::new(1, 1);
        assert_eq!(report(&pool, 7).recv_timeout(PATIENCE), Ok(7));
    }

    #[test]
    fn runs_two_jobs_at_once() {
        let pool = Pool::new(2, 2);
        let _first = held(&pool);
        assert_eq!(report(&pool, 2).recv_timeout(Duration::from_secs(1)), Ok(2));
    }

    #[test]
    fn starts_no_more_jobs_than_it_has_workers() {
        let pool = Pool::new(1, 2);
        let open = held(&pool);
        let second = report(&pool, 2);
        assert!(second.recv_timeout(Duration::from_millis(50)).is_err());
        open.send(()).unwrap();
        assert_eq!(second.recv_timeout(PATIENCE), Ok(2));
    }

    #[test]
    fn gives_the_job_back_when_the_queue_is_full() {
        let pool = Pool::new(1, 1);
        let open = held(&pool);
        let queued = report(&pool, 2);
        let (sender, receiver) = mpsc::channel();
        let refused = pool.execute(move || sender.send(3).unwrap());
        let Err(job) = refused else { panic!("a third job was accepted") };
        job();
        assert_eq!(receiver.try_recv(), Ok(3));
        open.send(()).unwrap();
        assert_eq!(queued.recv_timeout(PATIENCE), Ok(2));
    }

    #[test]
    fn a_panic_costs_no_worker() {
        let pool = Pool::new(1, 2);
        assert!(pool.execute(|| panic!("a broken handler")).is_ok());
        assert_eq!(report(&pool, 4).recv_timeout(PATIENCE), Ok(4));
    }

    #[test]
    fn drop_waits_for_every_job() {
        let pool = Pool::new(2, 8);
        let (sender, receiver) = mpsc::channel();
        for number in 0..6 {
            let sender = sender.clone();
            let accepted = pool.execute(move || {
                thread::sleep(Duration::from_millis(10));
                sender.send(number).unwrap();
            });
            assert!(accepted.is_ok());
        }
        drop(pool);
        assert_eq!(receiver.try_iter().count(), 6);
    }
}
