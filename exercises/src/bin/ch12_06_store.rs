#![allow(dead_code)]
use std::collections::HashMap;

#[derive(Default)]
struct Store {
    data: HashMap<String, String>,
}

impl Store {
    fn set(&mut self, key: String, value: String) {}

    fn get(&self, key: &str) -> Option<&str> {
        None
    }

    fn remove(&mut self, key: &str) -> bool {
        false
    }

    fn len(&self) -> usize {
        0
    }
}

fn main() {
    let mut s = Store::default();
    s.set("CL-4821".into(), "sorted".into());
    println!("{:?} {}", s.get("CL-4821"), s.len());
}

#[cfg(test)]
mod tests {
    use super::*;

    fn filled() -> Store {
        let mut s = Store::default();
        s.set("CL-1".into(), "received".into());
        s
    }

    #[test]
    fn reads_back() {
        assert_eq!(filled().get("CL-1"), Some("received"));
        assert_eq!(filled().get("CL-2"), None);
    }

    #[test]
    fn replaces_values() {
        let mut s = filled();
        s.set("CL-1".into(), "sorted".into());
        assert_eq!(s.get("CL-1"), Some("sorted"));
        assert_eq!(s.len(), 1);
    }

    #[test]
    fn removes_once() {
        let mut s = filled();
        assert!(s.remove("CL-1"));
        assert!(!s.remove("CL-1"));
        assert_eq!(s.len(), 0);
    }
}
