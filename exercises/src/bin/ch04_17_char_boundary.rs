fn short(name: &str, max: usize) -> &str {
    &name[..max]
}

fn main() {
    println!("{}", short("Zoë Brontë", 3));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn cuts_after_three_characters() {
        assert_eq!(short("Zoë Brontë", 3), "Zoë");
    }

    #[test]
    fn keeps_a_short_name() {
        assert_eq!(short("Bo", 5), "Bo");
        assert_eq!(short("Bo", 2), "Bo");
    }

    #[test]
    fn can_cut_to_nothing() {
        assert_eq!(short("Émile", 0), "");
    }
}
