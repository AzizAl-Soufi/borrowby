#[derive(Debug, PartialEq)]
enum Command<'a> {
    Add(&'a str),
    Remove(&'a str),
    Clear,
}

fn parse(line: &str) -> Option<Command<'_>> {
    todo!()
}

fn run(shelf: &mut Vec<String>, lines: &[&str]) -> u32 {
    todo!()
}

fn main() {
    let mut shelf = Vec::new();
    println!("{} {shelf:?}", run(&mut shelf, &["add CL-1", "hello"]));
    println!("{:?}", parse("clear"));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn parses_each_command() {
        assert_eq!(parse("add CL-1"), Some(Command::Add("CL-1")));
        assert_eq!(parse("remove CL-2"), Some(Command::Remove("CL-2")));
        assert_eq!(parse("clear"), Some(Command::Clear));
    }

    #[test]
    fn ignores_outer_spaces() {
        assert_eq!(parse("  add   CL-1 "), Some(Command::Add("CL-1")));
    }

    #[test]
    fn rejects_the_rest() {
        assert_eq!(parse("add"), None);
        assert_eq!(parse("add "), None);
        assert_eq!(parse("address CL-1"), None);
        assert_eq!(parse(""), None);
    }

    #[test]
    fn adds_and_removes() {
        let mut shelf = Vec::new();
        assert_eq!(run(&mut shelf, &["add a", "add b", "remove a"]), 0);
        assert_eq!(shelf, ["b"]);
    }

    #[test]
    fn clears_the_shelf() {
        let mut shelf = vec![String::from("x")];
        run(&mut shelf, &["clear"]);
        assert!(shelf.is_empty());
    }

    #[test]
    fn counts_bad_lines() {
        let mut shelf = Vec::new();
        assert_eq!(run(&mut shelf, &["hi", "add a", "drop"]), 2);
        assert_eq!(shelf, ["a"]);
    }

    #[test]
    fn a_missing_code_is_harmless() {
        let mut shelf = vec![String::from("a")];
        assert_eq!(run(&mut shelf, &["remove z"]), 0);
        assert_eq!(shelf, ["a"]);
    }
}
