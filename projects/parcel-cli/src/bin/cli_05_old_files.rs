use serde::{Deserialize, Serialize};

#[derive(Serialize, Deserialize)]
struct Parcel {
    code: String,
    city: String,
    grams: u32,
    scans: Vec<String>,
}

fn main() {
    let old = r#"{"code":"CL-4821","city":"Berlin","grams":1200}"#;
    match serde_json::from_str::<Parcel>(old) {
        Ok(parcel) => println!("{}", serde_json::to_string(&parcel).unwrap()),
        Err(error) => println!("bad parcel: {error}"),
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    const OLD: &str = r#"{"code":"CL-4821","city":"Berlin","grams":1200}"#;

    #[test]
    fn loads_a_parcel_without_scans() {
        let parcel: Parcel = serde_json::from_str(OLD).unwrap();
        assert!(parcel.scans.is_empty());
    }

    #[test]
    fn leaves_an_empty_list_out() {
        let parcel = Parcel { code: "CL-4821".into(), city: "Berlin".into(), grams: 1200, scans: Vec::new() };
        assert_eq!(serde_json::to_string(&parcel).unwrap(), OLD);
    }

    #[test]
    fn keeps_the_scans_it_has() {
        let text = r#"{"code":"CL-4821","city":"Berlin","grams":1200,"scans":["CL-4821@NORTH"]}"#;
        let parcel: Parcel = serde_json::from_str(text).unwrap();
        assert_eq!(parcel.scans, ["CL-4821@NORTH"]);
        assert_eq!(serde_json::to_string(&parcel).unwrap(), text);
    }
}
