fn preview(stops: &[u32]) -> &[u32] {
    &stops[..3]
}

fn main() {
    println!("{:?}", preview(&[4, 9]));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn takes_three() {
        assert_eq!(preview(&[1, 2, 3, 4]), [1, 2, 3]);
    }

    #[test]
    fn keeps_a_short_list() {
        assert_eq!(preview(&[4, 9]), [4, 9]);
    }

    #[test]
    fn allows_no_stops() {
        assert!(preview(&[]).is_empty());
    }
}
