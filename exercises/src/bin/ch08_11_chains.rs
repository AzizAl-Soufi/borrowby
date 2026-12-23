fn bike_load(grams: &[u32]) -> Vec<u32> {
    grams.iter().take(3).map(|g| g / 1000).collect()
}

fn main() {
    println!("{:?}", bike_load(&[9000, 1200, 500, 7000, 5000, 100]));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn skips_heavy_parcels_before_counting() {
        assert_eq!(bike_load(&[9000, 1200, 500, 7000, 5000, 100]), vec![2, 1, 5]);
    }

    #[test]
    fn rounds_up() {
        assert_eq!(bike_load(&[1, 1000, 1001]), vec![1, 1, 2]);
    }

    #[test]
    fn may_find_fewer_than_three() {
        assert_eq!(bike_load(&[5001, 2000]), vec![2]);
    }
}
