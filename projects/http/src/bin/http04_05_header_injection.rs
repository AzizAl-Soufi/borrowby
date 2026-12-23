use std::io::{self, Write};

struct Response {
    status: u16,
    headers: Vec<(String, String)>,
    body: Vec<u8>,
}

#[derive(Debug, PartialEq)]
enum HeaderError {
    BadName,
    BadValue,
}

fn is_token(name: &str) -> bool {
    !name.is_empty() && name.bytes().all(|b| b.is_ascii_alphanumeric() || b"!#$%&'*+-.^_|~".contains(&b) || b == 96)
}

impl Response {
    fn new(status: u16) -> Response {
        Response { status, headers: Vec::new(), body: Vec::new() }
    }


    fn header(mut self, name: &str, value: &str) -> Result<Response, HeaderError> {
        self.headers.push((name.to_string(), value.to_string()));
        Ok(self)
    }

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
        303 => "See Other",
        _ => "",
    }
}

fn redirect(code: &str) -> Result<Response, HeaderError> {
    Response::new(303).header("Location", &format!("/parcels/{code}"))
}

fn main() -> io::Result<()> {
    for code in ["CL-4821", "CL-4821\r\nSet-Cookie: depot=pim"] {
        match redirect(code) {
            Ok(response) => {
                let mut output = Vec::new();
                response.write_to(&mut output)?;
                println!("{:?}", String::from_utf8_lossy(&output));
            }
            Err(error) => println!("refused: {error:?}"),
        }
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    fn add(name: &str, value: &str) -> Result<usize, HeaderError> {
        Response::new(200).header(name, value).map(|response| response.headers.len())
    }

    #[test]
    fn accepts_ordinary_headers() {
        assert_eq!(add("Location", "/parcels/CL-4821"), Ok(1));
        assert_eq!(add("X-Note", "left at: door\t3 in Köln"), Ok(1));
        assert_eq!(add("X-Empty", ""), Ok(1));
    }

    #[test]
    fn refuses_a_crlf() {
        assert_eq!(redirect("CL-1\r\nSet-Cookie: a=b").err(), Some(HeaderError::BadValue));
    }

    #[test]
    fn refuses_each_byte_alone() {
        for value in ["a\rb", "a\nb", "a\0b", "end\n"] {
            assert_eq!(add("X-Note", value), Err(HeaderError::BadValue), "{value:?}");
        }
    }

    #[test]
    fn refuses_a_bad_name() {
        for name in ["", "Set Cookie", "Host:", "X\r\nY"] {
            assert_eq!(add(name, "ok"), Err(HeaderError::BadName), "{name:?}");
        }
    }
}
