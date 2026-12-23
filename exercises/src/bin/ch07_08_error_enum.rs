#[derive(Debug, PartialEq)]
enum LockerError {
    NoSuchLocker,
    InUse(u32),
}

fn open(number: u32) -> Result<(), LockerError> {
    Ok(())
}

fn main() {
    match open(7) {
        Ok(()) => println!("open"),
        Err(LockerError::InUse(courier)) => println!("held by {courier}"),
        Err(LockerError::NoSuchLocker) => println!("check the number"),
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn opens_a_free_locker() {
        assert_eq!(open(3), Ok(()));
        assert_eq!(open(24), Ok(()));
    }

    #[test]
    fn says_who_holds_it() {
        assert_eq!(open(7), Err(LockerError::InUse(31)));
    }

    #[test]
    fn rejects_unknown_numbers() {
        assert_eq!(open(25), Err(LockerError::NoSuchLocker));
    }
}
