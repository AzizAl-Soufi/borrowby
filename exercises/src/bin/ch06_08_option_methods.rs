fn discount_of(tier: &str) -> Option<u32> {
    None
}

fn price(cents: u32, tier: &str) -> u32 {
    cents
}

fn badge(tier: &str) -> Option<String> {
    None
}

fn main() {
    println!("{} {:?}", price(1000, "gold"), badge("gold"));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn knows_the_tiers() {
        assert_eq!(discount_of("gold"), Some(10));
        assert_eq!(discount_of("silver"), Some(5));
        assert_eq!(discount_of("new"), None);
    }

    #[test]
    fn applies_the_discount() {
        assert_eq!(price(1000, "silver"), 950);
        assert_eq!(price(1000, "new"), 1000);
    }

    #[test]
    fn shows_a_badge() {
        assert_eq!(badge("gold"), Some(String::from("-10%")));
        assert_eq!(badge("new"), None);
    }
}
