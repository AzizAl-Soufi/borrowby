use std::rc::{Rc, Weak};

struct Courier {
    name: String,
}

fn who(link: &Weak<Courier>) -> String {
    link.name.clone()
}

fn main() {
    let courier = Rc::new(Courier { name: "Noor".into() });
    println!("{}", who(&Rc::downgrade(&courier)));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn names_then_notices_absence() {
        let courier = Rc::new(Courier { name: "Ada".into() });
        let link = Rc::downgrade(&courier);
        assert_eq!(who(&link), "Ada");
        assert_eq!(Rc::strong_count(&courier), 1);
        drop(courier);
        assert_eq!(who(&link), "off shift");
    }
}
