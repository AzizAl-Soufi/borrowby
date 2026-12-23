struct Line {
    name: String,
    cents: u32,
    qty: u32,
}

struct Bill {
    lines: Vec<Line>,
}

impl Bill {
    fn new() -> Self {
        Self { lines: Vec::new() }
    }

    fn add(&mut self, name: &str, cents: u32, qty: u32) {}

    fn total(&self) -> u32 {
        0
    }
}

fn main() {
    let mut bill = Bill::new();
    bill.add("pickup", 250, 2);
    println!("{}", bill.total());
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn new_bill_is_empty() {
        assert_eq!(Bill::new().total(), 0);
    }

    #[test]
    fn multiplies_by_quantity() {
        let mut b = Bill::new();
        b.add("pickup", 250, 2);
        b.add("insurance", 900, 1);
        assert_eq!(b.total(), 1400);
    }

    #[test]
    fn bills_can_be_cloned_and_compared() {
        let mut a = Bill::new();
        a.add("pickup", 1, 1);
        let b = a.clone();
        assert_eq!(a, b);
        assert_ne!(a, Bill::new());
    }
}
