use std::io::{self, BufRead, BufReader, Write};
use std::net::{TcpListener, TcpStream};
use std::time::Duration;

#[derive(Debug, PartialEq)]
enum Next { Head(Vec<u8>), Closed, TooSlow }

fn next_head(input: &mut impl BufRead) -> io::Result<Next> {
    let mut head = Vec::new();
    loop {
        let start = head.len();
        match input.read_until(b'\n', &mut head) {
            Ok(0) if head.is_empty() => return Ok(Next::Closed),
            Ok(0) => return Err(io::ErrorKind::UnexpectedEof.into()),
            Ok(_) if &head[start..] == b"\r\n" => return Ok(Next::Head(head)),
            Ok(_) => {}
            Err(error) => return Err(error),
        }
    }
}

fn main() -> io::Result<()> {
    let listener = TcpListener::bind("127.0.0.1:0")?;
    for sent in ["", "GET /"] {
        let mut scanner = TcpStream::connect(listener.local_addr()?)?;
        let (server, _) = listener.accept()?;
        server.set_read_timeout(Some(Duration::from_millis(50)))?;
        scanner.write_all(sent.as_bytes())?;
        println!("{:?}", next_head(&mut BufReader::new(server))?);
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    use std::collections::VecDeque;
    use std::io::{ErrorKind, Read};

    struct Script { steps: VecDeque<Result<&'static str, io::ErrorKind>> }

    impl Read for Script {
        fn read(&mut self, buf: &mut [u8]) -> io::Result<usize> {
            match self.steps.pop_front() {
                None => Ok(0),
                Some(Err(kind)) => Err(kind.into()),
                Some(Ok(text)) => {
                    buf[..text.len()].copy_from_slice(text.as_bytes());
                    Ok(text.len())
                }
            }
        }
    }

    fn run(steps: &[Result<&'static str, ErrorKind>]) -> io::Result<Next> {
        next_head(&mut BufReader::new(Script { steps: steps.iter().copied().collect() }))
    }

    #[test]
    fn returns_a_whole_head() {
        let steps = [Ok("GET / HTTP/1.1\r\n"), Ok("\r\n")];
        assert_eq!(run(&steps).unwrap(), Next::Head(b"GET / HTTP/1.1\r\n\r\n".to_vec()));
    }

    #[test]
    fn an_idle_client_is_a_normal_end() {
        assert_eq!(run(&[Err(ErrorKind::WouldBlock)]).unwrap(), Next::Closed);
        assert_eq!(run(&[Err(ErrorKind::TimedOut)]).unwrap(), Next::Closed);
    }

    #[test]
    fn a_stalled_request_is_too_slow() {
        for kind in [ErrorKind::WouldBlock, ErrorKind::TimedOut] {
            assert_eq!(run(&[Ok("GET / HT"), Err(kind)]).unwrap(), Next::TooSlow);
            assert_eq!(run(&[Ok("GET / HTTP/1.1\r\n"), Err(kind)]).unwrap(), Next::TooSlow);
        }
    }

    #[test]
    fn other_errors_are_passed_on() {
        let error = run(&[Ok("GET"), Err(ErrorKind::ConnectionReset)]).unwrap_err();
        assert_eq!(error.kind(), ErrorKind::ConnectionReset);
    }
}
