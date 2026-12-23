use std::collections::BTreeMap;

macro_rules! sheet {
    ($($t:tt)*) => {{
        let map: BTreeMap<String, Vec<String>> = todo!();
        map
    }};
}

fn main() {
    println!("{:?}", sheet!("NORTH": ["CL-1"]));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn builds_one_group() {
        let m = sheet!("NORTH": ["CL-1", "CL-2"]);
        assert_eq!(m["NORTH"], ["CL-1", "CL-2"]);
        assert_eq!(m.len(), 1);
    }

    #[test]
    fn builds_several_groups() {
        let m = sheet!("N": ["a"]; "E": ["b"]);
        assert_eq!(m["N"], ["a"]);
        assert_eq!(m["E"], ["b"]);
    }

    #[test]
    fn keeps_an_empty_hub() {
        let m = sheet!("EAST": []);
        assert!(m["EAST"].is_empty());
    }

    #[test]
    fn merges_a_repeated_hub() {
        let m = sheet!("N": ["a"]; "N": ["b"]);
        assert_eq!(m["N"], ["a", "b"]);
    }

    #[test]
    fn allows_trailing_separators() {
        let m = sheet!("N": ["a", "b",]; "E": ["c"];);
        assert_eq!(m.len(), 2);
        assert_eq!(m["N"], ["a", "b"]);
    }

    #[test]
    fn allows_an_empty_call() {
        assert!(sheet!().is_empty());
    }

    #[test]
    fn evaluates_each_expression_once() {
        let mut calls = 0;
        let mut next = |text: &str| {
            calls += 1;
            text.to_string()
        };
        let m = sheet!(next("N"): [next("a"), next("b")]);
        assert_eq!(m["N"], ["a", "b"]);
        assert_eq!(calls, 3);
    }
}
