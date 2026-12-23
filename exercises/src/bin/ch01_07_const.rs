const BAG_GRAMS: u32 = 800;

fn bag_weight(parcels: [u32; 3]) -> u32 {
    let total = BAG_GRAMS;
    // add each parcel here
    total
}

fn main() {
    println!("{}", bag_weight([100, 250, 50]));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn adds_every_parcel() {
        assert_eq!(bag_weight([100, 250, 50]), 1200);
    }

    #[test]
    fn an_empty_bag_still_weighs_something() {
        assert_eq!(bag_weight([0, 0, 0]), 800);
    }
}
