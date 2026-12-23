enum Scan {
    Start(String),
    Waiting(String),
    Done,
}

impl Scan {
    fn step(&mut self) -> Option<String> {
        match std::mem::replace(self, Scan::Done) {
            Scan::Start(code) => None,
            Scan::Waiting(code) => None,
            Scan::Done => None,
        }
    }
}

fn main() {
    let mut s = Scan::Start(String::from("CL-1"));
    println!("{:?}", s.step());
    println!("{:?}", s.step());
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn confirms_on_the_second_call() {
        let mut s = Scan::Start("CL-7".to_string());
        assert_eq!(s.step(), None);
        assert_eq!(s.step(), Some("CL-7 stored".to_string()));
        assert_eq!(s.step(), None);
        assert!(matches!(s, Scan::Done));
    }
}
