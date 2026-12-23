use std::collections::BTreeMap;
use std::sync::mpsc;
use std::thread;

#[derive(Default)]
struct InOrder {
    next: usize,
    waiting: BTreeMap<usize, String>,
}

impl InOrder {
    fn finished(&mut self, index: usize, answer: String) -> Vec<String> {
        vec![answer]
    }
}

fn main() {
    let (sender, receiver) = mpsc::channel();
    for (index, code) in ["CL-4821", "CL-7", "CL-90"].into_iter().enumerate() {
        let sender = sender.clone();
        thread::spawn(move || sender.send((index, format!("found {code}"))));
    }
    drop(sender);
    let mut order = InOrder::default();
    for (index, answer) in receiver {
        for ready in order.finished(index, answer) {
            println!("{ready}");
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn answer(order: &mut InOrder, index: usize) -> Vec<String> {
        order.finished(index, format!("answer {index}"))
    }

    #[test]
    fn sends_the_next_answer_at_once() {
        let mut order = InOrder::default();
        assert_eq!(answer(&mut order, 0), ["answer 0"]);
        assert_eq!(answer(&mut order, 1), ["answer 1"]);
    }

    #[test]
    fn holds_back_an_early_answer() {
        let mut order = InOrder::default();
        assert!(answer(&mut order, 1).is_empty());
    }

    #[test]
    fn releases_what_was_waiting() {
        let mut order = InOrder::default();
        answer(&mut order, 2);
        answer(&mut order, 1);
        assert_eq!(answer(&mut order, 0), ["answer 0", "answer 1", "answer 2"]);
    }

    #[test]
    fn stops_at_a_gap() {
        let mut order = InOrder::default();
        answer(&mut order, 3);
        answer(&mut order, 1);
        assert_eq!(answer(&mut order, 0), ["answer 0", "answer 1"]);
        assert_eq!(answer(&mut order, 2), ["answer 2", "answer 3"]);
    }
}
