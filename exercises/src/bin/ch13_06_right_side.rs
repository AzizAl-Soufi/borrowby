#[derive(Debug, Clone, Copy, PartialEq)]
struct Cents(u64);

// implement Mul<u32> here

fn main() {
    println!("{:?}", Cents(250) * 3);
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn multiplies_by_a_count() {
        assert_eq!(Cents(250) * 3, Cents(750));
        assert_eq!(Cents(250) * 0, Cents(0));
    }
}
