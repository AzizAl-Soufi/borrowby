fn started_kilos(grams: u32) -> u32 {
    grams / 1000 + 1
}

fn sack_fee(parcels: [u32; 3]) -> u32 {
    let mut total = 0;
    for grams in parcels {
        total += 200 + started_kilos(grams) * 50;
    }
    total
}

fn main() {
    println!("{}", sack_fee([400, 2000, 2500]));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn counts_a_started_kilogram() {
        assert_eq!(sack_fee([1, 1001, 2500]), 900);
    }

    #[test]
    fn a_full_kilogram_starts_no_new_one() {
        assert_eq!(sack_fee([1000, 2000, 3000]), 900);
    }
}
