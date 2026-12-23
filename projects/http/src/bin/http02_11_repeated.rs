#[derive(Default)]
struct Headers {
    lines: Vec<(String, String)>,
}

impl Headers {
    fn add(&mut self, name: &str, value: &str) {
        self.lines.push((name.to_string(), value.to_string()));
    }

    fn get(&self, name: &str) -> Option<&str> {
        self.lines
            .iter()
            .find(|(key, _)| key.eq_ignore_ascii_case(name))
            .map(|(_, value)| value.as_str())
    }

    fn all<'a>(&'a self, name: &'a str) -> impl Iterator<Item = &'a str> {
        self.get(name).into_iter()
    }

    fn combined(&self, name: &str) -> Option<String> {
        self.get(name).map(str::to_string)
    }
}

fn main() {
    let mut headers = Headers::default();
    headers.add("Accept", "text/plain");
    headers.add("accept", "application/json");
    for value in headers.all("Accept") {
        println!("{value}");
    }
    println!("{:?}", headers.combined("Accept"));
}

#[cfg(test)]
mod tests {
    use super::*;

    fn sample() -> Headers {
        let mut headers = Headers::default();
        headers.add("Accept", "text/plain");
        headers.add("Host", "depot");
        headers.add("ACCEPT", "application/json");
        headers.add("Set-Cookie", "a=1");
        headers
    }

    #[test]
    fn yields_every_value_in_order() {
        let headers = sample();
        let values: Vec<&str> = headers.all("accept").collect();
        assert_eq!(values, ["text/plain", "application/json"]);
    }

    #[test]
    fn joins_with_comma_and_space() {
        let joined = sample().combined("Accept");
        assert_eq!(joined.as_deref(), Some("text/plain, application/json"));
    }

    #[test]
    fn keeps_a_single_value_as_it_is() {
        assert_eq!(sample().combined("host").as_deref(), Some("depot"));
        assert_eq!(sample().get("host"), Some("depot"));
    }

    #[test]
    fn says_when_a_header_is_missing() {
        assert_eq!(sample().combined("Range"), None);
        assert_eq!(sample().all("Range").count(), 0);
    }

    #[test]
    fn never_combines_set_cookie() {
        assert_eq!(sample().combined("set-cookie"), None);
    }
}
