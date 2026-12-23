fn warning(days_late: i32) -> u32 {
    let mut flags = 0;
    if days_late {
        flags += 1;
    }
    flags
}

fn main() {
    println!("{}", warning(2));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn flags_a_late_parcel() {
        assert_eq!(warning(2), 1);
    }

    #[test]
    fn on_time_is_fine() {
        assert_eq!(warning(0), 0);
    }

    #[test]
    fn early_is_fine_too() {
        assert_eq!(warning(-3), 0);
    }
}
