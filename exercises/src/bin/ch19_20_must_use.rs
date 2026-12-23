pub fn add_fee(cents: u64) -> u64 {
    cents + 99
}

pub fn surcharge(cents: u64) -> u64 {
    add_fee(cents)
}

fn main() {
    println!("{}", add_fee(250));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn both_names_give_the_total() {
        assert_eq!(add_fee(100), 199);
        #[allow(deprecated)]
        let old = surcharge(1);
        assert_eq!(old, 100);
    }

    #[test]
    #[deny(unfulfilled_lint_expectations)]
    fn dropping_the_total_warns() {
        #[expect(unused_must_use)]
        {
            add_fee(100);
        }
    }

    #[test]
    #[deny(unfulfilled_lint_expectations)]
    fn the_old_name_warns() {
        #[expect(deprecated)]
        let _ = surcharge(100);
    }
}
