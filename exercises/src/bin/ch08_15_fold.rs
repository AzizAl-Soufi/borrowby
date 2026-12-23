fn summary(grams: &[u32]) -> (u32, u32) {
    grams.iter().fold((0, 0), |(total, heaviest), &g| (total, heaviest))
}

fn main() {
    println!("{:?}", summary(&[300, 1200, 500]));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn adds_and_finds_the_heaviest() {
        assert_eq!(summary(&[300, 1200, 500]), (2000, 1200));
    }

    #[test]
    fn the_heaviest_may_come_first() {
        assert_eq!(summary(&[9, 1]), (10, 9));
    }

    #[test]
    fn empty_sack() {
        assert_eq!(summary(&[]), (0, 0));
    }
}
