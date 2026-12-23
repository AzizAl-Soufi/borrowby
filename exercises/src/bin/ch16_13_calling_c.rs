extern "C" {
    fn abs(x: i32) -> i32;
}

fn distance(a: i32, b: i32) -> Option<i32> {
    None
}

fn main() {
    println!("{:?}", distance(3, 10));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn measures_both_directions() {
        assert_eq!(distance(3, 10), Some(7));
        assert_eq!(distance(10, 3), Some(7));
    }

    #[test]
    fn refuses_what_c_cannot_answer() {
        assert_eq!(distance(i32::MIN, 0), None);
        assert_eq!(distance(i32::MAX, -2), None);
    }
}
