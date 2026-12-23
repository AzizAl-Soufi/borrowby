fn describe(typed: &str) -> String {
    let grams: u32 = typed.parse().unwrap_or(0);
    format!("{grams} g")
}

fn main() {
    println!("{}", describe("12x"));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn reads_a_number() {
        assert_eq!(describe("250"), "250 g");
        assert_eq!(describe("0"), "0 g");
    }

    #[test]
    fn names_the_bad_text() {
        assert_eq!(describe("12x"), "not a weight: 12x");
        assert_eq!(describe("-4"), "not a weight: -4");
    }
}
