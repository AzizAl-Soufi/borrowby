fn summary(entry: (&str, u32, bool)) -> (u32, bool) {
    (0, false)
}

fn main() {
    println!("{:?}", summary(("CL-4821", 2, true)));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn a_near_parcel() {
        assert_eq!(summary(("CL-1", 2, true)), (2, true));
    }

    #[test]
    fn a_far_parcel() {
        assert_eq!(summary(("CL-2", 3, false)), (3, false));
    }
}
