use serde::{Deserialize, Serialize};
use std::{fs, io, path::Path};

#[derive(Debug, Default, PartialEq, Serialize, Deserialize)]
struct Depot {
    parcels: Vec<String>,
}

fn load(path: &Path) -> io::Result<Depot> {
    let text = fs::read_to_string(path)?;
    Ok(serde_json::from_str(&text)?)
}

fn main() {
    let path = std::env::temp_dir().join("parcels_first_run.json");
    match load(&path) {
        Ok(depot) => println!("{} parcels", depot.parcels.len()),
        Err(error) => println!("cannot load: {error}"),
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn temp(name: &str) -> std::path::PathBuf {
        std::env::temp_dir().join(format!("cli_07_{name}"))
    }

    #[test]
    fn starts_empty_without_a_file() {
        assert_eq!(load(&temp("never_written.json")).unwrap(), Depot::default());
    }

    #[test]
    fn loads_a_file_that_is_there() {
        let path = temp("good.json");
        fs::write(&path, r#"{"parcels":["CL-4821"]}"#).unwrap();
        assert_eq!(load(&path).unwrap().parcels, ["CL-4821"]);
    }

    #[test]
    fn keeps_a_damaged_file_an_error() {
        let path = temp("damaged.json");
        fs::write(&path, r#"{"parcels":["CL-48"#).unwrap();
        assert!(load(&path).is_err());
    }

    #[test]
    fn keeps_an_unreadable_path_an_error() {
        let path = temp("a_folder");
        fs::create_dir_all(&path).unwrap();
        assert!(load(&path).is_err());
    }
}
