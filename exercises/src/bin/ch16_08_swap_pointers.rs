fn swap_ends(v: &mut [u32]) {
    let p = v.as_mut_ptr();
    let last = v.len() - 1;
}

fn main() {
    let mut v = [1, 2, 3];
    swap_ends(&mut v);
    println!("{v:?}");
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn swaps_first_and_last() {
        let mut v = [1, 2, 3, 4];
        swap_ends(&mut v);
        assert_eq!(v, [4, 2, 3, 1]);
    }

    #[test]
    fn one_item_is_unchanged() {
        let mut v = [9];
        swap_ends(&mut v);
        assert_eq!(v, [9]);
    }

    #[test]
    fn empty_is_fine() {
        let mut v: [u32; 0] = [];
        swap_ends(&mut v);
    }
}
