#[derive(Debug, PartialEq)]
enum Stage {
    Received,
    Sorted,
    Delivered,
}

fn main() {
    let stage: Result<Stage, u32> = 2u32.try_into();
    println!("{stage:?}");
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn reads_the_known_numbers() {
        assert_eq!(Stage::try_from(1), Ok(Stage::Received));
        assert_eq!(Stage::try_from(2), Ok(Stage::Sorted));
        assert_eq!(Stage::try_from(3), Ok(Stage::Delivered));
    }

    #[test]
    fn returns_the_bad_number() {
        assert_eq!(Stage::try_from(0), Err(0));
        assert_eq!(Stage::try_from(4), Err(4));
    }
}
