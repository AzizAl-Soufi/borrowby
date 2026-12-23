use std::rc::Rc;
use std::thread;

fn first_stop() -> (String, usize) {
    let route = Rc::new(vec![String::from("Elm St"), String::from("Pier 4")]);
    let shared = Rc::clone(&route);
    let first = thread::spawn(move || shared[0].clone()).join().unwrap();
    (first, route.len())
}

fn main() {
    println!("{:?}", first_stop());
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn reads_the_stop_and_keeps_the_route() {
        assert_eq!(first_stop(), (String::from("Elm St"), 2));
    }
}
