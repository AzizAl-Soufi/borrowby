trait Carrier {
    const MAX_GRAMS: u32;
}

struct Van;
struct Bike;

impl Carrier for Van {}
impl Carrier for Bike {}

fn fits<C: Carrier>(grams: u32) -> bool {
    false
}

fn main() {
    println!("{} {}", fits::<Van>(8000), fits::<Bike>(8000));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn a_van_takes_the_default() {
        assert!(fits::<Van>(20_000));
        assert!(!fits::<Van>(20_001));
    }

    #[test]
    fn a_bike_takes_less() {
        assert!(fits::<Bike>(5_000));
        assert!(!fits::<Bike>(5_001));
    }
}
