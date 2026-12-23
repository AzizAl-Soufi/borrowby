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

fn content_length(headers: &Headers) -> Result<Option<u64>, u16> {
    match headers.all("Content-Length").next() {
        Some(value) => value.parse().map(Some).map_err(|_| 400),
        None => Ok(None),
    }
}

fn main() {
    let mut headers = Headers { lines: Vec::new() };
    headers.add("Content-Length", "13");
    headers.add("content-length", "13");
    println!("{:?}", content_length(&headers));
}

#[cfg(test)]
mod tests {
    use super::*;

    fn length(values: &[&str]) -> Result<Option<u64>, u16> {
        let mut headers = Headers { lines: Vec::new() };
        for value in values {
            headers.add("Content-Length", value);
        }
        content_length(&headers)
    }

    #[test]
    fn reads_one_length_or_none() {
        assert_eq!(length(&["13"]), Ok(Some(13)));
        assert_eq!(length(&[]), Ok(None));
    }

    #[test]
    fn accepts_repeats_that_agree() {
        assert_eq!(length(&["5", "5"]), Ok(Some(5)));
        assert_eq!(length(&["5, 5 ,\t5"]), Ok(Some(5)));
    }

    #[test]
    fn refuses_lines_that_disagree() {
        assert_eq!(length(&["5", "6"]), Err(400));
        assert_eq!(length(&["6", "5"]), Err(400));
    }

    #[test]
    fn refuses_a_list_that_disagrees() {
        assert_eq!(length(&["5, 6"]), Err(400));
    }

    #[test]
    fn refuses_what_is_not_a_number() {
        for value in ["+5", "-1", "0x5", "5 5", "", "5,", "99999999999999999999"] {
            assert_eq!(length(&[value]), Err(400), "{value:?}");
        }
    }
}
