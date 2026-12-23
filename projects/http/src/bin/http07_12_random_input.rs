struct Rng(u64);

impl Rng {
    fn next(&mut self) -> u64 {
        self.0 ^= self.0 << 13;
        self.0 ^= self.0 >> 7;
        self.0 ^= self.0 << 17;
        self.0
    }

    // A number from 0 up to, but not including, n.
    fn below(&mut self, n: usize) -> usize {
        (self.next() % n as u64) as usize
    }
}

type Parse = fn(&[u8]) -> Option<String>; // the path of an accepted request line

fn mutate(rng: &mut Rng, input: &[u8]) -> Vec<u8> {
    input.to_vec()
}

fn holds(parse: Parse, input: &[u8]) -> bool {
    true
}

fn search(parse: Parse, seed: u64) -> Option<Vec<u8>> {
    let mut rng = Rng(seed);
    (0..5000).map(|_| mutate(&mut rng, b"GET /scans? HTTP/1.1")).find(|input| !holds(parse, input))
}

fn parse(line: &[u8]) -> Option<String> {
    let path = line.strip_prefix(b"GET ")?.strip_suffix(b" HTTP/1.1")?;
    let path = std::str::from_utf8(path).ok()?;
    Some(path.strip_suffix('?').unwrap_or(path).to_string())
}

fn main() {
    println!("{}", search(parse, 4821).is_some());
}

#[cfg(test)]
mod tests {
    use super::*;

    fn strict(line: &[u8]) -> Option<String> {
        let path = line.strip_prefix(b"GET ")?.strip_suffix(b" HTTP/1.1")?;
        let plain = path.starts_with(b"/") && path.iter().all(|&byte| byte.is_ascii_alphabetic() || byte == b'/');
        plain.then(|| String::from_utf8_lossy(path).into_owned())
    }

    fn short_panics(line: &[u8]) -> Option<String> {
        let end = line.len() - 20;
        Some(String::from_utf8_lossy(&line[..end]).into_owned()).filter(|_| false)
    }

    #[test]
    fn mutations_change_the_length_both_ways() {
        let mut rng = Rng(7);
        let all: Vec<Vec<u8>> = (0..300).map(|_| mutate(&mut rng, b"GET /scans")).collect();
        assert!(all.iter().any(|input| input.len() > 10));
        assert!(all.iter().any(|input| input.len() < 10));
        assert!(all.iter().any(|input| input.len() == 10 && input != b"GET /scans"));
        assert!(all.iter().all(|input| (7..=13).contains(&input.len())));
    }

    #[test]
    fn mutating_nothing_does_not_panic() {
        assert_eq!(mutate(&mut Rng(1), b""), b"");
    }

    #[test]
    fn a_panic_breaks_the_property() {
        assert!(!holds(short_panics, b"GET"));
    }

    #[test]
    fn a_changed_value_breaks_the_property() {
        assert!(!holds(parse, b"GET /a?? HTTP/1.1"));
        assert!(holds(parse, b"GET /a? HTTP/1.1"));
        assert!(holds(parse, b"nonsense"));
    }

    #[test]
    fn the_search_finds_both_planted_bugs() {
        assert!(search(parse, 4821).is_some());
        assert!(search(short_panics, 4821).is_some());
        assert!(search(strict, 4821).is_none());
    }
}
