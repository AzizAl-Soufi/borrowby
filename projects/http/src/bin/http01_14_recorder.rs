use std::io::{self, Cursor, Read, Write};

#[derive(Debug, Clone, Copy, PartialEq)]
enum Side {
    Received,
    Sent,
}

#[derive(Debug, PartialEq)]
struct Entry {
    side: Side,
    bytes: Vec<u8>,
}

struct Recorder<S> {
    inner: S,
    log: Vec<Entry>,
}

impl<S> Recorder<S> {
    fn new(inner: S) -> Self {
        Recorder { inner, log: Vec::new() }
    }
}

impl<S: Read + Write> Read for Recorder<S> {
    fn read(&mut self, buf: &mut [u8]) -> io::Result<usize> {
        todo!()
    }
}

impl<S: Read + Write> Write for Recorder<S> {
    fn write(&mut self, buf: &[u8]) -> io::Result<usize> {
        todo!()
    }

    fn flush(&mut self) -> io::Result<()> {
        todo!()
    }
}

fn main() -> io::Result<()> {
    let mut stream = Recorder::new(Cursor::new(b"GET /".to_vec()));
    let mut request = [0; 16];
    let n = stream.read(&mut request)?;
    stream.write_all(b"ok")?;
    println!("read {n} bytes");
    for entry in &stream.log {
        println!("{:?} {}", entry.side, String::from_utf8_lossy(&entry.bytes));
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    use std::collections::VecDeque;

    struct Wire {
        incoming: VecDeque<Vec<u8>>,
        sent: Vec<u8>,
        room: usize,
        broken: bool,
        flushes: u32,
    }

    impl Read for Wire {
        fn read(&mut self, buf: &mut [u8]) -> io::Result<usize> {
            if self.broken {
                return Err(io::ErrorKind::ConnectionReset.into());
            }
            let Some(part) = self.incoming.pop_front() else { return Ok(0) };
            buf[..part.len()].copy_from_slice(&part);
            Ok(part.len())
        }
    }

    impl Write for Wire {
        fn write(&mut self, buf: &[u8]) -> io::Result<usize> {
            if self.broken {
                return Err(io::ErrorKind::BrokenPipe.into());
            }
            let n = buf.len().min(self.room);
            self.sent.extend_from_slice(&buf[..n]);
            Ok(n)
        }

        fn flush(&mut self) -> io::Result<()> {
            if self.broken {
                return Err(io::ErrorKind::BrokenPipe.into());
            }
            self.flushes += 1;
            Ok(())
        }
    }

    fn recorder(parts: &[&str], room: usize) -> Recorder<Wire> {
        let incoming = parts.iter().map(|part| part.as_bytes().to_vec()).collect();
        Recorder::new(Wire { incoming, sent: Vec::new(), room, broken: false, flushes: 0 })
    }

    fn entry(side: Side, bytes: &str) -> Entry {
        Entry { side, bytes: bytes.as_bytes().to_vec() }
    }

    #[test]
    fn records_only_the_bytes_that_were_read() {
        let mut stream = recorder(&["GET"], 64);
        let mut buf = [b'x'; 16];
        assert_eq!(stream.read(&mut buf).unwrap(), 3);
        assert_eq!(&buf[..3], b"GET");
        assert_eq!(stream.log, [entry(Side::Received, "GET")]);
    }

    #[test]
    fn records_only_the_bytes_that_were_accepted() {
        let mut stream = recorder(&[], 3);
        assert_eq!(stream.write(b"HTTP/1.1").unwrap(), 3);
        assert_eq!(stream.inner.sent, b"HTT");
        assert_eq!(stream.log, [entry(Side::Sent, "HTT")]);
    }

    #[test]
    fn joins_neighbours_of_the_same_side() {
        let mut stream = recorder(&["GE", "T "], 2);
        let mut buf = [0; 16];
        stream.read(&mut buf).unwrap();
        stream.read(&mut buf).unwrap();
        stream.write_all(b"hello").unwrap();
        assert_eq!(stream.log, [entry(Side::Received, "GET "), entry(Side::Sent, "hello")]);
    }

    #[test]
    fn keeps_the_order_of_the_conversation() {
        let mut stream = recorder(&["one", "three"], 64);
        let mut buf = [0; 16];
        stream.read(&mut buf).unwrap();
        stream.write_all(b"two").unwrap();
        stream.read(&mut buf).unwrap();
        let expected = [entry(Side::Received, "one"), entry(Side::Sent, "two"), entry(Side::Received, "three")];
        assert_eq!(stream.log, expected);
    }

    #[test]
    fn adds_nothing_when_no_byte_moves() {
        let mut stream = recorder(&[], 0);
        assert_eq!(stream.read(&mut [0; 8]).unwrap(), 0);
        assert_eq!(stream.write(b"ok").unwrap(), 0);
        assert!(stream.log.is_empty());
    }

    #[test]
    fn passes_errors_on_and_records_nothing() {
        let mut stream = recorder(&["GET"], 64);
        stream.inner.broken = true;
        assert_eq!(stream.read(&mut [0; 8]).unwrap_err().kind(), io::ErrorKind::ConnectionReset);
        assert_eq!(stream.write(b"ok").unwrap_err().kind(), io::ErrorKind::BrokenPipe);
        assert_eq!(stream.flush().unwrap_err().kind(), io::ErrorKind::BrokenPipe);
        assert!(stream.log.is_empty());
    }

    #[test]
    fn flushes_the_stream_inside() {
        let mut stream = recorder(&[], 64);
        stream.flush().unwrap();
        assert_eq!(stream.inner.flushes, 1);
    }
}
