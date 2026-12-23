use std::io::{self, Write};

struct Response {
    status: u16,
    headers: Vec<(String, String)>,
    body: Vec<u8>,
}

impl Response {
    fn new(status: u16) -> Response {
        Response { status, headers: Vec::new(), body: Vec::new() }
    }


    fn write_to(&self, output: &mut impl Write) -> io::Result<()> {
        todo!("status line, headers, length, empty line, body")
    }
}

fn reason(status: u16) -> &'static str {
    match status {
        200 => "OK",
        404 => "Not Found",
        _ => "",
    }
}

fn main() -> io::Result<()> {
    let mut response = Response::new(200);
    response.headers.push(("Content-Type".to_string(), "text/plain".to_string()));
    response.body = b"at NORTH".to_vec();

    let mut output = Vec::new();
    response.write_to(&mut output)?;
    println!("{:?}", String::from_utf8_lossy(&output));
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    fn text(response: &Response) -> String {
        let mut output = Vec::new();
        response.write_to(&mut output).unwrap();
        String::from_utf8(output).unwrap()
    }

    fn answer(status: u16, headers: &[(&str, &str)], body: &[u8]) -> Response {
        let mut response = Response::new(status);
        response.headers = headers.iter().map(|(n, v)| (n.to_string(), v.to_string())).collect();
        response.body = body.to_vec();
        response
    }

    #[test]
    fn writes_every_part_in_order() {
        let response = answer(200, &[("Content-Type", "text/plain"), ("Server", "depot")], b"ok");
        let wanted = "HTTP/1.1 200 OK\r\nContent-Type: text/plain\r\nServer: depot\r\nContent-Length: 2\r\n\r\nok";
        assert_eq!(text(&response), wanted);
    }

    #[test]
    fn announces_an_empty_body() {
        assert_eq!(text(&answer(404, &[], b"")), "HTTP/1.1 404 Not Found\r\nContent-Length: 0\r\n\r\n");
    }

    #[test]
    fn counts_bytes() {
        assert!(text(&answer(200, &[], "Köln".as_bytes())).contains("Content-Length: 5\r\n"));
    }

    #[test]
    fn ignores_a_length_from_the_caller() {
        let response = answer(200, &[("content-LENGTH", "99")], b"ok");
        assert_eq!(text(&response), "HTTP/1.1 200 OK\r\nContent-Length: 2\r\n\r\nok");
    }

    struct Narrow(Vec<u8>);

    impl Write for Narrow {
        fn write(&mut self, buf: &[u8]) -> io::Result<usize> {
            let n = buf.len().min(5);
            self.0.extend_from_slice(&buf[..n]);
            Ok(n)
        }

        fn flush(&mut self) -> io::Result<()> {
            Ok(())
        }
    }

    #[test]
    fn sends_everything_to_a_slow_connection() {
        let mut output = Narrow(Vec::new());
        answer(200, &[], b"CL-4821@NORTH").write_to(&mut output).unwrap();
        assert!(output.0.ends_with(b"Content-Length: 13\r\n\r\nCL-4821@NORTH"));
    }

    #[test]
    fn reports_a_failed_write() {
        let mut space = [0u8; 4];
        let mut output = &mut space[..];
        assert!(answer(200, &[], b"ok").write_to(&mut output).is_err());
    }
}
