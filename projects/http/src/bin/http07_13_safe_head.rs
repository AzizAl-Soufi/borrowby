use std::io::{self, BufRead, Read};

struct Limits { line: usize, count: usize, total: usize }

#[derive(Debug, PartialEq)]
enum HeadError { LongRequestLine, TooLarge, BareCr, Folded, NoRequestLine, CutOff, Io(io::ErrorKind) }

impl HeadError {
    fn status(&self) -> u16 {
        todo!()
    }
}

type Head = (Vec<u8>, Vec<Vec<u8>>);

fn read_head(input: &mut impl BufRead, limits: &Limits) -> Result<Option<Head>, HeadError> {
    todo!()
}

fn main() {
    let mut input: &[u8] = b"GET /scans HTTP/1.1\r\nHost: depot.crateline.example\r\n\r\n";
    let limits = Limits { line: 8192, count: 50, total: 16384 };
    match read_head(&mut input, &limits) {
        Ok(Some((first, fields))) => println!("{} bytes, {} fields", first.len(), fields.len()),
        Ok(None) => println!("closed"),
        Err(error) => println!("{}", error.status()),
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    use std::io::BufReader;

    // Repeats its bytes for ever, but fails the test after 100,000 of them.
    struct Flood { start: &'static [u8], line: &'static [u8], sent: usize }

    impl Read for Flood {
        fn read(&mut self, buf: &mut [u8]) -> io::Result<usize> {
            assert!(self.sent < 100_000, "the server never stops reading");
            for byte in buf.iter_mut() {
                *byte = match self.sent.checked_sub(self.start.len()) {
                    Some(at) => self.line[at % self.line.len()],
                    None => self.start[self.sent],
                };
                self.sent += 1;
            }
            Ok(buf.len())
        }
    }

    const SMALL: Limits = Limits { line: 16, count: 2, total: 24 };

    fn head(text: &str) -> Result<Option<Head>, HeadError> {
        read_head(&mut text.as_bytes(), &SMALL)
    }

    fn flood(start: &'static [u8], line: &'static [u8]) -> Result<Option<Head>, HeadError> {
        let limits = Limits { line: 64, count: 20, total: 512 };
        read_head(&mut BufReader::new(Flood { start, line, sent: 0 }), &limits)
    }

    #[test]
    fn reads_a_head_and_leaves_the_rest() {
        let mut input: &[u8] = b"\r\nPOST /scans\r\na: 1\nb: 2\r\n\r\nbody";
        let (first, fields) = read_head(&mut input, &SMALL).unwrap().unwrap();
        assert_eq!(first, b"POST /scans");
        assert_eq!(fields, [b"a: 1".to_vec(), b"b: 2".to_vec()]);
        assert_eq!(input, b"body");
    }

    #[test]
    fn tells_the_ends_of_input_apart() {
        assert_eq!(head(""), Ok(None));
        assert_eq!(head("\r\n"), Ok(None));
        for text in ["G", "GET /\r\n", "GET /\r\na: 1\r\n", "GET /\r\na: 1"] {
            assert_eq!(head(text), Err(HeadError::CutOff), "{text:?}");
        }
    }

    #[test]
    fn limits_the_request_line() {
        assert!(head("GET /234567890\r\n\r\n").is_ok());
        assert_eq!(head("GET /2345678901\r\n\r\n"), Err(HeadError::LongRequestLine));
        assert_eq!(flood(b"", b"A"), Err(HeadError::LongRequestLine));
    }

    #[test]
    fn limits_each_field_line() {
        assert!(head("GET /\r\na: 34567890123\r\n\r\n").is_ok());
        assert_eq!(head("GET /\r\na: 345678901234\r\n\r\n"), Err(HeadError::TooLarge));
    }

    #[test]
    fn limits_count_and_total() {
        assert_eq!(head("GET /\r\na:1\r\nb:2\r\nc:3\r\n\r\n"), Err(HeadError::TooLarge));
        assert!(head("GET /\r\na: 345678\r\nb: 345678\r\n\r\n").is_ok());
        assert_eq!(head("GET /\r\na: 345678\r\nb: 3456789\r\n\r\n"), Err(HeadError::TooLarge));
        assert_eq!(flood(b"GET /\r\n", b"a: 1\r\n"), Err(HeadError::TooLarge));
        assert_eq!(flood(b"GET /\r\n", b"A"), Err(HeadError::TooLarge));
    }

    #[test]
    fn refuses_bare_cr_and_folds() {
        assert_eq!(head("GET\r/\r\n\r\n"), Err(HeadError::BareCr));
        assert_eq!(head("GET /\r\na:\r1\r\n\r\n"), Err(HeadError::BareCr));
        assert_eq!(head("GET /\r\n a: 1\r\n\r\n"), Err(HeadError::Folded));
        assert_eq!(head("GET /\r\na: 1\r\n\tmore\r\n\r\n"), Err(HeadError::Folded));
    }

    #[test]
    fn skips_only_one_empty_line() {
        assert_eq!(head("\r\n\r\nGET /\r\n\r\n"), Err(HeadError::NoRequestLine));
    }

    #[test]
    fn gives_each_error_its_status() {
        use HeadError::*;
        assert_eq!(LongRequestLine.status(), 414);
        assert_eq!(TooLarge.status(), 431);
        for error in [BareCr, Folded, NoRequestLine, CutOff, Io(io::ErrorKind::TimedOut)] {
            assert_eq!(error.status(), 400);
        }
    }

    #[test]
    fn reports_a_read_error() {
        struct Reset;
        impl Read for Reset {
            fn read(&mut self, _buf: &mut [u8]) -> io::Result<usize> {
                Err(io::ErrorKind::ConnectionReset.into())
            }
        }
        let result = read_head(&mut BufReader::new(Reset), &SMALL);
        assert_eq!(result, Err(HeadError::Io(io::ErrorKind::ConnectionReset)));
    }
}
