fn longer(a: &str, b: &str) -> &str {
    a
}

fn main() {
    println!("{}", longer("Elm>Oak", "Elm>Oak>Pier"));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn picks_the_longer_one() {
        assert_eq!(longer("A>B", "A>B>C"), "A>B>C");
        assert_eq!(longer("A>B>C", "A"), "A>B>C");
    }

    #[test]
    fn the_first_wins_a_tie() {
        assert_eq!(longer("A>B", "C>D"), "A>B");
    }
}
