use std::{cell::RefCell, rc::Rc};

fn scan_both(tally: &Rc<RefCell<u32>>) -> usize {
    let mut second = *tally.borrow();
    second += 2;
    Rc::strong_count(tally)
}

fn main() {
    let tally = Rc::new(RefCell::new(0));
    println!("{} {}", scan_both(&tally), tally.borrow());
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn both_scanners_count() {
        let tally = Rc::new(RefCell::new(5));
        assert_eq!(scan_both(&tally), 2);
        assert_eq!(*tally.borrow(), 7);
    }

    #[test]
    fn the_second_owner_is_dropped_afterwards() {
        let tally = Rc::new(RefCell::new(0));
        scan_both(&tally);
        assert_eq!(Rc::strong_count(&tally), 1);
    }
}
