use std::io::{self, Write};

fn log_set(out: &mut impl Write, key: &str, value: &str) -> io::Result<()> {
    Ok(())
}

fn log_del(out: &mut impl Write, key: &str) -> io::Result<()> {
    Ok(())
}

fn main() -> io::Result<()> {
    let mut log = Vec::new();
    log_set(&mut log, "CL-1", "NORTH")?;
    log_del(&mut log, "CL-1")?;
    print!("{}", String::from_utf8_lossy(&log));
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
    fn refuses_a_newline() {
        let mut log = Vec::new();
        assert!(log_set(&mut log, "a", "1\nD b").is_err());
        assert!(log_set(&mut log, "a\n", "1").is_err());
        assert!(log.is_empty());
    }
}
