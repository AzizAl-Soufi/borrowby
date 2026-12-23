fn plan(weights: [u32; 6], limit: u32) -> (u32, u32) {
    todo!()
}

fn main() {
    println!("{:?}", plan([4, 5, 3, 9, 20, 1], 10));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn plans_a_mixed_day() {
        assert_eq!(plan([4, 5, 3, 9, 20, 1], 10), (3, 1));
    }

    #[test]
    fn everything_in_one_trip() {
        assert_eq!(plan([1, 2, 3, 0, 0, 0], 10), (1, 0));
    }

    #[test]
    fn an_exact_load_fits() {
        assert_eq!(plan([5, 5, 5, 5, 0, 0], 10), (2, 0));
    }

    #[test]
    fn no_parcels_no_trips() {
        assert_eq!(plan([0; 6], 10), (0, 0));
    }

    #[test]
    fn all_too_heavy() {
        assert_eq!(plan([11; 6], 10), (0, 6));
    }

    #[test]
    fn a_heavy_one_does_not_end_the_trip() {
        assert_eq!(plan([5, 50, 5, 0, 0, 0], 10), (1, 1));
    }

    #[test]
    fn each_needs_its_own_trip() {
        assert_eq!(plan([8, 8, 8, 0, 0, 0], 10), (3, 0));
    }
}
