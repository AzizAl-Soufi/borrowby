fn page_path(code: String) -> String {
    format!("/track/{}", code.to_lowercase())
}

fn main() {
    println!("{}", page_path(String::from("CL-1")));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn accepts_literals_and_strings() {
        let owned = String::from("CL-4821");
        assert_eq!(page_path("LOC-17"), "/track/loc-17");
        assert_eq!(page_path(&owned), "/track/cl-4821");
        assert_eq!(page_path(&owned[3..]), "/track/4821");
        assert_eq!(owned.len(), 7);
    }
}
