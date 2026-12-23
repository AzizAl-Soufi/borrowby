struct Heaviest<const N: usize> {
    data: [u32; N],
    len: usize,
}

impl<const N: usize> Heaviest<N> {
    const fn new() -> Self {
        Heaviest { data: [0; N], len: 0 }
    }

    fn add(&mut self, grams: u32) -> Option<u32> {
        todo!()
    }

    fn top(&self) -> &[u32] {
        todo!()
    }
}

fn main() {
    let mut h: Heaviest<2> = Heaviest::new();
    println!("{:?} {:?}", h.add(5), h.top());
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn keeps_largest_first() {
        let mut h: Heaviest<3> = Heaviest::new();
        for g in [4, 9, 1] {
            assert_eq!(h.add(g), None);
        }
        assert_eq!(h.top(), [9, 4, 1]);
    }

    #[test]
    fn evicts_the_smallest() {
        let mut h: Heaviest<2> = Heaviest::new();
        h.add(5);
        h.add(9);
        assert_eq!(h.add(7), Some(5));
        assert_eq!(h.top(), [9, 7]);
    }

    #[test]
    fn a_light_one_bounces_off() {
        let mut h: Heaviest<2> = Heaviest::new();
        h.add(5);
        h.add(9);
        assert_eq!(h.add(1), Some(1));
        assert_eq!(h.top(), [9, 5]);
    }

    #[test]
    fn partly_filled_shows_only_held() {
        let mut h: Heaviest<8> = Heaviest::new();
        h.add(0);
        assert_eq!(h.top(), [0]);
    }

    #[test]
    fn duplicates_are_kept() {
        let mut h: Heaviest<3> = Heaviest::new();
        for g in [5, 5, 5] {
            h.add(g);
        }
        assert_eq!(h.add(5), Some(5));
        assert_eq!(h.top(), [5, 5, 5]);
    }

    #[test]
    fn size_zero_returns_everything() {
        let mut h: Heaviest<0> = Heaviest::new();
        assert_eq!(h.add(3), Some(3));
        assert!(h.top().is_empty());
    }
}
