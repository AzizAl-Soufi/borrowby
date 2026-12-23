trait ScanText {
    fn hub(&self) -> Option<&str>;
}

impl ScanText for str {
    fn hub(&self) -> Option<&str> {
        None
    }
}

fn main() {
    println!("{:?}", "CL-4821@NORTH".hub());
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn finds_the_hub() {
        assert_eq!("CL-4821@NORTH".hub(), Some("NORTH"));
        assert_eq!(String::from("LOC-17@EAST").hub(), Some("EAST"));
    }

    #[test]
    fn a_bare_code_has_none() {
        assert_eq!("CL-4821".hub(), None);
    }
}
