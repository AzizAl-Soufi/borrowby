use serde::{Deserialize, Serialize};
use std::{fs, io, path::Path};

#[derive(Debug, PartialEq, Serialize, Deserialize)]
struct Parcel {
    code: String,
    city: String,
    grams: u32,
}

#[derive(Debug, PartialEq, Serialize, Deserialize)]
struct Depot {
    parcels: Vec<Parcel>,
}

impl Depot {
    fn save(&self, path: &Path) -> io::Result<()> {
        Ok(())
    }

    fn load(path: &Path) -> io::Result<Depot> {
        Ok(Depot { parcels: Vec::new() })
    }
}

fn main() -> io::Result<()> {
    let path = std::env::temp_dir().join("parcels_main.json");
    let parcel = Parcel { code: "CL-4821".into(), city: "Berlin".into(), grams: 1200 };
    Depot { parcels: vec![parcel] }.save(&path)?;
    println!("{} parcel loaded", Depot::load(&path)?.parcels.len());
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    fn temp(name: &str) -> std::path::PathBuf {
        std::env::temp_dir().join(format!("cli_06_{name}.json"))
    }

    fn depot() -> Depot {
        Depot { parcels: vec![Parcel { code: "CL-4821".into(), city: "Berlin".into(), grams: 1200 }] }
    }

    #[test]
    fn loads_what_it_saved() {
        let path = temp("round_trip");
        depot().save(&path).unwrap();
        assert_eq!(Depot::load(&path).unwrap(), depot());
    }

    #[test]
    fn writes_a_file_that_people_can_read() {
        let path = temp("pretty");
        depot().save(&path).unwrap();
        let text = fs::read_to_string(&path).unwrap();
        assert!(text.starts_with("{\n  \"parcels\": ["), "{text}");
    }

    #[test]
    fn refuses_text_that_is_not_json() {
        let path = temp("damaged");
        fs::write(&path, "not json").unwrap();
        assert_eq!(Depot::load(&path).unwrap_err().kind(), io::ErrorKind::InvalidData);
    }

    #[test]
    fn reports_a_file_that_is_not_there() {
        let path = temp("never_written");
        assert_eq!(Depot::load(&path).unwrap_err().kind(), io::ErrorKind::NotFound);
    }
}
