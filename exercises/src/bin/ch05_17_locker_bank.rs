struct LockerBank {
    slots: Vec<Option<String>>,
}

impl LockerBank {
    fn new(size: u32) -> Self {
        todo!()
    }

    fn store(&mut self, code: &str) -> u32 {
        todo!()
    }

    fn collect(&mut self, code: &str) -> bool {
        todo!()
    }

    fn free(&self) -> usize {
        todo!()
    }
}

fn main() {
    let mut bank = LockerBank::new(3);
    let number = bank.store("CL-1");
    println!("{number} {} {}", bank.collect("CL-1"), bank.free());
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn starts_empty() {
        assert_eq!(LockerBank::new(4).free(), 4);
    }

    #[test]
    fn stores_in_order() {
        let mut b = LockerBank::new(3);
        assert_eq!(b.store("a"), 1);
        assert_eq!(b.store("b"), 2);
        assert_eq!(b.free(), 1);
    }

    #[test]
    fn says_when_full() {
        let mut b = LockerBank::new(1);
        b.store("a");
        assert_eq!(b.store("b"), 0);
    }

    #[test]
    fn refuses_a_duplicate() {
        let mut b = LockerBank::new(3);
        b.store("a");
        assert_eq!(b.store("a"), 0);
        assert_eq!(b.free(), 2);
    }

    #[test]
    fn reuses_the_lowest_free_locker() {
        let mut b = LockerBank::new(3);
        b.store("a");
        b.store("b");
        assert!(b.collect("a"));
        assert_eq!(b.store("c"), 1);
    }

    #[test]
    fn duplicate_behind_a_free_locker() {
        let mut b = LockerBank::new(3);
        b.store("a");
        b.store("b");
        b.collect("a");
        assert_eq!(b.store("b"), 0);
    }

    #[test]
    fn cannot_collect_twice() {
        let mut b = LockerBank::new(2);
        b.store("a");
        assert!(b.collect("a"));
        assert!(!b.collect("a"));
    }
}
