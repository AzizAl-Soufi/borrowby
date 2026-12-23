fn longest_first(km: &mut [f64]) {
    km.sort();
}

fn main() {
    let mut km = [2.5, 0.8, 4.0];
    longest_first(&mut km);
    println!("{km:?}");
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn large_to_small() {
        let mut km = [2.5, 0.8, 4.0, 2.25];
        longest_first(&mut km);
        assert_eq!(km, [4.0, 2.5, 2.25, 0.8]);
    }

    #[test]
    fn keeps_repeated_distances() {
        let mut km = [1.5, 3.0, 1.5];
        longest_first(&mut km);
        assert_eq!(km, [3.0, 1.5, 1.5]);
    }
}
