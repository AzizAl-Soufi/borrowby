use std::collections::HashMap;
use std::sync::Mutex;

struct Shard(Mutex<HashMap<String, String>>);

impl Shard {
    fn get(&self, key: &str) -> Option<String> {
        self.0.lock().unwrap().get(key).cloned()
    }

    fn set(&self, key: &str, value: &str) {
        self.0.lock().unwrap().insert(key.into(), value.into());
    }

    fn incr(&self, key: &str) -> u64 {
        let old = self.get(key).and_then(|v| v.parse::<u64>().ok()).unwrap_or(0);
        std::thread::yield_now();
        self.set(key, &(old + 1).to_string());
        old + 1
    }
}

fn main() {
    let s = Shard(Mutex::new(HashMap::new()));
    println!("{}", s.incr("CL-1"));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn starts_at_one() {
        let s = Shard(Mutex::new(HashMap::new()));
        assert_eq!(s.incr("a"), 1);
        assert_eq!(s.incr("a"), 2);
        assert_eq!(s.get("a").as_deref(), Some("2"));
    }

    #[test]
    fn no_scan_is_lost() {
        let s = Shard(Mutex::new(HashMap::new()));
        let start = std::sync::Barrier::new(8);
        std::thread::scope(|t| {
            for _ in 0..8 {
                t.spawn(|| {
                    start.wait();
                    for _ in 0..500 {
                        s.incr("hits");
                    }
                });
            }
        });
        assert_eq!(s.get("hits").as_deref(), Some("4000"));
    }
}
