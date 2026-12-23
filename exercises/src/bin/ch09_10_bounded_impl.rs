struct Crate<T>(Vec<T>);

impl<T> Crate<T> {
    fn count(&self) -> usize {
        self.0.len()
    }
}

fn main() {
    let c = Crate(vec![200, 300]);
    println!("{} {}", c.count(), c.total());
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn counts_anything() {
        assert_eq!(Crate(vec!["a", "b", "c"]).count(), 3);
    }

    #[test]
    fn adds_numbers() {
        let small: Crate<u32> = Crate(vec![200, 300]);
        let large: Crate<u64> = Crate(vec![5_000_000_000, 1]);
        assert_eq!(small.total(), 500);
        assert_eq!(large.total(), 5_000_000_001);
    }
}
