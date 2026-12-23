use std::ops::Add;

#[derive(Debug, Clone, Copy, PartialEq)]
struct Cents(u64);

impl Add for Cents {
    type Output = Cents;
    fn add(self, other: Cents) -> Cents {
        Cents(self.0 + other.0)
    }
}

fn with_surcharge(price: Cents) -> Cents {
    price + 99
}

fn main() {
    println!("{:?}", with_surcharge(Cents(250)));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn adds_the_surcharge() {
        assert_eq!(with_surcharge(Cents(250)), Cents(349));
        assert_eq!(with_surcharge(Cents(0)), Cents(99));
    }
}
