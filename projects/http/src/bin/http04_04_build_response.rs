struct Response {
    status: u16,
    headers: Vec<(String, String)>,
    body: Vec<u8>,
}

impl Response {
    fn new(status: u16) -> Response {
        Response { status, headers: Vec::new(), body: Vec::new() }
    }

    fn header(mut self, name: &str, value: &str) -> Response {
        self.headers.push((name.to_string(), value.to_string()));
        self
    }

    fn body(mut self, bytes: impl Into<Vec<u8>>) -> Response {
        self.body = bytes.into();
        self
    }
}

fn not_found(code: &str) -> Response {
    let response = Response::new(404);
    response.header("Content-Type", "text/plain; charset=utf-8");
    response.body(format!("no parcel {code}"));
    response
}

fn main() {
    let response = not_found("CL-9999");
    println!("{} {:?}", response.status, response.headers);
    println!("{}", String::from_utf8_lossy(&response.body));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn has_the_status() {
        assert_eq!(not_found("CL-1").status, 404);
    }

    #[test]
    fn has_the_content_type() {
        let wanted = vec![("Content-Type".to_string(), "text/plain; charset=utf-8".to_string())];
        assert_eq!(not_found("CL-1").headers, wanted);
    }

    #[test]
    fn names_the_parcel() {
        assert_eq!(not_found("CL-9999").body, b"no parcel CL-9999");
        assert_eq!(not_found("CL-7").body, b"no parcel CL-7");
    }
}
