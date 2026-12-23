fn count_moves(mut list: Vec<u32>, n: u32) -> u32 {
    0
}

fn main() {
    println!("{}", count_moves(Vec::new(), 100));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn a_sized_list_never_moves() {
        assert_eq!(count_moves(Vec::with_capacity(500), 500), 0);
    }

    #[test]
    fn a_small_list_must_grow() {
        assert!(count_moves(Vec::new(), 500) > 1);
        assert!(count_moves(Vec::with_capacity(10), 11) == 1);
    }

    #[test]
    fn no_pushes_no_moves() {
        assert_eq!(count_moves(Vec::new(), 0), 0);
    }
}
