fn boxes() -> u32 {
    12
}

fn main() {
    println!("{} boxes to load", boxes());
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn counts_todays_boxes() {
        assert_eq!(boxes(), 40);
    }
}
