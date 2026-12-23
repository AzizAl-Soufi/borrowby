fn run(script: &str) -> String {
    todo!()
}

fn main() {
    println!("{}", run("SET CL-4821 left at depot\nLIST CL"));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn stores_a_long_status() {
        assert_eq!(run("SET CL-1 left at depot\nGET CL-1"), "OK\nleft at depot");
    }

    #[test]
    fn squeezes_extra_spaces() {
        assert_eq!(run("set CL-1   in    van \nget CL-1"), "OK\nin van");
    }

    #[test]
    fn lists_sorted_by_code() {
        let got = run("SET CL-3 c\nSET CL-1 a\nSET CL-2 b\nLIST CL");
        assert_eq!(got, "OK\nOK\nOK\nCL-1: a\nCL-2: b\nCL-3: c");
    }

    #[test]
    fn filters_by_prefix() {
        let got = run("SET LOC-1 here\nSET CL-1 gone\nLIST LOC");
        assert_eq!(got, "OK\nOK\nLOC-1: here");
    }

    #[test]
    fn an_empty_list_says_none() {
        assert_eq!(run("LIST CL"), "none");
    }

    #[test]
    fn a_status_is_required() {
        assert_eq!(run("SET CL-1\nGET CL-1"), "error\nerror");
    }

    #[test]
    fn rejects_bad_lines_and_carries_on() {
        assert_eq!(run("PUT a b\nGET a b\nLIST\nSET a ok"), "error\nerror\nerror\nOK");
    }

    #[test]
    fn skips_blank_lines() {
        assert_eq!(run("\n \n"), "");
    }
}
