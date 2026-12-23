fn settle(invoice: u32) -> String {
    let mut reference: String = "INV-";
    reference.push_str(&invoice.to_string());
    reference.push_str("/PAID");
    reference
}

fn main() {
    println!("{}", settle(204));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn builds_the_reference() {
        assert_eq!(settle(204), "INV-204/PAID");
        assert_eq!(settle(7), "INV-7/PAID");
    }
}
