macro_rules! scanned {
    () => {
        scans += 1
    };
}

fn run_shift() -> u32 {
    let mut scans = 0;
    scanned!();
    scanned!();
    scans
}

fn main() {
    println!("{}", run_shift());
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn counts_both_scans() {
        assert_eq!(run_shift(), 2);
    }

    #[test]
    fn works_with_any_counter() {
        let mut lockers = 5;
        scanned!(lockers);
        assert_eq!(lockers, 6);
    }
}
