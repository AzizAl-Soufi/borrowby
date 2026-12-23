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

struct ChunkedReader<R> {
    input: R,
    left: u64,
    done: bool,
}

impl<R: BufRead> Read for ChunkedReader<R> {
    fn read(&mut self, buf: &mut [u8]) -> io::Result<usize> {
        if self.done || buf.is_empty() {
            return Ok(0);
        }
        todo!("size line, data, CR LF");
    }
}

fn main() -> io::Result<()> {
    let input: &[u8] = b"7\r\nCL-4821\r\n6\r\n@NORTH\r\n0\r\n\r\n";
    let mut text = String::new();
    ChunkedReader { input, left: 0, done: false }.read_to_string(&mut text)?;
    println!("{text}");
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    fn reader(input: &[u8]) -> ChunkedReader<&[u8]> {
        ChunkedReader { input, left: 0, done: false }
    }

    #[test]
    fn hands_out_data_in_small_parts() {
        let mut body = reader(b"7;a=b\r\nCL-4821\r\n6\r\n@NORTH\r\n0\r\n\r\n");
        let mut buf = [0; 3];
        let mut found = Vec::new();
        for _ in 0..20 {
            let n = body.read(&mut buf).unwrap();
            found.extend_from_slice(&buf[..n]);
        }
        assert_eq!(found, b"CL-4821@NORTH");
    }

    #[test]
    fn stops_before_the_next_request() {
        let mut body = reader(b"2\r\nok\r\n0\r\nVan: 3\r\n\r\nGET /");
        let mut found = Vec::new();
        body.read_to_end(&mut found).unwrap();
        assert_eq!(body.read(&mut [0; 8]).unwrap(), 0);
        assert_eq!(found, b"ok");
        assert_eq!(body.input, b"GET /");
    }

    #[test]
    fn never_calls_a_cut_body_complete() {
        for input in [&b"5\r\nCL"[..], b"2\r\nok\r\n", b"2\r\nok\r\n0\r\n", b""] {
            let error = reader(input).read_to_end(&mut Vec::new()).unwrap_err();
            assert_eq!(error.kind(), io::ErrorKind::UnexpectedEof, "{input:?}");
        }
    }

    #[test]
    fn checks_the_end_of_each_chunk() {
        let error = reader(b"2\r\nokay\r\n0\r\n\r\n").read_to_end(&mut Vec::new()).unwrap_err();
        assert_eq!(error.kind(), io::ErrorKind::InvalidData);
    }

    #[test]
    fn an_empty_buffer_reads_nothing() {
        let mut body = reader(b"2\r\nok\r\n0\r\n\r\n");
        assert_eq!(body.read(&mut []).unwrap(), 0);
        assert_eq!(body.input.len(), 12);
    }
}
