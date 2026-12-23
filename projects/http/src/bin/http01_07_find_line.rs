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

fn find_crlf(bytes: &[u8]) -> Option<usize> {
    bytes.windows(2).position(|pair| pair == b"\r\n")
}

fn read_line(input: &mut impl Read) -> io::Result<Vec<u8>> {
    let mut collected = Vec::new();
    let mut chunk = [0; 64];
    loop {
        let n = input.read(&mut chunk)?;
        if n == 0 {
            return Err(io::ErrorKind::UnexpectedEof.into());
        }
        if let Some(at) = find_crlf(&chunk[..n]) {
            collected.extend_from_slice(&chunk[..at]);
            return Ok(collected);
        }
        collected.extend_from_slice(&chunk[..n]);
    }
}

fn main() {
    let mut input = Pieces::new(&["GET /parcels/CL-4821 HTTP/1.1\r", "\nHost: depot.crateline.example\r\n"]);
    match read_line(&mut input) {
        Ok(line) => println!("{}", String::from_utf8_lossy(&line)),
        Err(error) => println!("no line: {error}"),
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn line(parts: &[&str]) -> Vec<u8> {
        read_line(&mut Pieces::new(parts)).unwrap()
    }

    #[test]
    fn reads_a_line_that_arrives_whole() {
        assert_eq!(line(&["POST /scans HTTP/1.1\r\nHost: depot\r\n"]), b"POST /scans HTTP/1.1");
    }

    #[test]
    fn joins_a_line_from_several_reads() {
        assert_eq!(line(&["GET /par", "cels/CL-48", "21 HTTP/1.1\r\n"]), b"GET /parcels/CL-4821 HTTP/1.1");
    }

    #[test]
    fn finds_an_end_split_between_two_reads() {
        assert_eq!(line(&["GET / HTTP/1.1\r", "\nHost: depot\r\n"]), b"GET / HTTP/1.1");
    }

    #[test]
    fn reads_a_line_longer_than_the_chunk() {
        let long = "a".repeat(150);
        let text = format!("{long}\r\n");
        assert_eq!(line(&[text.as_str()]), long.as_bytes());
    }

    #[test]
    fn reports_input_that_ends_too_early() {
        let error = read_line(&mut Pieces::new(&["GET /parcels/CL-48"])).unwrap_err();
        assert_eq!(error.kind(), io::ErrorKind::UnexpectedEof);
    }
}
