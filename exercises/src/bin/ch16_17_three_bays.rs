fn three_bays(belt: &mut [u32], a: usize, b: usize) -> Option<(&mut [u32], &mut [u32], &mut [u32])> {
    todo!()
}

fn main() {
    let mut belt = [1, 2, 3, 4, 5];
    println!("{:?}", three_bays(&mut belt, 1, 3));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn cuts_three_parts() {
        let mut v = [1, 2, 3, 4, 5];
        let (x, y, z) = three_bays(&mut v, 1, 3).unwrap();
        assert_eq!((&*x, &*y, &*z), (&[1][..], &[2, 3][..], &[4, 5][..]));
    }

    #[test]
    fn all_parts_write_through() {
        let mut v = [1, 2, 3];
        let (x, y, z) = three_bays(&mut v, 1, 2).unwrap();
        z[0] = 30;
        x[0] = 10;
        y[0] = 20;
        assert_eq!(v, [10, 20, 30]);
    }

    #[test]
    fn edges_give_empty_parts() {
        let mut v = [1, 2];
        let (x, y, z) = three_bays(&mut v, 0, 2).unwrap();
        assert!(x.is_empty() && z.is_empty());
        assert_eq!(y.len(), 2);
    }

    #[test]
    fn equal_cuts_give_an_empty_middle() {
        let mut v = [1, 2, 3];
        let (x, y, z) = three_bays(&mut v, 2, 2).unwrap();
        assert_eq!((x.len(), y.len(), z.len()), (2, 0, 1));
    }

    #[test]
    fn empty_belt_works() {
        let mut v: [u32; 0] = [];
        assert!(three_bays(&mut v, 0, 0).is_some());
    }

    #[test]
    fn reversed_cuts_are_refused() {
        let mut v = [1, 2, 3];
        assert!(three_bays(&mut v, 2, 1).is_none());
    }

    #[test]
    fn cut_past_the_end_is_refused() {
        let mut v = [1, 2, 3];
        assert!(three_bays(&mut v, 1, 4).is_none());
    }
}
