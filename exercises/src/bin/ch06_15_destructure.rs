struct Parcel {
    zone: u8,
    grams: u32,
    fragile: bool,
}

fn sort(p: Parcel) -> String {
    match p {
        _ => String::from("standard"),
    }
}

fn main() {
    println!("{}", sort(Parcel { zone: 1, grams: 300, fragile: false }));
}

#[cfg(test)]
mod tests {
    use super::*;

    fn run(zone: u8, grams: u32, fragile: bool) -> String {
        sort(Parcel { zone, grams, fragile })
    }

    #[test]
    fn fragile_comes_first() {
        assert_eq!(run(1, 25000, true), "fragile 25000g");
    }

    #[test]
    fn heavy_parcels() {
        assert_eq!(run(1, 20000, false), "heavy 20000g");
    }

    #[test]
    fn local_zones() {
        assert_eq!(run(2, 19999, false), "local");
        assert_eq!(run(1, 5, false), "local");
    }

    #[test]
    fn everything_else() {
        assert_eq!(run(3, 5, false), "standard");
    }
}
