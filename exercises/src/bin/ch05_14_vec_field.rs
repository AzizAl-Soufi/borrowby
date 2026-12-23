struct Route {
    stops: Vec<String>,
}

impl Route {
    fn add(&mut self, stop: &str) {}

    fn letters(&self) -> usize {
        0
    }
}

fn main() {
    let mut r = Route { stops: Vec::new() };
    r.add("Elm St");
    println!("{} {}", r.letters(), r.stops.len());
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn adds_and_counts() {
        let mut r = Route { stops: Vec::new() };
        r.add("Elm");
        r.add("Pier 4");
        assert_eq!(r.stops, ["Elm", "Pier 4"]);
        assert_eq!(r.letters(), 9);
    }

    #[test]
    fn an_empty_route() {
        let r = Route { stops: Vec::new() };
        assert_eq!(r.letters(), 0);
    }
}
