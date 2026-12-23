fn chunk_size(digits: &str) -> Option<u64> {
    u64::from_str_radix(digits, 16).ok()
}

fn main() {
    for text in ["1A", "0", "+a"] {
        println!("{:?}", chunk_size(text));
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn reads_hex_in_either_case() {
        assert_eq!(chunk_size("1a"), Some(26));
        assert_eq!(chunk_size("1A"), Some(26));
        assert_eq!(chunk_size("10"), Some(16));
        assert_eq!(chunk_size("000"), Some(0));
    }

    #[test]
    fn refuses_signs_prefixes_and_spaces() {
        for text in ["+a", "-1", "0x1a", " 5", "5 ", "g", ""] {
            assert_eq!(chunk_size(text), None, "{text:?}");
        }
    }

    #[test]
    fn refuses_a_number_that_does_not_fit() {
        assert_eq!(chunk_size("ffffffffffffffff"), Some(u64::MAX));
        assert_eq!(chunk_size("10000000000000000"), None);
    }
}
