struct Invoice {
    customer: String,
    cents: u64,
}

impl Invoice {
    fn new(customer: &str, cents: u64) -> Option<Self> {
        Some(Self { customer: customer.to_string(), cents })
    }
}

fn main() {
    if let Some(i) = Invoice::new("Bo", 500) {
        println!("{} {}", i.customer, i.cents);
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn accepts_a_normal_invoice() {
        let i = Invoice::new("Bo", 500).unwrap();
        assert_eq!((i.customer.as_str(), i.cents), ("Bo", 500));
    }

    #[test]
    fn accepts_the_limit() {
        assert!(Invoice::new("Bo", Invoice::LIMIT).is_some());
        assert_eq!(Invoice::LIMIT, 1_000_000);
    }

    #[test]
    fn rejects_bad_amounts() {
        assert!(Invoice::new("Bo", 0).is_none());
        assert!(Invoice::new("Bo", 1_000_001).is_none());
    }

    #[test]
    fn rejects_a_missing_name() {
        assert!(Invoice::new("", 5).is_none());
    }
}
