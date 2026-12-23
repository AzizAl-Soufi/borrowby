struct Locker {
    number: u32,
    parcel: Option<String>,
}

impl Locker {
    // write empty and filled here
}

fn main() {
    let a = Locker::empty(1);
    let b = Locker::filled(2, "CL-1");
    println!("{} {:?} {} {:?}", a.number, a.parcel, b.number, b.parcel);
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn builds_an_empty_locker() {
        let a = Locker::empty(3);
        assert_eq!(a.number, 3);
        assert_eq!(a.parcel, None);
    }

    #[test]
    fn builds_a_filled_locker() {
        let b = Locker::filled(4, "CL-9");
        assert_eq!(b.number, 4);
        assert_eq!(b.parcel, Some(String::from("CL-9")));
    }
}
