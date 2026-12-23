fn split_front(v: &mut [u32], n: usize) -> (&mut [u32], &mut [u32]) {
    v.split_at_mut(n)
}

fn main() {
    let mut belt = [1, 2, 3];
    let (van, rest) = split_front(&mut belt, 2);
    println!("{van:?} {rest:?}");
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn splits_the_belt() {
        let mut belt = [1, 2, 3, 4];
        let (van, rest) = split_front(&mut belt, 1);
        van[0] = 9;
        rest[0] = 8;
        assert_eq!(belt, [9, 8, 3, 4]);
    }

    #[test]
    fn a_large_count_takes_everything() {
        let mut belt = [1, 2, 3];
        let (van, rest) = split_front(&mut belt, 10);
        assert_eq!(van, [1, 2, 3]);
        assert!(rest.is_empty());
    }
}
