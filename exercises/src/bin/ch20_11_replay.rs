use std::collections::HashMap;
use std::io::{self, BufRead, BufReader, Read, Write};

fn log_set(out: &mut impl Write, key: &str, value: &str) -> io::Result<()> {
    Ok(())
}

fn log_del(out: &mut impl Write, key: &str) -> io::Result<()> {
    Ok(())
}

fn replay(input: impl Read) -> io::Result<HashMap<String, String>> {
    let map = HashMap::new();
    Ok(map)
}

fn main() -> io::Result<()> {
    let mut log = Vec::new();
    log_set(&mut log, "name", "Ada Lovelace")?;
    log_set(&mut log, "city", "London")?;
    log_del(&mut log, "city")?;
    println!("{:?}", replay(log.as_slice())?);
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn writes_one_line_per_change() {
        let mut log = Vec::new();
        log_set(&mut log, "a", "x y").unwrap();
        log_del(&mut log, "a").unwrap();
        assert_eq!(log, b"S a x y\nD a\n");
    }

    #[test]
    fn replay_applies_in_order() {
        let map = replay(&b"S a 1\nS b 2\nS a 3\nD b\n"[..]).unwrap();
        assert_eq!(map.len(), 1);
        assert_eq!(map["a"], "3");
    }

    #[test]
    fn torn_and_broken_lines_are_ignored() {
        let map = replay(&b"S a 1\njunk\nS b 22"[..]).unwrap();
        assert_eq!(map.len(), 1);
        assert_eq!(map.get("b"), None);
        assert!(replay(&b""[..]).unwrap().is_empty());
    }
}
