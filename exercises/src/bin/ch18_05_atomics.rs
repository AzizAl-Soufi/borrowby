use std::sync::atomic::{AtomicU32, Ordering};

fn record(count: &mut AtomicU32, heaviest: &AtomicU32, grams: u32) {
    *count += 1;
    heaviest.store(grams, Ordering::SeqCst);
}

fn main() {
    let (mut c, h) = (AtomicU32::new(0), AtomicU32::new(0));
    record(&mut c, &h, 40);
    println!("{c:?} {h:?}");
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn counts_and_keeps_the_heaviest() {
        let (c, h) = (AtomicU32::new(0), AtomicU32::new(0));
        std::thread::scope(|s| {
            for i in 1..=4u32 {
                let (c, h) = (&c, &h);
                s.spawn(move || {
                    for j in 0..100 {
                        record(c, h, i * 100 + j);
                    }
                });
            }
        });
        record(&c, &h, 1);
        assert_eq!(c.load(Ordering::SeqCst), 401);
        assert_eq!(h.load(Ordering::SeqCst), 499);
    }
}
