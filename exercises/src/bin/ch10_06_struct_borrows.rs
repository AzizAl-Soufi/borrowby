struct Scan {
    code: &str,
    hub: &str,
}

fn parse(line: &str) -> Option<Scan> {
    None
}

fn main() {
    if let Some(scan) = parse("CL-4821@NORTH") {
        println!("{} at {}", scan.code, scan.hub);
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn splits_a_scan() {
        let line = String::from("CL-1@EAST");
        let scan = parse(&line).unwrap();
        assert_eq!((scan.code, scan.hub), ("CL-1", "EAST"));
        assert_eq!(scan.code.as_ptr(), line.as_ptr());
    }

    #[test]
    fn needs_an_at_sign() {
        assert!(parse("CL-1").is_none());
    }
}
