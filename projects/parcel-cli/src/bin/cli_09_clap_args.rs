use clap::Parser;
use std::path::PathBuf;

/// Keeps track of parcels at the depot.
#[derive(Parser)]
struct Cli {
    code: String,
    file: PathBuf,
}

fn main() {
    let cli = Cli::parse_from(["parcel", "CL-4821"]);
    println!("{} in {}", cli.code, cli.file.display());
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn uses_parcels_json_by_default() {
        let cli = Cli::try_parse_from(["parcel", "CL-4821"]).unwrap();
        assert_eq!(cli.code, "CL-4821");
        assert_eq!(cli.file, PathBuf::from("parcels.json"));
    }

    #[test]
    fn takes_another_file() {
        let cli = Cli::try_parse_from(["parcel", "--file", "north.json", "CL-4821"]).unwrap();
        assert_eq!(cli.file, PathBuf::from("north.json"));
    }

    #[test]
    fn still_needs_a_code() {
        assert!(Cli::try_parse_from(["parcel"]).is_err());
    }

    #[test]
    fn explains_itself() {
        let help = Cli::try_parse_from(["parcel", "--help"]).err().unwrap().to_string();
        assert!(help.contains("Tracking code of the parcel"), "{help}");
        assert!(help.contains("File that holds the parcels"), "{help}");
    }
}
