fn checked_total(weights: [u32; 5]) -> u32 {
    let mut total = 0;
    for i in 0..weights.len() {
        if weights[i] == 0 {
            i += 2;
            continue;
        }
        total += weights[i];
    }
    total
}

fn main() {
    println!("{}", checked_total([5, 0, 7, 2, 1]));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn skips_the_neighbour() {
        assert_eq!(checked_total([5, 0, 7, 2, 1]), 8);
    }

    #[test]
    fn a_damaged_last_parcel() {
        assert_eq!(checked_total([1, 2, 3, 4, 0]), 10);
    }

    #[test]
    fn two_damaged_in_a_row() {
        assert_eq!(checked_total([0, 0, 3, 4, 5]), 12);
    }
}
