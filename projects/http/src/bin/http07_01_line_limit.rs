use std::io::{self, BufRead, Read};

#[derive(Debug, PartialEq)]
enum LineError { Io(io::ErrorKind), TooLong, CutOff }

fn read_line(input: &mut impl BufRead, limit: usize) -> Result<Option<Vec<u8>>, LineError> {
    let mut line = Vec::new();
    input.read_until(b'\n', &mut line).map_err(|error| LineError::Io(error.kind()))?;
    if line.is_empty() {
        return Ok(None);
    }
    if line.pop() != Some(b'\n') {
        return Err(LineError::CutOff);
    }
    if line.last() == Some(&b'\r') {
        line.pop();
    }
    Ok(Some(line))
}

fn main() {
    let mut input: &[u8] = b"GET /parcels/CL-4821 HTTP/1.1\r\n";
    println!("{:?}", read_line(&mut input, 8192).map(|line| line.map(|line| line.len())));
}

#[cfg(test)]
mod tests {
    use super::*;

    use std::io::BufReader;

    // Sends the letter A for as long as anyone reads, but fails the test after 100,000 bytes.
    struct Flood { sent: usize }

    impl Read for Flood {
        fn read(&mut self, buf: &mut [u8]) -> io::Result<usize> {
            assert!(self.sent < 100_000, "the server never stops reading");
            buf.fill(b'A');
            self.sent += buf.len();
            Ok(buf.len())
        }
    }

    fn line(text: &str, limit: usize) -> Result<Option<Vec<u8>>, LineError> {
        read_line(&mut text.as_bytes(), limit)
    }

    #[test]
    fn stops_reading_an_endless_line() {
        let mut input = BufReader::new(Flood { sent: 0 });
        assert_eq!(read_line(&mut input, 64), Err(LineError::TooLong));
    }

    #[test]
    fn accepts_a_line_of_exactly_the_limit() {
        assert_eq!(line("GET /\r\n", 7), Ok(Some(b"GET /".to_vec())));
    }

    #[test]
    fn refuses_one_byte_more() {
        assert_eq!(line("GET /a\r\n", 7), Err(LineError::TooLong));
        assert_eq!(line("GET /ab\r\n", 7), Err(LineError::TooLong));
    }

    #[test]
    fn tells_a_cut_line_from_a_long_one() {
        assert_eq!(line("GET", 7), Err(LineError::CutOff));
        assert_eq!(line("", 7), Ok(None));
    }

    #[test]
    fn leaves_the_next_line() {
        let mut input: &[u8] = b"a\r\nb\r\n";
        assert_eq!(read_line(&mut input, 8), Ok(Some(b"a".to_vec())));
        assert_eq!(read_line(&mut input, 8), Ok(Some(b"b".to_vec())));
    }
}
