use std::sync::RwLock;

fn add_hub(hubs: &RwLock<Vec<String>>, name: &str) -> usize {
    hubs.read().unwrap().len()
}

fn main() {
    let hubs = RwLock::new(vec!["NORTH".to_string()]);
    println!("{}", add_hub(&hubs, "EAST"));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn adds_a_new_hub_once() {
        let hubs = RwLock::new(vec!["NORTH".to_string()]);
        assert_eq!(add_hub(&hubs, "EAST"), 2);
        assert_eq!(add_hub(&hubs, "EAST"), 2);
        assert_eq!(*hubs.read().unwrap(), ["NORTH", "EAST"]);
    }

    #[test]
    fn concurrent_adds_do_not_duplicate() {
        let hubs = RwLock::new(Vec::new());
        std::thread::scope(|s| {
            for _ in 0..8 {
                s.spawn(|| add_hub(&hubs, "WEST"));
            }
        });
        assert_eq!(hubs.read().unwrap().len(), 1);
    }
}
