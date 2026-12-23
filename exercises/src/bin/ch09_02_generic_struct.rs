struct Slot {
    item: Option<u32>,
}

impl Slot {
    fn put(&mut self, item: u32) -> Option<u32> {
        None
    }
}

fn main() {
    let mut slot = Slot { item: None };
    println!("{:?} {:?}", slot.put(1), slot.put(2));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn returns_the_old_number() {
        let mut s = Slot { item: None };
        assert_eq!(s.put(1), None);
        assert_eq!(s.put(2), Some(1));
        assert_eq!(s.item, Some(2));
    }

    #[test]
    fn holds_text_too() {
        let mut s = Slot { item: Some(String::from("CL-1")) };
        assert_eq!(s.put(String::from("CL-2")), Some(String::from("CL-1")));
    }
}
