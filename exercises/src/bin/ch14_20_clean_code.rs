use std::borrow::Cow;

fn clean(input: &str) -> Cow<'_, str> {
    todo!()
}

fn main() {
    println!("{}", clean(" cl 4821 "));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn a_clean_code_is_borrowed() {
        assert!(matches!(clean("CL-4821"), Cow::Borrowed("CL-4821")));
    }

    #[test]
    fn trimming_still_borrows() {
        let input = "  LOC-17 \n";
        let out = clean(input);
        assert!(matches!(out, Cow::Borrowed("LOC-17")));
        assert_eq!(out.as_ptr(), input[2..].as_ptr());
    }

    #[test]
    fn capitals_are_applied() {
        assert!(matches!(clean("cl-4821"), Cow::Owned(s) if s == "CL-4821"));
    }

    #[test]
    fn inner_spaces_and_underscores_become_dashes() {
        assert_eq!(clean("CL 4821"), "CL-4821");
        assert_eq!(clean("LOC_17"), "LOC-17");
    }

    #[test]
    fn every_one_is_replaced() {
        assert_eq!(clean("a  b_c"), "A--B-C");
    }

    #[test]
    fn other_characters_are_kept() {
        assert!(matches!(clean("CL-4821@NORTH"), Cow::Borrowed(_)));
        assert_eq!(clean("é-1"), "é-1");
    }

    #[test]
    fn blank_input_is_empty_and_borrowed() {
        assert!(matches!(clean("   "), Cow::Borrowed("")));
    }
}
