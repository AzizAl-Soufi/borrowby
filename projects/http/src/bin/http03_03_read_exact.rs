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

fn skip_head(input: &mut impl BufRead) -> io::Result<()> {
    let mut line = String::new();
    loop {
        line.clear();
        if input.read_line(&mut line)? == 0 {
            return Err(io::ErrorKind::UnexpectedEof.into());
        }
        if line == "\r\n" {
            return Ok(());
        }
    }
}

fn read_scan(stream: impl Read, length: usize) -> io::Result<Vec<u8>> {
    let mut input = BufReader::new(stream);
    skip_head(&mut input)?;
    let mut raw = input.into_inner();
    let mut body = vec![0; length];
    raw.read_exact(&mut body)?;
    Ok(body)
}

fn main() -> io::Result<()> {
    let input = Pieces::new(&["POST /scans HTTP/1.1\r\n\r\nCL-4821@NORTH"]);
    let body = read_scan(input, 13)?;
    println!("{}", String::from_utf8_lossy(&body));
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    fn scan(parts: &[&str], length: usize) -> io::Result<Vec<u8>> {
        read_scan(Pieces::new(parts), length)
    }

    #[test]
    fn reads_a_body_that_came_with_the_head() {
        let body = scan(&["POST /scans HTTP/1.1\r\n\r\nCL-4821@NORTH"], 13).unwrap();
        assert_eq!(body, b"CL-4821@NORTH");
    }

    #[test]
    fn reads_a_body_in_pieces() {
        let body = scan(&["POST /scans HTTP/1.1\r\n\r\nCL-48", "21@", "NORTH"], 13).unwrap();
        assert_eq!(body, b"CL-4821@NORTH");
    }

    #[test]
    fn stops_at_the_length() {
        let body = scan(&["X\r\n\r\nCL-1@A\nCL-2@BGET / HTTP/1.1"], 13).unwrap();
        assert_eq!(body, b"CL-1@A\nCL-2@B");
    }

    #[test]
    fn reports_a_short_body() {
        let error = scan(&["X\r\n\r\nCL-4"], 13).unwrap_err();
        assert_eq!(error.kind(), io::ErrorKind::UnexpectedEof);
    }
}
