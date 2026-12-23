struct Node {
    value: u32,
    next: Option<Box<Node>>,
}

struct Stack {
    head: Option<Box<Node>>,
}

impl Stack {
    fn push(&mut self, value: u32) {
        let next = self.head.take();
        self.head = Some(Box::new(Node { value, next }));
    }

    fn pop(&mut self) -> Option<u32> {
        let node = self.head?;
        self.head = node.next;
        Some(node.value)
    }
}

fn main() {
    let mut s = Stack { head: None };
    s.push(1);
    s.push(2);
    println!("{:?} {:?} {:?}", s.pop(), s.pop(), s.pop());
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn last_in_is_first_out() {
        let mut s = Stack { head: None };
        s.push(1);
        s.push(2);
        assert_eq!(s.pop(), Some(2));
        assert_eq!(s.pop(), Some(1));
        assert_eq!(s.pop(), None);
    }

    #[test]
    fn push_after_empty_works() {
        let mut s = Stack { head: None };
        assert_eq!(s.pop(), None);
        s.push(7);
        assert_eq!(s.pop(), Some(7));
        assert!(s.head.is_none());
    }
}
