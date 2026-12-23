#![allow(dead_code)]
enum Command {
    Set(String, String),
    Get(String),
}

fn changes_store(cmd: &Command) -> bool {
    matches!(cmd, Command::Set(..))
}

fn main() {
    println!("{}", changes_store(&Command::Get("CL-4821".into())));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn writes_change_the_store() {
        assert!(changes_store(&Command::Set("CL-1".into(), "sorted".into())));
        assert!(changes_store(&Command::Del("CL-1".into())));
    }

    #[test]
    fn reads_do_not() {
        assert!(!changes_store(&Command::Get("CL-1".into())));
        assert!(!changes_store(&Command::Count));
    }
}
