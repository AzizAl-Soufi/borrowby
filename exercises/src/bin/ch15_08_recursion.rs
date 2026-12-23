macro_rules! heaviest {
    ($only:expr) => {
        $only
    };
}

fn main() {
    println!("{}", heaviest!(250u32, 900, 40));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn finds_the_largest_anywhere() {
        assert_eq!(heaviest!(5u32), 5);
        assert_eq!(heaviest!(9u32, 2, 3), 9);
        assert_eq!(heaviest!(1u32, 8, 3), 8);
        assert_eq!(heaviest!(1u32, 2, 7), 7);
    }
}
