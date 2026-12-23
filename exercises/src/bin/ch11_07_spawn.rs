use std::thread;

fn weigh(sacks: Vec<u32>) -> u32 {
    let handle = thread::spawn(|| sacks.iter().sum());
    handle.join().unwrap()
}

fn main() {
    println!("{}", weigh(vec![12, 30]));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn adds_the_sacks() {
        assert_eq!(weigh(vec![12, 30]), 42);
        assert_eq!(weigh(vec![]), 0);
    }
}
