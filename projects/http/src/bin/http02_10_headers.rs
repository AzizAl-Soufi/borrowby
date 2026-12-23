#[derive(Default)]
struct Headers {
    lines: Vec<(String, String)>,
}

impl Headers {
    fn add(&mut self, name: &str, value: &str) {
        self.lines.retain(|(key, _)| key != name);
        self.lines.push((name.to_string(), value.to_string()));
    }

    fn get(&self, name: &str) -> Option<&str> {
        let found = self.lines.iter().find(|(key, _)| key == name);
        found.map(|(_, value)| value.as_str())
    }
}

fn main() {
    let mut headers = Headers::default();
    headers.add("Host", "depot.crateline.example");
    println!("{:?}", headers.get("host"));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn finds_a_name_in_any_case() {
        let mut headers = Headers::default();
        headers.add("HOST", "depot");
        for name in ["Host", "host", "HOST"] {
            assert_eq!(headers.get(name), Some("depot"), "{name}");
        }
    }

    #[test]
    fn keeps_every_line_and_the_spelling() {
        let mut headers = Headers::default();
        headers.add("X-Scan", "first");
        headers.add("X-Scan", "second");
        assert_eq!(headers.lines.len(), 2);
        assert_eq!(headers.lines[0].0, "X-Scan");
    }

    #[test]
    fn returns_the_first_match() {
        let mut headers = Headers::default();
        headers.add("X-Scan", "first");
        headers.add("x-scan", "second");
        assert_eq!(headers.get("X-SCAN"), Some("first"));
    }

    #[test]
    fn says_when_a_header_is_missing() {
        let mut headers = Headers::default();
        headers.add("Hostname", "depot");
        assert_eq!(headers.get("Host"), None);
    }
}
