fn heaviest_run(belt: &[u32], size: usize) -> &[u32] {
    todo!()
}

fn main() {
    println!("{:?}", heaviest_run(&[3, 9, 1, 8, 4], 2));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn the_earlier_stretch_wins_a_tie() {
        assert_eq!(heaviest_run(&[3, 9, 1, 8, 4], 2), [3, 9]);
    }

    #[test]
    fn finds_a_stretch_in_the_middle() {
        assert_eq!(heaviest_run(&[1, 7, 8, 1], 2), [7, 8]);
    }

    #[test]
    fn finds_a_stretch_at_the_end() {
        assert_eq!(heaviest_run(&[1, 1, 1, 9, 9], 2), [9, 9]);
    }

    #[test]
    fn takes_the_whole_belt() {
        assert_eq!(heaviest_run(&[2, 3], 2), [2, 3]);
    }

    #[test]
    fn too_long_gives_nothing() {
        assert!(heaviest_run(&[2, 3], 3).is_empty());
    }

    #[test]
    fn size_zero_gives_nothing() {
        assert!(heaviest_run(&[2, 3], 0).is_empty());
    }

    #[test]
    fn single_parcels() {
        assert_eq!(heaviest_run(&[4, 6, 5], 1), [6]);
    }
}
