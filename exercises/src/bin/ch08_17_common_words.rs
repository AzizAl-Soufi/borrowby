use std::collections::HashMap;

fn top_words(text: &str, n: usize) -> Vec<(String, u32)> {
    Vec::new()
}

fn main() {
    for (word, count) in top_words("Van late. The van is LATE - very late!", 2) {
        println!("{word} {count}");
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn pair(w: &str, c: u32) -> (String, u32) {
        (w.to_string(), c)
    }

    #[test]
    fn ignores_case_and_punctuation() {
        assert_eq!(top_words("Go, go! GO.", 5), vec![pair("go", 3)]);
    }

    #[test]
    fn ties_are_alphabetical() {
        let got = top_words("d c b a d", 3);
        assert_eq!(got, vec![pair("d", 2), pair("a", 1), pair("b", 1)]);
    }

    #[test]
    fn skips_bare_punctuation() {
        assert_eq!(top_words("- hi -", 5), vec![pair("hi", 1)]);
    }
}
