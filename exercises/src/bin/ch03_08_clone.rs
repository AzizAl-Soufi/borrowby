fn search_key(typed: String) -> (String, String) {
    let mut key = typed;
    key.make_ascii_uppercase();
    (typed, key)
}

fn main() {
    let (typed, key) = search_key(String::from("cl-4821"));
    println!("{typed} {key}");
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn keeps_what_was_typed() {
        let (typed, key) = search_key(String::from("cl-48a"));
        assert_eq!(typed, "cl-48a");
        assert_eq!(key, "CL-48A");
    }
}
