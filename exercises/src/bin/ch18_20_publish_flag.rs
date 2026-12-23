use std::sync::atomic::{AtomicBool, AtomicU32, Ordering};

#[derive(Default)]
struct Slot {
    locker: AtomicU32,
    grams: AtomicU32,
    ready: AtomicBool,
}

impl Slot {
    fn publish(&self, locker: u32, grams: u32) {
        self.locker.store(locker, Ordering::Relaxed);
        self.grams.store(grams, Ordering::Relaxed);
    }

    fn read(&self) -> Option<(u32, u32)> {
        Some((self.locker.load(Ordering::Relaxed), self.grams.load(Ordering::Relaxed)))
    }
}

fn main() {
    let slot = Slot::default();
    println!("{:?}", slot.read());
    slot.publish(7, 900);
    println!("{:?}", slot.read());
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn nothing_before_publish() {
        assert_eq!(Slot::default().read(), None);
    }

    #[test]
    fn right_values_after_publish() {
        let slot = Slot::default();
        slot.publish(12, 450);
        assert_eq!(slot.read(), Some((12, 450)));
    }

    #[test]
    fn zeros_are_values_too() {
        let slot = Slot::default();
        slot.publish(0, 0);
        assert_eq!(slot.read(), Some((0, 0)));
    }

    #[test]
    fn another_thread_never_sees_half_a_parcel() {
        let slot = Slot::default();
        std::thread::scope(|s| {
            s.spawn(|| slot.publish(7, 900));
            for _ in 0..1000 {
                if let Some(parcel) = slot.read() {
                    assert_eq!(parcel, (7, 900));
                }
            }
        });
        assert_eq!(slot.read(), Some((7, 900)));
    }
}
