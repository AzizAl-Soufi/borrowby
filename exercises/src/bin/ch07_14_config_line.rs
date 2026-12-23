#[derive(Debug, PartialEq)]
enum ParseError {
    NoEquals,
    EmptyKey,
    BadValue,
}

fn parse(line: &str) -> Result<(&str, u32), ParseError> {
    Ok(("", 0))
}

fn main() {
    println!("{:?}", parse("vans = 4"));
    println!("{:?} {:?} {:?}", parse("x"), parse("=1"), parse("a=b"));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn parses_a_good_line() {
        assert_eq!(parse("vans=4"), Ok(("vans", 4)));
    }

    #[test]
    fn trims_spaces() {
        assert_eq!(parse("  retries = 3 "), Ok(("retries", 3)));
    }

    #[test]
    fn needs_an_equals_sign() {
        assert_eq!(parse("vans"), Err(ParseError::NoEquals));
    }

    #[test]
    fn needs_a_key() {
        assert_eq!(parse(" =5"), Err(ParseError::EmptyKey));
        assert_eq!(parse("=x"), Err(ParseError::EmptyKey));
    }

    #[test]
    fn needs_a_number() {
        assert_eq!(parse("a="), Err(ParseError::BadValue));
        assert_eq!(parse("a=1=2"), Err(ParseError::BadValue));
    }
}
