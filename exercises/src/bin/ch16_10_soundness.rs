fn two_mut(v: &mut [u32], i: usize, j: usize) -> Option<(&mut u32, &mut u32)> {
    None
}

fn main() {
    let mut v = [1, 2, 3];
    if let Some((a, b)) = two_mut(&mut v, 0, 2) {
        std::mem::swap(a, b);
    }
    println!("{v:?}");
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn gives_two_items() {
        let mut v = [10, 20, 30];
        let (a, b) = two_mut(&mut v, 2, 0).unwrap();
        *a += 1;
        *b += 2;
        assert_eq!(v, [12, 20, 31]);
    }

    #[test]
    fn same_index_is_refused() {
        let mut v = [1, 2];
        assert!(two_mut(&mut v, 1, 1).is_none());
    }

    #[test]
    fn out_of_range_is_refused() {
        let mut v = [1, 2];
        assert!(two_mut(&mut v, 0, 2).is_none());
        assert!(two_mut(&mut v, 2, 0).is_none());
    }
}
