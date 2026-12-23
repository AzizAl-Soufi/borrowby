use std::collections::BTreeMap;

struct Manifest<'a> {
    rest: &'a str,
}

impl<'a> Iterator for Manifest<'a> {
    type Item = (&'a str, &'a str);

    fn next(&mut self) -> Option<Self::Item> {
        todo!()
    }
}

fn busiest(text: &str) -> Option<&str> {
    todo!()
}

fn main() {
    println!("{:?}", busiest("CL-1;Oslo"));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn yields_each_parcel() {
        let got: Vec<_> = Manifest { rest: "CL-1;Oslo\nCL-2;Moss\n" }.collect();
        assert_eq!(got, vec![("CL-1", "Oslo"), ("CL-2", "Moss")]);
    }

    #[test]
    fn skips_broken_lines() {
        let got: Vec<_> = Manifest { rest: "bad\n;Oslo\nCL-1;\n\nCL-2;Moss" }.collect();
        assert_eq!(got, vec![("CL-2", "Moss")]);
    }

    #[test]
    fn items_point_into_the_text() {
        let text = String::from("CL-1;Oslo");
        let (code, _) = Manifest { rest: &text }.next().unwrap();
        assert_eq!(code.as_ptr(), text.as_ptr());
    }

    #[test]
    fn counts_the_cities() {
        assert_eq!(busiest("a;Oslo\nb;Moss\nc;Oslo"), Some("Oslo"));
    }

    #[test]
    fn a_tie_takes_the_first_name() {
        assert_eq!(busiest("a;Oslo\nb;Moss"), Some("Moss"));
    }

    #[test]
    fn nothing_to_count() {
        assert_eq!(busiest("bad"), None);
        assert!(Manifest { rest: "" }.next().is_none());
    }
}
