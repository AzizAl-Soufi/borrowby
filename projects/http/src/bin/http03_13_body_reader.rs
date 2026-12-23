use std::io::{self, Read};

struct Body<'a, R> {
    input: &'a mut R,
    left: u64,
}

impl<'a, R: Read> Body<'a, R> {
    fn new(input: &'a mut R, length: u64) -> Self {
        Body { input, left: length }
    }

    fn finish(self) -> io::Result<()> {
        todo!()
    }
}

impl<R: Read> Read for Body<'_, R> {
    fn read(&mut self, buf: &mut [u8]) -> io::Result<usize> {
        todo!()
    }
}

fn main() -> io::Result<()> {
    let mut input: &[u8] = b"CL-4821@NORTHGET /";
    let mut body = Body::new(&mut input, 13);
    let mut start = [0; 7];
    body.read_exact(&mut start)?;
    body.finish()?;
    println!("{}", String::from_utf8_lossy(&start));
    println!("{}", String::from_utf8_lossy(input));
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    use std::io::ErrorKind;

    struct Waiting;

    impl Read for Waiting {
        fn read(&mut self, _buf: &mut [u8]) -> io::Result<usize> {
            panic!("this read would wait for ever");
        }
    }

    #[test]
    fn stops_at_the_end_of_the_body() {
        let mut input: &[u8] = b"CL-4821@NORTHGET /";
        let mut text = String::new();
        Body::new(&mut input, 13).read_to_string(&mut text).unwrap();
        assert_eq!(text, "CL-4821@NORTH");
        assert_eq!(input, b"GET /");
    }

    #[test]
    fn does_not_wait_once_the_body_is_complete() {
        let mut input = (&b"CL-7"[..]).chain(Waiting);
        let mut found = Vec::new();
        Body::new(&mut input, 4).read_to_end(&mut found).unwrap();
        assert_eq!(found, b"CL-7");
    }

    #[test]
    fn hands_out_small_parts() {
        let mut input = (&b"CL-"[..]).chain(&b"4821GET"[..]);
        let mut body = Body::new(&mut input, 7);
        let mut buf = [0; 2];
        let mut found = Vec::new();
        loop {
            let n = body.read(&mut buf).unwrap();
            if n == 0 {
                break;
            }
            found.extend_from_slice(&buf[..n]);
        }
        assert_eq!(found, b"CL-4821");
    }

    #[test]
    fn reports_an_early_end() {
        let mut input: &[u8] = b"CL-4";
        let mut found = Vec::new();
        let error = Body::new(&mut input, 9).read_to_end(&mut found).unwrap_err();
        assert_eq!(error.kind(), ErrorKind::UnexpectedEof);
    }

    #[test]
    fn gives_zero_for_an_empty_buffer() {
        let mut input: &[u8] = b"CL-7";
        assert_eq!(Body::new(&mut input, 4).read(&mut []).unwrap(), 0);
    }

    #[test]
    fn finish_skips_what_is_left() {
        let mut input: &[u8] = b"CL-4821@NORTHGET /";
        let mut body = Body::new(&mut input, 13);
        body.read_exact(&mut [0; 3]).unwrap();
        body.finish().unwrap();
        assert_eq!(input, b"GET /");
    }

    #[test]
    fn finish_reports_an_early_end() {
        let mut input: &[u8] = b"CL";
        let error = Body::new(&mut input, 9).finish().unwrap_err();
        assert_eq!(error.kind(), ErrorKind::UnexpectedEof);
    }

    #[test]
    fn passes_on_other_errors() {
        struct Reset;
        impl Read for Reset {
            fn read(&mut self, _buf: &mut [u8]) -> io::Result<usize> {
                Err(ErrorKind::ConnectionReset.into())
            }
        }
        let error = Body::new(&mut Reset, 4).read(&mut [0; 4]).unwrap_err();
        assert_eq!(error.kind(), ErrorKind::ConnectionReset);
    }
}
