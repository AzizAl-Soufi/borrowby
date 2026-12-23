fn pack(parcels: u32, per_sack: u32) -> (u32, u32) {
    (0, 0)
}

fn main() {
    println!("{:?}", pack(47, 10));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn counts_sacks_and_leftovers() {
        assert_eq!(pack(47, 10), (4, 7));
    }

    #[test]
    fn can_fit_exactly() {
        assert_eq!(pack(30, 6), (5, 0));
    }

    #[test]
    fn can_fill_no_sack() {
        assert_eq!(pack(3, 8), (0, 3));
    }
}
