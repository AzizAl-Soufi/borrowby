#[derive(Debug, PartialEq)]
enum Method { Get, Head, Post, Put, Delete, Other(String) }
#[derive(Debug, PartialEq)]
struct Target { path: String, query: Option<String> }
#[derive(Debug, PartialEq)]
enum Version { Http10, Http11 }
#[derive(Debug, PartialEq)]
struct Headers { lines: Vec<(String, String)> }
#[derive(Debug, PartialEq)]
struct Request { method: Method, target: Target, version: Version, headers: Headers }
#[derive(Debug, PartialEq)]
enum ParseError { BadRequest, NotImplemented, UriTooLong, VersionNotSupported }

impl ParseError {
    fn status(&self) -> u16 {
        match self {
            ParseError::BadRequest => 400,
            ParseError::NotImplemented => 501,
            ParseError::UriTooLong => 414,
            ParseError::VersionNotSupported => 505,
        }
    }
}

impl Headers {
    fn add(&mut self, name: &str, value: &str) {
        self.lines.push((name.to_string(), value.to_string()));
    }

    fn all<'a>(&'a self, name: &'a str) -> impl Iterator<Item = &'a str> {
        let same = move |line: &&(String, String)| line.0.eq_ignore_ascii_case(name);
        self.lines.iter().filter(same).map(|line| line.1.as_str())
    }
}

fn is_token(bytes: &[u8]) -> bool {
    !bytes.is_empty()
        && bytes.iter().all(|&byte| {
            byte.is_ascii_alphanumeric()
                || matches!(byte, b'!' | b'#' | b'$' | b'%' | b'&' | b'\'' | b'*' | b'+')
                || matches!(byte, b'-' | b'.' | b'^' | b'_' | b'`' | b'|' | b'~')
        })
}

impl Request {
    fn parse(lines: &[Vec<u8>]) -> Result<Request, ParseError> {
        todo!()
    }
}

fn main() {
    let lines = [b"GET /scans HTTP/1.1".to_vec(), b"Host: depot.crateline.example".to_vec()];
    match Request::parse(&lines) {
        Ok(request) => {
            println!("{:?} {}", request.method, request.target.path);
            println!("{:?}", request.headers.all("host").next());
        }
        Err(error) => println!("{}", error.status()),
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn parse(lines: &[&str]) -> Result<Request, ParseError> {
        let lines: Vec<Vec<u8>> = lines.iter().map(|line| line.as_bytes().to_vec()).collect();
        Request::parse(&lines)
    }

    fn status(lines: &[&str]) -> u16 {
        parse(lines).unwrap_err().status()
    }

    #[test]
    fn builds_a_whole_request() {
        let lines = ["POST /scans?dry=1?x HTTP/1.1", "Host: depot", "X-Note: \t a: b \t", "x-note:c"];
        let request = parse(&lines).unwrap();
        assert_eq!(request.method, Method::Post);
        assert_eq!(request.target, Target { path: "/scans".into(), query: Some("dry=1?x".into()) });
        assert_eq!(request.version, Version::Http11);
        let notes: Vec<&str> = request.headers.all("X-NOTE").collect();
        assert_eq!(notes, ["a: b", "c"]);
    }

    #[test]
    fn knows_its_methods() {
        let methods = [
            ("GET", Method::Get),
            ("HEAD", Method::Head),
            ("PUT", Method::Put),
            ("DELETE", Method::Delete),
            ("PATCH", Method::Other("PATCH".into())),
            ("get", Method::Other("get".into())),
        ];
        for (name, method) in methods {
            let line = format!("{name} / HTTP/1.0");
            assert_eq!(parse(&[&line]).unwrap().method, method);
        }
        assert_eq!(status(&["OPTIONS / HTTP/1.0"]), 501);
    }

    #[test]
    fn refuses_a_malformed_request_line() {
        assert_eq!(status(&[]), 400);
        for line in ["", "GET /", "GET  / HTTP/1.0", "G:T / HTTP/1.0", "GET x HTTP/1.0", "GET /#a HTTP/1.0", "GET /\t HTTP/1.0"] {
            assert_eq!(status(&[line]), 400, "{line:?}");
        }
    }

    #[test]
    fn limits_the_target() {
        let longest = format!("GET /{} HTTP/1.0", "a".repeat(7999));
        assert!(parse(&[&longest]).is_ok());
        let longer = format!("GET /{} HTTP/1.0", "a".repeat(8000));
        assert_eq!(status(&[&longer]), 414);
    }

    #[test]
    fn checks_the_version() {
        assert_eq!(parse(&["GET / HTTP/1.5", "Host: a"]).unwrap().version, Version::Http11);
        assert_eq!(status(&["GET / HTTP/2.0"]), 505);
        assert_eq!(status(&["GET / http/1.1"]), 400);
        assert_eq!(status(&["GET / HTTP/1.11"]), 400);
    }

    #[test]
    fn refuses_bad_header_lines() {
        for line in ["Host : a", " X: a", "no colon", ": a"] {
            assert_eq!(status(&["GET / HTTP/1.0", line]), 400, "{line:?}");
        }
        let lines = [b"GET / HTTP/1.0".to_vec(), b"X: \xff".to_vec()];
        assert_eq!(Request::parse(&lines), Err(ParseError::BadRequest));
    }

    #[test]
    fn counts_the_hosts() {
        assert_eq!(status(&["GET / HTTP/1.1"]), 400);
        assert_eq!(status(&["GET / HTTP/1.0", "Host: a", "host: a"]), 400);
        assert!(parse(&["GET / HTTP/1.0"]).is_ok());
    }
}
