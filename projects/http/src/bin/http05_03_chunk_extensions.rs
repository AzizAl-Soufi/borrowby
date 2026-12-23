const MAX_EXTENSIONS: usize = 64;

#[derive(Debug, PartialEq)]
enum SizeError {
    BadSize,
    ExtensionsTooLong,
}

fn chunk_size(digits: &str) -> Option<u64> {
    if !digits.bytes().all(|byte| byte.is_ascii_hexdigit()) {
        return None;
    }
    u64::from_str_radix(digits, 16).ok()
}

fn size_of(line: &str, skipped: &mut usize) -> Result<u64, SizeError> {
    chunk_size(line).ok_or(SizeError::BadSize)
}

fn main() {
    let mut skipped = 0;
    for line in ["5;sig=9f2c", "1a"] {
        println!("{:?}", size_of(line, &mut skipped));
    }
    println!("skipped {skipped}, limit {MAX_EXTENSIONS}");
    println!("{:?}", SizeError::ExtensionsTooLong);
}

#[cfg(test)]
mod tests {
    use super::*;

    fn one(line: &str) -> Result<u64, SizeError> {
        size_of(line, &mut 0)
    }

    #[test]
    fn ignores_extensions() {
        assert_eq!(one("5"), Ok(5));
        assert_eq!(one("5;sig=9f2c"), Ok(5));
        assert_eq!(one("1A;a;b=\"x;y\""), Ok(26));
        assert_eq!(one("5 \t;sig=9f2c"), Ok(5));
    }

    #[test]
    fn still_checks_the_size() {
        for line in [";sig=1", "+5;sig=1", "5 x", "5 ", " 5;a"] {
            assert_eq!(one(line), Err(SizeError::BadSize), "{line:?}");
        }
    }

    #[test]
    fn counts_every_skipped_byte() {
        let mut skipped = 0;
        size_of("5 ;ab", &mut skipped).unwrap();
        size_of("5", &mut skipped).unwrap();
        size_of("5;c", &mut skipped).unwrap();
        assert_eq!(skipped, 6);
    }

    #[test]
    fn limits_the_total_of_all_lines() {
        let line = format!("1;{}", "x".repeat(31));
        let mut skipped = 0;
        assert_eq!(size_of(&line, &mut skipped), Ok(1));
        assert_eq!(size_of(&line, &mut skipped), Ok(1));
        assert_eq!(size_of("1;", &mut skipped), Err(SizeError::ExtensionsTooLong));
    }
}
