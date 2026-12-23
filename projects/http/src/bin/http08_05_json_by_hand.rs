fn json_string(text: &str) -> String {
    format!("\"{text}\"")
}

fn main() {
    let note = "left at \"Depot 2\"\nrang twice";
    println!("{{\"note\":{}}}", json_string(note));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn keeps_plain_text() {
        assert_eq!(json_string("CL-4821 Köln 📦"), r#""CL-4821 Köln 📦""#);
        assert_eq!(json_string(""), r#""""#);
    }

    #[test]
    fn escapes_quotes_and_backslashes() {
        assert_eq!(json_string(r#"a "b" c\d"#), r#""a \"b\" c\\d""#);
        assert_eq!(json_string(r#"\""#), r#""\\\"""#);
    }

    #[test]
    fn uses_the_short_forms() {
        assert_eq!(json_string("a\nb\rc\td"), r#""a\nb\rc\td""#);
    }

    #[test]
    fn numbers_the_other_control_characters() {
        assert_eq!(json_string("\0\x07\x1f"), r#""\u0000\u0007\u001f""#);
        assert_eq!(json_string(" \x7f"), "\" \x7f\"");
    }
}
