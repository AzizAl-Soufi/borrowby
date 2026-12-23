struct Sack {
    parcels: Vec<String>,
}

impl Sack {
    fn drain(&mut self) -> Vec<String> {
        self.parcels
    }
}

fn main() {
    let mut sack = Sack { parcels: vec!["CL-4821".into()] };
    println!("{:?}", sack.drain());
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn empties_the_sack() {
        let mut sack = Sack { parcels: vec!["a".into(), "b".into()] };
        let first = sack.parcels[0].as_ptr();
        let out = sack.drain();
        assert_eq!(out, ["a", "b"]);
        assert_eq!(out[0].as_ptr(), first);
        assert!(sack.parcels.is_empty());
    }
}
