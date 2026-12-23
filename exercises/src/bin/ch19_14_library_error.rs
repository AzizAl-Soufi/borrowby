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

fn main() {
    println!("{}", ParseError::NoEquals(3));
    println!("{}", ParseError::EmptyKey(3));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn names_the_line() {
        assert_eq!(ParseError::NoEquals(3).to_string(), "line 3: missing =");
        assert_eq!(ParseError::EmptyKey(12).to_string(), "line 12: empty key");
    }

    #[test]
    fn works_as_a_boxed_error() {
        let e: Box<dyn std::error::Error> = ParseError::EmptyKey(1).into();
        assert_eq!(e.to_string(), "line 1: empty key");
    }
}
