use std::collections::HashMap;

fn ranking(done: HashMap<String, u32>) -> Vec<String> {
    let list: Vec<(String, u32)> = done.into_iter().collect();
    list.into_iter().map(|(name, _)| name).collect()
}

fn main() {
    let mut done = HashMap::new();
    done.insert(String::from("Bo"), 4);
    done.insert(String::from("Ann"), 4);
    done.insert(String::from("Cy"), 9);
    println!("{:?}", ranking(done));
}

#[cfg(test)]
mod tests {
    use super::*;

    fn map(rows: &[(&str, u32)]) -> HashMap<String, u32> {
        rows.iter().map(|&(n, c)| (n.to_string(), c)).collect()
    }

    #[test]
    fn most_deliveries_first() {
        assert_eq!(ranking(map(&[("a", 1), ("b", 3), ("c", 2)])), vec!["b", "c", "a"]);
    }

    #[test]
    fn ties_are_alphabetical() {
        let rows = [("f", 1), ("e", 1), ("d", 1), ("c", 1), ("b", 1), ("a", 1)];
        assert_eq!(ranking(map(&rows)), vec!["a", "b", "c", "d", "e", "f"]);
    }

    #[test]
    fn nobody_yet() {
        assert!(ranking(map(&[])).is_empty());
    }
}
