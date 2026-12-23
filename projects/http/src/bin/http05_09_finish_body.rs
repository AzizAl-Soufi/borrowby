use std::io::{self, Write};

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
        let _ = self.output.write_all(b"0\r\n");
        Ok(())
    }
}

fn main() -> io::Result<()> {
    let mut output = Vec::new();
    let mut body = ChunkedWriter { output: &mut output };
    body.write_all(b"CL-4821")?;
    body.finish()?;
    body.write_all(b"CL-7")?;
    println!("{:?}", String::from_utf8_lossy(&output));
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[derive(Default)]
    struct Probe {
        got: Vec<u8>,
        flushed: usize,
        refuse_write: bool,
        refuse_flush: bool,
    }

    impl Write for Probe {
        fn write(&mut self, buf: &[u8]) -> io::Result<usize> {
            if self.refuse_write {
                return Err(io::ErrorKind::BrokenPipe.into());
            }
            self.got.extend_from_slice(buf);
            Ok(buf.len())
        }

        fn flush(&mut self) -> io::Result<()> {
            if self.refuse_flush {
                return Err(io::ErrorKind::TimedOut.into());
            }
            self.flushed = self.got.len();
            Ok(())
        }
    }

    fn finish(probe: &mut Probe) -> io::Result<()> {
        ChunkedWriter { output: probe }.finish()
    }

    #[test]
    fn ends_the_body_and_flushes() {
        let mut probe = Probe::default();
        finish(&mut probe).unwrap();
        assert_eq!(probe.got, b"0\r\n\r\n");
        assert_eq!(probe.flushed, 5);
    }

    #[test]
    fn reports_a_failed_write() {
        let mut probe = Probe { refuse_write: true, ..Probe::default() };
        assert_eq!(finish(&mut probe).unwrap_err().kind(), io::ErrorKind::BrokenPipe);
    }

    #[test]
    fn reports_a_failed_flush() {
        let mut probe = Probe { refuse_flush: true, ..Probe::default() };
        assert_eq!(finish(&mut probe).unwrap_err().kind(), io::ErrorKind::TimedOut);
    }

    #[test]
    fn leaves_an_unfinished_body_open() {
        let mut probe = Probe::default();
        ChunkedWriter { output: &mut probe }.write_all(b"ok").unwrap();
        assert_eq!(probe.got, b"2\r\nok\r\n");
    }
}
