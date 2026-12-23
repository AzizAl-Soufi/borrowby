fn is_command(line: &String) -> bool {
    line.starts_with("/")
}

fn main() {
    println!("{}", is_command("/help"));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn accepts_literals_and_strings() {
        assert!(is_command("/quit"));
        assert!(is_command(&String::from("/a")));
    }

    #[test]
    fn ignores_leading_spaces() {
        assert!(is_command("   /help"));
    }

    #[test]
    fn rejects_plain_text() {
        assert!(!is_command("a/b"));
        assert!(!is_command(""));
    }
}
