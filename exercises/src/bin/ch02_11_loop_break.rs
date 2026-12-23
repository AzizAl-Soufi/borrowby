fn next_locker(after: u32) -> u32 {
    let mut number = after;
    // use loop and break
    number
}

fn main() {
    println!("{}", next_locker(20));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn finds_the_next_one() {
        assert_eq!(next_locker(20), 21);
        assert_eq!(next_locker(0), 7);
    }

    #[test]
    fn skips_the_number_itself() {
        assert_eq!(next_locker(21), 28);
    }
}
