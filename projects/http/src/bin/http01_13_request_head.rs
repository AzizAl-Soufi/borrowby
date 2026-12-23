use std::collections::VecDeque;
use std::io::{self, BufRead, BufReader, Read};

struct Pieces {
    parts: VecDeque<Vec<u8>>,
}

impl Pieces {
    fn new(parts: &[&str]) -> Pieces {
        Pieces { parts: parts.iter().map(|part| part.as_bytes().to_vec()).collect() }
    }
}

impl Read for Pieces {
    fn read(&mut self, buf: &mut [u8]) -> io::Result<usize> {
        let Some(mut piece) = self.parts.pop_front() else { return Ok(0) };
        let n = piece.len().min(buf.len());
        buf[..n].copy_from_slice(&piece[..n]);
        piece.drain(..n);
        if !piece.is_empty() {
            self.parts.push_front(piece);
        }
        Ok(n)
    }
}

#[derive(Debug)]
enum HeadError {
    Io(io::Error),
    CutOff,
    BareCr,
}

impl From<io::Error> for HeadError {
    fn from(error: io::Error) -> Self {
        HeadError::Io(error)
    }
}

fn read_head(input: &mut impl BufRead) -> Result<Option<Vec<Vec<u8>>>, HeadError> {
    todo!()
}

fn main() {
    let mut input = BufReader::new(Pieces::new(&["GET / HTTP/1.1\r\nHost: depot.crateline.example\r\n\r\n"]));
    match read_head(&mut input) {
        Ok(Some(lines)) => println!("{} lines", lines.len()),
        Ok(None) => println!("closed"),
        Err(HeadError::Io(error)) => println!("{error}"),
        Err(error) => println!("{error:?}"),
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    struct Waiting;

    impl Read for Waiting {
        fn read(&mut self, _buf: &mut [u8]) -> io::Result<usize> {
            panic!("this read would wait for ever");
        }
    }

    fn head(text: &str) -> Result<Option<Vec<Vec<u8>>>, HeadError> {
        read_head(&mut BufReader::new(Pieces::new(&[text])))
    }

    fn lines(parts: &[&str]) -> Option<Vec<Vec<u8>>> {
        read_head(&mut BufReader::new(Pieces::new(parts))).unwrap()
    }

    #[test]
    fn stops_at_the_empty_line_while_the_scanner_waits() {
        let input = Pieces::new(&["GET / HT", "TP/1.1\r", "\nHost: depot\r\n\r", "\n"]).chain(Waiting);
        let found = read_head(&mut BufReader::new(input)).unwrap().unwrap();
        assert_eq!(found, [&b"GET / HTTP/1.1"[..], b"Host: depot"]);
    }

    #[test]
    fn an_empty_input_gives_none() {
        assert!(matches!(head(""), Ok(None)));
    }

    #[test]
    fn an_early_end_is_cut_off() {
        for text in ["G", "\r", "GET / HTTP/1.1\r\n", "GET / HTTP/1.1\r\nHost: depot\r\n", "\r\nGET"] {
            assert!(matches!(head(text), Err(HeadError::CutOff)), "{text:?}");
        }
    }

    #[test]
    fn skips_one_empty_line_first() {
        for text in ["\r\nGET /\r\n\r\n", "\nGET /\r\n\r\n"] {
            assert_eq!(lines(&[text]).unwrap(), [b"GET /"], "{text:?}");
        }
        assert_eq!(lines(&["\r\n"]), None);
        assert_eq!(lines(&["\r\n\r\n"]), Some(Vec::new()));
    }

    #[test]
    fn accepts_lf_alone() {
        let found = lines(&["GET /\nHost: depot\n\n"]).unwrap();
        assert_eq!(found, [&b"GET /"[..], b"Host: depot"]);
    }

    #[test]
    fn refuses_a_bare_cr() {
        for text in ["GET /\rx\r\n\r\n", "GET /\r\r\n\r\n", "GET /\r\nHost:\rdepot\r\n\r\n"] {
            assert!(matches!(head(text), Err(HeadError::BareCr)), "{text:?}");
        }
    }

    #[test]
    fn leaves_the_second_head_for_the_next_call() {
        let mut input = BufReader::new(Pieces::new(&["GET /a\r\n\r\nGET /b\r\n\r\n"]));
        assert_eq!(read_head(&mut input).unwrap().unwrap(), [b"GET /a"]);
        assert_eq!(read_head(&mut input).unwrap().unwrap(), [b"GET /b"]);
        assert!(read_head(&mut input).unwrap().is_none());
    }

    #[test]
    fn passes_on_a_read_error() {
        struct Reset;
        impl Read for Reset {
            fn read(&mut self, _buf: &mut [u8]) -> io::Result<usize> {
                Err(io::ErrorKind::ConnectionReset.into())
            }
        }
        let result = read_head(&mut BufReader::new(Reset));
        assert!(matches!(result, Err(HeadError::Io(e)) if e.kind() == io::ErrorKind::ConnectionReset));
    }
}
