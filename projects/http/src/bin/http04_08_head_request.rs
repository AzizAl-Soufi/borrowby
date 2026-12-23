use std::io::{self, Write};

#[derive(PartialEq)]
enum Method {
    Get,
    Head,
}

struct Response {
    status: u16,
    headers: Vec<(String, String)>,
    body: Vec<u8>,
}

impl Response {
    fn write_head(&self, output: &mut impl Write) -> io::Result<()> {
        write!(output, "HTTP/1.1 {} {}\r\n", self.status, reason(self.status))?;
        for (name, value) in &self.headers {
            write!(output, "{name}: {value}\r\n")?;
        }
        write!(output, "Content-Length: {}\r\n\r\n", self.body.len())
    }

    fn write_to(&self, output: &mut impl Write) -> io::Result<()> {
        self.write_head(output)?;
        output.write_all(&self.body)
    }
}

fn reason(status: u16) -> &'static str {
    match status {
        200 => "OK",
        _ => "",
    }
}

fn respond(method: &Method, mut response: Response, output: &mut impl Write) -> io::Result<()> {
    if *method == Method::Head {
        response.body.clear();
    }
    response.write_to(output)
}

fn main() -> io::Result<()> {
    for method in [Method::Get, Method::Head] {
        let response = Response { status: 200, headers: Vec::new(), body: b"at NORTH".to_vec() };
        let mut output = Vec::new();
        respond(&method, response, &mut output)?;
        println!("{:?}", String::from_utf8_lossy(&output));
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    fn sent(method: Method, status: u16, body: &str) -> String {
        let headers = vec![("Content-Type".to_string(), "text/plain".to_string())];
        let response = Response { status, headers, body: body.as_bytes().to_vec() };
        let mut output = Vec::new();
        respond(&method, response, &mut output).unwrap();
        String::from_utf8(output).unwrap()
    }

    #[test]
    fn get_has_the_body() {
        let wanted = "HTTP/1.1 200 OK\r\nContent-Type: text/plain\r\nContent-Length: 8\r\n\r\nat NORTH";
        assert_eq!(sent(Method::Get, 200, "at NORTH"), wanted);
    }

    #[test]
    fn head_has_the_same_head() {
        let wanted = "HTTP/1.1 200 OK\r\nContent-Type: text/plain\r\nContent-Length: 8\r\n\r\n";
        assert_eq!(sent(Method::Head, 200, "at NORTH"), wanted);
    }

    #[test]
    fn head_of_an_empty_body() {
        assert!(sent(Method::Head, 200, "").ends_with("Content-Length: 0\r\n\r\n"));
    }
}
