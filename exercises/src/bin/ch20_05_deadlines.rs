use std::cell::Cell;
use std::collections::HashMap;

trait Clock {
    fn now(&self) -> u64;
}

struct ManualClock(Cell<u64>);

impl Clock for &ManualClock {
    fn now(&self) -> u64 {
        self.0.get()
    }
}

struct Entry {
    value: String,
    expires: Option<u64>,
}

struct Store<C: Clock> {
    clock: C,
    map: HashMap<String, Entry>,
}

impl<C: Clock> Store<C> {
    fn new(clock: C) -> Self {
        Store { clock, map: HashMap::new() }
    }

    fn set(&mut self, key: &str, value: &str, ttl: Option<u64>) {
        self.map.insert(key.into(), Entry { value: value.into(), expires: ttl });
    }

    fn get(&self, key: &str) -> Option<&str> {
        self.map.get(key).map(|e| e.value.as_str())
    }
}

fn main() {
    let clock = ManualClock(Cell::new(100));
    let mut store = Store::new(&clock);
    store.set("token", "abc", Some(60));
    println!("{:?}", store.get("token"));
    clock.0.set(160);
    println!("{:?}", store.get("token"));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn expires_at_the_deadline() {
        let c = ManualClock(Cell::new(5));
        let mut s = Store::new(&c);
        s.set("a", "1", Some(10));
        c.0.set(14);
        assert_eq!(s.get("a"), Some("1"));
        c.0.set(15);
        assert_eq!(s.get("a"), None);
    }

    #[test]
    fn a_new_set_replaces_the_deadline() {
        let c = ManualClock(Cell::new(0));
        let mut s = Store::new(&c);
        s.set("a", "1", Some(1));
        s.set("a", "2", None);
        c.0.set(1000);
        assert_eq!(s.get("a"), Some("2"));
    }
}
