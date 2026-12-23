use std::io::{self, Read, Write};
use std::net::{SocketAddr, TcpListener, TcpStream};
use std::sync::Arc;
use std::sync::atomic::{AtomicBool, Ordering};
use std::thread::{self, JoinHandle};

struct Server {
    address: SocketAddr,
    stop: Arc<AtomicBool>,
    accepting: JoinHandle<()>,
}

fn start(listener: TcpListener, handle: fn(TcpStream)) -> io::Result<Server> {
    let address = listener.local_addr()?;
    let stop = Arc::new(AtomicBool::new(false));
    let flag = Arc::clone(&stop);
    let accepting = thread::spawn(move || {
        for stream in listener.incoming() {
            if let Ok(stream) = stream {
                thread::spawn(move || handle(stream));
            }
        }
    });
    Ok(Server { address, stop, accepting })
}

impl Server {
    fn stop(self) {
        self.stop.store(true, Ordering::SeqCst);
    }
}

fn greet(mut stream: TcpStream) {
    let _ = stream.write_all(b"ready");
}

fn main() -> io::Result<()> {
    let server = start(TcpListener::bind("127.0.0.1:0")?, greet)?;
    let mut text = String::new();
    TcpStream::connect(server.address)?.read_to_string(&mut text)?;
    server.stop();
    println!("{text}");
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    use std::sync::mpsc;
    use std::time::Duration;

    // Greets, waits for one byte and answers it.
    fn patient(mut stream: TcpStream) {
        let _ = stream.set_read_timeout(Some(Duration::from_secs(2)));
        let _ = stream.write_all(b"ready");
        if stream.read_exact(&mut [0]).is_ok() {
            let _ = stream.write_all(b"done");
        }
    }

    fn started() -> Server {
        start(TcpListener::bind("127.0.0.1:0").unwrap(), patient).unwrap()
    }

    fn stop_in_background(server: Server) -> mpsc::Receiver<()> {
        let (sender, receiver) = mpsc::channel();
        thread::spawn(move || {
            server.stop();
            let _ = sender.send(());
        });
        receiver
    }

    fn connect(address: SocketAddr) -> TcpStream {
        let mut client = TcpStream::connect(address).unwrap();
        client.set_read_timeout(Some(Duration::from_secs(2))).unwrap();
        let mut ready = [0; 5];
        client.read_exact(&mut ready).unwrap();
        client
    }

    #[test]
    fn stops_when_nobody_is_connected() {
        let stopped = stop_in_background(started());
        stopped.recv_timeout(Duration::from_secs(2)).expect("stop never returned");
    }

    #[test]
    fn waits_for_a_client_that_is_being_served() {
        let server = started();
        let mut client = connect(server.address);
        let stopped = stop_in_background(server);
        assert!(stopped.recv_timeout(Duration::from_millis(100)).is_err(), "stop did not wait");
        client.write_all(b"!").unwrap();
        let mut answer = String::new();
        client.read_to_string(&mut answer).unwrap();
        assert_eq!(answer, "done");
        stopped.recv_timeout(Duration::from_secs(2)).expect("stop never returned");
    }

    #[test]
    fn serves_clients_before_stopping() {
        let server = started();
        for _ in 0..3 {
            connect(server.address).write_all(b"!").unwrap();
        }
        let stopped = stop_in_background(server);
        stopped.recv_timeout(Duration::from_secs(2)).expect("stop never returned");
    }
}
