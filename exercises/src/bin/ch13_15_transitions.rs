#![allow(dead_code)]
use std::marker::PhantomData;

struct Shut;
struct Ajar;

struct Locker<S> {
    number: u32,
    state: PhantomData<S>,
}

impl Locker<Shut> {
    fn open(self) -> Locker<Ajar> {
        Locker { number: self.number, state: PhantomData }
    }
}

fn main() {
    let locker: Locker<Shut> = Locker { number: 12, state: PhantomData };
    println!("{}", locker.open().number);
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn can_be_used_again_after_closing() {
        let locker: Locker<Shut> = Locker { number: 12, state: PhantomData };
        let shut: Locker<Shut> = locker.open().close();
        assert_eq!(shut.open().number, 12);
    }
}
