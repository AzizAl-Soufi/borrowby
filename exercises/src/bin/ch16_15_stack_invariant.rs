use std::mem::MaybeUninit;

// Invariant: slots[..len] hold values, slots[len..] do not.
struct Stack<T, const N: usize> {
    slots: [MaybeUninit<T>; N],
    len: usize,
}

impl<T, const N: usize> Stack<T, N> {
    fn new() -> Self {
        Stack { slots: std::array::from_fn(|_| MaybeUninit::uninit()), len: 0 }
    }

    fn push(&mut self, value: T) -> Result<(), T> {
        Err(value)
    }

    fn pop(&mut self) -> Option<T> {
        None
    }
}

fn main() {
    let mut s: Stack<u8, 2> = Stack::new();
    println!("{:?} {:?} {:?}", s.push(1), s.push(2), s.push(3));
    println!("{:?} {:?} {:?}", s.pop(), s.pop(), s.pop());
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn last_in_first_out() {
        let mut s: Stack<String, 2> = Stack::new();
        assert!(s.push("a".to_string()).is_ok());
        assert!(s.push("b".to_string()).is_ok());
        assert_eq!(s.push("c".to_string()), Err("c".to_string()));
        assert_eq!(s.pop().as_deref(), Some("b"));
        assert_eq!(s.pop().as_deref(), Some("a"));
        assert_eq!(s.pop(), None);
    }

    #[test]
    fn zero_capacity_takes_nothing() {
        let mut s: Stack<u8, 0> = Stack::new();
        assert_eq!(s.push(1), Err(1));
        assert_eq!(s.pop(), None);
    }
}
