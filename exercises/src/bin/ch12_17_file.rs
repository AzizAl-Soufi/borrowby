#![allow(dead_code)]
use std::collections::HashMap;
use std::io;
use std::path::Path;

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

fn load(path: &Path) -> io::Result<Store> {
    Ok(Store::default())
}

fn main() {
    let store = load(Path::new("kv.txt"));
    println!("{}", store.is_ok());
}

#[cfg(test)]
mod tests {
    use super::*;

    fn temp(name: &str) -> std::path::PathBuf {
        let file = format!("kv-{}-{name}", std::process::id());
        std::env::temp_dir().join(file)
    }

    #[test]
    fn reads_each_line() {
        let path = temp("lines");
        std::fs::write(&path, "CL-1 sorted\njunk\nCL-2 received\n").unwrap();
        let loaded = load(&path);
        std::fs::remove_file(&path).unwrap();
        let store = loaded.unwrap();
        assert_eq!(store.get("CL-1"), Some("sorted"));
        assert_eq!(store.get("CL-2"), Some("received"));
        assert_eq!(store.len(), 2);
    }

    #[test]
    fn a_missing_file_is_an_empty_store() {
        let store = load(&temp("missing")).unwrap();
        assert_eq!(store.len(), 0);
    }

    #[test]
    fn other_errors_are_passed_on() {
        let path = temp("folder");
        std::fs::create_dir_all(&path).unwrap();
        let loaded = load(&path);
        std::fs::remove_dir(&path).unwrap();
        assert!(loaded.is_err());
    }
}
