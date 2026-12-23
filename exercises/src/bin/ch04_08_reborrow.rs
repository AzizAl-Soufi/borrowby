fn stamp(line: &mut String, hub: &str) {
    // append "@" and the hub
}

fn scan_twice(line: &mut String) {
    // NORTH first, then EAST
}

fn main() {
    let mut line = String::from("CL-4821");
    scan_twice(&mut line);
    println!("{line}");
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn stamps_once() {
        let mut line = String::from("CL-1");
        stamp(&mut line, "WEST");
        assert_eq!(line, "CL-1@WEST");
    }

    #[test]
    fn stamps_both_hubs() {
        let mut line = String::from("CL-1");
        scan_twice(&mut line);
        assert_eq!(line, "CL-1@NORTH@EAST");
    }
}
