fn yearly_total(total: u64, fee: u32) -> u64 {
    total + fee
}

fn main() {
    println!("{}", yearly_total(5_000_000_000, 250));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn adds_the_fee() {
        assert_eq!(yearly_total(100, 25), 125);
    }

    #[test]
    fn keeps_large_totals() {
        assert_eq!(yearly_total(5_000_000_000, 250), 5_000_000_250);
    }
}
