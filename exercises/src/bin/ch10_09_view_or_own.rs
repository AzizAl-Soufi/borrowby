struct Snapshot<'a> {
    last: &'a str,
}

fn run(ledger: &mut Vec<String>) -> String {
    let snapshot = Snapshot { last: &ledger[ledger.len() - 1] };
    ledger.push(String::from("INV-next"));
    snapshot.last.to_string()
}

fn main() {
    let mut ledger = vec![String::from("INV-1")];
    println!("{}", run(&mut ledger));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn keeps_the_old_last_entry() {
        let mut ledger = vec![String::from("a"), String::from("b")];
        assert_eq!(run(&mut ledger), "b");
        assert_eq!(ledger.len(), 3);
        assert_eq!(ledger[2], "INV-next");
    }
}
