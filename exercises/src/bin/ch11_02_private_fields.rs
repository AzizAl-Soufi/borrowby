mod shop {
    pub struct Shelf {
        count: u32,
    }

    impl Shelf {
        pub fn new(count: u32) -> Self {
            Self { count }
        }

        pub fn take(&mut self, n: u32) -> bool {
            self.count -= n;
            true
        }
    }
}

use shop::Shelf;

fn main() {
    let mut s = Shelf::new(5);
    println!("{} {}", s.take(2), s.count());
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn takes_stock() {
        let mut s = Shelf::new(5);
        assert!(s.take(5));
        assert_eq!(s.count(), 0);
    }

    #[test]
    fn refuses_when_low() {
        let mut s = Shelf::new(1);
        assert!(!s.take(2));
        assert_eq!(s.count(), 1);
    }
}
