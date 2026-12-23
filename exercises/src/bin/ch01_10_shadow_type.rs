fn doubled(input: &str) -> u32 {
    let mut value = input.trim();
    value = value.parse::<u32>().expect("not a number");
    value * 2
}

fn main() {
    println!("{}", doubled("  21 "));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn trims_and_doubles() {
        assert_eq!(doubled("  21 "), 42);
    }

    #[test]
    fn doubles_a_larger_number() {
        assert_eq!(doubled("500"), 1000);
    }
}
