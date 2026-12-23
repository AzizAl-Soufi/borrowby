use std::{fs, io, path::Path};
use thiserror::Error;

#[derive(Debug, Error)]
enum AppError {
    #[error("not written yet")]
    NotFound(String),
    #[error("not written yet")]
    Duplicate(String),
    #[error("not written yet")]
    File(io::Error),
    #[error("not written yet")]
    Format(serde_json::Error),
}

fn load(path: &Path) -> Result<Vec<String>, AppError> {
    let text = fs::read_to_string(path)?;
    Ok(serde_json::from_str(&text)?)
}

fn add(codes: &mut Vec<String>, code: &str) -> Result<(), AppError> {
    if codes.iter().any(|c| c == code) {
        return Err(AppError::Duplicate(code.to_string()));
    }
    codes.push(code.to_string());
    Ok(())
}

fn remove(codes: &mut Vec<String>, code: &str) -> Result<(), AppError> {
    let Some(at) = codes.iter().position(|c| c == code) else {
        return Err(AppError::NotFound(code.to_string()));
    };
    codes.remove(at);
    Ok(())
}

fn main() {
    let mut codes = load(&std::env::temp_dir().join("cli_12_main.json")).unwrap_or_default();
    for result in [add(&mut codes, "CL-1"), add(&mut codes, "CL-1"), remove(&mut codes, "CL-9")] {
        if let Err(error) = result {
            println!("{error}");
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn temp(name: &str) -> std::path::PathBuf {
        std::env::temp_dir().join(format!("cli_12_{name}.json"))
    }

    #[test]
    fn names_the_missing_parcel() {
        let error = remove(&mut Vec::new(), "CL-9").unwrap_err();
        assert_eq!(error.to_string(), "no parcel CL-9");
    }

    #[test]
    fn names_the_duplicate() {
        let mut codes = vec![String::from("CL-1")];
        let error = add(&mut codes, "CL-1").unwrap_err();
        assert_eq!(error.to_string(), "parcel CL-1 already exists");
    }

    #[test]
    fn keeps_the_file_error() {
        let error = load(&temp("never_written")).unwrap_err();
        assert!(matches!(error, AppError::File(_)), "{error:?}");
        let cause = fs::read_to_string(temp("never_written")).unwrap_err();
        assert_eq!(error.to_string(), format!("file problem: {cause}"));
    }

    #[test]
    fn keeps_the_json_error() {
        let path = temp("damaged");
        fs::write(&path, "[").unwrap();
        let error = load(&path).unwrap_err();
        assert!(matches!(error, AppError::Format(_)), "{error:?}");
        assert!(error.to_string().starts_with("bad parcel file: EOF"), "{error}");
    }
}
