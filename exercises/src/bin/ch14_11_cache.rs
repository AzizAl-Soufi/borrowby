use std::cell::{Cell, RefCell};
use std::collections::HashMap;

struct Fees {
    cache: RefCell<HashMap<u64, u64>>,
    misses: Cell<u32>,
}

impl Fees {
    fn new() -> Self {
        Fees { cache: RefCell::new(HashMap::new()), misses: Cell::new(0) }
    }

    fn fee(&self, km: u64) -> u64 {
        self.misses.set(self.misses.get() + 1);
        200 + km * 35
    }
}

fn main() {
    let f = Fees::new();
    println!("{} {} {}", f.fee(4), f.fee(4), f.misses.get());
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn second_call_is_cached() {
        let f = Fees::new();
        assert_eq!((f.fee(2), f.fee(2)), (270, 270));
        assert_eq!(f.misses.get(), 1);
        assert_eq!(f.cache.borrow().get(&2), Some(&270));
    }

    #[test]
    fn each_new_distance_is_a_miss() {
        let f = Fees::new();
        f.fee(1);
        f.fee(3);
        f.fee(1);
        assert_eq!(f.misses.get(), 2);
    }
}
