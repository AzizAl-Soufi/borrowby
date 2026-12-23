fn count_local(codes: &[String]) -> usize {
    codes.iter().filter(|c| c.starts_with("LOC-")).count()
}

fn main() {
    println!("{}", count_local(&["LOC-17", "CL-4821"]));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn accepts_literals() {
        assert_eq!(count_local(&["LOC-1", "CL-2", "LOC-3"]), 2);
    }

    #[test]
    fn accepts_owned_text() {
        let codes = vec![String::from("CL-1"), String::from("LOC-2")];
        assert_eq!(count_local(&codes), 1);
    }

    #[test]
    fn only_the_start_counts() {
        assert_eq!(count_local(&["CL-LOC-1", "LOCKER-2"]), 0);
    }
}
