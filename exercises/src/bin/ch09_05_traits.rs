trait Summary {
    fn summary(&self) -> String;
}

struct Van {
    id: u32,
    full: bool,
}

struct Locker {
    number: u32,
}

impl Summary for Van {}

fn main() {
    println!("{}", Van { id: 3, full: true }.summary());
    println!("{}", Locker { number: 12 }.summary());
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn describes_vans() {
        assert_eq!(Van { id: 3, full: true }.summary(), "van 3: full");
        assert_eq!(Van { id: 4, full: false }.summary(), "van 4: loading");
    }

    #[test]
    fn describes_lockers() {
        assert_eq!(Locker { number: 12 }.summary(), "locker 12");
    }
}
