fn record<'a>(log: &'a mut Vec<&'a str>, scan: &'a str) {
    log.push(scan);
}

fn shift(first: &str, second: &str) -> usize {
    let mut log = Vec::new();
    record(&mut log, first);
    record(&mut log, second);
    log.len()
}

fn main() {
    println!("{}", shift("CL-4821@NORTH", "CL-4822@EAST"));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn counts_both_scans() {
        assert_eq!(shift("a", "b"), 2);
    }

    #[test]
    fn keeps_scans_in_order() {
        let owned = String::from("CL-1");
        let mut log = Vec::new();
        record(&mut log, &owned);
        assert_eq!(log.len(), 1);
        record(&mut log, "CL-2");
        assert_eq!(log, ["CL-1", "CL-2"]);
    }
}
