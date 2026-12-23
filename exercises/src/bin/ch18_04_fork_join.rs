use std::thread;

fn count_matches(lines: &[&str], needle: &str, workers: usize) -> usize {
    let size = lines.len() / workers;
    thread::scope(|s| {
        let handles: Vec<_> = lines
            .chunks(size)
            .map(|part| s.spawn(move || part.len()))
            .collect();
        handles.into_iter().map(|h| h.join().unwrap()).sum()
    })
}

fn main() {
    let log = ["ok", "error: disk", "ok", "error: net"];
    println!("{}", count_matches(&log, "error", 2));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn counts_across_parts() {
        let lines = ["x1", "y", "x2", "y", "x3"];
        assert_eq!(count_matches(&lines, "x", 2), 3);
        assert_eq!(count_matches(&lines, "x", 1), 3);
    }

    #[test]
    fn more_workers_than_lines() {
        assert_eq!(count_matches(&["ab"], "a", 8), 1);
    }

    #[test]
    fn empty_input() {
        assert_eq!(count_matches(&[], "a", 4), 0);
    }
}
