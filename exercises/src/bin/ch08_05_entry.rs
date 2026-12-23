use std::collections::BTreeMap;

fn group(scans: &[(&str, &str)]) -> BTreeMap<String, Vec<String>> {
    let mut hubs = BTreeMap::new();
    for &(hub, code) in scans {
        hubs.insert(hub.to_string(), vec![code.to_string()]);
    }
    hubs
}

fn main() {
    println!("{:?}", group(&[("NORTH", "CL-1"), ("EAST", "CL-2"), ("NORTH", "CL-3")]));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn keeps_every_code_of_a_hub() {
        let g = group(&[("N", "a"), ("E", "b"), ("N", "c")]);
        assert_eq!(g["N"], vec!["a", "c"]);
        assert_eq!(g["E"], vec!["b"]);
        assert_eq!(g.len(), 2);
    }

    #[test]
    fn no_scans() {
        assert!(group(&[]).is_empty());
    }
}
