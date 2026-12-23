use std::io::{self, Write};

fn answer(output: &mut impl Write, body: &str) -> io::Result<()> {
    let length = body.chars().count();
    let message = format!("HTTP/1.1 200 OK\r\nContent-Length: {length}\r\n\r\n{body}");
    output.write(message.as_bytes())?;
    Ok(())
}

fn main() -> io::Result<()> {
    let mut output = Vec::new();
    answer(&mut output, "Köln")?;
    println!("{:?}", String::from_utf8_lossy(&output));
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    struct Narrow {
        got: Vec<u8>,
    }

    impl Write for Narrow {
        fn write(&mut self, buf: &[u8]) -> io::Result<usize> {
            let n = buf.len().min(5);
            self.got.extend_from_slice(&buf[..n]);
            Ok(n)
        }

        fn flush(&mut self) -> io::Result<()> {
            Ok(())
        }
    }

    fn sent(body: &str) -> String {
        let mut output = Narrow { got: Vec::new() };
        answer(&mut output, body).unwrap();
        String::from_utf8(output.got).unwrap()
    }

    #[test]
    fn sends_the_whole_answer() {
        assert_eq!(sent("ok"), "HTTP/1.1 200 OK\r\nContent-Length: 2\r\n\r\nok");
    }

    #[test]
    fn counts_bytes_and_not_characters() {
        assert_eq!(sent("Köln"), "HTTP/1.1 200 OK\r\nContent-Length: 5\r\n\r\nKöln");
    }

    #[test]
    fn sends_an_empty_body() {
        assert_eq!(sent(""), "HTTP/1.1 200 OK\r\nContent-Length: 0\r\n\r\n");
    }
}
