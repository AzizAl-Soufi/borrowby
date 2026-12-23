use std::thread;

fn surcharge(lines: &mut [u64], size: usize) {
    thread::scope(|s| {
        // one thread per chunk
    });
}

fn main() {
    let mut lines = [100, 200, 300];
    surcharge(&mut lines, 2);
    println!("{lines:?}");
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn every_line_is_charged_once() {
        let mut v = [0, 10, 20, 30, 40];
        surcharge(&mut v, 2);
        assert_eq!(v, [5, 15, 25, 35, 45]);
        surcharge(&mut v, 100);
        assert_eq!(v, [10, 20, 30, 40, 50]);
    }
}
