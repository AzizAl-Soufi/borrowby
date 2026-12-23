use std::collections::HashMap;

fn top(lines: &[&str], n: usize) -> Result<Vec<(String, u64)>, usize> {
    todo!()
}

fn main() {
    println!("{:?}", top(&["bo:5", "ada:250", "bo:300"], 2));
}

#[cfg(test)]
mod tests {
    use super::*;

    fn pair(w: &str, c: u64) -> (String, u64) {
        (w.to_string(), c)
    }

    #[test]
    fn adds_up_each_customer() {
        let got = top(&["bo:5", "ada:250", "bo:300"], 2);
        assert_eq!(got, Ok(vec![pair("bo", 305), pair("ada", 250)]));
    }

    #[test]
    fn cuts_to_n() {
        assert_eq!(top(&["a:1", "b:2", "c:3"], 1), Ok(vec![pair("c", 3)]));
    }

    #[test]
    fn ties_are_alphabetical() {
        let got = top(&["f:1", "e:1", "d:1", "c:1", "b:1", "a:1"], 3);
        assert_eq!(got, Ok(vec![pair("a", 1), pair("b", 1), pair("c", 1)]));
    }

    #[test]
    fn a_missing_colon_names_the_line() {
        assert_eq!(top(&["bo:5", "ada"], 2), Err(2));
    }

    #[test]
    fn a_bad_number_names_the_first_bad_line() {
        assert_eq!(top(&["bo:x", "ada"], 2), Err(1));
        assert_eq!(top(&["bo:1", "bo:2", "bo:-3"], 0), Err(3));
    }

    #[test]
    fn no_lines() {
        assert_eq!(top(&[], 3), Ok(vec![]));
    }
}
