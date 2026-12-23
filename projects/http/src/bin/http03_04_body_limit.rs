use std::io::{self, BufRead, BufReader};

#[derive(Debug)]
enum BodyError {
    TooLarge,
    Io(io::Error),
}

impl From<io::Error> for BodyError {
    fn from(error: io::Error) -> Self {
        BodyError::Io(error)
    }
}

fn read_body(input: &mut impl BufRead, length: u64, limit: u64) -> Result<Vec<u8>, BodyError> {
    let mut body = vec![0; length as usize];
    input.read_exact(&mut body)?;
    Ok(body)
}

fn main() {
    let mut input = BufReader::new(&b"CL-4821@NORTH"[..]);
    match read_body(&mut input, 13, 1024) {
        Ok(body) => println!("{} bytes", body.len()),
        Err(BodyError::TooLarge) => println!("413 Content Too Large"),
        Err(BodyError::Io(error)) => println!("{error}"),
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    use std::io::Read;

    fn input() -> BufReader<&'static [u8]> {
        BufReader::new(&b"CL-4821@NORTH"[..])
    }

    #[test]
    fn reads_a_small_body() {
        assert_eq!(read_body(&mut input(), 13, 1024).unwrap(), b"CL-4821@NORTH");
    }

    #[test]
    fn allows_exactly_the_limit() {
        assert_eq!(read_body(&mut input(), 13, 13).unwrap().len(), 13);
    }

    #[test]
    fn refuses_one_byte_more_and_reads_nothing() {
        let mut input = input();
        assert!(matches!(read_body(&mut input, 13, 12), Err(BodyError::TooLarge)));
        let mut rest = Vec::new();
        input.read_to_end(&mut rest).unwrap();
        assert_eq!(rest, b"CL-4821@NORTH");
    }

    #[test]
    fn judges_the_number_before_the_bytes_arrive() {
        assert!(matches!(read_body(&mut input(), 5000, 1024), Err(BodyError::TooLarge)));
        assert!(matches!(read_body(&mut input(), u64::MAX, 1024), Err(BodyError::TooLarge)));
    }

    #[test]
    fn reports_a_short_body_as_io() {
        assert!(matches!(read_body(&mut input(), 20, 1024), Err(BodyError::Io(_))));
    }
}
