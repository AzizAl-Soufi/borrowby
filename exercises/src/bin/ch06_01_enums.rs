#[allow(dead_code)]
enum Status {
    Received,
    OutForDelivery { courier: u32 },
    InLocker { locker: u32 },
}

fn describe(s: Status) -> String {
    match s {
        Status::Received => String::from("at depot"),
        _ => String::new(),
    }
}

fn main() {
    println!("{}", describe(Status::InLocker { locker: 12 }));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn received() {
        assert_eq!(describe(Status::Received), "at depot");
    }

    #[test]
    fn with_a_courier() {
        assert_eq!(describe(Status::OutForDelivery { courier: 7 }), "courier 7");
    }

    #[test]
    fn in_a_locker() {
        assert_eq!(describe(Status::InLocker { locker: 12 }), "locker 12");
    }
}
