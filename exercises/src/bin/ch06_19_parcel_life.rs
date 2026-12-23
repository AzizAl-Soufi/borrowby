#[derive(Debug, PartialEq)]
enum Status {
    Received,
    Sorted,
    OutForDelivery { courier: u32 },
    InLocker { locker: u32 },
    Delivered,
}

fn apply(status: Status, scan: &str) -> Status {
    todo!()
}

fn main() {
    println!("{:?}", apply(Status::Received, "sort"));
}

#[cfg(test)]
mod tests {
    use super::*;

    use Status::*;

    #[test]
    fn sorts() {
        assert_eq!(apply(Received, "sort"), Sorted);
    }

    #[test]
    fn goes_out() {
        assert_eq!(apply(Sorted, "out:7"), OutForDelivery { courier: 7 });
        assert_eq!(apply(InLocker { locker: 1 }, "out:2"), OutForDelivery { courier: 2 });
    }

    #[test]
    fn drops_into_a_locker() {
        assert_eq!(apply(OutForDelivery { courier: 7 }, "drop:12"), InLocker { locker: 12 });
    }

    #[test]
    fn delivers() {
        assert_eq!(apply(OutForDelivery { courier: 7 }, "done"), Delivered);
        assert_eq!(apply(InLocker { locker: 3 }, "done"), Delivered);
    }

    #[test]
    fn ignores_rules_that_do_not_apply() {
        assert_eq!(apply(Received, "out:7"), Received);
        assert_eq!(apply(Sorted, "done"), Sorted);
        assert_eq!(apply(Delivered, "sort"), Delivered);
    }

    #[test]
    fn ignores_bad_numbers() {
        assert_eq!(apply(Sorted, "out:x"), Sorted);
        assert_eq!(apply(OutForDelivery { courier: 4 }, "drop:"), OutForDelivery { courier: 4 });
    }

    #[test]
    fn ignores_unknown_scans() {
        assert_eq!(apply(Sorted, "lost"), Sorted);
    }
}
