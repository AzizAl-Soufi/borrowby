use std::io::{self, Read, Write};
use std::net::{TcpListener, TcpStream};
use std::thread::{self, JoinHandle};

fn handle(mut stream: TcpStream) {
    let mut request = [0; 512];
    if stream.read(&mut request).is_ok_and(|n| n > 0) {
        let _ = stream.write_all(b"HTTP/1.1 200 OK\r\nContent-Length: 0\r\n\r\n");
    }
}

fn serve(listener: &TcpListener, clients: usize) -> io::Result<Vec<JoinHandle<()>>> {
    let workers = Vec::new();
    for _ in 0..clients {
        let (stream, _) = listener.accept()?;
        handle(stream);
    }
    Ok(workers)
}

fn main() -> io::Result<()> {
    let listener = TcpListener::bind("127.0.0.1:0")?;
    let mut scanner = TcpStream::connect(listener.local_addr()?)?;
    scanner.write_all(b"GET / HTTP/1.1\r\n\r\n")?;
    for worker in serve(&listener, 1)? {
        let _ = worker.join();
    }
    let mut answer = String::new();
    scanner.read_to_string(&mut answer)?;
    println!("{:?}", answer.lines().next());
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    use std::time::Duration;

    fn ask(address: std::net::SocketAddr) -> TcpStream {
        let mut client = TcpStream::connect(address).unwrap();
        client.set_read_timeout(Some(Duration::from_secs(2))).unwrap();
        client.write_all(b"GET / HTTP/1.1\r\n\r\n").unwrap();
        client
    }

    fn answer(mut client: TcpStream) -> String {
        let mut text = String::new();
        client.read_to_string(&mut text).expect("no answer in two seconds");
        text
    }

    #[test]
    fn a_silent_client_blocks_nobody() {
        let listener = TcpListener::bind("127.0.0.1:0").unwrap();
        let address = listener.local_addr().unwrap();
        thread::spawn(move || serve(&listener, 2).map(drop));
        let _silent = TcpStream::connect(address).unwrap();
        assert!(answer(ask(address)).starts_with("HTTP/1.1 200"));
    }

    #[test]
    fn returns_one_handle_for_each_client() {
        let listener = TcpListener::bind("127.0.0.1:0").unwrap();
        let address = listener.local_addr().unwrap();
        let clients = [ask(address), ask(address), ask(address)];
        let workers = serve(&listener, 3).unwrap();
        assert_eq!(workers.len(), 3);
        for client in clients {
            assert!(answer(client).starts_with("HTTP/1.1 200"));
        }
    }
}
