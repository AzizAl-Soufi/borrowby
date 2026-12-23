#[derive(Debug, Clone, Copy, PartialEq)]
struct Cents(u64);

// implement Add here

fn main() {
    println!("{:?}", Cents(250) + Cents(99));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn adds_two_prices() {
        assert_eq!(Cents(250) + Cents(99), Cents(349));
    }

    #[test]
    fn originals_stay_usable() {
        let a = Cents(5);
        let b = a + a;
        assert_eq!(a + b, Cents(15));
    }
}
