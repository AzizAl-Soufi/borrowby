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
    let mut data = Vec::new();
    input.by_ref().take(size).read_to_end(&mut data)?;
    read_line(input)?;
    Ok(Some(data))
}

fn main() -> io::Result<()> {
    let mut input: &[u8] = b"7\r\nCL-4821\r\n0\r\n\r\n";
    while let Some(data) = read_chunk(&mut input)? {
        println!("{:?}", String::from_utf8_lossy(&data));
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    use std::io::ErrorKind;

    fn chunk(mut input: &[u8]) -> Result<Option<Vec<u8>>, ErrorKind> {
        read_chunk(&mut input).map_err(|error| error.kind())
    }

    #[test]
    fn reads_one_chunk_and_no_more() {
        let mut input: &[u8] = b"7;a=b\r\nCL-4821\r\n6\r\n";
        assert_eq!(read_chunk(&mut input).unwrap().unwrap(), b"CL-4821");
        assert_eq!(input, b"6\r\n");
    }

    #[test]
    fn keeps_line_ends_that_are_data() {
        assert_eq!(chunk(b"4\r\na\r\nb\r\n"), Ok(Some(b"a\r\nb".to_vec())));
    }

    #[test]
    fn gives_none_for_the_last_chunk() {
        assert_eq!(chunk(b"0\r\n\r\n"), Ok(None));
    }

    #[test]
    fn refuses_data_longer_than_announced() {
        assert_eq!(chunk(b"3\r\nabcde\r\n"), Err(ErrorKind::InvalidData));
        assert_eq!(chunk(b"3\r\nabc\n\n"), Err(ErrorKind::InvalidData));
    }

    #[test]
    fn reports_an_input_that_ends_early() {
        for input in [&b""[..], b"5\r\nCL", b"5\r\nCL-48", b"5\r\nCL-48\r", b"ffffffffffffffff\r\nCL"] {
            assert_eq!(chunk(input), Err(ErrorKind::UnexpectedEof), "{input:?}");
        }
    }
}
