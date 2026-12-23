fn load(weights: &[u32], limit: u32) -> (Vec<Vec<u32>>, Vec<u32>) {
    todo!()
}

fn main() {
    println!("{:?}", load(&[4, 5, 3, 12, 6], 10));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn follows_the_example() {
        assert_eq!(load(&[4, 5, 3, 12, 6], 10), (vec![vec![4, 5], vec![3, 6]], vec![12]));
    }

    #[test]
    fn may_fill_a_van_exactly() {
        assert_eq!(load(&[6, 4, 1], 10).0, vec![vec![6, 4], vec![1]]);
    }

    #[test]
    fn a_parcel_at_the_limit_fits() {
        assert_eq!(load(&[10], 10), (vec![vec![10]], vec![]));
    }

    #[test]
    fn does_not_go_back_to_an_earlier_van() {
        assert_eq!(load(&[8, 5, 2], 10).0, vec![vec![8], vec![5, 2]]);
    }

    #[test]
    fn refused_parcels_make_no_empty_van() {
        assert_eq!(load(&[11, 20], 10), (vec![], vec![11, 20]));
    }

    #[test]
    fn no_parcels() {
        assert_eq!(load(&[], 10), (vec![], vec![]));
    }
}
