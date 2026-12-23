#![allow(dead_code)]
use std::collections::HashMap;

#[derive(Default)]
struct Store {
    data: HashMap<String, String>,
}

impl Store {
    fn set(&mut self, key: String, value: String) {
        self.data.insert(key, value);
    }

    fn get(&self, key: &str) -> Option<&str> {
        self.data.get(key).map(String::as_str)
    }

    fn remove(&mut self, key: &str) -> bool {
        self.data.remove(key).is_some()
    }

    fn len(&self) -> usize {
        self.data.len()
    }
}

fn rescan(store: &mut Store, code: &str, status: &str) -> String {
    let old = store.get(code);
    store.set(code.to_string(), status.to_string());
    format!("{} then {status}", old.unwrap_or("nothing"))
}

fn main() {
    println!("{}", rescan(&mut Store::default(), "CL-4821", "sorted"));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn reports_the_earlier_status() {
        let mut s = Store::default();
        assert_eq!(rescan(&mut s, "CL-1", "received"), "nothing then received");
        assert_eq!(rescan(&mut s, "CL-1", "sorted"), "received then sorted");
        assert_eq!(s.get("CL-1"), Some("sorted"));
    }
}
