struct Invoice {
    customer: String,
    cents: u64,
}

fn repeat(old: Invoice, cents: u64) -> (Invoice, Invoice) {
    let new = Invoice { cents, ..old };
    (old, new)
}

fn main() {
    let (old, new) = repeat(Invoice { customer: String::from("Bo"), cents: 500 }, 700);
    println!("{} {} {} {}", old.customer, old.cents, new.customer, new.cents);
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn keeps_both() {
        let (old, new) = repeat(Invoice { customer: String::from("Kim"), cents: 100 }, 250);
        assert_eq!((old.customer.as_str(), old.cents), ("Kim", 100));
        assert_eq!((new.customer.as_str(), new.cents), ("Kim", 250));
    }
}
