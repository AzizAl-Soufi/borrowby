use std::fmt;

#[derive(Debug, PartialEq)]
#[non_exhaustive]
enum ParseError {
    NoEquals(usize),
    EmptyKey(usize),
}

impl fmt::Display for ParseError {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        Ok(())
    }
}

impl std::error::Error for ParseError {}

#[derive(Debug)]
struct Settings {
    pairs: Vec<(String, String)>,
}

impl Settings {
    fn parse(text: &str) -> Result<Self, ParseError> {
        Ok(Settings { pairs: Vec::new() })
    }

    fn get(&self, key: &str) -> Option<&str> {
        None
    }
}

fn main() {
    let s = Settings::parse("port = 80\nurl=a?x=1").unwrap();
    println!("{:?} {:?}", s.get("port"), s.get("url"));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn reads_and_trims() {
        let s = Settings::parse(" a = 1 \n\nb=x=y\n").unwrap();
        assert_eq!(s.get("a"), Some("1"));
        assert_eq!(s.get("b"), Some("x=y"));
        assert_eq!(s.get("c"), None);
    }

    #[test]
    fn later_value_wins() {
        let s = Settings::parse("a=1\na=2").unwrap();
        assert_eq!(s.get("a"), Some("2"));
    }

    #[test]
    fn errors_name_the_line() {
        assert_eq!(Settings::parse("a=1\n\nbad").unwrap_err(), ParseError::NoEquals(3));
        assert_eq!(Settings::parse(" =5").unwrap_err(), ParseError::EmptyKey(1));
        assert_eq!(ParseError::NoEquals(3).to_string(), "line 3: missing =");
        assert_eq!(ParseError::EmptyKey(2).to_string(), "line 2: empty key");
    }
}
