use std::collections::HashMap;
use std::hash::{Hash, Hasher};

#[derive(Debug)]
struct Code(String);

impl PartialEq for Code {
    fn eq(&self, other: &Self) -> bool {
        self.0.eq_ignore_ascii_case(&other.0)
    }
}

fn count(codes: &[&str]) -> HashMap<Code, u32> {
    let mut seen = HashMap::new();
    for code in codes {
        *seen.entry(Code(code.to_string())).or_insert(0) += 1;
    }
    seen
}

fn main() {
    println!("{}", count(&["CL-1", "cl-1", "CL-2"]).len());
}

#[cfg(test)]
mod tests {
    use super::*;

    fn hash_of(text: &str) -> u64 {
        let mut state = std::collections::hash_map::DefaultHasher::new();
        Code(text.to_string()).hash(&mut state);
        state.finish()
    }

    #[test]
    fn equal_codes_hash_equally() {
        assert_eq!(hash_of("CL-4821"), hash_of("cl-4821"));
        assert_eq!(hash_of("Loc-17"), hash_of("lOC-17"));
    }

    #[test]
    fn counts_each_code_once() {
        let seen = count(&["CL-1", "CL-2", "CL-1"]);
        assert_eq!(seen.len(), 2);
        assert_eq!(seen[&Code("CL-1".to_string())], 2);
    }

    #[test]
    fn different_codes_hash_apart() {
        assert_ne!(hash_of("CL-1"), hash_of("CL-2"));
    }
}
