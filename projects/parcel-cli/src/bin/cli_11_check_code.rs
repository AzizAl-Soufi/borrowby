use clap::Parser;
use code::{TrackingCode, parse_code};

mod code {
    #[derive(Clone, Debug)]
    pub struct TrackingCode(String);

    impl TrackingCode {
        pub fn as_str(&self) -> &str {
            &self.0
        }
    }

    pub fn parse_code(text: &str) -> Result<TrackingCode, String> {
        Ok(TrackingCode(text.to_string()))
    }
}

#[derive(Parser)]
struct Cli {
    code: String,
}

fn main() {
    match Cli::try_parse_from(["parcel", "4821"]) {
        Ok(cli) => println!("looking up {}", cli.code.as_str()),
        Err(error) => println!("{error}"),
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn read(text: &str) -> Option<String> {
        Cli::try_parse_from(["parcel", text]).ok().map(|cli| cli.code.as_str().to_string())
    }

    #[test]
    fn accepts_both_kinds_of_code() {
        assert_eq!(read("CL-4821").as_deref(), Some("CL-4821"));
        assert_eq!(read("LOC-17").as_deref(), Some("LOC-17"));
    }

    #[test]
    fn needs_a_known_prefix() {
        assert_eq!(read("4821"), None);
        assert_eq!(read("XX-4821"), None);
    }

    #[test]
    fn needs_digits_after_the_prefix() {
        assert_eq!(read("CL-"), None);
        assert_eq!(read("CL-48a1"), None);
        assert_eq!(read("CL-٤٨"), None);
    }

    #[test]
    fn says_what_a_code_looks_like() {
        let message = parse_code("4821").err().unwrap();
        assert_eq!(message, "a code is CL- or LOC- followed by digits");
    }
}
