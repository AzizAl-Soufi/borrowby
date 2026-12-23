use std::io::{self, Write};

fn write_chunk(output: &mut impl Write, data: &[u8]) -> io::Result<()> {
    write!(output, "{}\r\n", data.len())?;
    output.write_all(data)?;
    output.write_all(b"\r\n")
}

fn main() -> io::Result<()> {
    let mut output = Vec::new();
    for row in ["CL-4821,NORTH\n", "", "CL-7,SOUTH\n"] {
        write_chunk(&mut output, row.as_bytes())?;
    }
    println!("{:?}", String::from_utf8_lossy(&output));
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    struct Narrow(Vec<u8>);

    impl Write for Narrow {
        fn write(&mut self, buf: &[u8]) -> io::Result<usize> {
            let n = buf.len().min(3);
            self.0.extend_from_slice(&buf[..n]);
            Ok(n)
        }

        fn flush(&mut self) -> io::Result<()> {
            Ok(())
        }
    }

    fn sent(data: &[u8]) -> Vec<u8> {
        let mut output = Narrow(Vec::new());
        write_chunk(&mut output, data).unwrap();
        output.0
    }

    #[test]
    fn writes_size_data_and_line_ends() {
        assert_eq!(sent(b"CL-4821"), b"7\r\nCL-4821\r\n");
    }

    #[test]
    fn writes_the_size_in_hex() {
        let data = [b'x'; 26];
        assert!(sent(&data).starts_with(b"1a\r\nxxx"));
        assert_eq!(sent(&data).len(), 32);
    }

    #[test]
    fn writes_nothing_for_no_data() {
        assert_eq!(sent(b""), b"");
    }
}
