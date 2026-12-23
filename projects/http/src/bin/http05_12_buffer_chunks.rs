use std::io::{self, BufWriter, Write};

fn write_chunk(output: &mut impl Write, data: &[u8]) -> io::Result<()> {
    if data.is_empty() {
        return Ok(());
    }
    write!(output, "{:x}\r\n", data.len())?;
    output.write_all(data)?;
    output.write_all(b"\r\n")
}

struct ChunkedWriter<W> {
    output: W,
}

impl<W: Write> Write for ChunkedWriter<W> {
    fn write(&mut self, data: &[u8]) -> io::Result<usize> {
        write_chunk(&mut self.output, data)?;
        Ok(data.len())
    }

    fn flush(&mut self) -> io::Result<()> {
        self.output.flush()
    }
}

impl<W: Write> ChunkedWriter<W> {
    fn finish(mut self) -> io::Result<()> {
        self.output.write_all(b"0\r\n\r\n")?;
        self.output.flush()
    }
}

fn send(output: &mut impl Write, rows: &[&str]) -> io::Result<()> {
    let mut body = ChunkedWriter { output };
    for row in rows {
        body.write_all(row.as_bytes())?;
    }
    body.finish()
}

fn main() -> io::Result<()> {
    let mut output = Vec::new();
    send(&mut output, &["CL-4821,N\n"; 3])?;
    println!("{:?}", String::from_utf8_lossy(&output));
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn sends_few_large_chunks() {
        let mut output = Vec::new();
        send(&mut output, &["CL-4821,N\n"; 20]).unwrap();
        let sixty = "CL-4821,N\n".repeat(6);
        let rest = "CL-4821,N\n".repeat(2);
        let expected = format!("{}14\r\n{rest}\r\n0\r\n\r\n", format!("3c\r\n{sixty}\r\n").repeat(3));
        assert_eq!(String::from_utf8(output).unwrap(), expected);
    }

    #[test]
    fn ends_an_empty_export() {
        let mut output = Vec::new();
        send(&mut output, &[]).unwrap();
        assert_eq!(output, b"0\r\n\r\n");
    }

    #[test]
    fn reports_a_write_error() {
        let mut room = [0; 8];
        let error = send(&mut &mut room[..], &["CL-4821,N\n"]).unwrap_err();
        assert_eq!(error.kind(), io::ErrorKind::WriteZero);
    }
}
