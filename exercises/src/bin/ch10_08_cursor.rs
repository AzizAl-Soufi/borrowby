struct Words<'a> {
    rest: &'a str,
}

impl<'a> Words<'a> {
    fn next_word(&mut self) -> Option<&str> {
        None
    }
}

fn main() {
    let mut w = Words { rest: "where is it" };
    let first = w.next_word();
    let second = w.next_word();
    println!("{first:?} {second:?}");
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn walks_the_words() {
        let mut w = Words { rest: "  one two  " };
        assert_eq!(w.next_word(), Some("one"));
        assert_eq!(w.next_word(), Some("two"));
        assert_eq!(w.next_word(), None);
    }

    #[test]
    fn words_outlive_the_walker() {
        let text = String::from("a b");
        let first;
        let second;
        {
            let mut w = Words { rest: &text };
            first = w.next_word();
            second = w.next_word();
        }
        assert_eq!((first, second), (Some("a"), Some("b")));
    }
}
