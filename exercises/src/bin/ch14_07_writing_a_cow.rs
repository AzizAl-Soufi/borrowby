use std::borrow::Cow;

fn flag(mut note: Cow<'_, str>, urgent: bool) -> Cow<'_, str> {
    note.to_mut();
    note
}

fn main() {
    println!("{}", flag(Cow::Borrowed("CL-4821"), true));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn urgent_notes_are_marked() {
        assert_eq!(flag(Cow::Borrowed("a"), true), "a URGENT");
        assert_eq!(flag(Cow::Owned("b".into()), true), "b URGENT");
    }

    #[test]
    fn other_notes_stay_borrowed() {
        assert!(matches!(flag(Cow::Borrowed("a"), false), Cow::Borrowed("a")));
    }
}
