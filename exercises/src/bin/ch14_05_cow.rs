use std::borrow::Cow;

fn normalize(path: &str) -> Cow<'_, str> {
    Cow::Owned(path.to_string())
}

fn main() {
    println!("{}", normalize(r"north\bay\3"));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn replaces_every_backslash() {
        assert_eq!(normalize(r"a\b\c"), "a/b/c");
    }

    #[test]
    fn clean_paths_are_borrowed() {
        assert!(matches!(normalize("a/b"), Cow::Borrowed("a/b")));
        assert!(matches!(normalize(""), Cow::Borrowed("")));
    }

    #[test]
    fn changed_paths_are_owned() {
        assert!(matches!(normalize(r"a\b"), Cow::Owned(_)));
    }
}
