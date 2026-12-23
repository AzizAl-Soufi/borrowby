fn slips(depot: String) -> String {
    let mut all = String::new();
    for round in 1..=3 {
        let mut slip = depot;
        slip.push_str(&round.to_string());
        all.push_str(&slip);
        all.push(' ');
    }
    all
}

fn main() {
    println!("{}", slips(String::from("N")));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn writes_three_slips() {
        assert_eq!(slips(String::from("N")), "N1 N2 N3 ");
        assert_eq!(slips(String::from("East")), "East1 East2 East3 ");
    }
}
