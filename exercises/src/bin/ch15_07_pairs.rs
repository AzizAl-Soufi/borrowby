use std::collections::BTreeMap;

macro_rules! map {
    ($($key:expr => $value:expr),*) => {{
        let m = BTreeMap::new();
        $( m.add($key, $value); )*
        m
    }};
}

fn main() {
    let fees: BTreeMap<&str, u64> = map!("city" => 250, "remote" => 500);
    println!("{fees:?}");
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn builds_from_pairs() {
        let m = map!("b" => 2, "a" => 1);
        assert_eq!(m.len(), 2);
        assert_eq!(m["a"], 1);
    }

    #[test]
    fn accepts_a_trailing_comma() {
        let m = map!(1 => 'x',);
        assert_eq!(m[&1], 'x');
    }

    #[test]
    fn accepts_no_pairs() {
        let m: BTreeMap<u8, u8> = map!();
        assert!(m.is_empty());
    }
}
