fn last_weight(weights: &[u32]) -> Option<u32> {
    if weights.is_empty() {
        return None;
    }
    Some(*weights.get_unchecked(weights.len() - 1))
}

fn main() {
    println!("{:?}", last_weight(&[300, 450]));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn reads_the_last_weight() {
        assert_eq!(last_weight(&[300, 450]), Some(450));
        assert_eq!(last_weight(&[7]), Some(7));
    }

    #[test]
    fn an_empty_belt_has_none() {
        assert_eq!(last_weight(&[]), None);
    }
}
