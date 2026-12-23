use std::collections::BTreeMap;

fn group_by<T, K: Ord>(items: Vec<T>, key: impl Fn(&T) -> K) -> BTreeMap<K, Vec<T>> {
    todo!()
}

fn main() {
    println!("{:?}", group_by(vec![5, 12, 7, 30], |n| n / 10));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[derive(Debug, PartialEq)]
    struct Parcel(&'static str, u32);

    #[test]
    fn groups_numbers() {
        let g = group_by(vec![5, 12, 7, 30], |n| n / 10);
        assert_eq!(g[&0], vec![5, 7]);
        assert_eq!(g[&1], vec![12]);
        assert_eq!(g.len(), 3);
    }

    #[test]
    fn moves_items_that_cannot_be_cloned() {
        let g = group_by(vec![Parcel("Oslo", 1), Parcel("Moss", 2), Parcel("Oslo", 3)], |p| p.0);
        assert_eq!(g["Oslo"], vec![Parcel("Oslo", 1), Parcel("Oslo", 3)]);
    }

    #[test]
    fn keys_are_sorted() {
        let g = group_by(vec![3, 1, 2], |&n| n);
        assert_eq!(g.keys().copied().collect::<Vec<_>>(), vec![1, 2, 3]);
    }

    #[test]
    fn keys_may_be_owned_text() {
        let g = group_by(vec!["CL-1", "LOC-2"], |c| c[..2].to_string());
        assert_eq!(g["LO"], vec!["LOC-2"]);
    }

    #[test]
    fn the_key_may_use_outside_values() {
        let limit = 10;
        let g = group_by(vec![9, 11], |&n| n > limit);
        assert_eq!(g[&true], vec![11]);
    }

    #[test]
    fn no_items() {
        assert!(group_by(Vec::<u8>::new(), |&n| n).is_empty());
    }
}
