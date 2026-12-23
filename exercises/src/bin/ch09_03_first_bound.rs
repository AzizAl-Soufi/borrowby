fn largest<T>(items: &[T]) -> Option<&T> {
    let mut best = items.first()?;
    for item in items {
        if item > best {
            best = item;
        }
    }
    Some(best)
}

fn main() {
    println!("{:?}", largest(&[2, 9, 4]));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn numbers() {
        assert_eq!(largest(&[2, 9, 4]), Some(&9));
        assert_eq!(largest(&[-2.5, -9.0]), Some(&-2.5));
    }

    #[test]
    fn text() {
        assert_eq!(largest(&["CL-2", "CL-9", "CL-1"]), Some(&"CL-9"));
    }

    #[test]
    fn empty() {
        assert_eq!(largest::<u8>(&[]), None);
    }
}
