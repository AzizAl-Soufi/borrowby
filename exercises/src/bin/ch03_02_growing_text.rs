fn fits(name: &str) -> bool {
    name.len() <= 12
}

fn main() {
    println!("{}", fits("Zoë Brontë"));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn accepts_a_short_name_with_accents() {
        assert!(fits("Zoë Brontë"));
        assert!(fits("Renée Lefèvr"));
    }

    #[test]
    fn rejects_a_long_name() {
        assert!(!fits("Maximilian Ash"));
    }
}
