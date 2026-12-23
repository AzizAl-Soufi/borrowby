fn hub(scan: &str) -> Option<&str> {
    None
}

fn first_letter(scan: &str) -> Option<char> {
    None
}

fn main() {
    println!("{:?} {:?}", hub("CL-1@NORTH"), first_letter("CL-1@NORTH"));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn reads_the_hub() {
        assert_eq!(hub("CL-1@NORTH"), Some("NORTH"));
    }

    #[test]
    fn needs_the_sign_and_a_hub() {
        assert_eq!(hub("CL-1"), None);
        assert_eq!(hub("CL-1@"), None);
    }

    #[test]
    fn takes_the_first_letter() {
        assert_eq!(first_letter("CL-1@EAST"), Some('E'));
        assert_eq!(first_letter("CL-1"), None);
    }
}
