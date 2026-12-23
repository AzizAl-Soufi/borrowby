use std::collections::HashMap;
use std::io::{self, Write};

fn compact(map: &HashMap<String, String>, out: &mut impl Write) -> io::Result<()> {
    Ok(())
}

fn main() -> io::Result<()> {
    let map = HashMap::from([("CL-1".to_string(), "NORTH".to_string())]);
    let mut log = Vec::new();
    compact(&map, &mut log)?;
    print!("{}", String::from_utf8_lossy(&log));
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn writes_sorted_set_lines() {
        let map: HashMap<String, String> = (0..20)
            .map(|i| (format!("k{i:02}"), format!("v {i}")))
            .collect();
        let mut log = Vec::new();
        compact(&map, &mut log).unwrap();
        let want: String = (0..20).map(|i| format!("S k{i:02} v {i}\n")).collect();
        assert_eq!(String::from_utf8(log).unwrap(), want);
    }

    #[test]
    fn an_empty_map_writes_nothing() {
        let mut log = Vec::new();
        compact(&HashMap::new(), &mut log).unwrap();
        assert!(log.is_empty());
    }
}
