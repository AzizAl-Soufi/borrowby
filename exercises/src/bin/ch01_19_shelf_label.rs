fn shelf_label(code: &str, shelf: u8, grams: u32) -> String {
    todo!()
}

fn main() {
    println!("{}", shelf_label("CL-4821", 7, 2500));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn prints_a_label() {
        assert_eq!(shelf_label("CL-4821", 7, 2500), "CL-4821   |S007|  2.50 kg|bill 3");
    }

    #[test]
    fn pads_a_short_code() {
        assert_eq!(shelf_label("LOC-17", 12, 1000), "LOC-17    |S012|  1.00 kg|bill 1");
    }

    #[test]
    fn rounds_the_bill_up() {
        assert_eq!(shelf_label("A", 1, 2001), "A         |S001|  2.00 kg|bill 3");
    }

    #[test]
    fn takes_the_highest_shelf() {
        assert_eq!(shelf_label("A", 255, 12340), "A         |S255| 12.34 kg|bill 13");
    }

    #[test]
    fn a_light_parcel() {
        assert_eq!(shelf_label("A", 2, 90), "A         |S002|  0.09 kg|bill 1");
    }

    #[test]
    fn an_empty_parcel_bills_nothing() {
        assert_eq!(shelf_label("A", 2, 0), "A         |S002|  0.00 kg|bill 0");
    }
}
