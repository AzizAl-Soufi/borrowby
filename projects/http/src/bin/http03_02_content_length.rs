fn parse_length(value: &str) -> Option<u64> {
    value.parse().ok()
}

fn main() {
    for value in ["13", "+5", ""] {
        println!("{value:?} {:?}", parse_length(value));
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn accepts_digits() {
        assert_eq!(parse_length("0"), Some(0));
        assert_eq!(parse_length("13"), Some(13));
        assert_eq!(parse_length("007"), Some(7));
        assert_eq!(parse_length("18446744073709551615"), Some(u64::MAX));
    }

    #[test]
    fn refuses_signs() {
        assert_eq!(parse_length("+5"), None);
        assert_eq!(parse_length("-1"), None);
        assert_eq!(parse_length("+"), None);
    }

    #[test]
    fn refuses_other_characters() {
        for text in [" 5", "5 ", "0x10", "1_000", "5a", "13, 13"] {
            assert_eq!(parse_length(text), None, "{text:?}");
        }
    }

    #[test]
    fn refuses_nothing_and_too_much() {
        assert_eq!(parse_length(""), None);
        assert_eq!(parse_length("18446744073709551616"), None);
    }
}
