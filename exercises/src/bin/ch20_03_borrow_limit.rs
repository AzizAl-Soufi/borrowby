use std::borrow::Cow;

fn command_word(word: &str) -> Cow<'_, str> {
    Cow::Owned(word.to_ascii_uppercase())
}

fn main() {
    println!("{}", command_word("get"));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn raises_lower_case() {
        assert_eq!(command_word("get"), "GET");
        assert_eq!(command_word("Set"), "SET");
    }

    #[test]
    fn borrows_when_nothing_changes() {
        assert!(matches!(command_word("DEL"), Cow::Borrowed("DEL")));
    }
}
