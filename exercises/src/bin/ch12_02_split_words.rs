fn head(line: &str) -> Option<(String, String)> {
    None
}

fn main() {
    println!("{:?}", head("set CL-4821 sorted"));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn splits_name_and_arguments() {
        let want = Some(("SET".to_string(), "Cl-1,Sorted".to_string()));
        assert_eq!(head("  set   Cl-1  Sorted "), want);
    }

    #[test]
    fn a_bare_name_has_no_arguments() {
        assert_eq!(head("Count"), Some(("COUNT".to_string(), String::new())));
    }

    #[test]
    fn blank_is_none() {
        assert_eq!(head("   "), None);
    }
}
