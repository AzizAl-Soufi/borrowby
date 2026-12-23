#[derive(Debug, Clone, Copy, PartialEq)]
enum Version { Http10, Http11 }

#[derive(Debug, PartialEq)]
enum Framing { Empty, Exact(u64), Chunked }

fn framing(version: Version, lines: &[&str]) -> Result<Framing, u16> {
    todo!()
}

fn main() {
    let lines = ["Host: depot.crateline.example", "Content-Length: 13"];
    println!("{:?}", framing(Version::Http11, &lines));
    println!("{:?}", framing(Version::Http10, &lines));
}

#[cfg(test)]
mod tests {
    use super::*;

    const TE: &str = "Transfer-Encoding: chunked";

    fn new(lines: &[&str]) -> Result<Framing, u16> {
        framing(Version::Http11, lines)
    }

    #[test]
    fn finds_no_body() {
        assert_eq!(new(&[]), Ok(Framing::Empty));
        assert_eq!(new(&["Host: depot", "X-Content-Length: 5"]), Ok(Framing::Empty));
    }

    #[test]
    fn reads_equal_lengths() {
        assert_eq!(new(&["content-LENGTH: \t13 "]), Ok(Framing::Exact(13)));
        assert_eq!(new(&["Content-Length: 5, 5", "content-length:5"]), Ok(Framing::Exact(5)));
    }

    #[test]
    fn refuses_bad_lengths() {
        for value in ["", "+5", "5,", "5 5", "5,6", "99999999999999999999", "\u{a0}5"] {
            let line = format!("Content-Length: {value}");
            assert_eq!(new(&[&line]), Err(400), "{value:?}");
        }
        assert_eq!(new(&["Content-Length: 5", "Content-Length: 6"]), Err(400));
    }

    #[test]
    fn refuses_bad_lines() {
        for line in ["Content-Length : 5", " Content-Length: 5", "no colon", ": 5", "\tHost: a"] {
            assert_eq!(new(&["Host: depot", line]), Err(400), "{line:?}");
        }
    }

    #[test]
    fn accepts_chunked_alone() {
        assert_eq!(new(&[TE]), Ok(Framing::Chunked));
        assert_eq!(new(&["transfer-encoding: , CHUNKED ,"]), Ok(Framing::Chunked));
    }

    #[test]
    fn refuses_two_endings_and_old_versions() {
        assert_eq!(new(&["Content-Length: 5", TE]), Err(400));
        assert_eq!(new(&[TE, "Content-Length: 5"]), Err(400));
        assert_eq!(framing(Version::Http10, &[TE]), Err(400));
        assert_eq!(framing(Version::Http10, &["Content-Length: 5"]), Ok(Framing::Exact(5)));
    }

    #[test]
    fn checks_the_order_of_codings() {
        assert_eq!(new(&["Transfer-Encoding: xchunked"]), Err(400));
        assert_eq!(new(&[TE, "Transfer-Encoding: gzip"]), Err(400));
        assert_eq!(new(&["Transfer-Encoding:"]), Err(400));
        assert_eq!(new(&[TE, TE]), Err(400));
        assert_eq!(new(&["Transfer-Encoding: gzip", TE]), Err(501));
    }
}
