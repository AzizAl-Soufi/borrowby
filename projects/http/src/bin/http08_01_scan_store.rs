use std::collections::HashMap;
use std::io::{self, Write};
use std::sync::{Arc, Mutex};
use std::thread;

struct Scan { hub: String }

struct Store { scans: Mutex<HashMap<String, Vec<Scan>>> }

impl Store {
    fn new() -> Store {
        Store { scans: Mutex::new(HashMap::new()) }
    }

    fn add(&self, code: &str, hub: &str) {
        todo!("record one scan")
    }
}

fn report(store: &Store, code: &str, output: &mut impl Write) -> io::Result<()> {
    let scans = store.scans.lock().unwrap();
    match scans.get(code).and_then(|list| list.last()) {
        Some(scan) => writeln!(output, "{code} is at {}", scan.hub),
        None => writeln!(output, "{code} is unknown"),
    }
}

fn main() -> io::Result<()> {
    let store = Arc::new(Store::new());
    let north = Arc::clone(&store);
    thread::spawn(move || north.add("CL-4821", "NORTH")).join().unwrap();
    report(&store, "CL-4821", &mut io::stdout())
}

#[cfg(test)]
mod tests {
    use super::*;

    use std::io::Write;

    struct Probe<'a> { store: &'a Store, blocked: bool, sent: Vec<u8> }

    impl Write for Probe<'_> {
        fn write(&mut self, buf: &[u8]) -> io::Result<usize> {
            if self.store.scans.try_lock().is_err() {
                self.blocked = true;
            }
            self.sent.extend_from_slice(buf);
            Ok(buf.len())
        }

        fn flush(&mut self) -> io::Result<()> {
            Ok(())
        }
    }

    fn ask(store: &Store, code: &str) -> String {
        let mut probe = Probe { store, blocked: false, sent: Vec::new() };
        report(store, code, &mut probe).unwrap();
        assert!(!probe.blocked, "the store was locked while the answer went out");
        String::from_utf8(probe.sent).unwrap()
    }

    #[test]
    fn reports_the_latest_hub() {
        let store = Store::new();
        store.add("CL-4821", "NORTH");
        store.add("CL-4821", "SOUTH");
        store.add("CL-7", "EAST");
        assert_eq!(ask(&store, "CL-4821"), "CL-4821 is at SOUTH\n");
    }

    #[test]
    fn says_when_a_parcel_is_unknown() {
        assert_eq!(ask(&Store::new(), "CL-9"), "CL-9 is unknown\n");
    }

    #[test]
    fn keeps_every_scan_from_every_thread() {
        let store = Arc::new(Store::new());
        let workers: Vec<_> = (0..4)
            .map(|_| {
                let store = Arc::clone(&store);
                thread::spawn(move || for _ in 0..50 { store.add("CL-4821", "NORTH") })
            })
            .collect();
        for worker in workers {
            worker.join().unwrap();
        }
        assert_eq!(store.scans.lock().unwrap()["CL-4821"].len(), 200);
    }
}
