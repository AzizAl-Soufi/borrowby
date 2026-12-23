use std::io::{self, BufRead, Read};

fn read_body(input: &mut impl BufRead, length: u64) -> io::Result<Vec<u8>> {
    let mut body = Vec::new();
    input.take(length).read_to_end(&mut body)?;
    Ok(body)
}

fn main() {
    let mut input: &[u8] = b"CL-4821@NOR";
    match read_body(&mut input, 13) {
        Ok(body) => println!("{}", String::from_utf8_lossy(&body)),
        Err(error) => println!("{:?}", error.kind()),
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn read(mut input: &[u8], length: u64) -> Result<Vec<u8>, io::ErrorKind> {
        read_body(&mut input, length).map_err(|error| error.kind())
    }

    #[test]
    fn returns_a_whole_body() {
        assert_eq!(read(b"CL-4821@NORTH", 13).unwrap(), b"CL-4821@NORTH");
        assert_eq!(read(b"", 0).unwrap(), b"");
    }

    #[test]
    fn refuses_a_body_cut_off() {
        assert_eq!(read(b"CL-4821@NOR", 13), Err(io::ErrorKind::UnexpectedEof));
        assert_eq!(read(b"CL-4821@NORT", 13), Err(io::ErrorKind::UnexpectedEof));
    }

    #[test]
    fn refuses_a_body_that_never_came() {
        assert_eq!(read(b"", 13), Err(io::ErrorKind::UnexpectedEof));
    }

    #[test]
    fn does_not_reserve_the_announced_size() {
        assert_eq!(read(b"CL", u64::MAX), Err(io::ErrorKind::UnexpectedEof));
    }

    #[test]
    fn stops_at_the_length() {
        assert_eq!(read(b"CL-4821@NORTHGET", 13).unwrap(), b"CL-4821@NORTH");
    }
}
