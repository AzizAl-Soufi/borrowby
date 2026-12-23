use std::fmt;
use std::num::ParseIntError;

#[derive(Debug, PartialEq)]
enum RefundError {
    Shape,
    NoName,
    Number(ParseIntError),
    TooMuch(u64),
}

impl fmt::Display for RefundError {
    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
        todo!()
    }
}

fn refund(line: &str) -> Result<(&str, u64), RefundError> {
    todo!()
}

fn main() {
    println!("{:?}", refund("ada;1500;2000"));
}

#[cfg(test)]
mod tests {
    use super::*;

    fn text(line: &str) -> String {
        match refund(line) {
            Ok((name, cents)) => format!("{name} {cents}"),
            Err(e) => e.to_string(),
        }
    }

    #[test]
    fn accepts_a_good_line() {
        assert_eq!(refund("ada;1500;2000"), Ok(("ada", 1500)));
    }

    #[test]
    fn allows_a_full_refund() {
        assert_eq!(refund("bo;20;20"), Ok(("bo", 20)));
    }

    #[test]
    fn needs_three_parts() {
        assert_eq!(text("ada;1500"), "need three parts");
        assert_eq!(text("ada;1;2;3"), "need three parts");
    }

    #[test]
    fn needs_a_name() {
        assert_eq!(text(";1;2"), "no customer");
    }

    #[test]
    fn reports_bad_amounts() {
        assert_eq!(text("ada;x;2"), "bad amount");
        assert_eq!(text("ada;1;"), "bad amount");
        assert!(matches!(refund("ada;x;2"), Err(RefundError::Number(_))));
    }

    #[test]
    fn says_how_much_is_too_much() {
        assert_eq!(refund("ada;30;20"), Err(RefundError::TooMuch(10)));
        assert_eq!(text("ada;30;20"), "over by 10 cents");
    }
}
