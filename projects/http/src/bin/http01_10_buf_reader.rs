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

fn next_line(input: &mut impl Read) -> io::Result<Option<Vec<u8>>> {
    let mut reader = BufReader::new(input);
    let mut line = Vec::new();
    if reader.read_until(b'\n', &mut line)? == 0 {
        return Ok(None);
    }
    if line.pop() != Some(b'\n') {
        return Err(io::ErrorKind::UnexpectedEof.into());
    }
    if line.last() == Some(&b'\r') {
        line.pop();
    }
    Ok(Some(line))
}

fn main() -> io::Result<()> {
    let mut input = BufReader::new(Pieces::new(&["GET / HTTP/1.1\r\nHost: depot.crateline.example\r\n"]));
    while let Some(line) = next_line(&mut input)? {
        println!("{}", String::from_utf8_lossy(&line));
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    fn reader(parts: &[&str]) -> BufReader<Pieces> {
        BufReader::new(Pieces::new(parts))
    }

    #[test]
    fn keeps_what_was_read_ahead() {
        let mut input = reader(&["GET / HTTP/1.1\r\nHost: depot\r\n"]);
        assert_eq!(next_line(&mut input).unwrap().unwrap(), b"GET / HTTP/1.1");
        assert_eq!(next_line(&mut input).unwrap().unwrap(), b"Host: depot");
        assert!(next_line(&mut input).unwrap().is_none());
    }

    #[test]
    fn joins_a_split_line() {
        let mut input = reader(&["GET /par", "cels/CL-4821\r", "\n"]);
        assert_eq!(next_line(&mut input).unwrap().unwrap(), b"GET /parcels/CL-4821");
    }

    #[test]
    fn refuses_a_cut_line() {
        let error = next_line(&mut reader(&["GET /parcels/CL-48"])).unwrap_err();
        assert_eq!(error.kind(), io::ErrorKind::UnexpectedEof);
    }
}
