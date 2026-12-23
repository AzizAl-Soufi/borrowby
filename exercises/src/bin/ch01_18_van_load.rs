fn van_report(crates: &str, per_crate: &str, capacity: u32) -> String {
    todo!()
}

fn main() {
    println!("{}", van_report(" 4 ", "25", 120));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn reports_a_load_that_fits() {
        assert_eq!(van_report("4", "25", 120), "load   100 | free    20");
    }

    #[test]
    fn accepts_spaces() {
        assert_eq!(van_report(" 4 ", " 25 ", 120), "load   100 | free    20");
    }

    #[test]
    fn an_overfull_van_has_no_room() {
        assert_eq!(van_report("10", "60", 500), "load   600 | free     0");
    }

    #[test]
    fn an_exact_fit() {
        assert_eq!(van_report("5", "10", 50), "load    50 | free     0");
    }

    #[test]
    fn large_inputs_do_not_overflow() {
        assert_eq!(van_report("1000", "1000", 2000000), "load 1000000 | free 1000000");
    }

    #[test]
    fn an_empty_van() {
        assert_eq!(van_report("0", "30", 90), "load     0 | free    90");
    }
}
