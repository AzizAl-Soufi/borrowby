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

fn serve(input: &mut impl BufRead, output: &mut impl Write, most: usize) -> io::Result<()> {
    while let Some(head) = read_head(input)? {
        let path = head.first().and_then(|line| line.split(' ').nth(1)).unwrap_or("/");
        write!(output, "HTTP/1.1 200 OK\r\nContent-Length: {}\r\n\r\n{path}", path.len())?;
        output.flush()?;
        if !stays_open(&head) {
            break;
        }
    }
    Ok(())
}

fn main() -> io::Result<()> {
    let mut input: &[u8] = b"GET /a HTTP/1.1\r\n\r\nGET /b HTTP/1.1\r\n\r\n";
    let mut output = Vec::new();
    serve(&mut input, &mut output, 1)?;
    println!("{:?}", String::from_utf8_lossy(&output));
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    fn run(mut input: &[u8], most: usize) -> (String, usize) {
        let mut output = Vec::new();
        serve(&mut input, &mut output, most).unwrap();
        (String::from_utf8(output).unwrap(), input.len())
    }

    const ONE: &str = "GET /a HTTP/1.1\r\n\r\n";
    const BYE: &str = "GET /a HTTP/1.1\r\nConnection: close\r\n\r\n";
    const KEPT: &str = "HTTP/1.1 200 OK\r\nContent-Length: 2\r\n\r\n/a";
    const LAST: &str = "HTTP/1.1 200 OK\r\nConnection: close\r\nContent-Length: 2\r\n\r\n/a";

    #[test]
    fn an_ordinary_answer_keeps_quiet_about_closing() {
        assert_eq!(run(ONE.as_bytes(), 5).0, KEPT);
    }

    #[test]
    fn announces_a_close_that_the_client_asked_for() {
        assert_eq!(run(BYE.as_bytes(), 5).0, LAST);
    }

    #[test]
    fn announces_the_last_allowed_answer() {
        assert_eq!(run(ONE.repeat(2).as_bytes(), 2).0, KEPT.to_string() + LAST);
    }

    #[test]
    fn reads_nothing_after_the_last_answer() {
        let (output, unread) = run(ONE.repeat(3).as_bytes(), 1);
        assert_eq!(output, LAST);
        assert_eq!(unread, 2 * ONE.len());
    }

    #[test]
    fn reads_nothing_after_the_client_said_close() {
        let text = BYE.to_string() + ONE;
        assert_eq!(run(text.as_bytes(), 5).1, ONE.len());
    }
}
