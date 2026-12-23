fn total_cents(amounts: &[u64]) -> Option<u64> {
    Some(amounts.iter().sum())
}

fn main() {
    println!("{:?}", total_cents(&[500, 250]));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn adds_normal_amounts() {
        assert_eq!(total_cents(&[500, 250, 1]), Some(751));
        assert_eq!(total_cents(&[]), Some(0));
    }

    #[test]
    fn reports_overflow() {
        assert_eq!(total_cents(&[u64::MAX, 1]), None);
        assert_eq!(total_cents(&[u64::MAX]), Some(u64::MAX));
    }
}
