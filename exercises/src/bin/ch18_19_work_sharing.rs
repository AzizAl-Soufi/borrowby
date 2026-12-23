use std::sync::atomic::{AtomicUsize, Ordering};
use std::thread;

fn shared_map<F>(items: &[u32], workers: usize, f: F) -> Vec<u32>
where
    F: Fn(u32) -> u32 + Sync,
{
    todo!()
}

fn main() {
    println!("{:?}", shared_map(&[1, 2, 3], 2, |n| n * 10));
}

#[cfg(test)]
mod tests {
    use super::*;

    use std::sync::Mutex;
    use std::time::{Duration, Instant};

    fn wait_for(count: &AtomicUsize, goal: usize) -> bool {
        let start = Instant::now();
        while count.load(Ordering::SeqCst) < goal {
            if start.elapsed() > Duration::from_millis(500) {
                return false;
            }
            thread::yield_now();
        }
        true
    }

    #[test]
    fn maps_in_input_order() {
        let out = shared_map(&[5, 4, 3, 2, 1], 3, |n| n * 2);
        assert_eq!(out, [10, 8, 6, 4, 2]);
    }

    #[test]
    fn handles_no_items() {
        assert_eq!(shared_map(&[], 4, |n| n), Vec::<u32>::new());
    }

    #[test]
    fn more_workers_than_items() {
        assert_eq!(shared_map(&[7], 16, |n| n + 1), [8]);
    }

    #[test]
    fn each_item_runs_once() {
        let seen = Mutex::new(Vec::new());
        let items: Vec<u32> = (0..200).collect();
        shared_map(&items, 4, |n| {
            seen.lock().unwrap().push(n);
            n
        });
        let mut seen = seen.into_inner().unwrap();
        seen.sort();
        assert_eq!(seen, items);
    }

    #[test]
    fn works_with_one_worker() {
        assert_eq!(shared_map(&[1, 2], 1, |n| n), [1, 2]);
    }

    #[test]
    fn uses_more_than_one_thread() {
        let started = AtomicUsize::new(0);
        let out = shared_map(&[0, 1], 2, |_| {
            started.fetch_add(1, Ordering::SeqCst);
            u32::from(wait_for(&started, 2))
        });
        assert_eq!(out, [1, 1]);
    }

    #[test]
    fn a_slow_item_does_not_hold_up_the_rest() {
        let done = AtomicUsize::new(0);
        let out = shared_map(&[0, 1, 2, 3], 2, |n| {
            if n == 0 {
                return u32::from(wait_for(&done, 3));
            }
            done.fetch_add(1, Ordering::SeqCst);
            1
        });
        assert_eq!(out, [1, 1, 1, 1]);
    }
}
