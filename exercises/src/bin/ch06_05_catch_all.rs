fn delay(days: u32) -> String {
    String::new()
}

fn main() {
    println!("{}", delay(9));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn on_time() {
        assert_eq!(delay(0), "on time");
    }

    #[test]
    fn short_delays() {
        assert_eq!(delay(1), "short");
        assert_eq!(delay(3), "short");
    }

    #[test]
    fn weekend() {
        assert_eq!(delay(6), "weekend");
        assert_eq!(delay(7), "weekend");
    }

    #[test]
    fn others_name_the_number() {
        assert_eq!(delay(4), "late: 4 days");
        assert_eq!(delay(9), "late: 9 days");
    }
}
