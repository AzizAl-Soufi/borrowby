use std::io::{self, BufRead, Write};

fn read_head(input: &mut impl BufRead) -> io::Result<Option<Vec<String>>> {
    let mut lines = Vec::new();
    loop {
        let mut line = String::new();
        if input.read_line(&mut line)? == 0 && lines.is_empty() {
            return Ok(None);
        }
        if !line.ends_with('\n') {
            return Err(io::ErrorKind::UnexpectedEof.into());
        }
        let line = line.trim_end();
        if line.is_empty() {
            return Ok(Some(lines));
        }
        lines.push(line.to_string());
    }
}

fn stays_open(head: &[String]) -> bool {
    let says = |wanted: &str| {
        let fields = head.iter().filter_map(|line| line.split_once(':'));
        let mut options = fields
            .filter(|(name, _)| name.eq_ignore_ascii_case("Connection"))
            .flat_map(|(_, value)| value.split(','));
        options.any(|option| option.trim().eq_ignore_ascii_case(wanted))
    };
    let new = head.first().is_some_and(|line| line.ends_with("HTTP/1.1"));
    !says("close") && (new || says("keep-alive"))
}

fn serve(input: &mut impl BufRead, output: &mut impl Write) -> io::Result<()> {
    if let Some(head) = read_head(input)? {
        let path = head.first().and_then(|line| line.split(' ').nth(1)).unwrap_or("/");
        write!(output, "HTTP/1.1 200 OK\r\n\r\n{path}")?;
        output.flush()?;
        if !stays_open(&head) {}
    }
    Ok(())
}

fn main() -> io::Result<()> {
    let mut input: &[u8] = b"GET /parcels/CL-4821 HTTP/1.1\r\n\r\nGET /scans HTTP/1.1\r\n\r\n";
    let mut output = Vec::new();
    serve(&mut input, &mut output)?;
    println!("{}", String::from_utf8_lossy(&output).matches("200 OK").count());
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    fn run(text: &str) -> (io::Result<()>, String) {
        let mut output = Vec::new();
        let result = serve(&mut text.as_bytes(), &mut output);
        (result, String::from_utf8(output).unwrap())
    }

    fn ok(path: &str) -> String {
        format!("HTTP/1.1 200 OK\r\nContent-Length: {}\r\n\r\n{path}", path.len())
    }

    #[test]
    fn answers_every_request() {
        let (result, output) = run("GET /a HTTP/1.1\r\n\r\nGET /scans HTTP/1.1\r\nHost: d\r\n\r\n");
        result.unwrap();
        assert_eq!(output, ok("/a") + &ok("/scans"));
    }

    #[test]
    fn a_silent_client_gets_nothing() {
        let (result, output) = run("");
        result.unwrap();
        assert_eq!(output, "");
    }

    #[test]
    fn stops_when_the_client_asks_to_close() {
        let (result, output) = run("GET /a HTTP/1.1\r\nConnection: close\r\n\r\nGET /b HTTP/1.1\r\n\r\n");
        result.unwrap();
        assert_eq!(output, ok("/a"));
    }

    #[test]
    fn stops_after_an_old_request() {
        let (result, output) = run("GET /a HTTP/1.0\r\n\r\nGET /b HTTP/1.0\r\n\r\n");
        result.unwrap();
        assert_eq!(output, ok("/a"));
    }

    #[test]
    fn reports_a_cut_request_after_a_good_one() {
        let (result, output) = run("GET /a HTTP/1.1\r\n\r\nGET /b HT");
        assert_eq!(result.unwrap_err().kind(), io::ErrorKind::UnexpectedEof);
        assert_eq!(output, ok("/a"));
    }
}
