fn runs(mut parcels: u32, per_run: u32) -> u32 {
    let mut count = 0;
    // use while
    count
}

fn main() {
    println!("{}", runs(23, 10));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn a_partial_run_counts() {
        assert_eq!(runs(23, 10), 3);
    }

    #[test]
    fn an_exact_fit() {
        assert_eq!(runs(20, 10), 2);
    }

    #[test]
    fn nothing_to_carry() {
        assert_eq!(runs(0, 10), 0);
    }
}
