use std::collections::HashMap;
use std::io::{self, BufRead, Read, Write};

/// The most bytes a line may hold, not counting its newline.
const MAX_LINE: u64 = 32;

fn answer(line: &str, store: &mut HashMap<String, String>) -> String {
    let mut words = line.splitn(3, ' ');
    match (words.next(), words.next(), words.next()) {
        (Some("SET"), Some(key), Some(value)) => {
            store.insert(key.to_string(), value.to_string());
            "OK".to_string()
        }
        (Some("GET"), Some(key), None) => {
            store.get(key).cloned().unwrap_or("NONE".to_string())
        }
        _ => "ERR unknown".to_string(),
    }
}

fn serve<R: BufRead, W: Write>(
    mut input: R,
    out: &mut W,
    store: &mut HashMap<String, String>,
) -> io::Result<()> {
    Ok(())
}

fn main() -> io::Result<()> {
    let input: &[u8] = b"SET CL-1 NORTH\nGET CL-1\n";
    let mut store = HashMap::new();
    serve(input, &mut io::stdout(), &mut store)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[derive(Default)]
    struct Wire {
        waiting: Vec<u8>,
        sent: Vec<u8>,
        flushes: usize,
    }

    impl Write for Wire {
        fn write(&mut self, bytes: &[u8]) -> io::Result<usize> {
            self.waiting.extend_from_slice(bytes);
            Ok(bytes.len())
        }

        fn flush(&mut self) -> io::Result<()> {
            self.flushes += 1;
            self.sent.append(&mut self.waiting);
            Ok(())
        }
    }

    fn run(input: &[u8]) -> (String, usize) {
        let mut wire = Wire::default();
        serve(input, &mut wire, &mut HashMap::new()).unwrap();
        (String::from_utf8(wire.sent).unwrap(), wire.flushes)
    }

    #[test]
    fn one_reply_for_each_line() {
        let (sent, flushes) = run(b"SET a x y\nGET a\nGET b\nPING\n");
        assert_eq!(sent, "OK\nx y\nNONE\nERR unknown\n");
        assert_eq!(flushes, 4);
    }

    #[test]
    fn a_line_at_the_limit_is_served() {
        let line = format!("SET k {}\nGET k\n", "v".repeat(26));
        assert_eq!(run(line.as_bytes()).0, format!("OK\n{}\n", "v".repeat(26)));
    }

    #[test]
    fn a_long_line_ends_the_session() {
        let input = format!("GET a\nSET k {}\nGET a\n", "v".repeat(27));
        assert_eq!(run(input.as_bytes()).0, "NONE\nERR too long\n");
    }

    #[test]
    fn an_unfinished_line_is_ignored() {
        assert_eq!(run(b"GET a\nGET b").0, "NONE\n");
        assert_eq!(run(b"").0, "");
    }

    #[test]
    fn bytes_that_are_not_text_get_an_error() {
        assert_eq!(run(b"\xff\nGET a\n").0, "ERR not text\nNONE\n");
    }
}
