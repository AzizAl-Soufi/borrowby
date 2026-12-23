fn limiter(max: u32) -> impl FnMut() -> bool {
    move || {
        let mut used = 0;
        used += 1;
        used <= max
    }
}

fn main() {
    let mut allow = limiter(2);
    println!("{} {} {}", allow(), allow(), allow());
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn allows_only_max_calls() {
        let mut f = limiter(2);
        assert_eq!([f(), f(), f(), f()], [true, true, false, false]);
    }

    #[test]
    fn zero_allows_nothing() {
        let mut f = limiter(0);
        assert!(!f());
    }

    #[test]
    fn each_limiter_counts_alone() {
        let mut a = limiter(1);
        let mut b = limiter(1);
        assert!(a());
        assert!(b());
    }
}
