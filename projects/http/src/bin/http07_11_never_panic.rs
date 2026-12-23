fn number(text: &str) -> Option<u64> {
    text.bytes().all(|byte| byte.is_ascii_digit()).then(|| text.parse().ok())?
}

fn range_length(value: &str) -> Option<u64> {
    let spec = &value[6..];
    let (first, last) = spec.split_once('-')?;
    let first = number(first)?;
    let last = number(last)?;
    Some(last - first + 1)
}

fn main() {
    println!("{:?}", range_length("bytes=0-99"));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn counts_the_bytes() {
        assert_eq!(range_length("bytes=0-99"), Some(100));
        assert_eq!(range_length("Bytes=5-5"), Some(1));
    }

    #[test]
    fn survives_short_and_foreign_values() {
        for value in ["", "byte", "bytes", "ööööö", "pages=0-5", "bytes=7", "bytes=-"] {
            assert_eq!(range_length(value), None, "{value:?}");
        }
    }

    #[test]
    fn refuses_an_end_before_the_start() {
        assert_eq!(range_length("bytes=10-9"), None);
        assert_eq!(range_length("bytes=10-2"), None);
    }

    #[test]
    fn survives_the_largest_numbers() {
        assert_eq!(range_length("bytes=0-18446744073709551615"), None);
        assert_eq!(range_length("bytes=1-18446744073709551615"), Some(u64::MAX));
    }
}
