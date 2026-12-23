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
                self.buffer.clear();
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

fn main() -> io::Result<()> {
    let input = Pieces::new(&["GET /parcels/CL-4821 HTTP/1.1\r\nHost: depot.crateline.example\r\n"]);
    let mut lines = LineReader::new(input);
    while let Some(line) = lines.next_line()? {
        println!("{}", String::from_utf8_lossy(&line));
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    fn all(parts: &[&str]) -> Vec<String> {
        let mut lines = LineReader::new(Pieces::new(parts));
        let mut found = Vec::new();
        while let Some(line) = lines.next_line().unwrap() {
            found.push(String::from_utf8_lossy(&line).into_owned());
            assert!(found.len() < 10, "the same bytes come back again and again");
        }
        found
    }

    #[test]
    fn keeps_the_second_line_of_one_read() {
        assert_eq!(all(&["GET / HTTP/1.1\r\nHost: depot\r\n\r\n"]), ["GET / HTTP/1.1", "Host: depot", ""]);
    }

    #[test]
    fn keeps_the_start_of_a_line() {
        assert_eq!(all(&["GET / HTTP/1.1\r\nHo", "st: depot\r\n"]), ["GET / HTTP/1.1", "Host: depot"]);
    }

    #[test]
    fn handles_an_end_split_between_reads() {
        assert_eq!(all(&["GET /\r", "\nHost: depot\r", "\n"]), ["GET /", "Host: depot"]);
    }
}
