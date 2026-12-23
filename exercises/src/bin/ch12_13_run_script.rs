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

fn parse(line: &str) -> Result<Command, KvError> {
    let words: Vec<&str> = line.split_whitespace().collect();
    let Some((name, args)) = words.split_first() else {
        return Err(KvError::Empty);
    };
    match (name.to_uppercase().as_str(), args) {
        ("SET", [k, v]) => Ok(Command::Set(k.to_string(), v.to_string())),
        ("GET", [k]) => Ok(Command::Get(k.to_string())),
        ("DEL", [k]) => Ok(Command::Del(k.to_string())),
        ("COUNT", []) => Ok(Command::Count),
        ("SET" | "GET" | "DEL" | "COUNT", _) => Err(KvError::WrongArgs),
        _ => Err(KvError::Unknown(name.to_string())),
    }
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
    match cmd {
        Command::Set(k, v) => {
            store.set(k, v);
            Ok(String::from("OK"))
        }
        Command::Get(k) => match store.get(&k) {
            Some(v) => Ok(v.to_string()),
            None => Err(KvError::NotFound(k)),
        },
        Command::Del(k) => {
            if store.remove(&k) {
                Ok(String::from("OK"))
            } else {
                Err(KvError::NotFound(k))
            }
        }
        Command::Count => Ok(store.len().to_string()),
    }
}

impl std::fmt::Display for KvError {
    fn fmt(&self, f: &mut std::fmt::Formatter) -> std::fmt::Result {
        match self {
            KvError::Empty => write!(f, "empty line"),
            KvError::Unknown(c) => write!(f, "unknown command {c}"),
            KvError::WrongArgs => write!(f, "wrong arguments"),
            KvError::NotFound(k) => write!(f, "no code {k}"),
        }
    }
}

fn run(script: &str) -> String {
    String::new()
}

fn main() {
    let script = "SET CL-4821 sorted\nGET CL-4821\nGET CL-9\nCOUNT";
    println!("{}", run(script));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn runs_a_session() {
        let script = "SET a received\nSET b sorted\nDEL a\nCOUNT\nGET b";
        assert_eq!(run(script), "OK\nOK\nOK\n1\nsorted");
    }

    #[test]
    fn keeps_going_after_errors() {
        let script = "PUT a\nSET a\nGET a\nSET a loaded\nGET a";
        let want = "error: unknown command PUT\nerror: wrong arguments\nerror: no code a\nOK\nloaded";
        assert_eq!(run(script), want);
    }

    #[test]
    fn skips_blank_lines() {
        assert_eq!(run("\n  \nCOUNT\n\n"), "0");
        assert_eq!(run(""), "");
    }
}
