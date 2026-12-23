use std::sync::mpsc;
use std::thread;

fn reports(counts: Vec<u32>) -> Vec<String> {
    let (tx, rx) = mpsc::channel::<(usize, u32)>();
    // one thread per van
    drop(tx);
    rx.iter().map(|(i, n)| format!("van {i}: {n}")).collect()
}

fn main() {
    println!("{:?}", reports(vec![5, 9]));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn keeps_van_order() {
        let lines = reports((1..=60).collect());
        let expected: Vec<String> = (1..=60).map(|n| format!("van {n}: {n}")).collect();
        assert_eq!(lines, expected);
    }

    #[test]
    fn no_vans() {
        assert!(reports(Vec::new()).is_empty());
    }
}
