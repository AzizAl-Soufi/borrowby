enum Method { Get, Post, Other(String) }
struct Target { path: String }
struct Headers { lines: Vec<(String, String)> }
struct Request { method: Method, target: Target, headers: Headers }
#[derive(Debug, PartialEq)]
enum ParseError { BadRequest }

impl Headers {
    fn get(&self, name: &str) -> Option<&str> {
        let line = self.lines.iter().find(|(n, _)| n.eq_ignore_ascii_case(name))?;
        Some(&line.1)
    }

    fn add(&mut self, name: &str, value: &str) {
        self.lines.push((name.to_string(), value.to_string()));
    }
}

fn method(name: &str) -> Method {
    match name {
        "GET" => Method::Get,
        "POST" => Method::Post,
        other => Method::Other(other.to_string()),
    }
}

// HTTP/1.1: text
fn from_text(head: &str) -> Result<Request, ParseError> {
    let mut lines = head.split("\r\n");
    let mut parts = lines.next().unwrap_or("").split(' ');
    let (Some(verb), Some(path), Some("HTTP/1.1")) = (parts.next(), parts.next(), parts.next()) else {
        return Err(ParseError::BadRequest);
    };
    let mut headers = Headers { lines: Vec::new() };
    for line in lines.take_while(|line| !line.is_empty()) {
        let (name, value) = line.split_once(':').ok_or(ParseError::BadRequest)?;
        headers.add(name, value.trim());
    }
    Ok(Request { method: method(verb), target: Target { path: path.to_string() }, headers })
}

// HTTP/2 and HTTP/3: a list of fields, already decompressed
fn from_fields(fields: &[(&str, &str)]) -> Result<Request, ParseError> {
    todo!("pseudo-headers first, then ordinary fields")
}

fn handle(request: &Request) -> (u16, String) {
    let host = request.headers.get("Host").unwrap_or("unknown");
    match (&request.method, request.target.path.as_str()) {
        (Method::Get, "/parcels/CL-4821") => (200, format!("NORTH from {host}")),
        (Method::Post, "/scans") => (201, format!("recorded at {host}")),
        (Method::Other(name), _) => (501, name.clone()),
        _ => (404, String::new()),
    }
}

fn main() {
    let text = "GET /parcels/CL-4821 HTTP/1.1\r\nHost: depot.crateline.example\r\n\r\n";
    let fields = [(":method", "GET"), (":scheme", "https"), (":path", "/parcels/CL-4821"), (":authority", "depot.crateline.example")];
    for request in [from_text(text), from_fields(&fields)] {
        println!("{:?}", request.map(|request| handle(&request)));
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    type Fields<'a> = Vec<(&'a str, &'a str)>;

    const BASE: [(&str, &str); 3] = [(":method", "POST"), (":scheme", "https"), (":path", "/scans")];

    fn with(extra: &[(&'static str, &'static str)]) -> Fields<'static> {
        [&BASE[..], extra].concat()
    }

    fn run(fields: &[(&str, &str)]) -> Result<(u16, String), ParseError> {
        from_fields(fields).map(|request| handle(&request))
    }

    #[test]
    fn matches_the_text_front_end() {
        let text = "POST /scans HTTP/1.1\r\nHost: depot\r\n\r\n";
        let wanted = from_text(text).map(|request| handle(&request));
        assert_eq!(run(&with(&[(":authority", "depot")])), wanted);
        assert_eq!(run(&with(&[("host", "depot")])), wanted);
    }

    #[test]
    fn prefers_the_authority_to_a_host_field() {
        let fields = with(&[(":authority", "depot"), ("host", "other")]);
        assert_eq!(run(&fields), Ok((201, "recorded at depot".to_string())));
    }

    #[test]
    fn needs_method_scheme_and_path() {
        for missing in 0..3 {
            let mut fields = BASE.to_vec();
            fields.remove(missing);
            assert_eq!(run(&fields), Err(ParseError::BadRequest), "{fields:?}");
        }
        let empty = [(":method", "GET"), (":scheme", "https"), (":path", "")];
        assert_eq!(run(&empty), Err(ParseError::BadRequest));
    }

    #[test]
    fn rejects_repeated_and_unknown_pseudo_headers() {
        for extra in [(":path", "/scans"), (":method", "GET"), (":status", "200")] {
            assert_eq!(run(&with(&[extra])), Err(ParseError::BadRequest), "{extra:?}");
        }
    }

    #[test]
    fn rejects_a_late_pseudo_header() {
        let fields = with(&[("accept", "*/*"), (":authority", "depot")]);
        assert_eq!(run(&fields), Err(ParseError::BadRequest));
    }

    #[test]
    fn rejects_connection_fields() {
        for name in ["connection", "proxy-connection", "keep-alive", "transfer-encoding", "upgrade"] {
            assert_eq!(run(&with(&[(name, "x")])), Err(ParseError::BadRequest), "{name}");
        }
    }
}
