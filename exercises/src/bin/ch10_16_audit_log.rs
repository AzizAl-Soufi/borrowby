use std::{cell::RefCell, rc::Rc};

type Log = Rc<RefCell<Vec<String>>>;

struct Service {
    name: String,
    log: Log,
}

impl Service {
    fn new(name: &str, log: &Log) -> Self {
        Self { name: name.to_string(), log: Log::default() }
    }

    fn record(&self, msg: &str) {}
}

fn main() {
    let log = Log::default();
    let billing = Service::new("billing", &log);
    billing.record("invoice sent");
    println!("{:?}", log.borrow());
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn services_share_one_log() {
        let log = Log::default();
        let a = Service::new("a", &log);
        let b = Service::new("b", &log);
        a.record("1");
        b.record("2");
        assert_eq!(*log.borrow(), vec!["a: 1", "b: 2"]);
        assert_eq!(Rc::strong_count(&log), 3);
    }

    #[test]
    fn log_outlives_a_service() {
        let log = Log::default();
        Service::new("x", &log).record("bye");
        assert_eq!(log.borrow().len(), 1);
        assert_eq!(Rc::strong_count(&log), 1);
    }
}
