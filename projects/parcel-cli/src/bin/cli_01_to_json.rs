struct Parcel {
    code: String,
    city: String,
    grams: u32,
}

fn to_json(parcel: &Parcel) -> serde_json::Result<String> {
    Ok(format!(
        r#"{{"code":"{}","city":"{}","grams":{}}}"#,
        parcel.code, parcel.city, parcel.grams
    ))
}

fn main() {
    let parcel = Parcel {
        code: String::from("CL-4821"),
        city: String::from(r#"Halle "Saale""#),
        grams: 1200,
    };
    match to_json(&parcel) {
        Ok(json) => println!("{json}"),
        Err(error) => println!("could not write the parcel: {error}"),
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn parcel(city: &str) -> Parcel {
        Parcel { code: String::from("CL-4821"), city: String::from(city), grams: 1200 }
    }

    #[test]
    fn writes_every_field() {
        let json = to_json(&parcel("Berlin")).unwrap();
        assert_eq!(json, r#"{"code":"CL-4821","city":"Berlin","grams":1200}"#);
    }

    #[test]
    fn escapes_quotes_in_the_city() {
        let json = to_json(&parcel(r#"Halle "Saale""#)).unwrap();
        assert_eq!(json, r#"{"code":"CL-4821","city":"Halle \"Saale\"","grams":1200}"#);
    }
}
