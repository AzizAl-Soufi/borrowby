use std::fmt;

#[derive(Debug)]
enum TrackError {
    Unknown,
    Delayed(u32),
}

fn banner(error: TrackError) -> String {
    format!("Sorry: {error}")
}

fn main() {
    println!("{}", banner(TrackError::Delayed(2)));
    println!("{}", banner(TrackError::Unknown));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn explains_an_unknown_code() {
        assert_eq!(banner(TrackError::Unknown), "Sorry: unknown tracking code");
    }

    #[test]
    fn includes_the_days() {
        assert_eq!(banner(TrackError::Delayed(2)), "Sorry: delayed by 2 days");
        assert_eq!(TrackError::Delayed(9).to_string(), "delayed by 9 days");
    }
}
