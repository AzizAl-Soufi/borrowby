use std::collections::VecDeque;

fn dispatch(vans: &mut VecDeque<u32>, trips: u32) -> Vec<u32> {
    let mut order = Vec::new();
    for _ in 0..trips {
        // send the front van, then put it at the back
    }
    order
}

fn main() {
    let mut vans = VecDeque::from([1, 2, 3]);
    println!("{:?} {:?}", dispatch(&mut vans, 4), vans);
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn takes_turns() {
        let mut vans = VecDeque::from([1, 2, 3]);
        assert_eq!(dispatch(&mut vans, 4), vec![1, 2, 3, 1]);
        assert_eq!(vans, VecDeque::from([2, 3, 1]));
    }

    #[test]
    fn one_van_does_every_trip() {
        let mut vans = VecDeque::from([7]);
        assert_eq!(dispatch(&mut vans, 3), vec![7, 7, 7]);
    }

    #[test]
    fn no_vans_means_no_trips() {
        assert!(dispatch(&mut VecDeque::new(), 5).is_empty());
    }
}
