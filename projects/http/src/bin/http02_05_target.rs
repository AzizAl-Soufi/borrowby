#[derive(Debug, PartialEq)]
struct Target {
    path: String,
    query: Option<String>,
}

impl Target {
    fn parse(bytes: &[u8]) -> Option<Target> {
        let text = std::str::from_utf8(bytes).ok()?;
        let mut parts = text.split('?');
        let path = parts.next()?.to_string();
        let query = parts.next().filter(|q| !q.is_empty()).map(str::to_string);
        Some(Target { path, query })
    }
}

fn main() {
    println!("{:?}", Target::parse(b"/parcels/CL-4821?full=1"));
}

#[cfg(test)]
mod tests {
    use super::*;

    fn target(path: &str, query: Option<&str>) -> Option<Target> {
        Some(Target { path: path.to_string(), query: query.map(str::to_string) })
    }

    #[test]
    fn takes_a_path_alone() {
        assert_eq!(Target::parse(b"/scans"), target("/scans", None));
        assert_eq!(Target::parse(b"/"), target("/", None));
    }

    #[test]
    fn splits_at_the_first_question_mark() {
        assert_eq!(Target::parse(b"/search?q=why?"), target("/search", Some("q=why?")));
    }

    #[test]
    fn keeps_an_empty_query() {
        assert_eq!(Target::parse(b"/search?"), target("/search", Some("")));
    }

    #[test]
    fn leaves_the_encoding_alone() {
        assert_eq!(Target::parse(b"/a%2Fb"), target("/a%2Fb", None));
    }

    #[test]
    fn needs_a_leading_slash() {
        for bytes in [&b""[..], b"scans", b"*", b"?full=1"] {
            assert_eq!(Target::parse(bytes), None, "{bytes:?}");
        }
    }

    #[test]
    fn refuses_bytes_that_cannot_be_there() {
        for bytes in [&b"/a#top"[..], b"/a b", b"/a\tb", b"/caf\xc3\xa9"] {
            assert_eq!(Target::parse(bytes), None, "{bytes:?}");
        }
    }
}
