use std::ops::Deref;

struct Reference(String);

impl Deref for Reference {
    type Target = String;
    fn deref(&self) -> &String {
        &self.0
    }
}

fn unwrap_reference(wrapper: Reference) -> String {
    *wrapper
}

fn main() {
    println!("{}", unwrap_reference(Reference("INV-204".into())));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn hands_back_the_text() {
        assert_eq!(unwrap_reference(Reference("INV-7".into())), "INV-7");
    }
}
