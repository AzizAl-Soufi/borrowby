use std::sync::atomic::{AtomicU32, Ordering};

fn try_take(budget: &AtomicU32, n: u32) -> bool {
    budget.fetch_sub(n, Ordering::SeqCst);
    true
}

fn main() {
    let b = AtomicU32::new(5);
    println!("{} {} {}", try_take(&b, 3), try_take(&b, 3), b.load(Ordering::SeqCst));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn takes_down_to_zero() {
        let b = AtomicU32::new(3);
        assert!(try_take(&b, 3));
        assert_eq!(b.load(Ordering::SeqCst), 0);
        assert!(!try_take(&b, 1));
        assert_eq!(b.load(Ordering::SeqCst), 0);
    }

    #[test]
    fn threads_never_overdraw() {
        let b = AtomicU32::new(1000);
        let taken = AtomicU32::new(0);
        std::thread::scope(|s| {
            for _ in 0..4 {
                s.spawn(|| {
                    for _ in 0..500 {
                        if try_take(&b, 1) {
                            taken.fetch_add(1, Ordering::SeqCst);
                        }
                    }
                });
            }
        });
        assert_eq!(taken.load(Ordering::SeqCst), 1000);
        assert_eq!(b.load(Ordering::SeqCst), 0);
    }
}
