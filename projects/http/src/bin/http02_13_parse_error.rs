use std::fmt;
use std::str::Utf8Error;

#[derive(Debug, PartialEq)]
enum Method { Get, Head, Post, Put, Delete }

#[derive(Debug, PartialEq)]
enum Version { Http10, Http11 }

#[derive(Debug, PartialEq)]
enum ParseError { BadRequest, NotImplemented, UriTooLong, VersionNotSupported }

impl ParseError {
    fn status(&self) -> u16 {
        todo!()
    }
}

impl fmt::Display for ParseError {
    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
        todo!()
    }
}

impl From<Utf8Error> for ParseError {
    fn from(_: Utf8Error) -> Self {
        todo!()
    }
}

const MAX_TARGET: usize = 8000;

fn split_request_line(line: &[u8]) -> Option<[&[u8]; 3]> {
    let mut parts = line.split(|&byte| byte == b' ');
    let method = parts.next()?;
    let target = parts.next()?;
    let version = parts.next()?;
    if parts.next().is_some() || method.is_empty() || target.is_empty() || version.is_empty() {
        return None;
    }
    Some([method, target, version])
}

fn is_token(bytes: &[u8]) -> bool {
    !bytes.is_empty()
        && bytes.iter().all(|&byte| {
            byte.is_ascii_alphanumeric()
                || matches!(byte, b'!' | b'#' | b'$' | b'%' | b'&' | b'\'' | b'*' | b'+')
                || matches!(byte, b'-' | b'.' | b'^' | b'_' | b'`' | b'|' | b'~')
        })
}

fn version(bytes: &[u8]) -> Result<Version, ParseError> {
    match bytes.strip_prefix(b"HTTP/") {
        Some([b'1', b'.', b'0']) => Ok(Version::Http10),
        Some([b'1', b'.', b'1'..=b'9']) => Ok(Version::Http11),
        Some([b'0'..=b'9', b'.', b'0'..=b'9']) => Err(ParseError::VersionNotSupported),
        _ => Err(ParseError::BadRequest),
    }
}

fn request_line(line: &[u8]) -> Result<(Method, &str, Version), ParseError> {
    todo!()
}

fn main() {
    match request_line(b"BREW /coffee HTTP/1.1") {
        Ok((method, path, version)) => println!("{method:?} {path} {version:?}"),
        Err(error) => println!("{error}"),
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn fails(line: &str) -> ParseError {
        request_line(line.as_bytes()).unwrap_err()
    }

    #[test]
    fn reads_a_good_line() {
        let parts = request_line(b"PUT /a HTTP/1.0");
        assert_eq!(parts, Ok((Method::Put, "/a", Version::Http10)));
        for name in ["GET", "HEAD", "POST", "DELETE"] {
            assert!(request_line(format!("{name} / HTTP/1.1").as_bytes()).is_ok());
        }
    }

    #[test]
    fn calls_a_malformed_line_bad() {
        for line in ["GET /a", "G(T /a HTTP/1.1", "GET a HTTP/1.1", "GET /\u{e9} HTTP/1.1", "GET /a HTTP/x"] {
            assert_eq!(fails(line), ParseError::BadRequest, "{line}");
        }
    }

    #[test]
    fn does_not_have_every_method() {
        assert_eq!(fails("BREW /a HTTP/1.1"), ParseError::NotImplemented);
        assert_eq!(fails("get /a HTTP/1.1"), ParseError::NotImplemented);
    }

    #[test]
    fn limits_the_target() {
        let longest = format!("GET /{} HTTP/1.1", "a".repeat(MAX_TARGET - 1));
        assert!(request_line(longest.as_bytes()).is_ok());
        let longer = format!("GET /{} HTTP/1.1", "a".repeat(MAX_TARGET));
        assert_eq!(fails(&longer), ParseError::UriTooLong);
    }

    #[test]
    fn converts_a_utf8_error() {
        let bytes = vec![0xff];
        let error = std::str::from_utf8(&bytes).unwrap_err();
        assert_eq!(ParseError::from(error), ParseError::BadRequest);
    }

    #[test]
    fn has_a_status_and_a_text_for_each_case() {
        use ParseError::*;
        let cases = [
            (BadRequest, 400, "400 Bad Request"),
            (NotImplemented, 501, "501 Not Implemented"),
            (UriTooLong, 414, "414 URI Too Long"),
            (VersionNotSupported, 505, "505 HTTP Version Not Supported"),
        ];
        for (error, status, text) in cases {
            assert_eq!(error.status(), status);
            assert_eq!(error.to_string(), text);
        }
    }
}
