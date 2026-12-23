macro_rules! min_of {
    ($a:expr, $b:expr) => {
        if $a < $b {
            $a
        } else {
            $b
        }
    };
}

fn main() {
    let mut queue = vec![5, 9];
    let m = min_of!(queue.pop().unwrap_or(0), 7);
    println!("{m} {}", queue.len());
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn picks_the_smaller() {
        assert_eq!(min_of!(2, 3), 2);
        assert_eq!(min_of!(3, 2), 2);
        assert_eq!(min_of!(4, 4), 4);
    }

    #[test]
    fn evaluates_each_argument_once() {
        let mut calls = 0;
        let mut next = |v| {
            calls += 1;
            v
        };
        assert_eq!(min_of!(next(1), next(2)), 1);
        assert_eq!(calls, 2);
    }
}
