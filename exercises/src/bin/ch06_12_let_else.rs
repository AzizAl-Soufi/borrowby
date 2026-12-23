fn sum(lines: &[&str]) -> u32 {
    let mut total = 0;
    for line in lines {
        total += line.parse::<u32>().unwrap_or(0);
    }
    total
}

fn main() {
    println!("{}", sum(&["EUR 250", "note", "EUR 100"]));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn adds_good_lines() {
        assert_eq!(sum(&["EUR 250", "EUR 100"]), 350);
    }

    #[test]
    fn skips_bad_lines() {
        assert_eq!(sum(&["EUR x", "note", "USD 9", "EUR 5"]), 5);
    }

    #[test]
    fn needs_the_prefix() {
        assert_eq!(sum(&["40"]), 0);
    }
}
