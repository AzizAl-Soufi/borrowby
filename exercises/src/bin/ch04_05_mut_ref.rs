fn record(log: &Vec<u32>, count: &u32, code: u32) {
    log.push(code);
    *count += 1;
}

fn main() {
    let mut log = Vec::new();
    let mut count = 0;
    record(&log, &count, 4821);
    println!("{log:?} {count}");
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn records_and_counts() {
        let mut log = Vec::new();
        let mut count = 0;
        record(&mut log, &mut count, 7);
        record(&mut log, &mut count, 9);
        assert_eq!(log, [7, 9]);
        assert_eq!(count, 2);
    }
}
