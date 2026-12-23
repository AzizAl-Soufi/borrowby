fn first_heavy(grams: &[u32], limit: u32) -> Option<usize> {
    None
}

fn ready(codes: &[&str]) -> bool {
    false
}

fn main() {
    println!("{:?} {}", first_heavy(&[300, 9000], 5000), ready(&["CL-1"]));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn finds_the_first_heavy_parcel() {
        assert_eq!(first_heavy(&[300, 9000, 7000], 5000), Some(1));
    }

    #[test]
    fn the_limit_itself_is_allowed() {
        assert_eq!(first_heavy(&[5000, 200], 5000), None);
    }

    #[test]
    fn accepts_a_sack_of_our_codes() {
        assert!(ready(&["CL-1", "CL-2"]));
    }

    #[test]
    fn one_foreign_code_is_enough_to_refuse() {
        assert!(!ready(&["CL-1", "LOC-2"]));
    }

    #[test]
    fn an_empty_sack_is_not_ready() {
        assert!(!ready(&[]));
    }
}
