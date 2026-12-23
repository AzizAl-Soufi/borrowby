fn run_hook(program: &str, args: &[&str]) -> Result<String, String> {
    Ok(String::new())
}

fn main() {
    println!("{:?}", run_hook("echo", &["CL-4821", "sorted"]));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn passes_each_value_unchanged() {
        let args = ["[%s]", "CL-1", "left at depot", "$HOME; echo hi", "*"];
        let want = "[CL-1][left at depot][$HOME; echo hi][*]";
        assert_eq!(run_hook("printf", &args), Ok(want.to_string()));
    }

    #[test]
    fn success_may_print_nothing() {
        assert_eq!(run_hook("true", &[]), Ok(String::new()));
    }

    #[test]
    fn a_failing_program_is_an_error() {
        assert_eq!(run_hook("false", &[]), Err("false failed".to_string()));
    }

    #[test]
    fn a_missing_program_is_an_error() {
        let want = Err("cannot start no-such-crateline-hook".to_string());
        assert_eq!(run_hook("no-such-crateline-hook", &[]), want);
    }
}
