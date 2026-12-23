fn retries(text: &str) -> u32 {
    text.parse().expect("a number")
}

fn all_numbers(entries: [&str; 3]) -> bool {
    entries[0].parse::<u32>().is_ok()
}

fn main() {
    println!("{} {}", retries("5"), all_numbers(["1", "2", "3"]));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn uses_the_typed_count() {
        assert_eq!(retries("5"), 5);
        assert_eq!(retries("0"), 0);
    }

    #[test]
    fn falls_back_to_three() {
        assert_eq!(retries("often"), 3);
        assert_eq!(retries(""), 3);
    }

    #[test]
    fn checks_every_entry() {
        assert!(all_numbers(["1", "2", "3"]));
        assert!(!all_numbers(["1", "2", "x"]));
        assert!(!all_numbers(["1", "", "3"]));
    }
}
