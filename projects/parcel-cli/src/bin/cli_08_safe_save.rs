use std::fs::{self, File};
use std::io::{self, Write};
use std::path::Path;

fn save(path: &Path, json: &str) -> io::Result<()> {
    fs::write(path, json)
}

fn main() -> io::Result<()> {
    let path = std::env::temp_dir().join("parcels_safe.json");
    save(&path, r#"{"parcels":["CL-4821"]}"#)?;
    println!("{}", fs::read_to_string(&path)?);
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    fn temp(name: &str) -> std::path::PathBuf {
        std::env::temp_dir().join(format!("cli_08_{name}.json"))
    }

    #[test]
    fn replaces_the_old_text() {
        let path = temp("replace");
        fs::write(&path, "old and much longer than the new text").unwrap();
        save(&path, "new").unwrap();
        assert_eq!(fs::read_to_string(&path).unwrap(), "new");
    }

    #[test]
    fn leaves_no_temporary_file() {
        let path = temp("clean");
        save(&path, "new").unwrap();
        assert!(!path.with_added_extension("tmp").exists());
    }

    #[test]
    fn keeps_the_old_file_when_the_save_fails() {
        let path = temp("blocked");
        fs::write(&path, "old").unwrap();
        // A folder with the temporary name makes File::create fail.
        fs::create_dir_all(path.with_added_extension("tmp")).unwrap();
        assert!(save(&path, "new").is_err());
        assert_eq!(fs::read_to_string(&path).unwrap(), "old");
    }
}
