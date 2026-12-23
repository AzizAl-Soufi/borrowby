use std::num::ParseIntError;

fn sack_grams(count: &str, grams: &str) -> Result<u32, ParseIntError> {
    let count: u32 = count.parse().unwrap_or(0);
    let grams: u32 = grams.parse().unwrap_or(0);
    Ok(count * grams)
}

fn main() {
    println!("{:?}", sack_grams("3", "250"));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn multiplies() {
        assert_eq!(sack_grams("3", "250"), Ok(750));
    }

    #[test]
    fn bad_count_is_an_error() {
        assert!(sack_grams("three", "250").is_err());
    }

    #[test]
    fn bad_weight_is_an_error() {
        assert!(sack_grams("3", "").is_err());
    }
}
