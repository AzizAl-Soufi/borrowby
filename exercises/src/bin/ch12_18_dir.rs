use std::io;
use std::path::{Path, PathBuf};

fn store_files(dir: &Path) -> io::Result<Vec<PathBuf>> {
    Ok(Vec::new())
}

fn main() {
    println!("{}", store_files(Path::new(".")).is_ok());
}

#[cfg(test)]
mod tests {
    use super::*;

    fn temp_dir_with(name: &str, files: &[&str]) -> PathBuf {
        let dir = std::env::temp_dir().join(format!("kv-dir-{}-{name}", std::process::id()));
        std::fs::create_dir_all(&dir).unwrap();
        for file in files {
            std::fs::write(dir.join(file), "").unwrap();
        }
        dir
    }

    #[test]
    fn finds_the_store_files_in_order() {
        let files = [
            "west.kv", "east.kv", "notes.txt", "south.kv", "kv", "oldkv",
            "north.kv", "east.kv.bak", "hub.kv", "airport.kv", "central.kv",
        ];
        let dir = temp_dir_with("mixed", &files);
        let found = store_files(&dir);
        std::fs::remove_dir_all(&dir).unwrap();
        let names = ["airport", "central", "east", "hub", "north", "south", "west"];
        let want: Vec<PathBuf> = names.iter().map(|n| dir.join(format!("{n}.kv"))).collect();
        assert_eq!(found.unwrap(), want);
    }

    #[test]
    fn may_find_nothing() {
        let dir = temp_dir_with("none", &["notes.txt"]);
        let found = store_files(&dir);
        std::fs::remove_dir_all(&dir).unwrap();
        assert!(found.unwrap().is_empty());
    }

    #[test]
    fn a_missing_directory_is_an_error() {
        let dir = temp_dir_with("gone", &[]);
        std::fs::remove_dir(&dir).unwrap();
        assert!(store_files(&dir).is_err());
    }
}
