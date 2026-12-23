use std::io::{self, BufRead, Read};

fn discard_body(input: &mut impl BufRead, length: u64, limit: u64) -> io::Result<bool> {
    // The caller closes the connection when this is false.
    Ok(true)
}

fn main() -> io::Result<()> {
    let mut input: &[u8] = b"unwantedGET /";
    let keep = discard_body(&mut input, 8, 1024)?;
    println!("keep: {keep}, left: {}", String::from_utf8_lossy(input));
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn removes_exactly_the_body() {
        let mut input: &[u8] = b"unwantedGET /";
        assert!(discard_body(&mut input, 8, 8).unwrap());
        assert_eq!(input, b"GET /");
    }

    #[test]
    fn gives_up_on_a_large_body_without_reading() {
        let mut input: &[u8] = b"unwanted";
        assert!(!discard_body(&mut input, 8, 7).unwrap());
        assert_eq!(input, b"unwanted");
    }

    #[test]
    fn reports_a_body_that_stops_early() {
        let mut input: &[u8] = b"unw";
        let error = discard_body(&mut input, 8, 1024).unwrap_err();
        assert_eq!(error.kind(), io::ErrorKind::UnexpectedEof);
    }

    #[test]
    fn has_nothing_to_do_for_no_body() {
        let mut input: &[u8] = b"GET /";
        assert!(discard_body(&mut input, 0, 1024).unwrap());
        assert_eq!(input, b"GET /");
    }
}
