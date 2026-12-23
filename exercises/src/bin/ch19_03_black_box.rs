use std::hint::black_box;

fn measure(stops: Vec<u32>) -> (u32, usize) {
    let total = black_box(stops).iter().sum();
    (black_box(total), stops.len())
}

fn main() {
    println!("{:?}", measure(vec![4, 6]));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn gives_total_and_count() {
        assert_eq!(measure(vec![1, 2, 3]), (6, 3));
        assert_eq!(measure(vec![]), (0, 0));
    }
}
