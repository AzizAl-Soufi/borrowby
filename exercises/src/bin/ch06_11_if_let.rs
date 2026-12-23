#[allow(dead_code)]
enum Status {
    Sorted,
    InLocker { locker: u32 },
    Delivered,
}

fn count_waiting(all: &[Status]) -> u32 {
    let mut count = 0;
    for status in all {
        // add with if let
    }
    count
}

fn main() {
    let all = [Status::Sorted, Status::InLocker { locker: 2 }];
    println!("{}", count_waiting(&all));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn counts_only_lockers() {
        let all = [
            Status::Sorted,
            Status::InLocker { locker: 2 },
            Status::Delivered,
            Status::InLocker { locker: 9 },
        ];
        assert_eq!(count_waiting(&all), 2);
    }

    #[test]
    fn nothing_to_count() {
        assert_eq!(count_waiting(&[]), 0);
    }
}
