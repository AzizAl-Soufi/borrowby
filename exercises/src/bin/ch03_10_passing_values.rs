fn print_label(label: String) -> usize {
    println!("printing {label}");
    label.len()
}

fn print_twice(label: String) -> usize {
    let first = print_label(label);
    let second = print_label(label);
    first + second
}

fn main() {
    println!("{}", print_twice(String::from("CL-4821")));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn prints_both_copies() {
        assert_eq!(print_twice(String::from("CL-4821")), 14);
        assert_eq!(print_twice(String::from("ab")), 4);
    }
}
