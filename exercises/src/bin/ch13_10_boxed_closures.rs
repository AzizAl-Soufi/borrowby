fn rule(zone: &str, extra: u32) -> Box<dyn Fn(u32) -> u32> {
    Box::new(|price| price)
}

fn main() {
    println!("{}", rule("remote", 250)(400));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn remote_adds_the_extra() {
        assert_eq!(rule("remote", 250)(400), 650);
        assert_eq!(rule("remote", 1)(0), 1);
    }

    #[test]
    fn depot_is_free() {
        assert_eq!(rule("depot", 250)(400), 0);
    }

    #[test]
    fn other_zones_keep_the_price() {
        assert_eq!(rule("city", 250)(400), 400);
    }
}
