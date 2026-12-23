use std::collections::HashSet;

fn repeats(scans: &[&str]) -> Vec<String> {
    let mut seen = HashSet::new();
    let mut found = Vec::new();
    for &code in scans {
        seen.insert(code);
    }
    found
}

fn main() {
    println!("{:?}", repeats(&["CL-1", "CL-2", "CL-1", "CL-1", "CL-2"]));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn lists_each_repeat_once() {
        assert_eq!(repeats(&["a", "a", "a", "a"]), vec!["a"]);
    }

    #[test]
    fn follows_the_second_scan() {
        assert_eq!(repeats(&["a", "b", "b", "a"]), vec!["b", "a"]);
    }

    #[test]
    fn single_scans_are_left_out() {
        assert!(repeats(&["a", "b", "c"]).is_empty());
    }
}
