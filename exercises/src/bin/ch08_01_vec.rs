fn unload(van: &mut Vec<String>) -> Vec<String> {
    let mut out = Vec::new();
    // take from the end, twice at most
    out
}

fn main() {
    let mut van = vec![String::from("CL-1"), String::from("CL-2"), String::from("CL-3")];
    println!("{:?} {:?}", unload(&mut van), van);
}

#[cfg(test)]
mod tests {
    use super::*;

    fn load(codes: &[&str]) -> Vec<String> {
        let mut van = Vec::new();
        for c in codes {
            van.push(c.to_string());
        }
        van
    }

    #[test]
    fn takes_two_from_the_end() {
        let mut van = load(&["a", "b", "c"]);
        assert_eq!(unload(&mut van), load(&["c", "b"]));
        assert_eq!(van, load(&["a"]));
    }

    #[test]
    fn takes_what_there_is() {
        let mut van = load(&["a"]);
        assert_eq!(unload(&mut van), load(&["a"]));
        assert!(van.is_empty());
    }

    #[test]
    fn empty_van() {
        assert!(unload(&mut Vec::new()).is_empty());
    }
}
