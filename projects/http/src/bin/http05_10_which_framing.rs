#[derive(Debug, Clone, Copy, PartialEq, PartialOrd)]
enum Version {
    Http10,
    Http11,
}

#[derive(Debug, Clone, Copy, PartialEq)]
enum Framing {
    Length(u64),
    Chunked,
    UntilClose,
}

fn framing(version: Version, length: Option<u64>) -> Framing {
    match length {
        Some(length) => Framing::Length(length),
        None => Framing::Chunked,
    }
}

fn header(framing: Framing) -> (&'static str, String) {
    todo!()
}

fn main() {
    for (version, length) in [(Version::Http11, Some(13)), (Version::Http11, None), (Version::Http10, None)] {
        let chosen = framing(version, length);
        let (name, value) = header(chosen);
        println!("{chosen:?} {name}: {value}");
    }
    println!("{:?}", Framing::UntilClose);
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn a_known_length_works_for_both_versions() {
        for version in [Version::Http10, Version::Http11] {
            assert_eq!(framing(version, Some(13)), Framing::Length(13));
            assert_eq!(framing(version, Some(0)), Framing::Length(0));
        }
    }

    #[test]
    fn chunks_only_for_the_newer_version() {
        assert_eq!(framing(Version::Http11, None), Framing::Chunked);
        assert_eq!(framing(Version::Http10, None), Framing::UntilClose);
    }

    #[test]
    fn announces_the_framing() {
        assert_eq!(header(Framing::Length(13)), ("Content-Length", "13".to_string()));
        assert_eq!(header(Framing::Chunked), ("Transfer-Encoding", "chunked".to_string()));
        assert_eq!(header(Framing::UntilClose), ("Connection", "close".to_string()));
    }
}
