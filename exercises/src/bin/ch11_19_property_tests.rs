struct Rng(u64);

impl Rng {
    fn below(&mut self, n: u64) -> u64 {
        self.0 = self.0.wrapping_mul(6364136223846793005).wrapping_add(1);
        (self.0 >> 33) % n
    }
}

fn split(cents: u64, parts: u64) -> Vec<u64> {
    (0..parts)
        .map(|i| cents / parts + u64::from(i < cents % parts))
        .collect()
}

/// Returns the first generated (cents, parts) for which `split` breaks a rule.
fn find_failure(split: fn(u64, u64) -> Vec<u64>) -> Option<(u64, u64)> {
    None
}

fn main() {
    println!("{:?}", find_failure(split));
}

#[cfg(test)]
mod tests {
    use super::*;

    fn drops_the_rest(cents: u64, parts: u64) -> Vec<u64> {
        vec![cents / parts; parts as usize]
    }

    fn first_takes_the_rest(cents: u64, parts: u64) -> Vec<u64> {
        let mut shares = drops_the_rest(cents, parts);
        shares[0] += cents % parts;
        shares
    }

    fn one_share_too_many(cents: u64, parts: u64) -> Vec<u64> {
        let mut shares = split(cents, parts);
        if cents <= parts {
            shares.push(0);
        }
        shares
    }

    #[test]
    fn a_correct_split_passes() {
        assert_eq!(find_failure(split), None);
    }

    #[test]
    fn finds_lost_cents() {
        let (cents, parts) = find_failure(drops_the_rest).expect("cents go missing");
        assert_ne!(cents % parts, 0);
    }

    #[test]
    fn finds_unfair_shares() {
        let (cents, parts) = find_failure(first_takes_the_rest).expect("one share is too big");
        assert!(cents % parts > 1);
    }

    #[test]
    fn finds_a_wrong_count() {
        let (cents, parts) = find_failure(one_share_too_many).expect("too many shares");
        assert!(cents <= parts);
    }
}
