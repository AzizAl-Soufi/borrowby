use std::io::{self, Write};

struct Response {
    status: u16,
    headers: Vec<(String, String)>,
    body: Vec<u8>,
}

impl Response {
    fn write_to(&self, output: &mut impl Write) -> io::Result<()> {
        write!(output, "HTTP/1.1 {} {}\r\n", self.status, reason(self.status))?;
        for (name, value) in &self.headers {
            write!(output, "{name}: {value}\r\n")?;
        }
        write!(output, "Content-Length: {}\r\n\r\n", self.body.len())?;
        output.write_all(&self.body)
    }
}

fn reason(status: u16) -> &'static str {
    match status {
        200 => "OK",
        _ => "",
    }
}

// Counts how often the answer is handed to the connection.
#[derive(Default)]
struct Counter {
    calls: u32,
    bytes: Vec<u8>,
}

impl Write for Counter {
    fn write(&mut self, buf: &[u8]) -> io::Result<usize> {
        self.calls += 1;
        self.bytes.extend_from_slice(buf);
        Ok(buf.len())
    }

    fn flush(&mut self) -> io::Result<()> {
        Ok(())
    }
}

fn send(response: &Response, output: &mut impl Write) -> io::Result<()> {
    response.write_to(output)
}

fn main() -> io::Result<()> {
    let headers = vec![("Server".to_string(), "depot".to_string())];
    let response = Response { status: 200, headers, body: b"ok".to_vec() };
    let mut output = Counter::default();
    send(&response, &mut output)?;
    println!("{} bytes in {} call", output.bytes.len(), output.calls);
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    fn answer() -> Response {
        let headers = vec![("Server".to_string(), "depot".to_string())];
        Response { status: 200, headers, body: b"CL-4821 NORTH".to_vec() }
    }

    struct Gone;

    impl Write for Gone {
        fn write(&mut self, _buf: &[u8]) -> io::Result<usize> {
            Err(io::ErrorKind::BrokenPipe.into())
        }

        fn flush(&mut self) -> io::Result<()> {
            Ok(())
        }
    }

    #[test]
    fn writes_once() {
        let mut output = Counter::default();
        send(&answer(), &mut output).unwrap();
        assert_eq!(output.calls, 1);
    }

    #[test]
    fn sends_the_whole_answer() {
        let mut output = Counter::default();
        send(&answer(), &mut output).unwrap();
        let wanted = "HTTP/1.1 200 OK\r\nServer: depot\r\nContent-Length: 13\r\n\r\nCL-4821 NORTH";
        assert_eq!(output.bytes, wanted.as_bytes());
    }

    #[test]
    fn reports_a_lost_connection() {
        let error = send(&answer(), &mut Gone).unwrap_err();
        assert_eq!(error.kind(), io::ErrorKind::BrokenPipe);
    }
}
