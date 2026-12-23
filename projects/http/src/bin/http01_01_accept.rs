use std::io::{self, Read, Write};
use std::net::{TcpListener, TcpStream};
use std::thread;

fn receive(listener: &TcpListener) -> io::Result<String> {
    let text = String::new();
    // Accept one connection and read until the client closes it.
    Ok(text)
}

fn main() -> io::Result<()> {
    let listener = TcpListener::bind("127.0.0.1:0")?;
    let address = listener.local_addr()?;
    thread::scope(|scope| {
        scope.spawn(move || -> io::Result<()> {
            let mut scanner = TcpStream::connect(address)?;
            scanner.write_all(b"GET /parcels/CL-4821 HTTP/1.1\r\n\r\n")
        });
        println!("{:?}", receive(&listener)?);
        Ok(())
    })
}

#[cfg(test)]
mod tests {
    use super::*;

    use std::io::Write;
    use std::net::{TcpListener, TcpStream};
    use std::thread;

    fn exchange(parts: &[&[u8]]) -> String {
        let listener = TcpListener::bind("127.0.0.1:0").unwrap();
        let address = listener.local_addr().unwrap();
        thread::scope(|scope| {
            scope.spawn(move || {
                let mut scanner = TcpStream::connect(address).unwrap();
                for part in parts {
                    let _ = scanner.write_all(part);
                }
            });
            receive(&listener).unwrap()
        })
    }

    #[test]
    fn returns_what_the_client_sent() {
        assert_eq!(exchange(&[b"GET /parcels/CL-4821"]), "GET /parcels/CL-4821");
    }

    #[test]
    fn keeps_reading_after_the_first_line() {
        let text = exchange(&[b"GET /parcels/CL-4821 HTTP/1.1\r\n", b"Host: depot.crateline.example\r\n\r\n"]);
        assert_eq!(text, "GET /parcels/CL-4821 HTTP/1.1\r\nHost: depot.crateline.example\r\n\r\n");
    }

    #[test]
    fn keeps_reading_a_long_message() {
        let long = "CL-4821 ".repeat(2000);
        assert_eq!(exchange(&[long.as_bytes()]), long);
    }

    #[test]
    fn returns_nothing_for_a_silent_client() {
        assert_eq!(exchange(&[]), "");
    }
}
