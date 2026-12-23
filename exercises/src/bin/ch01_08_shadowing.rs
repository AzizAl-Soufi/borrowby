fn parcel_count(value: &str) -> u32 {
    // trim, then parse
    0
}

fn main() {
    println!("{}", parcel_count("  4 "));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn trims_and_parses() {
        assert_eq!(parcel_count("  4 "), 4);
    }

    #[test]
    fn works_without_spaces() {
        assert_eq!(parcel_count("500"), 500);
    }
}
