struct Store {
    deadlines: Vec<(String, u64)>,
    time: u64,
}

impl Store {
    fn now(&self) -> u64 {
        self.time
    }

    fn purge(&mut self) {
        self.deadlines.retain(|(_, t)| self.now() < *t);
    }
}

fn main() {
    let mut s = Store { deadlines: vec![("a".into(), 1)], time: 5 };
    s.purge();
    println!("{}", s.deadlines.len());
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn keeps_only_the_living() {
        let deadlines = vec![("a".into(), 4), ("b".into(), 5), ("c".into(), 6)];
        let mut s = Store { deadlines, time: 5 };
        s.purge();
        assert_eq!(s.deadlines, [("c".to_string(), 6)]);
    }
}
