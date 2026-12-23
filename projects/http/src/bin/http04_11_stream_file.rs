use std::io::{self, Read, Write};

fn send_file(output: &mut impl Write, length: u64, file: &mut impl Read) -> io::Result<()> {
    let mut all = Vec::new();
    file.read_to_end(&mut all)?;
    write!(output, "HTTP/1.1 200 OK\r\nContent-Length: {length}\r\n\r\n")?;
    output.write_all(&all)
}

fn main() -> io::Result<()> {
    let mut file: &[u8] = b"CL-4821@NORTH";
    let mut output = Vec::new();
    send_file(&mut output, 13, &mut file)?;
    println!("{:?}", String::from_utf8_lossy(&output));
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[derive(Default)]
    struct Meter {
        bytes: Vec<u8>,
        largest: usize,
    }

    impl Write for Meter {
        fn write(&mut self, buf: &[u8]) -> io::Result<usize> {
            self.largest = self.largest.max(buf.len());
            self.bytes.extend_from_slice(buf);
            Ok(buf.len())
        }

        fn flush(&mut self) -> io::Result<()> {
            Ok(())
        }
    }

    fn send(length: u64, mut file: &[u8]) -> (io::Result<()>, Meter) {
        let mut output = Meter::default();
        let result = send_file(&mut output, length, &mut file);
        (result, output)
    }

    #[test]
    fn sends_head_and_file() {
        let (result, output) = send(5, b"NORTH");
        result.unwrap();
        assert_eq!(output.bytes, b"HTTP/1.1 200 OK\r\nContent-Length: 5\r\n\r\nNORTH");
    }

    #[test]
    fn stops_at_the_announced_length() {
        let (result, output) = send(5, b"NORTH and more");
        result.unwrap();
        assert!(output.bytes.ends_with(b"\r\n\r\nNORTH"));
    }

    #[test]
    fn reports_a_short_file() {
        let (result, _) = send(9, b"NORTH");
        assert_eq!(result.unwrap_err().kind(), io::ErrorKind::UnexpectedEof);
    }

    #[test]
    fn sends_a_large_file_in_pieces() {
        let file = vec![b'x'; 1_000_000];
        let (result, output) = send(1_000_000, &file);
        result.unwrap();
        assert!(output.bytes.ends_with(&file));
        assert!(output.largest <= 65_536, "one write of {} bytes", output.largest);
    }

    #[test]
    fn sends_an_empty_file() {
        let (result, output) = send(0, b"");
        result.unwrap();
        assert!(output.bytes.ends_with(b"Content-Length: 0\r\n\r\n"));
    }
}
