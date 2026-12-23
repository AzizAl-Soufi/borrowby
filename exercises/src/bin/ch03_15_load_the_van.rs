fn load(mut van: Vec<String>, parcel: String) -> (String, Vec<String>) {
    van.push(parcel);
    let message = format!("loaded {parcel}");
    (message, van)
}

fn main() {
    let (message, van) = load(Vec::new(), String::from("CL-4821"));
    println!("{message} ({})", van.len());
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn reports_and_loads_the_parcel() {
        let (message, van) = load(Vec::new(), String::from("CL-1"));
        assert_eq!(message, "loaded CL-1");
        assert_eq!(van, vec!["CL-1"]);
    }

    #[test]
    fn keeps_earlier_parcels_in_order() {
        let (_, van) = load(vec![String::from("a")], String::from("b"));
        assert_eq!(van, vec!["a", "b"]);
    }
}
