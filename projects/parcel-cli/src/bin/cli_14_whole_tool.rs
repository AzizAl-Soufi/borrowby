use clap::{Parser, Subcommand};
use serde::{Deserialize, Serialize};
use std::io::{self, Write};
use std::{ffi::OsString, fs, path::PathBuf, process::ExitCode};

#[derive(Debug, thiserror::Error)]
enum AppError {
    #[error("no parcel {0}")]
    NotFound(String),
    #[error("file problem: {0}")]
    File(#[from] io::Error),
    #[error("bad parcel file: {0}")]
    Format(#[from] serde_json::Error),
    #[error(transparent)]
    Usage(#[from] clap::Error),
}

#[derive(Serialize, Deserialize)]
struct Parcel {
    code: String,
    city: String,
    scans: Vec<String>,
}

#[derive(Parser)]
struct Cli {
    #[arg(long, default_value = "parcels.json")]
    file: PathBuf,
    #[command(subcommand)]
    command: Command,
}

#[derive(Subcommand)]
enum Command {
    Add { code: String, city: String },
    Scan { code: String, hub: String },
    Show { code: String },
}

fn run<A>(args: A, out: &mut impl Write) -> Result<(), AppError>
where
    A: IntoIterator,
    A::Item: Into<OsString> + Clone,
{
    let cli = Cli::try_parse_from(args)?;
    let mut parcels: Vec<Parcel> = match fs::read_to_string(&cli.file) {
        Ok(text) => serde_json::from_str(&text)?,
        Err(error) if error.kind() == io::ErrorKind::NotFound => Vec::new(),
        Err(error) => return Err(error.into()),
    };
    match cli.command {
        Command::Add { code, city } => {
            writeln!(out, "added {code}")?;
            parcels.push(Parcel { code, city, scans: Vec::new() });
            fs::write(&cli.file, serde_json::to_string_pretty(&parcels)?)?;
        }
        Command::Scan { code, hub } => {}
        Command::Show { code } => {
            let Some(p) = parcels.iter().find(|p| p.code == code) else {
                return Err(AppError::NotFound(code));
            };
            writeln!(out, "{} to {}, scans: {}", p.code, p.city, p.scans.join(" "))?;
        }
    }
    Ok(())
}

fn main() -> ExitCode {
    let file = std::env::temp_dir().join("parcels_whole_tool.json");
    let args = ["parcel".into(), "--file".into(), file.into_os_string()];
    let args = args.into_iter().chain(["add".into(), "CL-1".into(), "Berlin".into()]);
    match run(args, &mut io::stdout()) {
        Ok(()) => ExitCode::SUCCESS,
        Err(AppError::Usage(error)) => error.exit(),
        Err(error) => {
            eprintln!("{error}");
            ExitCode::FAILURE
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn temp(name: &str) -> PathBuf {
        let path = std::env::temp_dir().join(format!("cli_14_{name}.json"));
        let _ = fs::remove_file(&path);
        path
    }

    fn call(file: &PathBuf, words: &[&str]) -> Result<String, AppError> {
        let mut args: Vec<OsString> = vec!["parcel".into(), "--file".into(), file.into()];
        args.extend(words.iter().map(OsString::from));
        let mut out = Vec::new();
        run(args, &mut out)?;
        Ok(String::from_utf8(out).unwrap())
    }

    #[test]
    fn adds_scans_and_shows() {
        let file = temp("flow");
        assert_eq!(call(&file, &["add", "CL-1", "Berlin"]).unwrap(), "added CL-1\n");
        assert_eq!(call(&file, &["scan", "CL-1", "NORTH"]).unwrap(), "scanned CL-1\n");
        call(&file, &["scan", "CL-1", "EAST"]).unwrap();
        let shown = call(&file, &["show", "CL-1"]).unwrap();
        assert_eq!(shown, "CL-1 to Berlin, scans: CL-1@NORTH CL-1@EAST\n");
    }

    #[test]
    fn refuses_to_scan_an_unknown_parcel() {
        let file = temp("unknown");
        call(&file, &["add", "CL-1", "Berlin"]).unwrap();
        let error = call(&file, &["scan", "CL-9", "NORTH"]).unwrap_err();
        assert_eq!(error.to_string(), "no parcel CL-9");
    }

    #[test]
    fn prints_nothing_when_it_fails() {
        let file = temp("silent");
        let mut out = Vec::new();
        let args = [OsString::from("parcel"), "--file".into(), file.into(), "scan".into(), "CL-9".into(), "NORTH".into()];
        assert!(run(args, &mut out).is_err());
        assert!(out.is_empty());
    }
}
