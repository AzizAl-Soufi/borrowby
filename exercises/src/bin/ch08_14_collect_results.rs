use std::num::ParseIntError;

fn weights(text: &str) -> Result<Vec<u32>, ParseIntError> {
    let mut all = Vec::new();
    for piece in text.split(',') {
        all.push(piece.parse().unwrap_or(0));
    }
    Ok(all)
}

fn main() {
    println!("{:?}", weights("120, 80,45"));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn parses_with_spaces() {
        assert_eq!(weights("120, 80,45"), Ok(vec![120, 80, 45]));
    }

    #[test]
    fn one_bad_item_fails_all() {
        assert!(weights("120, two, 3").is_err());
    }

    #[test]
    fn a_trailing_comma_is_bad() {
        assert!(weights("120,").is_err());
    }
}
