fn pack(weights: &mut [u32]) -> u32 {
    let mut total = 0;
    for grams in weights {
        total += *grams + 150;
    }
    total
}

fn main() {
    let mut weights = vec![500, 1000];
    let total = pack(&mut weights);
    println!("{weights:?} {total}");
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn changes_each_weight() {
        let mut w = vec![500, 1000];
        assert_eq!(pack(&mut w), 1800);
        assert_eq!(w, vec![650, 1150]);
    }

    #[test]
    fn works_on_an_array() {
        let mut w = [0, 0, 1];
        assert_eq!(pack(&mut w), 451);
        assert_eq!(w, [150, 150, 151]);
    }

    #[test]
    fn nothing_to_pack() {
        assert_eq!(pack(&mut []), 0);
    }
}
