#[derive(Debug, PartialEq)]
enum RateError {
    NoColon,
    BadCents,
}

fn rate(line: &str) -> Result<u32, RateError> {
    Ok(0)
}

fn main() {
    println!("{:?}", rate("EAST:450"));
    println!("{:?} {:?}", rate("EAST"), rate("EAST:x"));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn reads_the_cents() {
        assert_eq!(rate("EAST:450"), Ok(450));
    }

    #[test]
    fn needs_a_colon() {
        assert_eq!(rate("EAST 450"), Err(RateError::NoColon));
    }

    #[test]
    fn needs_a_number() {
        assert_eq!(rate("EAST:"), Err(RateError::BadCents));
        assert_eq!(rate("EAST:4.50"), Err(RateError::BadCents));
    }
}
