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
        todo!("hand out the front piece")
    }
}

fn main() -> io::Result<()> {
    let mut input = Pieces::new(&["GET /par", "cels"]);
    let mut buf = [0; 64];
    let n = input.read(&mut buf)?;
    println!("{:?}", String::from_utf8_lossy(&buf[..n]));
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    use std::io::Read;

    fn next(input: &mut Pieces, size: usize) -> Vec<u8> {
        let mut buf = vec![0; size];
        let n = input.read(&mut buf).unwrap();
        buf[..n].to_vec()
    }

    #[test]
    fn gives_one_piece_at_a_time() {
        let mut input = Pieces::new(&["GET /par", "cels"]);
        assert_eq!(next(&mut input, 64), b"GET /par");
        assert_eq!(next(&mut input, 64), b"cels");
    }

    #[test]
    fn keeps_what_did_not_fit() {
        let mut input = Pieces::new(&["CL-4821", "@NORTH"]);
        assert_eq!(next(&mut input, 3), b"CL-");
        assert_eq!(next(&mut input, 3), b"482");
        assert_eq!(next(&mut input, 3), b"1");
        assert_eq!(next(&mut input, 64), b"@NORTH");
    }

    #[test]
    fn handles_a_piece_that_fits_exactly() {
        let mut input = Pieces::new(&["GET ", "/"]);
        assert_eq!(next(&mut input, 4), b"GET ");
        assert_eq!(next(&mut input, 4), b"/");
    }

    #[test]
    fn returns_zero_when_empty() {
        let mut input = Pieces::new(&["x"]);
        assert_eq!(next(&mut input, 8), b"x");
        assert_eq!(next(&mut input, 8), b"");
        assert_eq!(next(&mut input, 8), b"");
    }
}
