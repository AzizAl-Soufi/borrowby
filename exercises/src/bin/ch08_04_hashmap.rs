use std::collections::HashMap;

fn shelve(shelves: &mut HashMap<String, u32>, code: &str, shelf: u32) -> String {
    shelves.insert(code.to_string(), shelf);
    String::from("new")
}

fn main() {
    let mut shelves = HashMap::new();
    println!("{}", shelve(&mut shelves, "CL-1", 4));
    println!("{}", shelve(&mut shelves, "CL-1", 9));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn stores_a_new_parcel() {
        let mut m = HashMap::new();
        assert_eq!(shelve(&mut m, "CL-1", 4), "new");
        assert_eq!(m.get("CL-1"), Some(&4));
    }

    #[test]
    fn reports_the_old_shelf() {
        let mut m = HashMap::new();
        shelve(&mut m, "CL-1", 4);
        assert_eq!(shelve(&mut m, "CL-1", 9), "moved from 4");
        assert_eq!(m["CL-1"], 9);
        assert_eq!(m.len(), 1);
    }
}
