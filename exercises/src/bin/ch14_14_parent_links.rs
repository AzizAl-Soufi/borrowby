use std::cell::RefCell;
use std::rc::{Rc, Weak};

struct Hub {
    bays: RefCell<Vec<Rc<Bay>>>,
}

struct Bay {
    hub: RefCell<Weak<Hub>>,
}

fn attach(hub: &Rc<Hub>, bay: Rc<Bay>) {
    hub.bays.borrow_mut().push(bay);
}

fn main() {
    let hub = Rc::new(Hub { bays: RefCell::new(Vec::new()) });
    attach(&hub, Rc::new(Bay { hub: RefCell::new(Weak::new()) }));
    println!("{}", Rc::weak_count(&hub));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn links_both_ways_without_a_cycle() {
        let hub = Rc::new(Hub { bays: RefCell::new(Vec::new()) });
        let bay = Rc::new(Bay { hub: RefCell::new(Weak::new()) });
        attach(&hub, bay.clone());
        assert_eq!(hub.bays.borrow().len(), 1);
        assert_eq!(Rc::strong_count(&hub), 1);
        assert!(Rc::ptr_eq(&bay.hub.borrow().upgrade().unwrap(), &hub));
        drop(hub);
        assert!(bay.hub.borrow().upgrade().is_none());
        assert_eq!(Rc::strong_count(&bay), 1);
    }
}
