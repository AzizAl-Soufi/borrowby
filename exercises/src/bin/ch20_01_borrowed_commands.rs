#[derive(Debug, PartialEq)]
enum Command<'a> {
    Get(&'a str),
    Del(&'a str),
}

fn parse(line: &str) -> Option<Command<'_>> {
    None
}

fn main() {
    println!("{:?}", parse("GET CL-1"));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn reads_both_commands() {
        assert_eq!(parse("GET CL-1"), Some(Command::Get("CL-1")));
        assert_eq!(parse("DEL CL-1"), Some(Command::Del("CL-1")));
    }

    #[test]
    fn refuses_the_rest() {
        for bad in ["", "GET", "GET ", "GET a b", "PUT a", "get a"] {
            assert_eq!(parse(bad), None, "{bad:?}");
        }
    }
}
