macro_rules! total {
    ($($n:expr),*) => {
        0 + $n
    };
}

fn main() {
    println!("{}", total!(250, 99));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn sums_every_amount() {
        assert_eq!(total!(250, 99), 349);
        assert_eq!(total!(1, 2, 3, 4), 10);
        assert_eq!(total!(2 * 3, 1), 7);
        assert_eq!(total!(), 0);
    }
}
