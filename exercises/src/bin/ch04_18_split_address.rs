fn split_email(address: &str) -> (&str, &str) {
    ("", "")
}

fn main() {
    let (user, domain) = split_email("ada@lab.dev");
    println!("{user} at {domain}");
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn splits_at_the_sign() {
        assert_eq!(split_email("ada@lab.dev"), ("ada", "lab.dev"));
    }

    #[test]
    fn no_sign_means_no_domain() {
        assert_eq!(split_email("ada"), ("ada", ""));
    }

    #[test]
    fn empty_parts() {
        assert_eq!(split_email("@x"), ("", "x"));
        assert_eq!(split_email("x@"), ("x", ""));
    }
}
