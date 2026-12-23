fn even_bays(last: u32) -> u32 {
    let mut sum = 0;
    // use for
    sum
}

fn main() {
    println!("{}", even_bays(10));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn includes_the_last_bay() {
        assert_eq!(even_bays(10), 30);
    }

    #[test]
    fn odd_last_bay() {
        assert_eq!(even_bays(7), 12);
    }

    #[test]
    fn no_even_bays() {
        assert_eq!(even_bays(1), 0);
    }
}
