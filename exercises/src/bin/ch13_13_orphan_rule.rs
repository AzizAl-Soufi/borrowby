use std::fmt;

impl fmt::Display for Vec<String> {
    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
        write!(f, "{}", self.join(" "))
    }
}

fn main() {
    println!("{}", vec![String::from("fragile"), String::from("cold")]);
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn shows_each_tag_with_a_hash() {
        let t = Tags(vec!["fragile".to_string(), "cold".to_string()]);
        assert_eq!(t.to_string(), "#fragile #cold");
    }

    #[test]
    fn an_empty_list_shows_nothing() {
        assert_eq!(Tags(Vec::new()).to_string(), "");
    }
}
