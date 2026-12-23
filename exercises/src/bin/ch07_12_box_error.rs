fn van(text: &str) -> Result<u8, String> {
    let n: u8 = text.parse().map_err(|_| String::from("bad"))?;
    Ok(n)
}

fn main() {
    match van("12") {
        Ok(n) => println!("van {n}"),
        Err(e) => println!("{e}"),
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn message(text: &str) -> String {
        match van(text) {
            Ok(n) => format!("van {n}"),
            Err(e) => e.to_string(),
        }
    }

    #[test]
    fn accepts_known_vans() {
        assert_eq!(message("1"), "van 1");
        assert_eq!(message("9"), "van 9");
    }

    #[test]
    fn rejects_other_numbers() {
        assert_eq!(message("0"), "no such van");
        assert_eq!(message("12"), "no such van");
    }

    #[test]
    fn keeps_the_parse_message() {
        assert_eq!(message("x"), "invalid digit found in string");
    }
}
