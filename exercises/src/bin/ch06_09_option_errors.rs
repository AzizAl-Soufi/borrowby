fn ends(belt: &[u32]) -> u32 {
    belt.first().unwrap() + belt.last().unwrap()
}

fn main() {
    println!("{}", ends(&[5, 9]));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn adds_both_ends() {
        assert_eq!(ends(&[5, 100, 9]), 14);
    }

    #[test]
    fn one_parcel_counts_twice() {
        assert_eq!(ends(&[4]), 8);
    }

    #[test]
    fn an_empty_belt() {
        assert_eq!(ends(&[]), 0);
    }
}
