use std::thread;

fn parallel_sum(cents: &[u64], parts: usize) -> u64 {
    0
}

fn main() {
    let cents: Vec<u64> = (1..=10).collect();
    println!("{}", parallel_sum(&cents, 3));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn uneven_split() {
        let v: Vec<u64> = (1..=10).collect();
        assert_eq!(parallel_sum(&v, 3), 55);
    }

    #[test]
    fn more_parts_than_items() {
        assert_eq!(parallel_sum(&[4, 5], 8), 9);
    }

    #[test]
    fn empty_input() {
        assert_eq!(parallel_sum(&[], 4), 0);
    }

    #[test]
    fn one_part() {
        assert_eq!(parallel_sum(&[1, 1, 1], 1), 3);
    }
}
