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

#[derive(Debug, PartialEq)]
enum BodyLength { None, Exact(u64), Chunked }

fn content_length(headers: &Headers) -> Result<Option<u64>, u16> {
    let mut found = None;
    for element in headers.all("Content-Length").flat_map(|value| value.split(',')) {
        let digits = element.trim_matches([' ', '\t']);
        let number: u64 = digits.parse().map_err(|_| 400u16)?;
        if !digits.starts_with(|c: char| c.is_ascii_digit()) || found.is_some_and(|n| n != number) {
            return Err(400);
        }
        found = Some(number);
    }
    Ok(found)
}

fn body_length(headers: &Headers) -> Result<BodyLength, u16> {
    if headers.all("Transfer-Encoding").any(|value| value.contains("chunked")) {
        return Ok(BodyLength::Chunked);
    }
    Ok(content_length(headers)?.map_or(BodyLength::None, BodyLength::Exact))
}

fn main() {
    let mut headers = Headers { lines: Vec::new() };
    headers.add("Transfer-Encoding", "chunked");
    println!("{:?}", body_length(&headers));
}

#[cfg(test)]
mod tests {
    use super::*;

    fn decide(lines: &[(&str, &str)]) -> Result<BodyLength, u16> {
        let mut headers = Headers { lines: Vec::new() };
        for (name, value) in lines {
            headers.add(name, value);
        }
        body_length(&headers)
    }

    const TE: &str = "Transfer-Encoding";

    #[test]
    fn uses_the_length_when_there_are_no_chunks() {
        assert_eq!(decide(&[]), Ok(BodyLength::None));
        assert_eq!(decide(&[("Content-Length", "13")]), Ok(BodyLength::Exact(13)));
        assert_eq!(decide(&[("Content-Length", "13"), ("Content-Length", "7")]), Err(400));
    }

    #[test]
    fn accepts_chunked_in_any_case() {
        assert_eq!(decide(&[(TE, "Chunked")]), Ok(BodyLength::Chunked));
    }

    #[test]
    fn refuses_chunks_with_a_length() {
        assert_eq!(decide(&[("Content-Length", "13"), (TE, "chunked")]), Err(400));
    }

    #[test]
    fn chunked_must_be_the_last_coding() {
        assert_eq!(decide(&[(TE, "xchunked")]), Err(400));
        assert_eq!(decide(&[(TE, "chunked, gzip")]), Err(400));
        assert_eq!(decide(&[(TE, "chunked"), (TE, "identity")]), Err(400));
        assert_eq!(decide(&[(TE, "")]), Err(400));
    }

    #[test]
    fn refuses_chunked_twice() {
        assert_eq!(decide(&[(TE, "chunked, chunked")]), Err(400));
        assert_eq!(decide(&[(TE, "chunked"), (TE, "chunked")]), Err(400));
    }

    #[test]
    fn does_not_know_other_codings() {
        assert_eq!(decide(&[(TE, "gzip, chunked")]), Err(501));
    }
}
