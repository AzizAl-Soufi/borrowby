use std::sync::Mutex;

fn read_count(scans: &Mutex<u32>) -> u32 {
    *scans.lock().unwrap()
}

fn main() {
    println!("{}", read_count(&Mutex::new(3)));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn reads_a_healthy_lock() {
        assert_eq!(read_count(&Mutex::new(8)), 8);
    }

    #[test]
    fn reads_a_poisoned_lock() {
        let scans = Mutex::new(5);
        std::thread::scope(|s| {
            let worker = s.spawn(|| {
                let _guard = scans.lock().unwrap();
                panic!("scanner crashed");
            });
            assert!(worker.join().is_err());
        });
        assert_eq!(read_count(&scans), 5);
    }
}
