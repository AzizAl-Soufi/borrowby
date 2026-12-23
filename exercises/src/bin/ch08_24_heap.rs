use std::collections::BinaryHeap;

fn dispatch(events: &[Option<u32>]) -> Vec<u32> {
    let mut waiting = BinaryHeap::new();
    let mut taken = Vec::new();
    for &event in events {
        match event {
            Some(hour) => waiting.push(hour),
            None => {
                if let Some(hour) = waiting.pop() {
                    taken.push(hour);
                }
            }
        }
    }
    taken
}

fn main() {
    println!("{:?}", dispatch(&[Some(15), Some(9), Some(12), None, Some(8), None]));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn earliest_first_as_parcels_arrive() {
        let got = dispatch(&[Some(15), Some(9), Some(12), None, Some(8), None, None]);
        assert_eq!(got, vec![9, 8, 12]);
    }

    #[test]
    fn two_parcels_may_share_an_hour() {
        assert_eq!(dispatch(&[Some(10), Some(10), None, None]), vec![10, 10]);
    }

    #[test]
    fn an_early_van_takes_nothing() {
        assert_eq!(dispatch(&[None, Some(11), None, None]), vec![11]);
    }
}
