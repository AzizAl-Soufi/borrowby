use serde::Deserialize;

#[derive(Deserialize)]
struct Parcel {
    code: String,
    city: String,
    grams: u32,
}

fn describe(text: &str) -> String {
    let parcel: Parcel = serde_json::from_str(text).unwrap();
    format!("{} to {}, {} g", parcel.code, parcel.city, parcel.grams)
}

fn main() {
    println!("{}", describe(r#"{"code":"CL-4821","city":"Berlin","grams":1200}"#));
    println!("{}", describe(r#"{"code":"CL-4821","city":"Berlin"}"#));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn describes_a_good_parcel() {
        let text = r#"{"code":"CL-4821","city":"Berlin","grams":1200}"#;
        assert_eq!(describe(text), "CL-4821 to Berlin, 1200 g");
    }

    #[test]
    fn names_the_missing_field() {
        let text = r#"{"code":"CL-4821","city":"Berlin"}"#;
        assert_eq!(describe(text), "bad parcel: missing field `grams` at line 1 column 34");
    }

    #[test]
    fn reports_a_weight_below_zero() {
        let answer = describe(r#"{"code":"CL-4821","city":"Berlin","grams":-5}"#);
        assert!(answer.starts_with("bad parcel: invalid value"), "{answer}");
    }

    #[test]
    fn reports_a_file_that_was_cut_off() {
        let answer = describe(r#"{"code":"CL-48"#);
        assert!(answer.starts_with("bad parcel: EOF"), "{answer}");
    }
}
