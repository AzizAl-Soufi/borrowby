fn free_slots(slots: u32, parcels: u32) -> u32 {
    slots - parcels
}

fn next_screen(number: u8) -> u8 {
    number + 1
}

fn main() {
    println!("{} {}", free_slots(12, 5), next_screen(7));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn counts_free_slots() {
        assert_eq!(free_slots(12, 5), 7);
    }

    #[test]
    fn never_goes_below_zero() {
        assert_eq!(free_slots(12, 15), 0);
    }

    #[test]
    fn counts_up() {
        assert_eq!(next_screen(7), 8);
    }

    #[test]
    fn starts_again_after_the_maximum() {
        assert_eq!(next_screen(255), 0);
    }
}
