fn ends(items: &[u32]) -> Option<(&u32, &u32)> {
    let first = items.first()?;
    Some((first, first))
}

fn main() {
    println!("{:?}", ends(&[4, 5, 6]));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn numbers() {
        assert_eq!(ends(&[4, 5, 6]), Some((&4, &6)));
        assert_eq!(ends(&[4]), Some((&4, &4)));
    }

    #[test]
    fn stops() {
        let route = [String::from("Elm St"), String::from("Pier 4")];
        assert_eq!(ends(&route), Some((&route[0], &route[1])));
    }

    #[test]
    fn empty() {
        assert_eq!(ends::<bool>(&[]), None);
    }
}
