use std::rc::Rc;

struct Lock;

#[derive(Clone)]
struct Handle<T> {
    inner: Rc<T>,
}

fn main() {
    let a = Handle { inner: Rc::new(Lock) };
    let b = a.clone();
    println!("{}", Rc::strong_count(&b.inner));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn clones_share_one_value() {
        let a = Handle { inner: Rc::new(Lock) };
        let b = a.clone();
        assert!(Rc::ptr_eq(&a.inner, &b.inner));
        assert_eq!(Rc::strong_count(&a.inner), 2);
    }
}
