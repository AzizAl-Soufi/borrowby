use std::collections::hash_map::DefaultHasher;
use std::hash::{Hash, Hasher};

fn shard_of(key: &str, count: usize) -> usize {
    let mut h = DefaultHasher::new();
    key.hash(&mut h);
    (h.finish() % count as u64) as usize
}

fn spread<'a>(keys: &[&'a str], count: usize) -> Vec<Vec<&'a str>> {
    Vec::new()
}

fn main() {
    println!("{:?}", spread(&["CL-1", "CL-2"], 2));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn every_key_is_in_its_shard() {
        let keys: Vec<String> = (0..40).map(|i| format!("CL-{i}")).collect();
        let refs: Vec<&str> = keys.iter().map(String::as_str).collect();
        let shards = spread(&refs, 4);
        assert_eq!(shards.len(), 4);
        assert_eq!(shards.iter().map(Vec::len).sum::<usize>(), 40);
        for (i, list) in shards.iter().enumerate() {
            assert!(list.iter().all(|k| shard_of(k, 4) == i));
        }
    }

    #[test]
    fn empty_shards_are_still_listed() {
        assert_eq!(spread(&[], 3).len(), 3);
    }
}
