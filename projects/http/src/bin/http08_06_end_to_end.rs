use std::io::{self, BufRead, BufReader, Write};
use std::net::{SocketAddr, TcpListener, TcpStream};
use std::thread;
use std::time::Duration;

struct Response { status: u16, headers: Vec<(String, String)>, body: Vec<u8> }

fn read_line(input: &mut impl BufRead) -> io::Result<String> {
    let mut line = String::new();
    input.read_line(&mut line)?;
    let text = line.strip_suffix("\r\n").ok_or(io::ErrorKind::UnexpectedEof)?;
    Ok(text.to_string())
}

fn read_response(input: &mut impl BufRead) -> io::Result<Response> {
    todo!("status, headers, then the body")
}

fn exchange(address: SocketAddr, request: &str) -> io::Result<Response> {
    let mut stream = TcpStream::connect(address)?;
    stream.set_read_timeout(Some(Duration::from_secs(2)))?;
    stream.write_all(request.as_bytes())?;
    read_response(&mut BufReader::new(stream))
}

fn serve_one(listener: TcpListener) -> io::Result<()> {
    let (stream, _) = listener.accept()?;
    let mut input = BufReader::new(&stream);
    while !read_line(&mut input)?.is_empty() {}
    (&stream).write_all(b"HTTP/1.1 200 OK\r\nContent-Length: 5\r\n\r\nNORTH")
}

fn main() -> io::Result<()> {
    let listener = TcpListener::bind("127.0.0.1:0")?;
    let address = listener.local_addr()?;
    let server = thread::spawn(move || serve_one(listener));
    let request = "GET /parcels/CL-4821 HTTP/1.1\r\nHost: depot.crateline.example\r\n\r\n";
    let response = exchange(address, request)?;
    println!("{} {:?}", response.status, response.headers);
    println!("{}", String::from_utf8_lossy(&response.body));
    server.join().unwrap()
}

#[cfg(test)]
mod tests {
    use super::*;

    use std::collections::VecDeque;
    use std::io::{ErrorKind, Read};
    use std::sync::mpsc;

    struct Pieces {
        parts: VecDeque<Vec<u8>>,
    }

    impl Pieces {
        fn new(parts: &[&str]) -> Pieces {
            Pieces { parts: parts.iter().map(|part| part.as_bytes().to_vec()).collect() }
        }
    }

    impl Read for Pieces {
        fn read(&mut self, buf: &mut [u8]) -> io::Result<usize> {
            let Some(mut piece) = self.parts.pop_front() else { return Ok(0) };
            let n = piece.len().min(buf.len());
            buf[..n].copy_from_slice(&piece[..n]);
            piece.drain(..n);
            if !piece.is_empty() {
                self.parts.push_front(piece);
            }
            Ok(n)
        }
    }

    fn parse(parts: &[&str]) -> io::Result<Response> {
        read_response(&mut BufReader::new(Pieces::new(parts)))
    }

    #[test]
    fn reads_a_response_in_pieces() {
        let response = parse(&["HTTP/1.1 201 Cre", "ated\r\nX-Hub:  NORTH \r\ncontent-length: 9\r\n", "\r\nCL-4", "821@N"]).unwrap();
        assert_eq!(response.status, 201);
        assert_eq!(response.headers[0], ("X-Hub".to_string(), "NORTH".to_string()));
        assert_eq!(response.body, b"CL-4821@N");
    }

    #[test]
    fn leaves_the_next_response_unread() {
        let text = "HTTP/1.1 200 OK\r\nContent-Length: 1\r\n\r\naHTTP/1.1 404 Not Found\r\nContent-Length: 0\r\n\r\n";
        let mut input = text.as_bytes();
        assert_eq!(read_response(&mut input).unwrap().body, b"a");
        assert_eq!(read_response(&mut input).unwrap().status, 404);
    }

    #[test]
    fn notices_a_response_cut_short() {
        for text in ["", "HTTP/1.1 200 OK\r\nContent-", "HTTP/1.1 200 OK\r\nContent-Length: 5\r\n\r\nNOR"] {
            let error = parse(&[text]).err().expect("a cut response was accepted");
            assert_eq!(error.kind(), ErrorKind::UnexpectedEof);
        }
    }

    #[test]
    fn rejects_what_it_cannot_use() {
        for text in ["HELLO\r\n\r\n", "HTTP/1.1 200 OK\r\n\r\n", "HTTP/1.1 200 OK\r\nContent-Length: x\r\n\r\n"] {
            let error = parse(&[text]).err().expect("a broken response was accepted");
            assert_eq!(error.kind(), ErrorKind::InvalidData);
        }
    }

    #[test]
    fn works_while_the_server_stays_connected() {
        let listener = TcpListener::bind("127.0.0.1:0").unwrap();
        let address = listener.local_addr().unwrap();
        let (done, wait) = mpsc::channel::<()>();
        let server = thread::spawn(move || {
            let (mut stream, _) = listener.accept().unwrap();
            stream.write_all(b"HTTP/1.1 200 OK\r\nContent-Length: 5\r\n\r\nNORTH").unwrap();
            let _ = wait.recv_timeout(Duration::from_secs(2));
        });
        let stream = TcpStream::connect(address).unwrap();
        stream.set_read_timeout(Some(Duration::from_secs(1))).unwrap();
        let response = read_response(&mut BufReader::new(stream));
        drop(done);
        server.join().unwrap();
        assert_eq!(response.unwrap().body, b"NORTH");
    }
}
