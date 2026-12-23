struct Parcel {
    code: String,
    grams: u32,
}

impl Parcel {
    // write is_heavy and tag here
}

fn main() {
    let p = Parcel { code: String::from("CL-1"), grams: 12000 };
    println!("{} {}", p.is_heavy(), p.tag());
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn heavy_parcels_are_marked() {
        let p = Parcel { code: String::from("CL-1"), grams: 10001 };
        assert!(p.is_heavy());
        assert_eq!(p.tag(), "CL-1 HEAVY");
    }

    #[test]
    fn the_limit_is_not_heavy() {
        let p = Parcel { code: String::from("CL-2"), grams: 10000 };
        assert!(!p.is_heavy());
        assert_eq!(p.tag(), "CL-2");
    }
}
