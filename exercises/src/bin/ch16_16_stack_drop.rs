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
        if self.len == N {
            return Err(value);
        }
        self.slots[self.len].write(value);
        self.len += 1;
        Ok(())
    }

    fn pop(&mut self) -> Option<T> {
        if self.len == 0 {
            return None;
        }
        self.len -= 1;
        // SAFETY: by the invariant, this slot held a value, and it is read once.
        Some(unsafe { self.slots[self.len].assume_init_read() })
    }
}

fn main() {
    let mut s: Stack<String, 2> = Stack::new();
    println!("{:?}", s.push("CL-1".to_string()));
    println!("{:?}", s.pop());
}

#[cfg(test)]
mod tests {
    use super::*;

    use std::rc::Rc;

    #[test]
    fn dropping_the_stack_drops_what_is_left() {
        let marker = Rc::new(());
        {
            let mut s: Stack<Rc<()>, 4> = Stack::new();
            s.push(marker.clone()).unwrap();
            s.push(marker.clone()).unwrap();
            s.push(marker.clone()).unwrap();
            drop(s.pop());
            assert_eq!(Rc::strong_count(&marker), 3);
        }
        assert_eq!(Rc::strong_count(&marker), 1);
    }

    #[test]
    fn an_empty_stack_drops_cleanly() {
        let s: Stack<String, 3> = Stack::new();
        drop(s);
    }
}
