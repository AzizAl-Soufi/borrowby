use std::io::{self, BufRead, Read};

fn read_body(input: &mut impl BufRead, length: u64) -> io::Result<Vec<u8>> {
    let mut body = vec![0; length as usize];
    input.read_exact(&mut body)?;
    Ok(body)
}

fn main() -> io::Result<()> {
    let mut input: &[u8] = b"CL-4821@NORTH";
    let body = read_body(&mut input, 13)?;
    println!("{}", String::from_utf8_lossy(&body));
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn reads_the_body_and_no_more() {
        let mut input: &[u8] = b"CL-4821@NORTHGET /";
        assert_eq!(read_body(&mut input, 13).unwrap(), b"CL-4821@NORTH");
        assert_eq!(input, b"GET /");
    }

    #[test]
    fn keeps_memory_small_for_a_big_promise() {
        let mut input: &[u8] = b"CL-4821";
        let body = read_body(&mut input, 10_000_000).unwrap();
        assert_eq!(body, b"CL-4821");
        assert!(body.capacity() < 100_000, "reserved {} bytes", body.capacity());
    }

    #[test]
    fn reads_a_long_body_whole() {
        let long = vec![b'x'; 100_000];
        let mut input = &long[..];
        assert_eq!(read_body(&mut input, 100_000).unwrap().len(), 100_000);
    }

    #[test]
    fn reads_nothing_for_length_zero() {
        let mut input: &[u8] = b"GET /";
        assert_eq!(read_body(&mut input, 0).unwrap(), b"");
        assert_eq!(input, b"GET /");
    }
}
