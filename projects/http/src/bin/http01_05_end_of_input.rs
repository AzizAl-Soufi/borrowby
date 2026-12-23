use std::collections::VecDeque;
use std::io::{self, Read};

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

fn read_all(input: &mut impl Read) -> io::Result<Vec<u8>> {
    let mut all = Vec::new();
    let mut buffer = [0; 16];
    loop {
        let n = input.read(&mut buffer)?;
        all.extend_from_slice(&buffer[..n]);
        if n < buffer.len() {
            return Ok(all);
        }
    }
}

fn main() -> io::Result<()> {
    let mut input = Pieces::new(&["GET /par", "cels"]);
    println!("{:?}", String::from_utf8_lossy(&read_all(&mut input)?));
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    use std::io::{self, ErrorKind, Read};

    // Fails the test instead of letting a loop run for ever.
    struct Strict {
        input: Pieces,
        failure: Option<ErrorKind>,
        calls: u32,
    }

    impl Read for Strict {
        fn read(&mut self, buf: &mut [u8]) -> io::Result<usize> {
            self.calls += 1;
            assert!(self.calls < 100, "read_all kept reading after the end");
            if let Some(kind) = self.failure {
                if kind != ErrorKind::Interrupted || self.calls == 2 {
                    return Err(kind.into());
                }
            }
            self.input.read(buf)
        }
    }

    fn strict(parts: &[&str], failure: Option<ErrorKind>) -> Strict {
        Strict { input: Pieces::new(parts), failure, calls: 0 }
    }

    #[test]
    fn joins_short_pieces() {
        let mut input = strict(&["GET /par", "cels/CL-48", "21"], None);
        assert_eq!(read_all(&mut input).unwrap(), b"GET /parcels/CL-4821");
    }

    #[test]
    fn reads_more_than_one_buffer() {
        let long = "CL-4821@NORTH ".repeat(5);
        let mut input = strict(&[&long], None);
        assert_eq!(read_all(&mut input).unwrap(), long.as_bytes());
    }

    #[test]
    fn gives_nothing_for_no_input() {
        assert_eq!(read_all(&mut strict(&[], None)).unwrap(), b"");
    }

    #[test]
    fn tries_again_when_interrupted() {
        let mut input = strict(&["CL-", "4821"], Some(ErrorKind::Interrupted));
        assert_eq!(read_all(&mut input).unwrap(), b"CL-4821");
    }

    #[test]
    fn passes_other_errors_on() {
        let mut input = strict(&["CL-"], Some(ErrorKind::ConnectionReset));
        assert_eq!(read_all(&mut input).unwrap_err().kind(), ErrorKind::ConnectionReset);
    }
}
