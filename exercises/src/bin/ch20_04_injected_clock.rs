use std::cell::Cell;

trait Clock {
    fn now(&self) -> u64;
}

struct ManualClock(Cell<u64>);

impl Clock for &ManualClock {
    fn now(&self) -> u64 {
        self.0.get()
    }
}

fn waited(clock: impl Clock, since: u64) -> u64 {
    0
}

fn main() {
    let clock = ManualClock(Cell::new(50));
    println!("{}", waited(&clock, 20));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn follows_the_clock() {
        let c = ManualClock(Cell::new(100));
        assert_eq!(waited(&c, 40), 60);
        c.0.set(3700);
        assert_eq!(waited(&c, 40), 3660);
    }

    #[test]
    fn a_future_start_is_zero() {
        let c = ManualClock(Cell::new(10));
        assert_eq!(waited(&c, 11), 0);
    }
}
