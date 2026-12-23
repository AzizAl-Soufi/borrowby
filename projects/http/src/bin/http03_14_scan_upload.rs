use std::io::{BufRead, Read};

struct Headers {
    lines: Vec<(String, String)>,
}

impl Headers {
    fn add(&mut self, name: &str, value: &str) {
        self.lines.push((name.to_string(), value.to_string()));
    }

    fn all<'a>(&'a self, name: &'a str) -> impl Iterator<Item = &'a str> {
        let same = move |line: &&(String, String)| line.0.eq_ignore_ascii_case(name);
        self.lines.iter().filter(same).map(|line| line.1.as_str())
    }

    fn get<'a>(&'a self, name: &'a str) -> Option<&'a str> {
        self.all(name).next()
    }
}

#[derive(Debug, PartialEq)]
struct Scan {
    code: String,
    hub: String,
}

fn receive_scans(input: &mut impl BufRead, headers: &Headers, limit: u64) -> Result<Vec<Scan>, u16> {
    todo!()
}

fn main() {
    let mut headers = Headers { lines: Vec::new() };
    headers.add("Content-Type", "text/plain");
    headers.add("Content-Length", "13");
    let mut input: &[u8] = b"CL-4821@NORTH";
    match receive_scans(&mut input, &headers, 1024) {
        Ok(scans) => {
            for scan in scans {
                println!("{} at {}", scan.code, scan.hub);
            }
        }
        Err(status) => println!("{status}"),
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn headers(lines: &[(&str, &str)]) -> Headers {
        let mut headers = Headers { lines: Vec::new() };
        for (name, value) in lines {
            headers.add(name, value);
        }
        headers
    }

    fn run(lines: &[(&str, &str)], mut body: &[u8]) -> Result<usize, u16> {
        receive_scans(&mut body, &headers(lines), 100).map(|scans| scans.len())
    }

    fn plain(length: &str, body: &[u8]) -> Result<usize, u16> {
        run(&[("Content-Type", "text/plain"), ("Content-Length", length)], body)
    }

    #[test]
    fn takes_exactly_the_body() {
        let head = headers(&[("content-type", "Text/Plain; charset=\"UTF-8\""), ("content-length", "25")]);
        let mut input: &[u8] = b"CL-4821@NORTH\nCL-7@SOUTH\nGET /";
        let scans = receive_scans(&mut input, &head, 100).unwrap();
        let last = Scan { code: "CL-7".to_string(), hub: "SOUTH".to_string() };
        assert_eq!(scans.len(), 2);
        assert_eq!(scans[1], last);
        assert_eq!(input, b"GET /");
    }

    #[test]
    fn asks_for_a_length() {
        assert_eq!(run(&[("Content-Type", "text/plain")], b""), Err(411));
        assert_eq!(run(&[], b""), Err(411));
    }

    #[test]
    fn refuses_a_bad_length() {
        for length in ["", "+6", "6 ", "0x6", "6, 6", "99999999999999999999"] {
            assert_eq!(plain(length, b"CL-1@A"), Err(400), "{length:?}");
        }
        assert_eq!(run(&[("Content-Length", "6"), ("Content-Length", "6")], b"CL-1@A"), Err(400));
    }

    #[test]
    fn judges_the_size_before_the_type() {
        assert_eq!(run(&[("Content-Type", "image/png"), ("Content-Length", "101")], b""), Err(413));
        assert_eq!(plain("100", b"CL-1@A"), Err(400));
    }

    #[test]
    fn refuses_the_type_without_reading() {
        for kind in ["application/json", "text/plain; charset=latin1"] {
            let head = headers(&[("Content-Type", kind), ("Content-Length", "6")]);
            let mut input: &[u8] = b"CL-1@A";
            assert_eq!(receive_scans(&mut input, &head, 100), Err(415), "{kind}");
            assert_eq!(input, b"CL-1@A");
        }
        assert_eq!(run(&[("Content-Length", "6")], b"CL-1@A"), Err(415));
    }

    #[test]
    fn refuses_a_cut_body() {
        assert_eq!(plain("13", b"CL-4821@NOR"), Err(400));
    }

    #[test]
    fn refuses_bad_content() {
        assert_eq!(plain("8", b"CL-\xFF@ABC"), Err(400));
        for body in ["CL-1\nC@A", "@ABCDEFG", "ABCDEFG@", "CL-1@A@B", "CL-1@A\n\n"] {
            assert_eq!(plain(&body.len().to_string(), body.as_bytes()), Err(400), "{body:?}");
        }
    }

    #[test]
    fn accepts_an_empty_list() {
        assert_eq!(plain("0", b""), Ok(0));
    }
}
