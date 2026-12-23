fn manifest(codes: &[&str], grams: &[u32]) -> Option<Vec<String>> {
    None
}

fn main() {
    println!("{:?}", manifest(&["CL-1", "CL-2"], &[500, 750]));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn pairs_each_code_with_its_weight() {
        let lines = manifest(&["CL-1", "CL-2"], &[500, 750]);
        assert_eq!(lines, Some(vec![String::from("CL-1 500 g"), String::from("CL-2 750 g")]));
    }

    #[test]
    fn refuses_a_missing_weight() {
        assert_eq!(manifest(&["CL-1", "CL-2"], &[500]), None);
    }

    #[test]
    fn refuses_a_missing_code() {
        assert_eq!(manifest(&["CL-1"], &[500, 750]), None);
    }

    #[test]
    fn accepts_an_empty_delivery() {
        assert_eq!(manifest(&[], &[]), Some(Vec::new()));
    }
}
