use std::thread;

fn report(weights: &[u32]) -> (u32, u32) {
    let list = weights.to_vec();
    let worker = thread::spawn(|| list.iter().sum::<u32>());
    let first = list.first().copied().unwrap_or(0);
    (first, worker.join().unwrap())
}

fn main() {
    println!("{:?}", report(&[3, 4]));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn gives_the_first_and_the_total() {
        assert_eq!(report(&[5, 1, 2]), (5, 8));
        assert_eq!(report(&[]), (0, 0));
    }
}
