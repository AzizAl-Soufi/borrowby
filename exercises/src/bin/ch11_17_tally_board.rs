mod board {
    #[derive(Clone)]
    pub struct Board {}

    impl Board {
        pub fn new() -> Self {
            todo!()
        }

        pub fn add(&self, hub: &str) {
            todo!()
        }

        pub fn count(&self, hub: &str) -> u32 {
            todo!()
        }

        pub fn ranking(&self) -> Vec<(String, u32)> {
            todo!()
        }
    }
}

use board::Board;

fn main() {
    let b = Board::new();
    b.add("NORTH");
    println!("{} {:?}", b.count("NORTH"), b.ranking());
}

#[cfg(test)]
mod tests {
    use super::*;

    use std::thread;

    #[test]
    fn starts_empty() {
        let b = Board::new();
        assert_eq!(b.count("NORTH"), 0);
        assert!(b.ranking().is_empty());
    }

    #[test]
    fn counts_per_hub() {
        let b = Board::new();
        b.add("N");
        b.add("E");
        b.add("N");
        assert_eq!((b.count("N"), b.count("E")), (2, 1));
    }

    #[test]
    fn clones_share_the_counts() {
        let a = Board::new();
        let b = a.clone();
        b.add("N");
        assert_eq!(a.count("N"), 1);
    }

    #[test]
    fn separate_boards_stay_separate() {
        let a = Board::new();
        Board::new().add("N");
        assert_eq!(a.count("N"), 0);
    }

    #[test]
    fn loses_no_scan_across_threads() {
        let board = Board::new();
        let handles: Vec<_> = (0..8)
            .map(|_| {
                let b = board.clone();
                thread::spawn(move || {
                    for _ in 0..500 {
                        b.add("N");
                    }
                })
            })
            .collect();
        for h in handles {
            h.join().unwrap();
        }
        assert_eq!(board.count("N"), 4000);
    }

    #[test]
    fn ranks_by_count_then_name() {
        let b = Board::new();
        for hub in ["f", "e", "d", "c", "b", "a", "z", "z"] {
            b.add(hub);
        }
        let names: Vec<String> = b.ranking().into_iter().map(|(n, _)| n).collect();
        assert_eq!(names, vec!["z", "a", "b", "c", "d", "e", "f"]);
    }
}
