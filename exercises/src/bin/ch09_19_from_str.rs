use std::str::FromStr;

#[derive(Debug, PartialEq)]
struct Scan {
    code: String,
    hub: String,
}

#[derive(Debug, PartialEq)]
enum ScanError {
    NoAt,
    Empty,
}

fn main() {
    println!("{:?}", "CL-4821@NORTH".parse::<Scan>());
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn reads_a_line() {
        let scan: Scan = "LOC-17@EAST".parse().unwrap();
        assert_eq!(scan, Scan { code: "LOC-17".to_string(), hub: "EAST".to_string() });
    }

    #[test]
    fn needs_an_at_sign() {
        assert_eq!("CL-4821".parse::<Scan>(), Err(ScanError::NoAt));
        assert_eq!("".parse::<Scan>(), Err(ScanError::NoAt));
    }

    #[test]
    fn rejects_empty_parts() {
        assert_eq!("@NORTH".parse::<Scan>(), Err(ScanError::Empty));
        assert_eq!("CL-4821@".parse::<Scan>(), Err(ScanError::Empty));
    }
}
