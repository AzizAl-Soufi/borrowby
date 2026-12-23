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
        100 => "Continue",
        200 => "OK",
        204 => "No Content",
        304 => "Not Modified",
        _ => "",
    }
}

fn main() -> io::Result<()> {
    for status in [200, 204] {
        let response = Response { status, headers: Vec::new(), body: b"saved".to_vec() };
        let mut output = Vec::new();
        response.write_to(&mut output)?;
        println!("{:?}", String::from_utf8_lossy(&output));
    }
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

    fn answer(status: u16, body: &str) -> String {
        let headers = vec![("Server".to_string(), "depot".to_string())];
        text(&Response { status, headers, body: body.as_bytes().to_vec() })
    }

    #[test]
    fn no_content_has_only_a_head() {
        assert_eq!(answer(204, "saved"), "HTTP/1.1 204 No Content\r\nServer: depot\r\n\r\n");
    }

    #[test]
    fn not_modified_has_only_a_head() {
        assert_eq!(answer(304, "page"), "HTTP/1.1 304 Not Modified\r\nServer: depot\r\n\r\n");
    }

    #[test]
    fn interim_answers_have_only_a_head() {
        assert_eq!(answer(100, ""), "HTTP/1.1 100 Continue\r\nServer: depot\r\n\r\n");
        assert_eq!(answer(199, "x"), "HTTP/1.1 199 \r\nServer: depot\r\n\r\n");
    }

    #[test]
    fn other_answers_keep_their_body() {
        assert_eq!(answer(200, "ok"), "HTTP/1.1 200 OK\r\nServer: depot\r\nContent-Length: 2\r\n\r\nok");
    }

    #[test]
    fn an_empty_body_is_still_announced() {
        assert!(answer(200, "").ends_with("Content-Length: 0\r\n\r\n"));
    }
}
