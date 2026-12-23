use std::io::{self, BufRead, Read};

fn read_line(input: &mut impl BufRead) -> io::Result<String> {
    let mut line = Vec::new();
    input.read_until(b'\n', &mut line)?;
    if line.pop() != Some(b'\n') {
        return Err(io::ErrorKind::UnexpectedEof.into());
    }
    if line.pop() != Some(b'\r') {
        return Err(io::ErrorKind::InvalidData.into());
    }
    Ok(String::from_utf8_lossy(&line).into_owned())
}

fn read_size(input: &mut impl BufRead) -> io::Result<u64> {
    let line = read_line(input)?;
    let digits = match line.split_once(';') {
        Some((before, _)) => before.trim_end_matches([' ', '\t']),
        None => &line,
    };
    if !digits.bytes().all(|byte| byte.is_ascii_hexdigit()) {
        return Err(io::ErrorKind::InvalidData.into());
    }
    u64::from_str_radix(digits, 16).map_err(|_| io::ErrorKind::InvalidData.into())
}

fn read_chunk(input: &mut impl BufRead) -> io::Result<Option<Vec<u8>>> {
    let size = read_size(input)?;
    if size == 0 {
        return Ok(None);
    }
    let mut data = Vec::new();
    input.by_ref().take(size).read_to_end(&mut data)?;
    let mut end = [0; 2];
    input.read_exact(&mut end)?;
    if end != *b"\r\n" {
        return Err(io::ErrorKind::InvalidData.into());
    }
    Ok(Some(data))
}

fn read_body(input: &mut impl BufRead) -> io::Result<Vec<u8>> {
    let mut body = Vec::new();
    while let Some(data) = read_chunk(input)? {
        body.extend(data);
    }
    Ok(body)
}

fn main() -> io::Result<()> {
    let mut input: &[u8] = b"7\r\nCL-4821\r\n0\r\n\r\nGET / HTTP/1.1\r\n";
    println!("{:?}", String::from_utf8_lossy(&read_body(&mut input)?));
    println!("next: {:?}", read_line(&mut input)?);
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn joins_the_chunks_and_leaves_the_next_request() {
        let mut input: &[u8] = b"7\r\nCL-4821\r\n6\r\n@NORTH\r\n0\r\n\r\nGET /";
        assert_eq!(read_body(&mut input).unwrap(), b"CL-4821@NORTH");
        assert_eq!(input, b"GET /");
    }

    #[test]
    fn drops_trailer_fields() {
        let mut input: &[u8] = b"2\r\nok\r\n0\r\nChecksum: 9f2c\r\nVan: 3\r\n\r\nGET /";
        assert_eq!(read_body(&mut input).unwrap(), b"ok");
        assert_eq!(input, b"GET /");
    }

    #[test]
    fn needs_the_last_chunk() {
        let mut input: &[u8] = b"2\r\nok\r\n";
        assert_eq!(read_body(&mut input).unwrap_err().kind(), io::ErrorKind::UnexpectedEof);
    }

    #[test]
    fn needs_the_empty_line() {
        for text in [&b"0\r\n"[..], b"0\r\nVan: 3\r\n", b"0\r\n\r"] {
            let mut input = text;
            let error = read_body(&mut input).unwrap_err();
            assert_eq!(error.kind(), io::ErrorKind::UnexpectedEof);
        }
    }
}
