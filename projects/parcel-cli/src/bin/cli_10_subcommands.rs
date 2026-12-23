use clap::{Parser, Subcommand};

struct Parcel {
    code: String,
    city: String,
    grams: u32,
    scans: Vec<String>,
}

#[derive(Parser)]
struct Cli {
    #[command(subcommand)]
    command: Command,
}

#[derive(Subcommand)]
enum Command {
    Add { code: String, city: String, grams: u32 },
    Scan { code: String, hub: String },
    List,
}

fn execute(depot: &mut Vec<Parcel>, command: Command) -> String {
    match command {
        Command::Add { code, city, grams } => {
            let answer = format!("added {code}");
            depot.push(Parcel { code, city, grams, scans: Vec::new() });
            answer
        }
        Command::Scan { code, hub } => match depot.iter_mut().find(|p| p.code == code) {
            Some(parcel) => {
                parcel.scans.push(format!("{code}@{hub}"));
                format!("scanned {code}")
            }
            None => format!("no parcel {code}"),
        },
        Command::List => depot.iter().map(|p| p.code.as_str()).collect::<Vec<_>>().join("\n"),
    }
}

fn main() {
    let mut depot = Vec::new();
    for args in [["parcel", "add", "CL-1", "Berlin", "500"].as_slice(), &["parcel", "list"]] {
        let cli = Cli::parse_from(args);
        println!("{}", execute(&mut depot, cli.command));
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn run(depot: &mut Vec<Parcel>, words: &[&str]) -> String {
        match Cli::try_parse_from(std::iter::once("parcel").chain(words.iter().copied())) {
            Ok(cli) => execute(depot, cli.command),
            Err(error) => error.to_string(),
        }
    }

    fn depot() -> Vec<Parcel> {
        let mut depot = Vec::new();
        run(&mut depot, &["add", "CL-1", "Berlin", "500"]);
        run(&mut depot, &["add", "CL-2", "Bonn", "900"]);
        depot
    }

    #[test]
    fn shows_a_parcel_without_scans() {
        assert_eq!(run(&mut depot(), &["show", "CL-2"]), "CL-2 to Bonn, 900 g, last scan: none");
    }

    #[test]
    fn shows_the_latest_scan() {
        let mut depot = depot();
        run(&mut depot, &["scan", "CL-1", "NORTH"]);
        run(&mut depot, &["scan", "CL-1", "EAST"]);
        assert_eq!(run(&mut depot, &["show", "CL-1"]), "CL-1 to Berlin, 500 g, last scan: CL-1@EAST");
    }

    #[test]
    fn says_when_the_code_is_unknown() {
        assert_eq!(run(&mut depot(), &["show", "CL-9"]), "no parcel CL-9");
    }

    #[test]
    fn still_lists_the_depot() {
        assert_eq!(run(&mut depot(), &["list"]), "CL-1\nCL-2");
    }
}
