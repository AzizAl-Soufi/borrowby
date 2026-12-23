struct TrackingCode(String);

fn is_local(code: &TrackingCode) -> bool {
    code.starts_with("LOC-")
}

fn main() {
    println!("{}", is_local(&TrackingCode("LOC-17".into())));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn text_methods_work() {
        let code = TrackingCode("CL-4821".into());
        assert!(!is_local(&code));
        assert!(is_local(&TrackingCode("LOC-17".into())));
        assert_eq!(code.len(), 7);
    }
}
