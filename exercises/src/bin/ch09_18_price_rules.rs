trait Rule {
    fn apply(&self, cents: u64) -> u64;
}

struct Fee(u64);
struct Discount(u64);
struct AtLeast(u64);

fn price(base: u64, rules: &[Box<dyn Rule>]) -> u64 {
    todo!()
}

impl Rule for Fee {
    fn apply(&self, cents: u64) -> u64 {
        todo!()
    }
}

impl Rule for Discount {
    fn apply(&self, cents: u64) -> u64 {
        todo!()
    }
}

impl Rule for AtLeast {
    fn apply(&self, cents: u64) -> u64 {
        todo!()
    }
}

fn main() {
    let rules: Vec<Box<dyn Rule>> = vec![Box::new(Fee(200)), Box::new(Discount(50)), Box::new(AtLeast(700))];
    println!("{}", price(1000, &rules));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn follows_the_example() {
        let rules: Vec<Box<dyn Rule>> = vec![Box::new(Fee(200)), Box::new(Discount(50)), Box::new(AtLeast(700))];
        assert_eq!(price(1000, &rules), 700);
    }

    #[test]
    fn the_order_matters() {
        let rules: Vec<Box<dyn Rule>> = vec![Box::new(Discount(50)), Box::new(Fee(200))];
        assert_eq!(price(1000, &rules), 700);
    }

    #[test]
    fn rounds_the_price_down() {
        assert_eq!(Discount(10).apply(999), 899);
    }

    #[test]
    fn caps_the_discount() {
        assert_eq!(Discount(150).apply(500), 0);
    }

    #[test]
    fn keeps_a_higher_price() {
        assert_eq!(AtLeast(100).apply(500), 500);
        assert_eq!(AtLeast(100).apply(5), 100);
    }

    #[test]
    fn no_rules() {
        assert_eq!(price(42, &[]), 42);
    }

    #[test]
    fn accepts_a_rule_from_elsewhere() {
        struct Double;
        impl Rule for Double {
            fn apply(&self, cents: u64) -> u64 {
                cents * 2
            }
        }
        assert_eq!(price(5, &[Box::new(Double), Box::new(Fee(1))]), 11);
    }
}
