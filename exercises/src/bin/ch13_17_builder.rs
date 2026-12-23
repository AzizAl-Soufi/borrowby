struct Label {
    code: String,
    city: String,
    copies: u32,
}

impl Label {
    fn new(code: &str) -> Self {
        Label { code: code.to_string(), city: String::from("LOCAL"), copies: 1 }
    }

    fn city(self, city: &str) -> Self {
        self
    }

    fn copies(self, copies: u32) -> Self {
        self
    }

    fn build(self) -> String {
        self.code
    }
}

fn main() {
    println!("{}", Label::new("CL-4821").city("Oslo").copies(2).build());
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn uses_the_defaults() {
        assert_eq!(Label::new("CL-1").build(), "CL-1 LOCAL x1");
    }

    #[test]
    fn applies_both_settings_in_any_order() {
        assert_eq!(Label::new("CL-1").city("Oslo").copies(2).build(), "CL-1 Oslo x2");
        assert_eq!(Label::new("CL-1").copies(3).city("Bergen").build(), "CL-1 Bergen x3");
    }
}
