use std::cell::RefCell;

fn repeat_last(log: &RefCell<Vec<String>>) {
    let entries = log.borrow();
    if let Some(last) = entries.last() {
        log.borrow_mut().push(last.clone());
    }
}

fn main() {
    let log = RefCell::new(vec![String::from("CL-4821@NORTH")]);
    repeat_last(&log);
    println!("{}", log.borrow().len());
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn appends_a_copy_of_the_last() {
        let log = RefCell::new(vec!["a".to_string(), "b".to_string()]);
        repeat_last(&log);
        assert_eq!(*log.borrow(), ["a", "b", "b"]);
    }

    #[test]
    fn an_empty_log_stays_empty() {
        let log = RefCell::new(Vec::new());
        repeat_last(&log);
        assert!(log.borrow().is_empty());
    }
}
