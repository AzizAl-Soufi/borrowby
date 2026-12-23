struct Countdown(u32);

impl Iterator for Countdown {
    type Item = u32;

    fn next(&mut self) -> Option<u32> {
        None
    }
}

fn main() {
    let v: Vec<u32> = Countdown(3).collect();
    println!("{v:?}");
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn counts_down() {
        let mut c = Countdown(2);
        assert_eq!(c.next(), Some(2));
        assert_eq!(c.next(), Some(1));
        assert_eq!(c.next(), None);
        assert_eq!(c.next(), None);
    }

    #[test]
    fn works_with_adapters() {
        assert_eq!(Countdown(4).sum::<u32>(), 10);
        assert_eq!(Countdown(0).count(), 0);
    }
}
