use std::collections::HashMap;

fn take_over(lockers: &mut HashMap<String, u32>, old: &str, new: &str) -> Option<u32> {
    let number = lockers.get(old)?;
    lockers.insert(new.to_string(), *number);
    Some(*number)
}

fn main() {
    let mut lockers = HashMap::new();
    lockers.insert(String::from("CL-1"), 12);
    println!("{:?}", take_over(&mut lockers, "CL-1", "CL-2"));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn shares_the_number() {
        let mut m = HashMap::new();
        m.insert(String::from("a"), 12);
        assert_eq!(take_over(&mut m, "a", "b"), Some(12));
        assert_eq!(m.get("b"), Some(&12));
        assert_eq!(m.get("a"), Some(&12));
    }

    #[test]
    fn unknown_code_changes_nothing() {
        let mut m = HashMap::new();
        assert_eq!(take_over(&mut m, "a", "b"), None);
        assert!(m.is_empty());
    }
}
