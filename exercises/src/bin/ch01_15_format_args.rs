fn status_line(code: &str, stops: u32) -> String {
    format!("Parcel {} is {} stops away", code)
}

fn main() {
    println!("{}", status_line("CL-4821", 3));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn describes_the_parcel() {
        assert_eq!(status_line("CL-4821", 3), "Parcel CL-4821 is 3 stops away");
    }

    #[test]
    fn uses_both_values() {
        assert_eq!(status_line("LOC-17", 12), "Parcel LOC-17 is 12 stops away");
    }
}
