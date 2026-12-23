use std::cell::Cell;
use std::collections::HashMap;

struct Cache<'c> {
    clock: &'c Cell<u64>,
    cap: usize,
    map: HashMap<String, (String, u64)>,
}

impl<'c> Cache<'c> {
    fn new(clock: &'c Cell<u64>, cap: usize) -> Self {
        Cache { clock, cap, map: HashMap::new() }
    }

    fn set(&mut self, key: &str, value: &str, ttl: u64) {
        todo!()
    }

    fn get(&self, key: &str) -> Option<&str> {
        todo!()
    }

    fn len(&self) -> usize {
        self.map.len()
    }
}

fn main() {
    let clock = Cell::new(0);
    let mut c = Cache::new(&clock, 2);
    c.set("a", "1", 5);
    println!("{:?} {}", c.get("a"), c.len());
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn stores_and_expires() {
        let t = Cell::new(10);
        let mut c = Cache::new(&t, 3);
        c.set("a", "1", 5);
        t.set(14);
        assert_eq!(c.get("a"), Some("1"));
        t.set(15);
        assert_eq!(c.get("a"), None);
    }

    #[test]
    fn evicts_the_earliest_deadline() {
        let t = Cell::new(0);
        let mut c = Cache::new(&t, 2);
        c.set("a", "1", 10);
        c.set("b", "2", 5);
        c.set("c", "3", 7);
        assert_eq!((c.get("a"), c.get("b"), c.get("c")), (Some("1"), None, Some("3")));
    }

    #[test]
    fn a_tie_goes_to_the_smallest_key() {
        let t = Cell::new(0);
        let mut c = Cache::new(&t, 3);
        for k in ["m", "b", "z"] {
            c.set(k, "v", 9);
        }
        c.set("x", "v", 9);
        assert_eq!(c.get("b"), None);
        assert_eq!(c.len(), 3);
    }

    #[test]
    fn replacing_removes_nothing_else() {
        let t = Cell::new(0);
        let mut c = Cache::new(&t, 2);
        c.set("a", "1", 3);
        c.set("b", "2", 9);
        c.set("b", "3", 9);
        assert_eq!((c.get("a"), c.get("b")), (Some("1"), Some("3")));
    }

    #[test]
    fn dead_entries_make_room_first() {
        let t = Cell::new(0);
        let mut c = Cache::new(&t, 2);
        c.set("a", "1", 100);
        c.set("b", "2", 1);
        t.set(1);
        c.set("c", "3", 100);
        assert_eq!((c.get("a"), c.get("c")), (Some("1"), Some("3")));
    }

    #[test]
    fn any_set_drops_the_dead() {
        let t = Cell::new(0);
        let mut c = Cache::new(&t, 5);
        c.set("a", "1", 1);
        c.set("b", "2", 1);
        t.set(2);
        c.set("c", "3", 1);
        assert_eq!(c.len(), 1);
    }

    #[test]
    fn zero_capacity_holds_nothing() {
        let t = Cell::new(0);
        let mut c = Cache::new(&t, 0);
        c.set("a", "1", 5);
        assert_eq!(c.len(), 0);
    }
}
