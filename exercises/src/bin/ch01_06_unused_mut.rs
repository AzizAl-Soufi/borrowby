fn bill(items: u32, price: u32) -> u32 {
    let total = items * price;
    let mut shipping = 5;
    total += shipping;
    total
}

fn main() {
    println!("{}", bill(3, 10));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn adds_shipping() {
        assert_eq!(bill(3, 10), 35);
    }

    #[test]
    fn zero_items_still_ships() {
        assert_eq!(bill(0, 10), 5);
    }
}
