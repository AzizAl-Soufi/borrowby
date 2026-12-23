fn shelf_row(grams: u32) -> u32 {
    if grams >= 5000 {
        2
    } else if grams >= 20000 {
        3
    } else {
        1
    }
}

fn main() {
    println!("{}", shelf_row(25000));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn heavy_goes_to_row_three() {
        assert_eq!(shelf_row(25000), 3);
        assert_eq!(shelf_row(20000), 3);
    }

    #[test]
    fn medium_goes_to_row_two() {
        assert_eq!(shelf_row(19999), 2);
        assert_eq!(shelf_row(5000), 2);
    }

    #[test]
    fn light_goes_to_row_one() {
        assert_eq!(shelf_row(4999), 1);
    }
}
