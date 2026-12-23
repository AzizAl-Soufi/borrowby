struct Route {
    waiting: Vec<String>,
    done: u32,
}

impl Route {
    fn new() -> Self {
        todo!()
    }

    fn add(&mut self, stop: &str) -> bool {
        todo!()
    }

    fn deliver(&mut self, stop: &str) -> bool {
        todo!()
    }

    fn next(&self) -> &str {
        todo!()
    }

    fn report(self) -> String {
        todo!()
    }
}

fn main() {
    let mut route = Route::new();
    route.add("Elm");
    println!("{}", route.next());
    println!("{}", route.deliver("Elm"));
    println!("{}", route.report());
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn starts_empty() {
        let r = Route::new();
        assert_eq!(r.next(), "");
        assert_eq!(r.report(), "done 0, left 0");
    }

    #[test]
    fn keeps_the_order() {
        let mut r = Route::new();
        assert!(r.add("A"));
        assert!(r.add("B"));
        assert_eq!(r.next(), "A");
    }

    #[test]
    fn refuses_a_waiting_stop() {
        let mut r = Route::new();
        r.add("A");
        assert!(!r.add("A"));
        assert_eq!(r.report(), "done 0, left 1");
    }

    #[test]
    fn delivers_from_the_middle() {
        let mut r = Route::new();
        r.add("A");
        r.add("B");
        r.add("C");
        assert!(r.deliver("B"));
        assert_eq!(r.next(), "A");
        assert_eq!(r.report(), "done 1, left 2");
    }

    #[test]
    fn unknown_stop_changes_nothing() {
        let mut r = Route::new();
        r.add("A");
        assert!(!r.deliver("Z"));
        assert_eq!(r.report(), "done 0, left 1");
    }

    #[test]
    fn a_delivered_stop_may_return() {
        let mut r = Route::new();
        r.add("A");
        r.deliver("A");
        assert!(r.add("A"));
    }
}
