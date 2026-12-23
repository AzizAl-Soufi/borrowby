fn sort_sacks(intake: Vec<String>) -> (Vec<String>, Vec<String>, String) {
    todo!()
}

fn main() {
    let (local, distant, note) = sort_sacks(vec![String::from("LOC-1")]);
    println!("{local:?} {distant:?} {note}");
}

#[cfg(test)]
mod tests {
    use super::*;

    fn run(codes: &[&str]) -> (Vec<String>, Vec<String>, String) {
        let mut intake = Vec::new();
        for c in codes {
            intake.push(c.to_string());
        }
        sort_sacks(intake)
    }

    #[test]
    fn splits_a_mixed_intake() {
        let (local, distant, _) = run(&["LOC-1", "CL-9", "LOC-2"]);
        assert_eq!(local, vec!["LOC-1", "LOC-2"]);
        assert_eq!(distant, vec!["CL-9"]);
    }

    #[test]
    fn writes_the_note() {
        assert_eq!(run(&["LOC-1", "CL-9", "LOC-2"]).2, "2 local, 1 distant");
    }

    #[test]
    fn handles_an_empty_intake() {
        let (local, distant, note) = run(&[]);
        assert!(local.is_empty() && distant.is_empty());
        assert_eq!(note, "0 local, 0 distant");
    }

    #[test]
    fn keeps_every_local_code() {
        assert_eq!(run(&["LOC-7", "LOC-3"]).0, vec!["LOC-7", "LOC-3"]);
    }

    #[test]
    fn needs_the_marker_at_the_start() {
        assert_eq!(run(&["CL-LOC-1"]).1, vec!["CL-LOC-1"]);
    }

    #[test]
    fn marker_includes_the_dash() {
        assert_eq!(run(&["LOCKER-2"]).2, "0 local, 1 distant");
    }
}
