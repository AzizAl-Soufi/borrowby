fn next_stop(route: [String; 3]) -> (String, [String; 3]) {
    let mut stop = route[0];
    stop.push_str(" (next)");
    (stop, route)
}

fn main() {
    let route = [String::from("Elm St"), String::from("Oak Rd"), String::from("Pier 4")];
    let (stop, route) = next_stop(route);
    println!("{stop}, {} stops", route.len());
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn marks_the_stop_and_keeps_the_route() {
        let route = [String::from("A"), String::from("B"), String::from("C")];
        let (stop, route) = next_stop(route);
        assert_eq!(stop, "A (next)");
        assert_eq!(route, ["A", "B", "C"]);
    }
}
