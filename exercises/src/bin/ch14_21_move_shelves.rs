fn depth(parent: &[Option<usize>], id: usize) -> usize {
    todo!()
}

fn move_under(parent: &mut Vec<Option<usize>>, id: usize, new_parent: usize) -> bool {
    todo!()
}

fn main() {
    let mut depot = vec![None, Some(0), Some(1)];
    println!("{} {}", move_under(&mut depot, 2, 0), depth(&depot, 2));
}

#[cfg(test)]
mod tests {
    use super::*;

    fn chain() -> Vec<Option<usize>> {
        vec![None, Some(0), Some(1), Some(2), Some(0)]
    }

    #[test]
    fn depth_counts_steps() {
        assert_eq!(depth(&chain(), 0), 0);
        assert_eq!(depth(&chain(), 3), 3);
    }

    #[test]
    fn moves_a_node() {
        let mut t = chain();
        assert!(move_under(&mut t, 2, 4));
        assert_eq!(t[2], Some(4));
    }

    #[test]
    fn the_subtree_comes_along() {
        let mut t = chain();
        assert!(move_under(&mut t, 2, 0));
        assert_eq!(depth(&t, 3), 2);
    }

    #[test]
    fn refuses_to_move_under_itself() {
        let mut t = chain();
        assert!(!move_under(&mut t, 2, 2));
        assert_eq!(t, chain());
    }

    #[test]
    fn refuses_to_move_below_itself() {
        let mut t = chain();
        assert!(!move_under(&mut t, 1, 3));
        assert_eq!(t, chain());
    }

    #[test]
    fn refuses_to_move_the_root() {
        let mut t = chain();
        assert!(!move_under(&mut t, 0, 4));
        assert_eq!(t, chain());
    }

    #[test]
    fn refuses_missing_indexes() {
        let mut t = chain();
        assert!(!move_under(&mut t, 9, 0));
        assert!(!move_under(&mut t, 1, 9));
        assert_eq!(t, chain());
    }
}
