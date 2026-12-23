fn can_take(in_bag: u32, on_shift: bool, urgent: bool) -> bool {
    false
}

fn heavy_average(total: u32, count: u32) -> bool {
    total / count > 1000 && count != 0
}

fn main() {
    println!("{} {}", can_take(3, true, false), heavy_average(9000, 3));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn on_shift_with_room() {
        assert!(can_take(3, true, false));
    }

    #[test]
    fn urgent_off_shift() {
        assert!(can_take(3, false, true));
        assert!(!can_take(3, false, false));
    }

    #[test]
    fn a_full_bag_takes_nothing() {
        assert!(!can_take(10, true, true));
        assert!(!can_take(10, false, true));
    }

    #[test]
    fn no_parcels_is_not_heavy() {
        assert!(!heavy_average(0, 0));
        assert!(heavy_average(9000, 3));
    }
}
