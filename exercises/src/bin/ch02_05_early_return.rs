fn share(fee: u32, parcels: u32) -> u32 {
    fee / parcels
}

fn main() {
    println!("{}", share(900, 3));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn splits_the_fee() {
        assert_eq!(share(900, 3), 300);
    }

    #[test]
    fn an_empty_order_pays_nothing() {
        assert_eq!(share(900, 0), 0);
    }
}
