use std::thread;

fn stats(codes: &[String]) -> (usize, usize) {
    thread::scope(|s| {
        let longest = s.spawn(|| 0);
        let total = s.spawn(|| codes.len());
        (longest.join().unwrap(), total.join().unwrap())
    })
}

fn main() {
    let codes = vec![String::from("CL-4821"), String::from("LOC-17")];
    println!("{:?} {}", stats(&codes), codes.len());
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn measures_the_batch() {
        let codes = vec![String::from("CL-4821"), String::from("LOC-17")];
        assert_eq!(stats(&codes), (7, 13));
    }

    #[test]
    fn an_empty_batch() {
        assert_eq!(stats(&[]), (0, 0));
    }
}
