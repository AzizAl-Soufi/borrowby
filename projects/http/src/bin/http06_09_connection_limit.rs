use std::io::{self, Write};
use std::sync::{Arc, Mutex};

struct Limit {
    open: Arc<Mutex<usize>>,
    most: usize,
}

struct Slot {
    open: Arc<Mutex<usize>>,
}

impl Limit {
    fn admit(&self, output: &mut impl Write) -> io::Result<Option<Slot>> {
        let mut open = self.open.lock().unwrap();
        *open += 1;
        Ok(Some(Slot { open: Arc::clone(&self.open) }))
    }
}

fn main() -> io::Result<()> {
    let limit = Limit { open: Arc::new(Mutex::new(0)), most: 1 };
    let mut output = Vec::new();
    let first = limit.admit(&mut output)?;
    let second = limit.admit(&mut output)?;
    println!("{} {}", first.is_some(), second.is_some());
    println!("{:?}", String::from_utf8_lossy(&output).lines().next());
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    use std::thread;

    fn limit(most: usize) -> Limit {
        Limit { open: Arc::new(Mutex::new(0)), most }
    }

    fn admit(limit: &Limit) -> (Option<Slot>, String) {
        let mut output = Vec::new();
        let slot = limit.admit(&mut output).unwrap();
        (slot, String::from_utf8(output).unwrap())
    }

    #[test]
    fn admits_up_to_the_limit() {
        let limit = limit(2);
        let (first, a) = admit(&limit);
        let (second, b) = admit(&limit);
        assert!(first.is_some() && second.is_some());
        assert_eq!(a + &b, "");
    }

    #[test]
    fn refuses_the_next_one_with_503() {
        let limit = limit(1);
        let _held = admit(&limit);
        let (slot, output) = admit(&limit);
        assert!(slot.is_none());
        assert_eq!(output, "HTTP/1.1 503 Service Unavailable\r\nConnection: close\r\nContent-Length: 0\r\n\r\n");
    }

    #[test]
    fn a_dropped_slot_is_free_again() {
        let limit = limit(1);
        drop(admit(&limit));
        assert!(admit(&limit).0.is_some());
        assert!(admit(&limit).0.is_some());
    }

    #[test]
    fn a_panic_frees_the_slot() {
        let limit = limit(1);
        let slot = admit(&limit).0.unwrap();
        let worker = thread::spawn(move || {
            let _slot = slot;
            panic!("a broken handler");
        });
        assert!(worker.join().is_err());
        assert!(admit(&limit).0.is_some());
    }

    #[test]
    fn a_refusal_takes_no_place() {
        let limit = limit(1);
        let first = admit(&limit);
        admit(&limit);
        drop(first);
        assert!(admit(&limit).0.is_some());
    }
}
