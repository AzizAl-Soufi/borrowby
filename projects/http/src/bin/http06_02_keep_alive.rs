#[derive(PartialEq, PartialOrd)]
enum Version { Http10, Http11 }

struct Headers { lines: Vec<(String, String)> }

impl Headers {
    fn add(&mut self, name: &str, value: &str) {
        self.lines.push((name.to_string(), value.to_string()));
    }

    fn all<'a>(&'a self, name: &'a str) -> impl Iterator<Item = &'a str> {
        let same = move |line: &&(String, String)| line.0.eq_ignore_ascii_case(name);
        self.lines.iter().filter(same).map(|line| line.1.as_str())
    }
}

fn keep_alive(version: Version, headers: &Headers) -> bool {
    headers.all("Connection").next() != Some("close")
}

fn main() {
    let mut headers = Headers { lines: Vec::new() };
    println!("{}", keep_alive(Version::Http11, &headers));
    println!("{}", keep_alive(Version::Http10, &headers));
    headers.add("Connection", "close");
    println!("{}", keep_alive(Version::Http11, &headers));
}

#[cfg(test)]
mod tests {
    use super::*;

    fn check(version: Version, values: &[&str]) -> bool {
        let mut headers = Headers { lines: Vec::new() };
        for value in values {
            headers.add("connection", value);
        }
        keep_alive(version, &headers)
    }

    #[test]
    fn defaults_follow_the_version() {
        assert!(check(Version::Http11, &[]));
        assert!(!check(Version::Http10, &[]));
    }

    #[test]
    fn old_clients_can_ask_to_stay() {
        assert!(check(Version::Http10, &["Keep-Alive"]));
    }

    #[test]
    fn close_ignores_case() {
        assert!(!check(Version::Http11, &["CLOSE"]));
    }

    #[test]
    fn close_is_found_in_a_list() {
        assert!(!check(Version::Http11, &["TE , close"]));
    }

    #[test]
    fn close_is_found_on_a_second_line() {
        assert!(!check(Version::Http11, &["TE", "close"]));
    }

    #[test]
    fn close_wins_over_keep_alive() {
        assert!(!check(Version::Http10, &["keep-alive, close"]));
    }

    #[test]
    fn other_options_change_nothing() {
        assert!(check(Version::Http11, &["closed, TE"]));
        assert!(!check(Version::Http10, &["TE"]));
    }
}
