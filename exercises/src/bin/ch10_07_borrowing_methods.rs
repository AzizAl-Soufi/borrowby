struct Label<'a> {
    line: &'a str,
}

impl<'a> Label<'a> {
    fn city(&self) -> &str {
        self.line.split('|').nth(1).unwrap_or("")
    }
}

fn city_of(line: &str) -> &str {
    let label = Label { line };
    let city = label.city();
    drop(label);
    city
}

fn main() {
    println!("{}", city_of("Ada|Oslo"));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn reads_the_city() {
        assert_eq!(city_of("Ada|Oslo"), "Oslo");
    }

    #[test]
    fn a_label_without_a_city() {
        assert_eq!(city_of("Ada"), "");
    }

    #[test]
    fn outlives_the_label() {
        let line = String::from("Bo|Moss");
        let city = { Label { line: &line }.city() };
        assert_eq!(city, "Moss");
    }
}
