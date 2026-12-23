#![allow(dead_code)]
use std::marker::PhantomData;

struct Received;
struct Sorted;
struct Delivered;

struct Parcel<S> {
    events: Vec<String>,
    state: PhantomData<S>,
}

impl Parcel<Received> {
    fn receive(code: &str) -> Self {
        todo!()
    }

    fn sort(self, hub: &str) -> Parcel<Sorted> {
        todo!()
    }
}

impl Parcel<Sorted> {
    fn deliver(self, courier: u32) -> Result<Parcel<Delivered>, Parcel<Sorted>> {
        todo!()
    }
}

impl<S> Parcel<S> {
    fn history(&self) -> String {
        todo!()
    }
}

fn main() {
    println!("{}", Parcel::receive("CL-4821").sort("NORTH").history());
}

#[cfg(test)]
mod tests {
    use super::*;

    fn sorted() -> Parcel<Sorted> {
        Parcel::receive("CL-1").sort("NORTH")
    }

    #[test]
    fn starts_with_the_intake() {
        assert_eq!(Parcel::receive("CL-9").history(), "received CL-9");
    }

    #[test]
    fn sorting_adds_an_event() {
        assert_eq!(sorted().history(), "received CL-1, sorted at NORTH");
    }

    #[test]
    fn a_courier_delivers() {
        let done = sorted().deliver(7).ok().expect("courier 7 is valid");
        assert_eq!(done.history(), "received CL-1, sorted at NORTH, delivered by 7");
    }

    #[test]
    fn courier_zero_is_refused() {
        assert!(sorted().deliver(0).is_err());
    }

    #[test]
    fn a_refused_parcel_keeps_its_history() {
        let back = sorted().deliver(0).err().expect("refused");
        assert_eq!(back.history(), "received CL-1, sorted at NORTH");
    }

    #[test]
    fn a_refused_parcel_can_be_tried_again() {
        let done = match sorted().deliver(0) {
            Ok(done) => done,
            Err(back) => back.deliver(3).ok().expect("courier 3 is valid"),
        };
        assert!(done.history().ends_with("delivered by 3"));
    }
}
