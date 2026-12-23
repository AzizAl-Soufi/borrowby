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

fn read_body(input: &mut impl BufRead, max: u64) -> Result<Vec<u8>, u16> {
    let mut body = Vec::new();
    loop {
        let size = read_size(input).map_err(|_| 400_u16)?;
        if size == 0 {
            break;
        }
        if size > max {
            return Err(413);
        }
        input.by_ref().take(size).read_to_end(&mut body).map_err(|_| 400_u16)?;
        if !read_line(input).map_err(|_| 400_u16)?.is_empty() {
            return Err(400);
        }
    }
    while !read_line(input).map_err(|_| 400_u16)?.is_empty() {}
    Ok(body)
}

fn main() {
    let mut input: &[u8] = b"5\r\nCL-48\r\n5\r\n21@NO\r\n0\r\n\r\n";
    println!("{:?}", read_body(&mut input, 8).map(|body| body.len()));
}

#[cfg(test)]
mod tests {
    use super::*;

    fn read(mut input: &[u8], max: u64) -> Result<Vec<u8>, u16> {
        read_body(&mut input, max)
    }

    #[test]
    fn accepts_a_body_of_exactly_the_limit() {
        assert_eq!(read(b"3\r\nCL-\r\n4\r\n4821\r\n0\r\n\r\n", 7), Ok(b"CL-4821".to_vec()));
    }

    #[test]
    fn adds_up_small_chunks() {
        let body = format!("{}0\r\n\r\n", "3\r\nabc\r\n".repeat(20));
        assert_eq!(read(body.as_bytes(), 8), Err(413));
    }

    #[test]
    fn stops_before_the_data_that_is_too_much() {
        let mut input: &[u8] = b"8\r\nCL-4821@\r\n8\r\nNORTHGET";
        assert_eq!(read_body(&mut input, 10), Err(413));
        assert_eq!(input, b"NORTHGET");
    }

    #[test]
    fn survives_sizes_that_overflow() {
        assert_eq!(read(b"1\r\na\r\nffffffffffffffff\r\n", 100), Err(413));
    }

    #[test]
    fn still_refuses_a_broken_body() {
        assert_eq!(read(b"3\r\nabcde\r\n0\r\n\r\n", 100), Err(400));
        assert_eq!(read(b"3\r\nabc\r\n", 100), Err(400));
    }
}
