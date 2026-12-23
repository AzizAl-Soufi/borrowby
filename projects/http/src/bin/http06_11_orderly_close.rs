use std::io::{self, Read, Write};
use std::net::{Shutdown, TcpListener, TcpStream};
use std::thread;
use std::time::Duration;

trait Connection: Read {
    fn close_writing(&mut self) -> io::Result<()>;
}

impl Connection for TcpStream {
    fn close_writing(&mut self) -> io::Result<()> {
        self.shutdown(Shutdown::Write)
    }
}

fn close_gently(connection: &mut impl Connection, most: u64) -> io::Result<()> {
    Ok(())
}

fn main() -> io::Result<()> {
    let listener = TcpListener::bind("127.0.0.1:0")?;
    let address = listener.local_addr()?;
    thread::scope(|scope| {
        scope.spawn(move || -> io::Result<()> {
            let mut scanner = TcpStream::connect(address)?;
            scanner.write_all(b"GET /a HTTP/1.1\r\n\r\nGET /b HTTP/1.1\r\n\r\n")?;
            let mut answer = String::new();
            scanner.read_to_string(&mut answer)?;
            println!("{:?}", answer.lines().next());
            Ok(())
        });
        let (mut server, _) = listener.accept()?;
        server.set_read_timeout(Some(Duration::from_secs(1)))?;
        server.write_all(b"HTTP/1.1 200 OK\r\nConnection: close\r\nContent-Length: 0\r\n\r\n")?;
        close_gently(&mut server, 4096)
    })
}

#[cfg(test)]
mod tests {
    use super::*;

    struct Fake {
        unread: u64,
        timeout: bool,
        shut: bool,
        taken: u64,
    }

    impl Read for Fake {
        fn read(&mut self, buf: &mut [u8]) -> io::Result<usize> {
            assert!(self.shut, "close the write side before reading");
            if self.unread == 0 && self.timeout {
                return Err(io::ErrorKind::WouldBlock.into());
            }
            let n = self.unread.min(buf.len() as u64);
            self.unread -= n;
            self.taken += n;
            assert!(self.taken < 1_000_000, "reading without a limit");
            Ok(n as usize)
        }
    }

    impl Connection for Fake {
        fn close_writing(&mut self) -> io::Result<()> {
            self.shut = true;
            Ok(())
        }
    }

    fn close(unread: u64, timeout: bool) -> Fake {
        let mut fake = Fake { unread, timeout, shut: false, taken: 0 };
        close_gently(&mut fake, 10_000).unwrap();
        fake
    }

    #[test]
    fn closes_the_write_side() {
        assert!(close(0, false).shut);
    }

    #[test]
    fn reads_what_the_client_still_sends() {
        assert_eq!(close(9_000, false).unread, 0);
    }

    #[test]
    fn stops_at_the_limit() {
        assert_eq!(close(u64::MAX, false).taken, 10_000);
    }

    #[test]
    fn a_timeout_is_not_a_failure() {
        assert_eq!(close(40, true).taken, 40);
    }
}
