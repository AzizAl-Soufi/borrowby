#[derive(Debug, Clone, Copy, PartialEq)]
struct Cents(u64);

fn invoice(lines: &[(Cents, u32)]) -> Cents {
    todo!()
}

fn main() {
    println!("{:?}", invoice(&[(Cents(250), 3)]));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn adds_and_multiplies() {
        assert_eq!(Cents(250) * 3 + Cents(99), Cents(849));
    }

    #[test]
    fn add_assign_grows_a_total() {
        let mut total = Cents(5);
        total += Cents(7);
        total += Cents(1);
        assert_eq!(total, Cents(13));
    }

    #[test]
    fn sums_an_iterator() {
        let prices = [Cents(1), Cents(2), Cents(3)];
        let total: Cents = prices.iter().copied().sum();
        assert_eq!(total, Cents(6));
    }

    #[test]
    fn an_empty_sum_is_zero() {
        let total: Cents = std::iter::empty::<Cents>().sum();
        assert_eq!(total, Cents(0));
    }

    #[test]
    fn totals_an_invoice() {
        assert_eq!(invoice(&[(Cents(250), 3), (Cents(99), 1)]), Cents(849));
        assert_eq!(invoice(&[]), Cents(0));
    }

    #[test]
    fn shows_whole_and_cents() {
        assert_eq!(Cents(849).to_string(), "8.49");
        assert_eq!(Cents(1205).to_string(), "12.05");
    }

    #[test]
    fn shows_small_amounts() {
        assert_eq!(Cents(7).to_string(), "0.07");
    }
}
