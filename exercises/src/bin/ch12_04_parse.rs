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

fn parse(line: &str) -> Result<Command, KvError> {
    Err(KvError::Empty)
}

fn main() {
    println!("{:?}", parse("SET CL-4821 sorted"));
}

#[cfg(test)]
mod tests {
    use super::*;

    fn s(x: &str) -> String {
        x.to_string()
    }

    #[test]
    fn parses_every_command() {
        assert_eq!(parse("SET Cl-1 Sorted"), Ok(Command::Set(s("Cl-1"), s("Sorted"))));
        assert_eq!(parse("  get   a "), Ok(Command::Get(s("a"))));
        assert_eq!(parse("Del a"), Ok(Command::Del(s("a"))));
        assert_eq!(parse("count"), Ok(Command::Count));
    }

    #[test]
    fn rejects_blank_lines() {
        assert_eq!(parse("   "), Err(KvError::Empty));
    }

    #[test]
    fn reports_unknown_names() {
        assert_eq!(parse("Put a 1"), Err(KvError::Unknown(s("Put"))));
        assert_eq!(parse("SETTINGS off"), Err(KvError::Unknown(s("SETTINGS"))));
    }

    #[test]
    fn counts_the_arguments() {
        assert_eq!(parse("SET a"), Err(KvError::WrongArgs));
        assert_eq!(parse("GET a b"), Err(KvError::WrongArgs));
        assert_eq!(parse("DEL"), Err(KvError::WrongArgs));
        assert_eq!(parse("COUNT x"), Err(KvError::WrongArgs));
    }
}
