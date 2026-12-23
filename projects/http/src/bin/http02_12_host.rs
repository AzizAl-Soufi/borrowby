#[derive(PartialEq)]
enum Version {
    Http10,
    Http11,
}

#[derive(Default)]
struct Headers {
    lines: Vec<(String, String)>,
}

impl Headers {
    fn add(&mut self, name: &str, value: &str) {
        self.lines.push((name.to_string(), value.to_string()));
    }

    fn all<'a>(&'a self, name: &'a str) -> impl Iterator<Item = &'a str> {
        self.lines
            .iter()
            .filter(move |(key, _)| key.eq_ignore_ascii_case(name))
            .map(|(_, value)| value.as_str())
    }
}

fn check_host(version: &Version, headers: &Headers) -> Result<(), u16> {
    if *version == Version::Http11 && headers.all("Host").next().is_none() {
        return Err(400);
    }
    Ok(())
}

fn main() {
    let mut headers = Headers::default();
    for version in [Version::Http11, Version::Http10] {
        println!("{:?}", check_host(&version, &headers));
    }
    headers.add("Host", "depot.crateline.example");
    println!("{:?}", check_host(&Version::Http11, &headers));
}

#[cfg(test)]
mod tests {
    use super::*;

    fn check(version: Version, names: &[&str]) -> Result<(), u16> {
        let mut headers = Headers::default();
        for name in names {
            headers.add(name, "depot");
        }
        check_host(&version, &headers)
    }

    #[test]
    fn accepts_one_host() {
        assert_eq!(check(Version::Http11, &["Accept", "host"]), Ok(()));
        assert_eq!(check(Version::Http10, &["Host"]), Ok(()));
    }

    #[test]
    fn needs_a_host_in_http_11() {
        assert_eq!(check(Version::Http11, &["Accept"]), Err(400));
    }

    #[test]
    fn lets_http_10_leave_it_out() {
        assert_eq!(check(Version::Http10, &[]), Ok(()));
    }

    #[test]
    fn refuses_two_hosts() {
        assert_eq!(check(Version::Http11, &["Host", "HOST"]), Err(400));
        assert_eq!(check(Version::Http10, &["Host", "Host"]), Err(400));
    }
}
