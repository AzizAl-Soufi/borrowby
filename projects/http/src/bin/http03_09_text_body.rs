#[derive(Debug, PartialEq)]
struct Scan {
    code: String,
    hub: String,
}

#[derive(Debug, PartialEq)]
enum ScanError {
    NotText,
    BadLine(usize),
}

fn parse_scans(body: Vec<u8>) -> Result<Vec<Scan>, ScanError> {
    let text = String::from_utf8_lossy(&body);
    let mut scans = Vec::new();
    for line in text.lines() {
        if let Some((code, hub)) = line.split_once('@') {
            scans.push(Scan { code: code.to_string(), hub: hub.to_string() });
        }
    }
    Ok(scans)
}

fn main() {
    match parse_scans(b"CL-4821@NORTH\nCL-7@SOUTH\n".to_vec()) {
        Ok(scans) => {
            for scan in scans {
                println!("{} at {}", scan.code, scan.hub);
            }
        }
        Err(error) => println!("{error:?}"),
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn parse(body: &[u8]) -> Result<Vec<Scan>, ScanError> {
        parse_scans(body.to_vec())
    }

    fn scan(code: &str, hub: &str) -> Scan {
        Scan { code: code.to_string(), hub: hub.to_string() }
    }

    #[test]
    fn reads_the_scans_in_order() {
        let found = parse(b"CL-4821@NORTH\r\nCL-7@SOUTH\n").unwrap();
        assert_eq!(found, [scan("CL-4821", "NORTH"), scan("CL-7", "SOUTH")]);
    }

    #[test]
    fn accepts_an_empty_body() {
        assert_eq!(parse(b""), Ok(Vec::new()));
    }

    #[test]
    fn refuses_bytes_that_are_not_text() {
        assert_eq!(parse(b"CL-48\xFF1@NORTH"), Err(ScanError::NotText));
    }

    #[test]
    fn names_the_first_bad_line() {
        assert_eq!(parse(b"CL-4821@NORTH\nCL-7\nCL-8"), Err(ScanError::BadLine(2)));
        assert_eq!(parse(b"\nCL-7@SOUTH"), Err(ScanError::BadLine(1)));
    }

    #[test]
    fn refuses_empty_halves_and_extra_signs() {
        for body in ["@NORTH", "CL-7@", "CL-7@A@B"] {
            assert_eq!(parse(body.as_bytes()), Err(ScanError::BadLine(1)), "{body}");
        }
    }
}
