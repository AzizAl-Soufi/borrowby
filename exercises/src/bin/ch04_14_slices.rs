fn heaviest(grams: &[u32]) -> u32 {
    0
}

fn main() {
    let round = [300, 900, 200];
    println!("{} {}", heaviest(&round), heaviest(&round[2..]));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn finds_the_heaviest() {
        assert_eq!(heaviest(&[300, 900, 200]), 900);
        assert_eq!(heaviest(&[1, 2, 7]), 7);
    }

    #[test]
    fn works_on_part_of_a_vec() {
        let round = vec![900, 5, 6];
        assert_eq!(heaviest(&round[1..]), 6);
    }

    #[test]
    fn an_empty_slice() {
        assert_eq!(heaviest(&[]), 0);
    }
}
