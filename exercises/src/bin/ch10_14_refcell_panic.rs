use std::cell::RefCell;

fn repeat_last(log: &RefCell<Vec<u32>>) {
    let entries = log.borrow();
    if let Some(&last) = entries.last() {
        log.borrow_mut().push(last);
    }
}

fn main() {
    let log = RefCell::new(vec![7]);
    repeat_last(&log);
    println!("{:?}", log.borrow());
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn repeats_the_last_entry() {
        let log = RefCell::new(vec![1, 7]);
        repeat_last(&log);
        assert_eq!(*log.borrow(), vec![1, 7, 7]);
    }

    #[test]
    fn an_empty_log_stays_empty() {
        let log = RefCell::new(Vec::new());
        repeat_last(&log);
        assert!(log.borrow().is_empty());
    }
}
