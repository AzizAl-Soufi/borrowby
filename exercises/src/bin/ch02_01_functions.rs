// write fn price here

fn main() {
    println!("{}", price(300, 50, 4));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn adds_base_and_weight() {
        assert_eq!(price(300, 50, 4), 500);
    }

    #[test]
    fn weightless_costs_the_base() {
        assert_eq!(price(120, 50, 0), 120);
    }
}
