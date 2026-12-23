use std::sync::{Condvar, Mutex};

#[derive(Default)]
struct Gate {
    open: Mutex<bool>,
    changed: Condvar,
}

impl Gate {
    fn open(&self) {}

    fn pass(&self) {}
}

fn main() {
    let gate = Gate::default();
    gate.open();
    gate.pass();
    println!("through");
}

#[cfg(test)]
mod tests {
    use super::*;

    use std::sync::mpsc::channel;
    use std::sync::Arc;
    use std::time::Duration;

    #[test]
    fn waiters_block_until_open() {
        let gate = Arc::new(Gate::default());
        let (tx, rx) = channel();
        for _ in 0..3 {
            let (gate, tx) = (gate.clone(), tx.clone());
            std::thread::spawn(move || {
                gate.pass();
                tx.send(()).unwrap();
            });
        }
        assert!(rx.recv_timeout(Duration::from_millis(50)).is_err());
        gate.open();
        for _ in 0..3 {
            assert!(rx.recv_timeout(Duration::from_secs(2)).is_ok());
        }
    }

    #[test]
    fn an_open_gate_stays_open() {
        let gate = Gate::default();
        gate.open();
        gate.pass();
        gate.pass();
    }
}
