use std::thread;

fn count(left: &[u32], right: &[u32]) -> usize {
    let mut total = 0;
    thread::scope(|s| {
        s.spawn(|| total += left.len());
        s.spawn(|| total += right.len());
    });
    total
}

fn main() {
    println!("{}", count(&[1, 2], &[3]));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn adds_both_sacks() {
        assert_eq!(count(&[1, 2], &[3, 4, 5]), 5);
        assert_eq!(count(&[], &[9]), 1);
    }
}
