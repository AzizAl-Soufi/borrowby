fn day_pay(stops: u32) -> u32 {
    let mut extra = stops;
    extra = extra - 20;
    let bonus = extra * 3;
    100 + bonus
}

fn main() {
    println!("{}", day_pay(24));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn pays_a_bonus() {
        assert_eq!(day_pay(24), 112);
    }

    #[test]
    fn a_short_day_has_no_bonus() {
        assert_eq!(day_pay(5), 100);
    }
}
