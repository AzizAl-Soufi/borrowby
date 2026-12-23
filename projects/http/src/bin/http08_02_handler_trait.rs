use std::io::{self, Write};

enum Method { Get, Post }
struct Target { path: String }
struct Request { method: Method, target: Target }
struct Response { status: u16, body: Vec<u8> }

impl Response {
    fn new(status: u16) -> Response {
        Response { status, body: Vec::new() }
    }

    fn body(mut self, bytes: impl Into<Vec<u8>>) -> Response {
        self.body = bytes.into();
        self
    }

    fn write_to(&self, output: &mut impl Write) -> io::Result<()> {
        write!(output, "HTTP/1.1 {}\r\nContent-Length: {}\r\n\r\n", self.status, self.body.len())?;
        output.write_all(&self.body)
    }
}

trait Handler {
    fn handle(&self, request: &Request, body: &[u8]) -> Response;
}

// Let every suitable closure be a Handler.

fn answer_all(handler: &impl Handler, requests: &[(Request, Vec<u8>)], output: &mut impl Write) -> io::Result<()> {
    todo!("one answer for each request, in order")
}

fn main() -> io::Result<()> {
    let depot = |request: &Request, body: &[u8]| match request.method {
        Method::Get => Response::new(200).body(request.target.path.as_str()),
        Method::Post => Response::new(201).body(body),
    };
    let requests = [
        (Request { method: Method::Get, target: Target { path: "/parcels/CL-4821".to_string() } }, Vec::new()),
        (Request { method: Method::Post, target: Target { path: "/scans".to_string() } }, b"CL-4821@NORTH".to_vec()),
    ];
    let mut output = Vec::new();
    answer_all(&depot, &requests, &mut output)?;
    println!("{:?}", String::from_utf8_lossy(&output));
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    struct Fixed(u16);

    impl Handler for Fixed {
        fn handle(&self, _request: &Request, _body: &[u8]) -> Response {
            Response::new(self.0)
        }
    }

    fn get(path: &str, body: &str) -> (Request, Vec<u8>) {
        let target = Target { path: path.to_string() };
        (Request { method: Method::Get, target }, body.as_bytes().to_vec())
    }

    fn run(handler: &impl Handler, requests: &[(Request, Vec<u8>)]) -> String {
        let mut output = Vec::new();
        answer_all(handler, requests, &mut output).unwrap();
        String::from_utf8(output).unwrap()
    }

    #[test]
    fn a_closure_answers() {
        let depot = String::from("NORTH");
        let handler = move |request: &Request, _: &[u8]| {
            Response::new(200).body(format!("{depot} {}", request.target.path))
        };
        assert_eq!(run(&handler, &[get("/a", "")]), "HTTP/1.1 200\r\nContent-Length: 8\r\n\r\nNORTH /a");
    }

    #[test]
    fn a_struct_still_answers() {
        assert_eq!(run(&Fixed(404), &[get("/a", "")]), "HTTP/1.1 404\r\nContent-Length: 0\r\n\r\n");
    }

    #[test]
    fn each_request_gets_its_own_body_in_order() {
        let echo = |_: &Request, body: &[u8]| Response::new(200).body(body);
        let text = run(&echo, &[get("/a", "one"), get("/b", "three")]);
        let first = "HTTP/1.1 200\r\nContent-Length: 3\r\n\r\none";
        let second = "HTTP/1.1 200\r\nContent-Length: 5\r\n\r\nthree";
        assert_eq!(text, format!("{first}{second}"));
    }

    #[test]
    fn no_requests_give_no_answers() {
        assert_eq!(run(&Fixed(200), &[]), "");
    }
}
