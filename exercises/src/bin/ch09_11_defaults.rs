trait Radio {
    fn name(&self) -> String;
    fn announce(&self) -> String;
}

struct Van(u32);
struct Locker(u32);

impl Radio for Van {
    fn name(&self) -> String {
        format!("van {}", self.0)
    }
}

impl Radio for Locker {
    fn name(&self) -> String {
        format!("locker {}", self.0)
    }
}

fn main() {
    println!("{}, {}", Van(2).announce(), Locker(9).announce());
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn a_van_uses_the_default() {
        assert_eq!(Van(2).announce(), "van 2 ready");
    }

    #[test]
    fn a_locker_overrides_it() {
        assert_eq!(Locker(9).announce(), "locker 9 open");
    }
}
