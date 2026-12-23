#[derive(Debug, PartialEq)]
enum Command<'a> {
    Get(&'a str),
    Set { key: &'a str, value: &'a str, ttl: Option<u64> },
    Del(&'a str),
}

#[derive(Debug, PartialEq)]
enum ParseError {
    Empty,
    Unknown,
    Missing,
    BadNumber,
}

fn parse(line: &str) -> Result<Command<'_>, ParseError> {
    Err(ParseError::Unknown)
}

fn main() {
    println!("{:?}", parse("SET name Ada Lovelace"));
    println!("{:?}", parse("SETEX code 60 x7"));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn reads_and_deletes() {
        assert_eq!(parse("GET a"), Ok(Command::Get("a")));
        assert_eq!(parse("DEL a"), Ok(Command::Del("a")));
    }

    #[test]
    fn value_keeps_its_spaces() {
        let line = String::from("SET k two  spaces");
        let Ok(Command::Set { value, .. }) = parse(&line) else { panic!("not a SET") };
        assert_eq!(value, "two  spaces");
        assert!(line.as_bytes().as_ptr_range().contains(&value.as_ptr()));
    }

    #[test]
    fn seconds_are_a_number() {
        assert_eq!(parse("SETEX k 5 v"), Ok(Command::Set { key: "k", value: "v", ttl: Some(5) }));
        assert_eq!(parse("SETEX k soon v"), Err(ParseError::BadNumber));
    }

    #[test]
    fn reports_each_kind_of_error() {
        assert_eq!(parse(""), Err(ParseError::Empty));
        assert_eq!(parse("PING"), Err(ParseError::Unknown));
        assert_eq!(parse("GET"), Err(ParseError::Missing));
        assert_eq!(parse("SET k"), Err(ParseError::Missing));
        assert_eq!(parse("SET k "), Err(ParseError::Missing));
        assert_eq!(parse("GET a b"), Err(ParseError::Unknown));
    }
}
