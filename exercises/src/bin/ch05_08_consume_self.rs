struct Sack {
    codes: Vec<String>,
}

impl Sack {
    fn seal(&self) -> Vec<String> {
        self.codes
    }
}

fn main() {
    let sack = Sack { codes: vec![String::from("CL-1")] };
    println!("{:?}", sack.seal());
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn hands_over_the_codes() {
        let sack = Sack { codes: vec![String::from("a"), String::from("b")] };
        let before = sack.codes.as_ptr();
        let codes = sack.seal();
        assert_eq!(codes, ["a", "b"]);
        assert_eq!(codes.as_ptr(), before);
    }
}
