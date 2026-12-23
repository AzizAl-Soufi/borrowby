fn command_line(args: impl Iterator<Item = String>) -> Result<String, String> {
    let words: Vec<String> = args.collect();
    Ok(words.join(" "))
}

fn main() {
    println!("{:?}", command_line(std::env::args()));
}

#[cfg(test)]
mod tests {
    use super::*;

    fn run(words: &[&str]) -> Result<String, String> {
        let mut args = Vec::new();
        for w in words {
            args.push(w.to_string());
        }
        command_line(args.into_iter())
    }

    #[test]
    fn leaves_out_the_program_name() {
        assert_eq!(run(&["kv", "GET", "CL-1"]), Ok("GET CL-1".to_string()));
        assert_eq!(run(&["/usr/bin/kv", "COUNT"]), Ok("COUNT".to_string()));
    }

    #[test]
    fn explains_how_to_call_it() {
        let usage = Err("usage: kv <command> [words]".to_string());
        assert_eq!(run(&["kv"]), usage);
        assert_eq!(run(&[]), usage);
    }
}
