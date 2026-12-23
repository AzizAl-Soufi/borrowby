enum Command {
    Set(String, String),
}

fn record(history: &mut Vec<(String, String)>, cmd: Command) -> String {
    match cmd {
        Command::Set(code, status) => {
            history.push((code, status));
            format!("stored {code}")
        }
    }
}

fn main() {
    let cmd = Command::Set("CL-4821".into(), "sorted".into());
    println!("{}", record(&mut Vec::new(), cmd));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn keeps_the_pair_and_replies() {
        let mut history = Vec::new();
        let reply = record(&mut history, Command::Set("CL-1".into(), "sorted".into()));
        assert_eq!(reply, "stored CL-1");
        assert_eq!(history, vec![("CL-1".to_string(), "sorted".to_string())]);
    }
}
