use std::io::{self, BufRead, Write};

const MAX_BODY: u64 = 1000;

// None: the client closed or timed out before a new request began.
fn read_head(input: &mut impl BufRead) -> io::Result<Option<Vec<String>>> {
    let mut lines = Vec::new();
    let mut line = Vec::new();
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
        let Some(text) = line.strip_suffix(b"\r\n") else {
            return Err(io::ErrorKind::UnexpectedEof.into());
        };
        if text.is_empty() {
            return Ok(Some(lines));
        }
        lines.push(String::from_utf8_lossy(text).into_owned());
    }
}

fn serve_connection(input: &mut impl BufRead, output: &mut impl Write, most: usize) -> io::Result<()> {
    todo!()
}

fn main() -> io::Result<()> {
    let mut input: &[u8] = b"POST /scans HTTP/1.1\r\nContent-Length: 13\r\n\r\nCL-4821@NORTH";
    let mut output = Vec::new();
    serve_connection(&mut input, &mut output, 10)?;
    println!("{:?}", String::from_utf8_lossy(&output));
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    use std::collections::VecDeque;
    use std::io::{BufReader, ErrorKind, Read};

    struct Script { steps: VecDeque<Result<&'static str, ErrorKind>> }

    impl Read for Script {
        fn read(&mut self, buf: &mut [u8]) -> io::Result<usize> {
            match self.steps.pop_front() {
                None => Ok(0),
                Some(Err(kind)) => Err(kind.into()),
                Some(Ok(text)) => {
                    buf[..text.len()].copy_from_slice(text.as_bytes());
                    Ok(text.len())
                }
            }
        }
    }

    fn script(steps: &[Result<&'static str, ErrorKind>], most: usize) -> (io::Result<()>, String) {
        let mut input = BufReader::new(Script { steps: steps.iter().copied().collect() });
        let mut output = Vec::new();
        let result = serve_connection(&mut input, &mut output, most);
        (result, String::from_utf8(output).unwrap())
    }

    fn run(text: &'static str) -> String {
        let (result, output) = script(&[Ok(text)], 10);
        result.unwrap();
        output
    }

    fn ok(body: &str) -> String {
        format!("HTTP/1.1 200 OK\r\nContent-Length: {}\r\n\r\n{body}", body.len())
    }

    fn last(body: &str) -> String {
        ok(body).replace("OK\r\n", "OK\r\nConnection: close\r\n")
    }

    fn refusal(status: &str) -> String {
        format!("HTTP/1.1 {status}\r\nConnection: close\r\nContent-Length: 0\r\n\r\n")
    }

    const GET: &str = "GET /a HTTP/1.1\r\n\r\n";

    #[test]
    fn reads_each_body_before_the_next_request() {
        let parts = [Ok("POST /scans HTTP/1.1\r\ncontent-length: 13\r\n\r\nCL-48"), Ok("21@NORTH"), Ok(GET)];
        let (result, output) = script(&parts, 10);
        result.unwrap();
        assert_eq!(output, ok("POST /scans 13") + &ok("GET /a 0"));
    }

    #[test]
    fn closes_when_the_client_asks() {
        let text = "GET /a HTTP/1.1\r\nConnection: TE, Close\r\n\r\nGET /b HTTP/1.1\r\n\r\n";
        assert_eq!(run(text), last("GET /a 0"));
        assert_eq!(run("GET /a HTTP/1.0\r\n\r\nGET /b HTTP/1.0\r\n\r\n"), last("GET /a 0"));
        let kept = "GET /a HTTP/1.0\r\nConnection: keep-alive\r\n\r\n";
        assert_eq!(run(kept), ok("GET /a 0"));
    }

    #[test]
    fn closes_after_the_last_allowed_request() {
        let (result, output) = script(&[Ok(GET), Ok(GET), Ok(GET)], 2);
        result.unwrap();
        assert_eq!(output, ok("GET /a 0") + &last("GET /a 0"));
    }

    #[test]
    fn an_idle_end_writes_nothing() {
        for steps in [&[][..], &[Err(ErrorKind::WouldBlock)][..], &[Err(ErrorKind::TimedOut)][..]] {
            let (result, output) = script(steps, 10);
            result.unwrap();
            assert_eq!(output, "");
        }
    }

    #[test]
    fn refuses_broken_requests() {
        let bad = refusal("400 Bad Request");
        assert_eq!(run("GET /a\r\n\r\n"), bad);
        assert_eq!(run("\r\n"), bad);
        assert_eq!(run("GET /a HTTP/1.1\r\nHost\r\n\r\n"), bad);
        assert_eq!(run("POST /a HTTP/1.1\r\nContent-Length: +1\r\n\r\nx"), bad);
        assert_eq!(run("POST /a HTTP/1.1\r\nContent-Length: 1\r\nContent-Length: 1\r\n\r\nx"), bad);
    }

    #[test]
    fn an_early_end_is_a_bad_request() {
        assert_eq!(run("GET /a HT"), refusal("400 Bad Request"));
        assert_eq!(run("POST /a HTTP/1.1\r\nContent-Length: 5\r\n\r\nab"), refusal("400 Bad Request"));
    }

    #[test]
    fn a_stalled_request_times_out() {
        let head = "POST /a HTTP/1.1\r\nContent-Length: 5\r\n\r\n";
        for steps in [[Ok("GET /a HT"), Err(ErrorKind::TimedOut)], [Ok(head), Err(ErrorKind::WouldBlock)]] {
            let (result, output) = script(&steps, 10);
            result.unwrap();
            assert_eq!(output, refusal("408 Request Timeout"));
        }
    }

    #[test]
    fn refuses_bodies_it_will_not_read() {
        let large = "POST /a HTTP/1.1\r\nContent-Length: 1001\r\n\r\n";
        assert_eq!(run(large), refusal("413 Content Too Large"));
        let huge = "POST /a HTTP/1.1\r\nContent-Length: 99999999999999999999\r\n\r\n";
        assert_eq!(run(huge), refusal("413 Content Too Large"));
        let chunked = "POST /a HTTP/1.1\r\nTransfer-Encoding: chunked\r\n\r\n0\r\n\r\n";
        assert_eq!(run(chunked), refusal("501 Not Implemented"));
    }

    #[test]
    fn passes_other_errors_on() {
        let (result, output) = script(&[Ok("GET /a"), Err(ErrorKind::ConnectionReset)], 10);
        assert_eq!(result.unwrap_err().kind(), ErrorKind::ConnectionReset);
        assert_eq!(output, "");
    }
}
