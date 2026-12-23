fn our_host<'a>(host: &str, names: &[&'a str]) -> Result<&'a str, u16> {
    for &known in names {
        if host.starts_with(known) {
            return Ok(known);
        }
    }
    Err(421)
}

fn main() {
    let names = ["depot.crateline.example", "track.crateline.example"];
    match our_host("Track.Crateline.Example:8080", &names) {
        Ok(name) => println!("https://{name}/parcels/CL-4821"),
        Err(status) => println!("{status}"),
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    const NAMES: [&str; 2] = ["depot.crateline.example", "track.crateline.example"];

    #[test]
    fn accepts_our_names() {
        assert_eq!(our_host("depot.crateline.example", &NAMES), Ok(NAMES[0]));
        assert_eq!(our_host("track.crateline.example", &NAMES), Ok(NAMES[1]));
    }

    #[test]
    fn ignores_case_and_port() {
        assert_eq!(our_host("Depot.CRATELINE.example", &NAMES), Ok(NAMES[0]));
        assert_eq!(our_host("depot.crateline.example:8080", &NAMES), Ok(NAMES[0]));
    }

    #[test]
    fn refuses_other_names() {
        for host in ["evil.example", "depot.crateline.example.evil.example", "crateline.example", ""] {
            assert_eq!(our_host(host, &NAMES), Err(421), "{host:?}");
        }
    }

    #[test]
    fn refuses_what_is_not_a_port() {
        for host in ["depot.crateline.example:80@evil.example", "depot.crateline.example:x"] {
            assert_eq!(our_host(host, &NAMES), Err(400), "{host:?}");
        }
    }
}
