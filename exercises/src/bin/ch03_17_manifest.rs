fn manifest(labels: Vec<String>, hub: String) -> (Vec<String>, String, String) {
    todo!()
}

fn main() {
    let (labels, hub, line) = manifest(vec![String::from("CL-1")], String::from("N"));
    println!("{labels:?} {hub} {line}");
}

#[cfg(test)]
mod tests {
    use super::*;

    fn run(labels: &[&str], hub: &str) -> (Vec<String>, String, String) {
        let mut list = Vec::new();
        for l in labels {
            list.push(l.to_string());
        }
        manifest(list, hub.to_string())
    }

    #[test]
    fn stamps_each_label() {
        assert_eq!(run(&["CL-1", "CL-2"], "N").0, vec!["CL-1@N", "CL-2@N"]);
    }

    #[test]
    fn does_not_stamp_twice() {
        assert_eq!(run(&["CL-2@N"], "N").0, vec!["CL-2@N"]);
    }

    #[test]
    fn another_hub_still_gets_stamped() {
        assert_eq!(run(&["CL-2@E"], "N").0, vec!["CL-2@E@N"]);
    }

    #[test]
    fn a_bare_hub_name_is_not_a_stamp() {
        assert_eq!(run(&["CL-N"], "N").0, vec!["CL-N@N"]);
    }

    #[test]
    fn joins_the_line_without_a_trailing_comma() {
        assert_eq!(run(&["a", "b", "c"], "N").2, "a@N, b@N, c@N");
    }

    #[test]
    fn hands_the_hub_back() {
        assert_eq!(run(&["a"], "NORTH").1, "NORTH");
    }

    #[test]
    fn handles_no_labels() {
        assert_eq!(run(&[], "N"), (Vec::new(), String::from("N"), String::new()));
    }
}
