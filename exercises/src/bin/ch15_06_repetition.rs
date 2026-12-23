macro_rules! route {
    ($stop:literal) => {
        vec![$stop.to_string()]
    };
}

fn main() {
    println!("{:?}", route!("Elm St"; "Oak Rd"));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn keeps_every_stop_in_order() {
        assert_eq!(route!("a"; "b"; "c"), ["a", "b", "c"]);
        assert_eq!(route!("a"), ["a"]);
    }

    #[test]
    fn an_empty_route_works() {
        let none: Vec<String> = route!();
        assert!(none.is_empty());
    }
}
