#![allow(dead_code)]
use std::marker::PhantomData;

struct Loading;
struct OnRoute;

struct Van<S> {
    id: u32,
    state: PhantomData<S>,
}

fn main() {
    let van: Van<OnRoute> = Van { id: 7, state: PhantomData };
    println!("van {} is out", van.id);
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn an_on_route_van_delivers() {
        let van: Van<OnRoute> = Van { id: 7, state: PhantomData };
        assert_eq!(van.deliver("CL-1"), "van 7 delivers CL-1");
    }
}
