use std::collections::hash_map::DefaultHasher;
use std::collections::HashMap;
use std::hash::{Hash, Hasher};
use std::sync::Mutex;

struct Sharded {
    shards: Vec<Mutex<HashMap<String, String>>>,
}

impl Sharded {
    fn new(count: usize) -> Self {
        Sharded { shards: (0..count).map(|_| Mutex::new(HashMap::new())).collect() }
    }

    fn shard(&self, key: &str) -> &Mutex<HashMap<String, String>> {
        let mut h = DefaultHasher::new();
        key.hash(&mut h);
        &self.shards[(h.finish() % self.shards.len() as u64) as usize]
    }

    fn set(&self, key: &str, value: &str) {}

    fn get(&self, key: &str) -> Option<String> {
        None
    }

    fn del(&self, key: &str) -> bool {
        false
    }

    fn len(&self) -> usize {
        0
    }
}

fn main() {
    let s = Sharded::new(4);
    s.set("a", "x");
    println!("{:?} {}", s.get("a"), s.len());
    println!("{}", s.del("a"));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn set_get_del() {
        let s = Sharded::new(4);
        s.set("k", "1");
        s.set("k", "2");
        assert_eq!(s.get("k").as_deref(), Some("2"));
        assert!(s.del("k"));
        assert!(!s.del("k"));
        assert_eq!(s.get("k"), None);
    }

    #[test]
    fn len_covers_all_shards() {
        let s = Sharded::new(4);
        std::thread::scope(|t| {
            for n in 0..4 {
                let s = &s;
                t.spawn(move || {
                    for i in 0..25 {
                        s.set(&format!("key{n}-{i}"), "v");
                    }
                });
            }
        });
        assert_eq!(s.len(), 100);
    }
}
