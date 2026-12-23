use std::collections::BTreeMap;

fn wall(lockers: &BTreeMap<u32, String>, first: u32, last: u32) -> Vec<String> {
    let mut lines = Vec::new();
    for (number, code) in lockers {
        lines.push(format!("{number} {code}"));
    }
    lines
}

fn main() {
    let mut lockers = BTreeMap::new();
    lockers.insert(20, String::from("CL-3"));
    lockers.insert(4, String::from("CL-1"));
    lockers.insert(12, String::from("CL-2"));
    println!("{:?}", wall(&lockers, 4, 12));
}

#[cfg(test)]
mod tests {
    use super::*;

    fn filled() -> BTreeMap<u32, String> {
        let mut m = BTreeMap::new();
        for n in [30, 5, 18, 11] {
            m.insert(n, format!("CL-{n}"));
        }
        m
    }

    #[test]
    fn includes_both_ends() {
        assert_eq!(wall(&filled(), 5, 18), vec!["5 CL-5", "11 CL-11", "18 CL-18"]);
    }

    #[test]
    fn may_be_empty() {
        assert!(wall(&filled(), 19, 29).is_empty());
    }
}
