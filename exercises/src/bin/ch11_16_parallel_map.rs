use std::thread;

fn parallel_map<T: Sync, R: Send>(items: &[T], workers: usize, f: impl Fn(&T) -> R + Sync) -> Vec<R> {
    todo!()
}

fn main() {
    println!("{:?}", parallel_map(&[1, 2, 3], 2, |n| n * 10));
}

#[cfg(test)]
mod tests {
    use super::*;

    use std::collections::HashSet;
    use std::sync::Mutex;

    fn threads_used(len: usize, workers: usize) -> usize {
        let seen = Mutex::new(HashSet::new());
        let items = vec![0u8; len];
        let caller = thread::current().id();
        parallel_map(&items, workers, |_| {
            let id = thread::current().id();
            assert_ne!(id, caller);
            seen.lock().unwrap().insert(id);
        });
        let count = seen.lock().unwrap().len();
        count
    }

    #[test]
    fn keeps_the_order() {
        assert_eq!(parallel_map(&[1, 2, 3, 4, 5], 2, |n| n * 10), vec![10, 20, 30, 40, 50]);
    }

    #[test]
    fn may_change_the_type() {
        let got = parallel_map(&["a", "bb"], 2, |s| s.len());
        assert_eq!(got, vec![1, 2]);
    }

    #[test]
    fn may_use_outside_values() {
        let hub = String::from("N");
        assert_eq!(parallel_map(&[1], 3, |n| format!("{hub}{n}")), vec!["N1"]);
    }

    #[test]
    fn one_thread_per_chunk() {
        assert_eq!(threads_used(8, 4), 4);
        assert_eq!(threads_used(9, 2), 2);
    }

    #[test]
    fn never_more_threads_than_items() {
        assert_eq!(threads_used(2, 8), 2);
    }

    #[test]
    fn no_items() {
        assert!(parallel_map(&[] as &[u8], 4, |&n| n).is_empty());
    }
}
