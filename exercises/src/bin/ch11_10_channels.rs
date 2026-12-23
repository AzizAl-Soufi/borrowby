use std::sync::mpsc;
use std::thread;

fn relay(codes: Vec<String>) -> Vec<String> {
    let (tx, rx) = mpsc::channel::<String>();
    thread::spawn(move || {
        // stamp and send each code
        drop(tx);
    });
    rx.iter().collect()
}

fn main() {
    println!("{:?}", relay(vec![String::from("CL-1"), String::from("CL-2")]));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn sends_in_order() {
        let codes = vec![String::from("a"), String::from("b"), String::from("c")];
        assert_eq!(relay(codes), vec!["a@NORTH", "b@NORTH", "c@NORTH"]);
    }

    #[test]
    fn nothing_to_send() {
        assert!(relay(Vec::new()).is_empty());
    }
}
