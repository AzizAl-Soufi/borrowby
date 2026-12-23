use std::io::{self, BufRead, Read};

// The announced length of the next request, or None at the end of input.
fn next_length(input: &mut impl BufRead) -> io::Result<Option<u64>> {
    let mut line = String::new();
    let mut length = 0;
    if input.read_line(&mut line)? == 0 {
        return Ok(None);
    }
    while line != "\r\n" {
        if let Some(value) = line.trim_end().strip_prefix("Content-Length: ") {
            length = value.parse().map_err(|_| io::ErrorKind::InvalidData)?;
        }
        line.clear();
        if input.read_line(&mut line)? == 0 {
            return Err(io::ErrorKind::UnexpectedEof.into());
        }
    }
    Ok(Some(length))
}

fn read_bodies(mut input: impl BufRead) -> io::Result<Vec<Vec<u8>>> {
    let mut bodies = Vec::new();
    while let Some(length) = next_length(&mut input)? {
        let mut body = Vec::new();
        input.take(length).read_to_end(&mut body)?;
        if (body.len() as u64) < length {
            return Err(io::ErrorKind::UnexpectedEof.into());
        }
        bodies.push(body);
    }
    Ok(bodies)
}

fn main() -> io::Result<()> {
    let input: &[u8] = b"POST /scans HTTP/1.1\r\nContent-Length: 6\r\n\r\nCL-1@A";
    for body in read_bodies(input)? {
        println!("{}", String::from_utf8_lossy(&body));
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    fn bodies(input: &[u8]) -> io::Result<Vec<Vec<u8>>> {
        read_bodies(input)
    }

    #[test]
    fn reads_two_requests_in_a_row() {
        let found = bodies(b"A\r\nContent-Length: 6\r\n\r\nCL-1@AB\r\nContent-Length: 6\r\n\r\nCL-2@B").unwrap();
        assert_eq!(found, [b"CL-1@A", b"CL-2@B"]);
    }

    #[test]
    fn handles_a_request_without_a_body() {
        let found = bodies(b"A\r\n\r\nB\r\nContent-Length: 2\r\n\r\nok").unwrap();
        assert_eq!(found, [&b""[..], b"ok"]);
    }

    #[test]
    fn finds_nothing_in_an_empty_input() {
        assert!(bodies(b"").unwrap().is_empty());
    }

    #[test]
    fn refuses_a_cut_body() {
        let error = bodies(b"A\r\nContent-Length: 9\r\n\r\nCL").unwrap_err();
        assert_eq!(error.kind(), io::ErrorKind::UnexpectedEof);
    }
}
