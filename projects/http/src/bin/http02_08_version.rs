#[derive(Debug, Clone, Copy, PartialEq, PartialOrd)]
enum Version {
    Http10,
    Http11,
}

fn parse_version(bytes: &[u8]) -> Result<Version, u16> {
    match bytes {
        b"HTTP/1.0" => Ok(Version::Http10),
        b"HTTP/1.1" => Ok(Version::Http11),
        _ => Err(400),
    }
}

fn main() {
    for text in ["HTTP/1.1", "HTTP/1.0", "HTTP/2.0", "http/1.1"] {
        println!("{:?}", parse_version(text.as_bytes()));
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn parse(text: &str) -> Result<Version, u16> {
        parse_version(text.as_bytes())
    }

    #[test]
    fn knows_both_versions() {
        assert_eq!(parse("HTTP/1.0"), Ok(Version::Http10));
        assert_eq!(parse("HTTP/1.1"), Ok(Version::Http11));
    }

    #[test]
    fn treats_a_higher_minor_as_the_highest_known() {
        assert_eq!(parse("HTTP/1.2"), Ok(Version::Http11));
        assert_eq!(parse("HTTP/1.9"), Ok(Version::Http11));
    }

    #[test]
    fn refuses_other_major_versions() {
        for text in ["HTTP/2.0", "HTTP/0.9", "HTTP/3.0"] {
            assert_eq!(parse(text), Err(505), "{text}");
        }
    }

    #[test]
    fn refuses_a_malformed_version() {
        for text in ["", "HTTP/1", "HTTP/1.10", "HTTP/x.1", "HTTP/1.x", "HTTP/2", "HTTPS/1.1"] {
            assert_eq!(parse(text), Err(400), "{text}");
        }
    }

    #[test]
    fn is_case_sensitive() {
        assert_eq!(parse("http/1.1"), Err(400));
    }
}
