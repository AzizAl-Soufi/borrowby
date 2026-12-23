use std::collections::HashMap;

fn replay(log: &str) -> HashMap<String, String> {
    todo!()
}

fn main() {
    println!("{:?}", replay("B\nS a 1\nC\n"));
}

#[cfg(test)]
mod tests {
    use super::*;

    fn entries(log: &str) -> Vec<String> {
        let mut out: Vec<String> = replay(log).iter().map(|(k, v)| format!("{k}={v}")).collect();
        out.sort();
        out
    }

    #[test]
    fn plain_lines_apply_at_once() {
        assert_eq!(entries("S a 1\nS b two words\nD a\n"), ["b=two words"]);
    }

    #[test]
    fn a_committed_batch_applies() {
        assert_eq!(entries("S a 1\nB\nD a\nS b 2\nC\n"), ["b=2"]);
    }

    #[test]
    fn an_open_batch_is_discarded() {
        assert_eq!(entries("S a 1\nB\nD a\nS b 2\n"), ["a=1"]);
    }

    #[test]
    fn a_new_begin_drops_the_old_batch() {
        assert_eq!(entries("B\nS a 1\nB\nS b 2\nC\n"), ["b=2"]);
    }

    #[test]
    fn a_torn_commit_does_not_count() {
        assert_eq!(entries("B\nS a 1\nC"), Vec::<String>::new());
    }

    #[test]
    fn a_stray_commit_and_junk_are_ignored() {
        assert_eq!(entries("C\njunk\nS a 1\nC\n"), ["a=1"]);
    }

    #[test]
    fn order_inside_a_batch_is_kept() {
        assert_eq!(entries("B\nS a 1\nD a\nS a 3\nC\nS c 4\n"), ["a=3", "c=4"]);
    }
}
