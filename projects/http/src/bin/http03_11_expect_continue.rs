use std::io::{self, BufRead, Read, Write};

#[derive(Clone, Copy, PartialEq)]
enum Version {
    Http10,
    Http11,
}

fn receive_body(
    input: &mut impl BufRead,
    output: &mut impl Write,
    version: Version,
    expect: Option<&str>,
    length: u64,
    limit: u64,
) -> io::Result<Option<Vec<u8>>> {
    if length > limit {
        output.write_all(b"HTTP/1.1 413 Content Too Large\r\nConnection: close\r\nContent-Length: 0\r\n\r\n")?;
        return Ok(None);
    }
    let mut body = Vec::new();
    input.take(length).read_to_end(&mut body)?;
    if (body.len() as u64) < length {
        return Err(io::ErrorKind::UnexpectedEof.into());
    }
    Ok(Some(body))
}

fn main() -> io::Result<()> {
    for version in [Version::Http11, Version::Http10] {
        let mut input: &[u8] = b"CL-4821@NORTH";
        let mut output = Vec::new();
        receive_body(&mut input, &mut output, version, Some("100-continue"), 13, 1024)?;
        println!("{:?}", String::from_utf8_lossy(&output));
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    use std::cell::RefCell;
    use std::io::BufReader;
    use std::rc::Rc;

    type Sent = Rc<RefCell<Vec<u8>>>;

    // Bytes reach the client only when they are flushed.
    struct Line {
        pending: Vec<u8>,
        sent: Sent,
    }

    impl Write for Line {
        fn write(&mut self, buf: &[u8]) -> io::Result<usize> {
            self.pending.extend_from_slice(buf);
            Ok(buf.len())
        }

        fn flush(&mut self) -> io::Result<()> {
            self.sent.borrow_mut().append(&mut self.pending);
            Ok(())
        }
    }

    // A client that sends its body only after it has heard from the server.
    struct Client {
        sent: Sent,
        body: &'static [u8],
    }

    impl Read for Client {
        fn read(&mut self, buf: &mut [u8]) -> io::Result<usize> {
            if self.sent.borrow().is_empty() {
                return Err(io::ErrorKind::TimedOut.into());
            }
            self.body.read(buf)
        }
    }

    fn run(version: Version, expect: Option<&str>, length: u64) -> (Option<Vec<u8>>, String) {
        let mut input: &[u8] = b"CL-4821@NORTH";
        let mut output = Line { pending: Vec::new(), sent: Sent::default() };
        let body = receive_body(&mut input, &mut output, version, expect, length, 100).unwrap();
        output.flush().unwrap();
        let text = String::from_utf8(output.sent.borrow().clone()).unwrap();
        (body, text)
    }

    #[test]
    fn invites_a_waiting_client() {
        let sent = Sent::default();
        let mut input = BufReader::new(Client { sent: sent.clone(), body: b"CL-4821@NORTH" });
        let mut output = Line { pending: Vec::new(), sent: sent.clone() };
        let body = receive_body(&mut input, &mut output, Version::Http11, Some("100-Continue"), 13, 100);
        assert_eq!(body.unwrap().unwrap(), b"CL-4821@NORTH");
        assert_eq!(*sent.borrow(), b"HTTP/1.1 100 Continue\r\n\r\n");
    }

    #[test]
    fn says_nothing_without_the_header() {
        let (body, text) = run(Version::Http11, None, 13);
        assert_eq!(body.unwrap(), b"CL-4821@NORTH");
        assert_eq!(text, "");
    }

    #[test]
    fn ignores_the_header_from_http_1_0() {
        assert_eq!(run(Version::Http10, Some("100-continue"), 13).1, "");
    }

    #[test]
    fn has_nothing_to_invite_without_a_body() {
        assert_eq!(run(Version::Http11, Some("100-continue"), 0).1, "");
    }

    #[test]
    fn refuses_a_large_body_without_inviting_it() {
        let (body, text) = run(Version::Http11, Some("100-continue"), 101);
        assert!(body.is_none());
        assert!(text.starts_with("HTTP/1.1 413 "), "{text:?}");
        assert!(!text.contains("100 Continue"));
    }
}
