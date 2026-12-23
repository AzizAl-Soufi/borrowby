fn over_limit(amounts: &[u64; 4], limit: u64) -> usize {
    0
}

fn main() {
    let amounts = [900, 12000, 4500, 30000];
    println!("{} of {}", over_limit(&amounts, 5000), amounts.len());
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn counts_large_amounts() {
        assert_eq!(over_limit(&[900, 12000, 4500, 30000], 5000), 2);
    }

    #[test]
    fn equal_is_not_over() {
        assert_eq!(over_limit(&[5000, 5000, 5001, 1], 5000), 1);
    }
}
