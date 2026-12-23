use std::io::{self, BufRead, BufReader, Read, Write};
use std::net::{TcpListener, TcpStream};

fn next_line(input: &mut impl BufRead) -> io::Result<Option<Vec<u8>>> {
    let mut line = Vec::new();
    if input.read_until(b'\n', &mut line)? == 0 {
        return Ok(None);
    }
    if line.pop() != Some(b'\n') {
        return Err(io::ErrorKind::UnexpectedEof.into());
    }
    if line.last() == Some(&b'\r') {
        line.pop();
    }
    Ok(Some(line))
}

fn answer(output: &mut impl Write, body: &str) -> io::Result<()> {
    let length = body.len();
    let message = format!("HTTP/1.1 200 OK\r\nContent-Length: {length}\r\n\r\n{body}");
    output.write_all(message.as_bytes())
}

fn handle(stream: &TcpStream) -> io::Result<()> {
    todo!()
}

fn main() -> io::Result<()> {
    let listener = TcpListener::bind("127.0.0.1:0")?;
    let address = listener.local_addr()?;
    std::thread::scope(|scope| {
        let scanner = scope.spawn(move || -> io::Result<String> {
            let mut stream = TcpStream::connect(address)?;
            stream.write_all(b"GET /parcels/CL-4821 HTTP/1.1\r\nHost: depot.crateline.example\r\n\r\n")?;
            let mut reply = String::new();
            stream.read_to_string(&mut reply)?;
            Ok(reply)
        });
        let (stream, _) = listener.accept()?;
        handle(&stream)?;
        drop(stream);
        println!("{:?}", scanner.join().unwrap()?);
        Ok(())
    })
}

#[cfg(test)]
mod tests {
    use super::*;

    use std::net::Shutdown;
    use std::time::Duration;

    fn exchange(request: &str, close: bool) -> (io::Result<()>, String) {
        let listener = TcpListener::bind("127.0.0.1:0").unwrap();
        let address = listener.local_addr().unwrap();
        let limit = Some(Duration::from_secs(2));
        std::thread::scope(|scope| {
            let scanner = scope.spawn(move || {
                let mut stream = TcpStream::connect(address).unwrap();
                stream.set_read_timeout(limit).unwrap();
                stream.write_all(request.as_bytes()).unwrap();
                if close {
                    stream.shutdown(Shutdown::Write).unwrap();
                }
                let mut reply = String::new();
                let _ = stream.read_to_string(&mut reply);
                reply
            });
            let (stream, _) = listener.accept().unwrap();
            stream.set_read_timeout(limit).unwrap();
            let result = handle(&stream);
            drop(stream);
            (result, scanner.join().unwrap())
        })
    }

    #[test]
    fn answers_while_the_scanner_waits() {
        let (result, reply) = exchange("GET /parcels/CL-4821 HTTP/1.1\r\nHost: depot\r\n\r\n", false);
        result.unwrap();
        assert_eq!(reply, "HTTP/1.1 200 OK\r\nContent-Length: 29\r\n\r\nGET /parcels/CL-4821 HTTP/1.1");
    }

    #[test]
    fn sends_nothing_to_a_silent_connection() {
        let (result, reply) = exchange("", true);
        result.unwrap();
        assert_eq!(reply, "");
    }

    #[test]
    fn refuses_a_head_without_its_empty_line() {
        let (result, reply) = exchange("GET / HTTP/1.1\r\nHost: depot\r\n", true);
        assert_eq!(result.unwrap_err().kind(), io::ErrorKind::UnexpectedEof);
        assert_eq!(reply, "");
    }
}
