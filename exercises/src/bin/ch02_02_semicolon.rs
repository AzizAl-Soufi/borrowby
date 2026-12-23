fn area(width: u32, depth: u32) -> u32 {
    width * depth;
}

fn two_bays(w1: u32, w2: u32, depth: u32) -> u32 {
    0
}

fn main() {
    println!("{}", two_bays(3, 4, 2));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn one_bay() {
        assert_eq!(area(5, 2), 10);
    }

    #[test]
    fn two_of_them() {
        assert_eq!(two_bays(3, 4, 2), 14);
    }
}
