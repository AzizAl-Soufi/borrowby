use std::io::{BufRead, Read};

fn read_fields(input: &mut impl BufRead, max_lines: usize, max_bytes: usize) -> Result<Vec<Vec<u8>>, u16> {
    let mut fields = Vec::new();
    loop {
        let mut line = Vec::new();
        input.read_until(b'\n', &mut line).map_err(|_| 400u16)?;
        if line.pop() != Some(b'\n') {
            return Err(400);
        }
        if line.last() == Some(&b'\r') {
            line.pop();
        }
        if line.is_empty() {
            return Ok(fields);
        }
        fields.push(line);
    }
}

fn main() {
    let mut input: &[u8] = b"Host: depot.crateline.example\r\nContent-Length: 13\r\n\r\n";
    println!("{:?}", read_fields(&mut input, 50, 8192).map(|fields| fields.len()));
}

#[cfg(test)]
mod tests {
    use super::*;

    use std::io::{self, BufReader};

    // Repeats one header line for ever, but fails the test after 100,000 bytes.
    struct Flood { line: &'static [u8], sent: usize }

    impl Read for Flood {
        fn read(&mut self, buf: &mut [u8]) -> io::Result<usize> {
            assert!(self.sent < 100_000, "the server never stops reading");
            for byte in buf.iter_mut() {
                *byte = self.line[self.sent % self.line.len()];
                self.sent += 1;
            }
            Ok(buf.len())
        }
    }

    fn fields(text: &str, lines: usize, bytes: usize) -> Result<usize, u16> {
        read_fields(&mut text.as_bytes(), lines, bytes).map(|found| found.len())
    }

    #[test]
    fn stops_endless_headers() {
        let mut input = BufReader::new(Flood { line: b"X-A: 1\r\n", sent: 0 });
        assert_eq!(read_fields(&mut input, 10, 4096), Err(431));
    }

    #[test]
    fn stops_an_endless_line() {
        let mut input = BufReader::new(Flood { line: b"A", sent: 0 });
        assert_eq!(read_fields(&mut input, 10, 64), Err(431));
    }

    #[test]
    fn counts_the_lines() {
        assert_eq!(fields("a: 1\r\nb: 2\r\n\r\n", 2, 100), Ok(2));
        assert_eq!(fields("a: 1\r\nb: 2\r\nc: 3\r\n\r\n", 2, 100), Err(431));
    }

    #[test]
    fn counts_the_bytes_of_all_lines() {
        assert_eq!(fields("a: 1\r\nb: 2\r\n\r\n", 9, 14), Ok(2));
        assert_eq!(fields("a: 1\r\nb: 2\r\n\r\n", 9, 13), Err(431));
    }

    #[test]
    fn refuses_a_section_that_ends_early() {
        assert_eq!(fields("a: 1\r\n", 9, 100), Err(400));
        assert_eq!(fields("a: 1", 9, 100), Err(400));
    }
}
