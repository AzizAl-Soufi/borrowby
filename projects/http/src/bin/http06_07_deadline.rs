use std::io::{self, Read, Write};
use std::net::{TcpListener, TcpStream};
use std::time::{Duration, Instant};

trait Timed: Read {
    fn set_timeout(&mut self, limit: Duration) -> io::Result<()>;
}

impl Timed for TcpStream {
    fn set_timeout(&mut self, limit: Duration) -> io::Result<()> {
        self.set_read_timeout(Some(limit))
    }
}

fn read_head_by(input: &mut impl Timed, budget: Duration, mut elapsed: impl FnMut() -> Duration) -> io::Result<Vec<u8>> {
    let mut head = Vec::new();
    let mut chunk = [0; 64];
    input.set_timeout(budget)?;
    while !head.windows(4).any(|end| end == b"\r\n\r\n") {
        let n = input.read(&mut chunk)?;
        if n == 0 {
            return Err(io::ErrorKind::UnexpectedEof.into());
        }
        head.extend_from_slice(&chunk[..n]);
    }
    Ok(head)
}

fn main() -> io::Result<()> {
    let listener = TcpListener::bind("127.0.0.1:0")?;
    let mut scanner = TcpStream::connect(listener.local_addr()?)?;
    let (mut server, _) = listener.accept()?;
    scanner.write_all(b"GET / HTTP/1.1\r\n\r\n")?;
    let start = Instant::now();
    let head = read_head_by(&mut server, Duration::from_secs(2), || start.elapsed())?;
    println!("{}", head.len());
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    use std::cell::Cell;

    // Sends one part for each read, and each part takes two seconds to arrive.
    struct Drip<'a> {
        clock: &'a Cell<u64>,
        parts: Vec<&'static str>,
        given: Vec<u64>,
        limit: Duration,
    }

    impl Read for Drip<'_> {
        fn read(&mut self, buf: &mut [u8]) -> io::Result<usize> {
            if self.limit < Duration::from_secs(2) {
                return Err(io::ErrorKind::WouldBlock.into());
            }
            self.clock.set(self.clock.get() + 2);
            if self.parts.is_empty() {
                return Ok(0);
            }
            let part = self.parts.remove(0).as_bytes();
            buf[..part.len()].copy_from_slice(part);
            Ok(part.len())
        }
    }

    impl Timed for Drip<'_> {
        fn set_timeout(&mut self, limit: Duration) -> io::Result<()> {
            if limit.is_zero() {
                return Err(io::ErrorKind::InvalidInput.into());
            }
            self.limit = limit;
            self.given.push(limit.as_secs());
            Ok(())
        }
    }

    fn run(parts: &[&'static str], budget: u64) -> (io::Result<Vec<u8>>, Vec<u64>) {
        let clock = Cell::new(0);
        let mut drip = Drip { clock: &clock, parts: parts.to_vec(), given: Vec::new(), limit: Duration::MAX };
        let result = read_head_by(&mut drip, Duration::from_secs(budget), || Duration::from_secs(clock.get()));
        (result, drip.given)
    }

    const PARTS: [&str; 3] = ["GET / ", "HTTP/1.1\r\n", "\r\n"];

    #[test]
    fn reads_a_head_within_the_budget() {
        assert_eq!(run(&PARTS, 10).0.unwrap(), b"GET / HTTP/1.1\r\n\r\n");
    }

    #[test]
    fn each_read_gets_only_what_is_left() {
        assert_eq!(run(&PARTS, 10).1, [10, 8, 6]);
    }

    #[test]
    fn a_slow_drip_runs_out_of_time() {
        let (result, given) = run(&["G", "E", "T", " ", "/"], 6);
        assert_eq!(result.unwrap_err().kind(), io::ErrorKind::TimedOut);
        assert_eq!(given, [6, 4, 2]);
    }

    #[test]
    fn an_overrun_budget_is_also_a_timeout() {
        let clock = Cell::new(9);
        let mut drip = Drip { clock: &clock, parts: PARTS.to_vec(), given: Vec::new(), limit: Duration::MAX };
        let result = read_head_by(&mut drip, Duration::from_secs(5), || Duration::from_secs(clock.get()));
        assert_eq!(result.unwrap_err().kind(), io::ErrorKind::TimedOut);
    }

    #[test]
    fn early_end_is_still_reported() {
        assert_eq!(run(&["GET /"], 10).0.unwrap_err().kind(), io::ErrorKind::UnexpectedEof);
    }
}
