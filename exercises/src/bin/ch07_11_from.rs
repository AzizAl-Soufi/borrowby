use std::num::ParseIntError;

#[derive(Debug, PartialEq)]
enum BillError {
    BadNumber(ParseIntError),
    Zero,
}

fn cents(text: &str) -> Result<u64, BillError> {
    let n = text.parse::<u64>()?;
    if n == 0 {
        return Err(BillError::Zero);
    }
    Ok(n)
}

fn main() {
    println!("{:?}", cents("250"));
    println!("{:?}", cents("x"));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn reads_cents() {
        assert_eq!(cents("250"), Ok(250));
    }

    #[test]
    fn rejects_zero() {
        assert_eq!(cents("0"), Err(BillError::Zero));
    }

    #[test]
    fn keeps_the_parse_error() {
        let cause = "x".parse::<u64>().unwrap_err();
        assert_eq!(cents("x"), Err(BillError::BadNumber(cause)));
    }
}
