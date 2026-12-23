fn greeting() -> &String {
    let text = String::from("Your parcel");
    &text
}

fn prefix(code: &str) -> &str {
    ""
}

fn main() {
    println!("{} {}", greeting(), prefix("CL-4821"));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn builds_the_greeting() {
        assert_eq!(greeting(), "Your parcel");
    }

    #[test]
    fn takes_the_prefix() {
        assert_eq!(prefix("CL-4821"), "CL");
        assert_eq!(prefix("LOC-17"), "LO");
    }
}
