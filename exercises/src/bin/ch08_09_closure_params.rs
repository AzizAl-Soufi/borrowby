fn charge(cents: &[u64], rule: impl Fn(u64) -> u64) -> u64 {
    let mut total = 0;
    for &amount in cents {
        total += amount;
    }
    total
}

fn main() {
    let fee = 50;
    println!("{}", charge(&[100, 200], |c| c + fee));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn applies_a_fee_to_each_amount() {
        let fee = 50;
        assert_eq!(charge(&[100, 200], |c| c + fee), 400);
    }

    #[test]
    fn applies_a_discount() {
        assert_eq!(charge(&[100, 200], |c| c / 2), 150);
    }

    #[test]
    fn nothing_to_charge() {
        assert_eq!(charge(&[], |c| c + 1), 0);
    }
}
