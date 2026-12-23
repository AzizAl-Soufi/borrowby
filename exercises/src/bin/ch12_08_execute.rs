#![allow(dead_code)]
use std::collections::HashMap;

#[derive(Debug, PartialEq)]
enum Command {
    Set(String, String),
    Get(String),
    Del(String),
    Count,
}

#[derive(Debug, PartialEq)]
enum KvError {
    Empty,
    Unknown(String),
    WrongArgs,
    NotFound(String),
}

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

fn execute(store: &mut Store, cmd: Command) -> Result<String, KvError> {
    Ok(String::new())
}

fn main() {
    let mut s = Store::default();
    let out = execute(&mut s, Command::Set("CL-4821".into(), "sorted".into()));
    println!("{out:?}");
}

#[cfg(test)]
mod tests {
    use super::*;

    fn set(s: &mut Store, k: &str, v: &str) -> Result<String, KvError> {
        execute(s, Command::Set(k.into(), v.into()))
    }

    #[test]
    fn set_then_get() {
        let mut s = Store::default();
        assert_eq!(set(&mut s, "a", "sorted"), Ok("OK".into()));
        assert_eq!(execute(&mut s, Command::Get("a".into())), Ok("sorted".into()));
    }

    #[test]
    fn missing_codes_are_errors() {
        let mut s = Store::default();
        let missing = Err(KvError::NotFound("x".into()));
        assert_eq!(execute(&mut s, Command::Get("x".into())), missing);
        assert_eq!(execute(&mut s, Command::Del("x".into())), missing);
    }

    #[test]
    fn delete_and_count() {
        let mut s = Store::default();
        set(&mut s, "a", "1").unwrap();
        set(&mut s, "b", "2").unwrap();
        assert_eq!(execute(&mut s, Command::Del("a".into())), Ok("OK".into()));
        assert_eq!(execute(&mut s, Command::Count), Ok("1".into()));
    }
}
