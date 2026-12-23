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

struct LineReader<R> {
    input: R,
    buffer: Vec<u8>,
}

impl<R: Read> LineReader<R> {
    fn new(input: R) -> Self {
        LineReader { input, buffer: Vec::new() }
    }

    fn next_line(&mut self) -> io::Result<Option<Vec<u8>>> {
        let mut chunk = [0; 64];
        loop {
            if let Some(at) = self.buffer.windows(2).position(|pair| pair == b"\r\n") {
                let line = self.buffer[..at].to_vec();
                self.buffer.drain(..at + 2);
                return Ok(Some(line));
            }
            let n = self.input.read(&mut chunk)?;
            if n == 0 {
                return Ok(None);
            }
            self.buffer.extend_from_slice(&chunk[..n]);
        }
    }
}

fn main() {
    let mut lines = LineReader::new(Pieces::new(&["GET /parcels/CL-48"]));
    match lines.next_line() {
        Ok(Some(line)) => println!("line: {}", String::from_utf8_lossy(&line)),
        Ok(None) => println!("closed"),
        Err(error) => println!("cut off: {:?}", error.kind()),
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn reader(parts: &[&str]) -> LineReader<Pieces> {
        LineReader::new(Pieces::new(parts))
    }

    #[test]
    fn an_empty_input_is_a_normal_end() {
        assert!(reader(&[]).next_line().unwrap().is_none());
    }

    #[test]
    fn the_end_after_a_full_line_is_normal() {
        let mut lines = reader(&["GET / HTTP/1.1\r\n"]);
        assert_eq!(lines.next_line().unwrap().unwrap(), b"GET / HTTP/1.1");
        assert!(lines.next_line().unwrap().is_none());
    }

    #[test]
    fn a_cut_line_is_an_error() {
        let error = reader(&["GET /parcels/", "CL-48"]).next_line().unwrap_err();
        assert_eq!(error.kind(), io::ErrorKind::UnexpectedEof);
    }

    #[test]
    fn a_cr_without_its_lf_is_still_cut() {
        let mut lines = reader(&["GET / HTTP/1.1\r\nHost: depot\r"]);
        assert!(lines.next_line().unwrap().is_some());
        let error = lines.next_line().unwrap_err();
        assert_eq!(error.kind(), io::ErrorKind::UnexpectedEof);
    }
}
