use std::sync::{Arc, Mutex};
use std::thread;

fn scan_all(batches: Vec<u32>) -> u32 {
    let total = Arc::new(Mutex::new(0));
    let mut handles = Vec::new();
    for batch in batches {
        handles.push(thread::spawn(move || batch));
    }
    for h in handles {
        h.join().unwrap();
    }
    let result = *total.lock().unwrap();
    result
}

fn main() {
    println!("{}", scan_all(vec![3, 4, 5]));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn adds_every_batch() {
        assert_eq!(scan_all(vec![3, 4, 5]), 12);
        assert_eq!(scan_all(vec![1; 100]), 100);
    }

    #[test]
    fn no_batches() {
        assert_eq!(scan_all(Vec::new()), 0);
    }
}
