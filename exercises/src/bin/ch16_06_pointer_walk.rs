fn parcel_grams(belt: &[u32]) -> u32 {
    let p = belt.as_ptr();
    0
}

fn main() {
    println!("{}", parcel_grams(&[300, 5, 450, 5]));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn sums_every_other_item() {
        assert_eq!(parcel_grams(&[300, 5, 450, 5]), 750);
        assert_eq!(parcel_grams(&[1, 100, 2, 100, 4]), 7);
    }

    #[test]
    fn an_empty_belt_weighs_nothing() {
        assert_eq!(parcel_grams(&[]), 0);
    }
}
