use std::mem::MaybeUninit;

struct Ring<T, const N: usize> {
    slots: [MaybeUninit<T>; N],
    head: usize,
    len: usize,
}

impl<T, const N: usize> Ring<T, N> {
    fn new() -> Self {
        Ring { slots: std::array::from_fn(|_| MaybeUninit::uninit()), head: 0, len: 0 }
    }

    fn push(&mut self, value: T) -> Result<(), T> {
        todo!()
    }

    fn pop(&mut self) -> Option<T> {
        todo!()
    }

    fn len(&self) -> usize {
        todo!()
    }
}

fn main() {
    let mut r: Ring<u32, 2> = Ring::new();
    println!("{:?} {:?} {}", r.push(1), r.pop(), r.len());
}

#[cfg(test)]
mod tests {
    use super::*;

    use std::rc::Rc;

    #[test]
    fn first_in_first_out() {
        let mut r: Ring<u32, 3> = Ring::new();
        r.push(1).unwrap();
        r.push(2).unwrap();
        assert_eq!(r.pop(), Some(1));
        assert_eq!(r.pop(), Some(2));
        assert_eq!(r.pop(), None);
    }

    #[test]
    fn full_ring_returns_the_value() {
        let mut r: Ring<String, 2> = Ring::new();
        r.push("a".into()).unwrap();
        r.push("b".into()).unwrap();
        assert_eq!(r.push("c".into()), Err("c".to_string()));
    }

    #[test]
    fn wraps_around_many_times() {
        let mut r: Ring<u32, 3> = Ring::new();
        r.push(0).unwrap();
        r.push(1).unwrap();
        for i in 2..20 {
            r.push(i).unwrap();
            assert_eq!(r.pop(), Some(i - 2));
        }
    }

    #[test]
    fn counts_the_values() {
        let mut r: Ring<u8, 4> = Ring::new();
        assert_eq!(r.len(), 0);
        r.push(1).unwrap();
        r.push(2).unwrap();
        r.pop();
        assert_eq!(r.len(), 1);
    }

    #[test]
    fn size_zero_is_safe() {
        let mut r: Ring<u8, 0> = Ring::new();
        assert_eq!(r.push(1), Err(1));
        assert_eq!(r.pop(), None);
    }

    #[test]
    fn drop_frees_wrapped_values() {
        let m = Rc::new(());
        {
            let mut r: Ring<Rc<()>, 3> = Ring::new();
            for _ in 0..3 {
                r.push(m.clone()).unwrap();
            }
            drop(r.pop());
            drop(r.pop());
            r.push(m.clone()).unwrap();
            assert_eq!(Rc::strong_count(&m), 3);
        }
        assert_eq!(Rc::strong_count(&m), 1);
    }
}
