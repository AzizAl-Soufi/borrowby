#![allow(dead_code)]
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

impl std::fmt::Display for KvError {
    fn fmt(&self, f: &mut std::fmt::Formatter) -> std::fmt::Result {
        write!(f, "failed")
    }
}

fn main() {
    println!("{}", KvError::Empty);
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn every_error_has_its_message() {
        assert_eq!(KvError::Empty.to_string(), "empty line");
        assert_eq!(KvError::Unknown("PUT".into()).to_string(), "unknown command PUT");
        assert_eq!(KvError::WrongArgs.to_string(), "wrong arguments");
        assert_eq!(KvError::NotFound("CL-9".into()).to_string(), "no code CL-9");
    }
}
