const MAX_LINE: usize = 64;

#[derive(Debug, Clone, Copy, PartialEq)]
enum DecodeError {
    BadSize,
    BadLineEnd,
    TooLarge,
}

struct Decoder {
    body: Vec<u8>,
    limit: usize,
}

impl Decoder {
    fn new(limit: usize) -> Decoder {
        Decoder { body: Vec::new(), limit }
    }

    fn done(&self) -> bool {
        todo!()
    }

    fn push(&mut self, bytes: &[u8]) -> Result<usize, DecodeError> {
        todo!()
    }
}

fn main() {
    let mut decoder = Decoder::new(100);
    for piece in [&b"7\r\nCL-"[..], b"4821\r\n0\r\n\r\nGET"] {
        match decoder.push(piece) {
            Ok(used) => println!("used {used} of {}", piece.len()),
            Err(error) => println!("{error:?}, line limit {MAX_LINE}"),
        }
    }
    println!("{} {}", decoder.done(), String::from_utf8_lossy(&decoder.body));
}

#[cfg(test)]
mod tests {
    use super::*;

    // Feeds the parts in order and gives the count of used bytes, the body and whether it is done.
    fn feed(parts: &[&[u8]], limit: usize) -> Result<(usize, Vec<u8>, bool), DecodeError> {
        let mut decoder = Decoder::new(limit);
        let mut used = 0;
        for part in parts {
            let n = decoder.push(part)?;
            assert!(n == part.len() || decoder.done(), "bytes were left over before the end");
            used += n;
        }
        let done = decoder.done();
        Ok((used, decoder.body, done))
    }

    // Every way to cut the input in two, and byte by byte, must agree with the whole.
    fn every_cut(input: &[u8], limit: usize) -> Result<(usize, Vec<u8>, bool), DecodeError> {
        let whole = feed(&[input], limit);
        for at in 0..=input.len() {
            assert_eq!(feed(&[&input[..at], &input[at..]], limit), whole, "cut at {at}");
        }
        let bytes: Vec<&[u8]> = input.chunks(1).collect();
        assert_eq!(feed(&bytes, limit), whole, "byte by byte");
        whole
    }

    const MESSAGE: &[u8] = b"7\r\nCL-4821\r\n6;a=b\r\n@NORTH\r\n0\r\nVan: 3\r\n\r\n";

    #[test]
    fn decodes_however_the_input_is_cut() {
        assert_eq!(every_cut(MESSAGE, 100), Ok((MESSAGE.len(), b"CL-4821@NORTH".to_vec(), true)));
    }

    #[test]
    fn leaves_the_next_request_alone() {
        let input = [MESSAGE, b"GET / HTTP/1.1\r\n\r\n"].concat();
        let found = every_cut(&input, 100).unwrap();
        assert_eq!((found.0, found.2), (MESSAGE.len(), true));
    }

    #[test]
    fn is_not_done_before_the_last_empty_line() {
        for end in [0, 2, 8, MESSAGE.len() - 2, MESSAGE.len() - 1] {
            let found = every_cut(&MESSAGE[..end], 100).unwrap();
            assert!(!found.2, "done after {end} bytes");
        }
    }

    #[test]
    fn refuses_a_bad_size() {
        for input in [&b"+5\r\n"[..], b"\r\n", b"5 \r\n", b"g\r\n", b";a\r\n", b"10000000000000000\r\n"] {
            assert_eq!(every_cut(input, 100), Err(DecodeError::BadSize), "{input:?}");
        }
        assert_eq!(every_cut(b"5 ;a\r\n", 100), Ok((6, Vec::new(), false)));
    }

    #[test]
    fn refuses_wrong_line_ends() {
        for input in [&b"5\nabcde"[..], b"3\r\nabcde\r\n", b"3\r\nabc\n", b"0\r\n\n"] {
            assert_eq!(every_cut(input, 100), Err(DecodeError::BadLineEnd), "{input:?}");
        }
    }

    #[test]
    fn limits_the_total_at_the_size_line() {
        assert_eq!(every_cut(b"4\r\nCL-4\r\n4\r\n", 7), Err(DecodeError::TooLarge));
        assert_eq!(every_cut(b"ffffffffffffffff\r\n", 7), Err(DecodeError::TooLarge));
        assert!(every_cut(b"4\r\nCL-4\r\n3\r\n821\r\n0\r\n\r\n", 7).unwrap().2);
    }

    #[test]
    fn limits_the_length_of_a_line() {
        let fits = format!("1;{}\r\n", "x".repeat(62));
        assert!(every_cut(fits.as_bytes(), 7).is_ok());
        let long = format!("1;{}", "x".repeat(200));
        assert_eq!(every_cut(long.as_bytes(), 7), Err(DecodeError::TooLarge));
    }
}
