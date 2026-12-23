use std::fmt::Display;
use std::ops::Deref;

struct Code(String);

impl Deref for Code {
    type Target = String;
    fn deref(&self) -> &String {
        &self.0
    }
}

fn slip<T: Display>(value: &T) -> String {
    format!("[{value}]")
}

fn print_code(code: &Code) -> String {
    slip(code)
}

fn main() {
    println!("{}", print_code(&Code("CL-4821".into())));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn prints_the_code() {
        assert_eq!(print_code(&Code("CL-1".into())), "[CL-1]");
    }
}
