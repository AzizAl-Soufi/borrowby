fn take_scan<'a>(seen: &mut Vec<String>, line: &'a str) -> &'a str {
    todo!()
}

fn main() {
    let mut seen = Vec::new();
    println!("{} {seen:?}", take_scan(&mut seen, " CL-7@NORTH "));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn takes_a_scan() {
        let mut seen = Vec::new();
        assert_eq!(take_scan(&mut seen, "CL-7@NORTH"), "NORTH");
        assert_eq!(seen, ["CL-7"]);
    }

    #[test]
    fn trims_the_line() {
        let mut seen = Vec::new();
        assert_eq!(take_scan(&mut seen, "  CL-7@EAST \n"), "EAST");
        assert_eq!(seen, ["CL-7"]);
    }

    #[test]
    fn does_not_add_twice() {
        let mut seen = vec![String::from("CL-7")];
        assert_eq!(take_scan(&mut seen, "CL-7@EAST"), "EAST");
        assert_eq!(seen.len(), 1);
    }

    #[test]
    fn a_longer_code_is_new() {
        let mut seen = vec![String::from("CL-71")];
        take_scan(&mut seen, "CL-7@EAST");
        assert_eq!(seen, ["CL-71", "CL-7"]);
    }

    #[test]
    fn needs_the_sign() {
        let mut seen = Vec::new();
        assert_eq!(take_scan(&mut seen, "CL-7 NORTH"), "");
        assert!(seen.is_empty());
    }

    #[test]
    fn needs_both_parts() {
        let mut seen = Vec::new();
        assert_eq!(take_scan(&mut seen, "@NORTH"), "");
        assert_eq!(take_scan(&mut seen, "CL-7@ "), "");
        assert!(seen.is_empty());
    }
}
