fn scan(code: String) -> String {
    let mut current = code;
    current.push_str("@NORTH");
    code
}

fn main() {
    println!("{}", scan(String::from("CL-4821")));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn returns_the_scanned_code() {
        assert_eq!(scan(String::from("CL-4821")), "CL-4821@NORTH");
    }
}
