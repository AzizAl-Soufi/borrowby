use std::num::ParseIntError;

fn locker_after(scan: &str) -> u32 {
    let number: u32 = scan.parse()?;
    number + 1
}

fn main() {
    println!("{:?}", locker_after("7"));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn gives_the_next_locker() {
        assert_eq!(locker_after("7"), Ok(8));
    }

    #[test]
    fn reports_a_bad_scan() {
        assert!(locker_after("7a").is_err());
    }
}
