use std::collections::HashMap;
use std::io::{self, BufRead, Read, Write};
use std::sync::Mutex;

const MAX_BODY: u64 = 1000;

#[derive(Clone)]
struct Response { status: u16, headers: Vec<(String, String)>, body: Vec<u8> }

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
    // Status line, headers, Content-Length and the empty line.
    fn write_head(&self, output: &mut impl Write) -> io::Result<()> {
        let reason = match self.status {
            200 => "OK", 201 => "Created", 400 => "Bad Request", 404 => "Not Found",
            405 => "Method Not Allowed", 409 => "Conflict", 413 => "Content Too Large",
            501 => "Not Implemented", _ => "",
        };
        write!(output, "HTTP/1.1 {} {reason}\r\n", self.status)?;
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

fn valid_code(code: &str) -> bool {
    code.strip_prefix("CL-").is_some_and(|d| d.len() == 4 && d.bytes().all(|b| b.is_ascii_digit()))
}

struct Scan { hub: String }

#[derive(Default)]
struct State { scans: HashMap<String, Vec<Scan>>, answered: HashMap<String, (Vec<u8>, Response)> }

#[derive(Default)]
struct Store { state: Mutex<State> }

impl Store {
    fn last_hub(&self, code: &str) -> Option<String> {
        let state = self.state.lock().unwrap();
        state.scans.get(code)?.last().map(|scan| scan.hub.clone())
    }

    // The whole answer to POST /scans: 201, 400 or 409.
    fn post_scan(&self, id: Option<&str>, body: &[u8]) -> Response {
        let mut state = self.state.lock().unwrap();
        if let Some((first, answer)) = id.and_then(|id| state.answered.get(id)) {
            return if first == body { answer.clone() } else { Response::new(409) };
        }
        let scan = std::str::from_utf8(body).ok().and_then(|text| text.split_once('@'));
        let Some((code, hub)) = scan.filter(|(code, hub)| {
            valid_code(code) && !hub.is_empty() && hub.bytes().all(|b| b.is_ascii_uppercase())
        }) else {
            return Response::new(400);
        };
        state.scans.entry(code.to_string()).or_default().push(Scan { hub: hub.to_string() });
        let answer = Response::new(201).body(format!("recorded {code}@{hub}"));
        if let Some(id) = id {
            state.answered.insert(id.to_string(), (body.to_vec(), answer.clone()));
        }
        answer
    }
}

// The lines of one head. None: the client closed or timed out between requests.
// A head that is cut off or longer than 8000 bytes gives UnexpectedEof.
fn read_head(input: &mut impl BufRead) -> io::Result<Option<Vec<String>>> {
    let mut input = Read::take(input, 8000);
    let (mut lines, mut line) = (Vec::new(), Vec::new());
    loop {
        line.clear();
        if let Err(error) = input.read_until(b'\n', &mut line) {
            let timeout = matches!(error.kind(), io::ErrorKind::WouldBlock | io::ErrorKind::TimedOut);
            let idle = lines.is_empty() && line.is_empty();
            return if timeout && idle { Ok(None) } else { Err(error) };
        }
        if line.is_empty() && lines.is_empty() {
            return Ok(None);
        }
        let text = line.strip_suffix(b"\r\n").ok_or(io::ErrorKind::UnexpectedEof)?;
        if text.is_empty() {
            return Ok(Some(lines));
        }
        lines.push(String::from_utf8_lossy(text).into_owned());
    }
}

fn serve_connection(input: &mut impl BufRead, output: &mut impl Write, store: &Store) -> io::Result<()> {
    todo!()
}

fn main() -> io::Result<()> {
    let store = Store::default();
    let text = "POST /scans HTTP/1.1\r\nHost: depot\r\nContent-Length: 13\r\n\r\nCL-4821@NORTH\
                GET /parcels/CL-4821 HTTP/1.1\r\nHost: depot\r\n\r\n";
    let mut output = Vec::new();
    serve_connection(&mut text.as_bytes(), &mut output, &store)?;
    println!("{:?}", String::from_utf8_lossy(&output));
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    use std::collections::VecDeque;
    use std::io::{BufReader, ErrorKind};

    struct Pieces {
        parts: VecDeque<Vec<u8>>,
    }

    impl Pieces {
        fn new(parts: &[&str]) -> Pieces {
            Pieces { parts: parts.iter().map(|part| part.as_bytes().to_vec()).collect() }
        }
    }

    impl Read for Pieces {
        fn read(&mut self, buf: &mut [u8]) -> io::Result<usize> {
            let Some(mut piece) = self.parts.pop_front() else { return Ok(0) };
            let n = piece.len().min(buf.len());
            buf[..n].copy_from_slice(&piece[..n]);
            piece.drain(..n);
            if !piece.is_empty() {
                self.parts.push_front(piece);
            }
            Ok(n)
        }
    }

    // Fails instead of letting a server loop run for ever.
    struct Guard { input: Pieces, failure: Option<ErrorKind>, calls: u32 }

    impl Read for Guard {
        fn read(&mut self, buf: &mut [u8]) -> io::Result<usize> {
            self.calls += 1;
            assert!(self.calls < 1000, "the server keeps reading after the end");
            match self.input.read(buf)? {
                0 => self.failure.map_or(Ok(0), |kind| Err(kind.into())),
                n => Ok(n),
            }
        }
    }

    fn feed(parts: &[&str], failure: Option<ErrorKind>, store: &Store) -> (io::Result<()>, String) {
        let mut input = BufReader::new(Guard { input: Pieces::new(parts), failure, calls: 0 });
        let mut output = Vec::new();
        let result = serve_connection(&mut input, &mut output, store);
        (result, String::from_utf8(output).unwrap())
    }

    fn run(store: &Store, text: &str) -> String {
        let (result, output) = feed(&[text], None, store);
        result.unwrap();
        output
    }

    fn req(line: &str, fields: &str, body: &str) -> String {
        let length = if body.is_empty() { String::new() } else { format!("Content-Length: {}\r\n", body.len()) };
        format!("{line} HTTP/1.1\r\nHost: depot\r\n{fields}{length}\r\n{body}")
    }

    fn answer(status: &str, fields: &str, body: &str) -> String {
        format!("HTTP/1.1 {status}\r\n{fields}Content-Length: {}\r\n\r\n{body}", body.len())
    }

    fn empty(status: &str) -> String {
        answer(status, "", "")
    }

    fn refusal(status: &str) -> String {
        answer(status, "Connection: close\r\n", "")
    }

    fn hub(name: &str) -> String {
        answer("200 OK", "Content-Type: text/plain\r\n", name)
    }

    fn created(scan: &str) -> String {
        answer("201 Created", "", &format!("recorded {scan}"))
    }

    fn get() -> String {
        req("GET /parcels/CL-4821", "", "")
    }

    #[test]
    fn records_and_looks_up_on_one_connection() {
        let text = get() + &req("POST /scans", "", "CL-4821@NORTH") + &get() + &req("GET /parcels/48", "", "") + &req("GET /vans", "", "");
        let wanted = empty("404 Not Found") + &created("CL-4821@NORTH") + &hub("NORTH") + &empty("400 Bad Request") + &empty("404 Not Found");
        assert_eq!(run(&Store::default(), &text), wanted);
    }

    #[test]
    fn passes_the_scan_id_on() {
        let post = |body| req("POST /scans", "scan-id: a1\r\n", body);
        let text = post("CL-4821@NORTH") + &post("CL-4821@NORTH") + &post("CL-4821@SOUTH") + &get();
        let wanted = created("CL-4821@NORTH").repeat(2) + &empty("409 Conflict") + &hub("NORTH");
        assert_eq!(run(&Store::default(), &text), wanted);
    }

    #[test]
    fn leaves_out_the_body_for_head() {
        let store = Store::default();
        store.post_scan(None, b"CL-4821@NORTH");
        let text = req("HEAD /parcels/CL-4821", "", "") + &get();
        let head = hub("NORTH").replace("\r\n\r\nNORTH", "\r\n\r\n");
        assert_eq!(run(&store, &text), head + &hub("NORTH"));
    }

    #[test]
    fn names_the_allowed_methods_and_keeps_going() {
        let text = req("POST /parcels/CL-4821", "", "xyz") + &req("DELETE /scans", "", "") + &get();
        let wanted = answer("405 Method Not Allowed", "Allow: GET, HEAD\r\n", "")
            + &answer("405 Method Not Allowed", "Allow: POST\r\n", "")
            + &empty("404 Not Found");
        assert_eq!(run(&Store::default(), &text), wanted);
    }

    #[test]
    fn closes_when_asked() {
        let closing = req("GET /x", "Connection: TE, Close\r\n", "") + &get();
        assert_eq!(run(&Store::default(), &closing), refusal("404 Not Found"));
        let old = "GET /x HTTP/1.0\r\n\r\nGET /x HTTP/1.0\r\n\r\n";
        assert_eq!(run(&Store::default(), old), refusal("404 Not Found"));
    }

    #[test]
    fn limits_the_body() {
        let store = Store::default();
        let fits = req("POST /scans", "", &"x".repeat(1000)) + &get();
        assert_eq!(run(&store, &fits), empty("400 Bad Request") + &empty("404 Not Found"));
        for length in ["1001", "99999999999999999999"] {
            let text = format!("POST /scans HTTP/1.1\r\nHost: depot\r\nContent-Length: {length}\r\n\r\n") + &get();
            assert_eq!(run(&store, &text), refusal("413 Content Too Large"));
        }
    }

    #[test]
    fn refuses_requests_it_cannot_trust() {
        let store = Store::default();
        let bad = refusal("400 Bad Request");
        for head in ["\r\n", "GET /x\r\n", "GET /x HTTP/2.0\r\nHost: d\r\n", "GET /x HTTP/1.1\r\n",
            "GET /x HTTP/1.1\r\nHost: d\r\nHost: d\r\n", "GET /x HTTP/1.1\r\nHost : d\r\n",
            "GET /x HTTP/1.1\r\nHost: d\r\nnonsense\r\n", "GET /x HTTP/1.1\r\nHost: d\r\nContent-Length: +1\r\n",
            "GET /x HTTP/1.1\r\nHost: d\r\nContent-Length: 0\r\nContent-Length: 0\r\n"] {
            assert_eq!(run(&store, &format!("{head}\r\n{}", get())), bad, "{head:?}");
        }
        let coded = req("POST /scans", "Transfer-Encoding: chunked\r\n", "") + &get();
        assert_eq!(run(&store, &coded), refusal("501 Not Implemented"));
    }

    #[test]
    fn refuses_input_that_is_cut_off() {
        let store = Store::default();
        let whole = req("POST /scans", "", "CL-4821@NORTH");
        for end in [5, 30, whole.len() - 1] {
            assert_eq!(run(&store, &whole[..end]), refusal("400 Bad Request"), "{end}");
        }
        assert_eq!(run(&store, &get()), empty("404 Not Found"));
    }

    #[test]
    fn works_with_pieces() {
        let store = Store::default();
        let parts = ["POST /sc", "ans HTTP/1.1\r\nHost: d\r\nContent-Le", "ngth: 13\r\n\r\nCL-48", "21@NORTH"];
        let (result, output) = feed(&parts, None, &store);
        result.unwrap();
        assert_eq!(output, created("CL-4821@NORTH"));
    }

    #[test]
    fn ends_on_idle_and_passes_errors_on() {
        let store = Store::default();
        let (result, output) = feed(&[], Some(ErrorKind::TimedOut), &store);
        assert!(result.is_ok() && output.is_empty());
        let (result, output) = feed(&[], Some(ErrorKind::ConnectionReset), &store);
        assert_eq!(result.unwrap_err().kind(), ErrorKind::ConnectionReset);
        assert!(output.is_empty());
    }
}
