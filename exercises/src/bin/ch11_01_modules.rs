mod billing {
    fn fee(grams: u32) -> u32 {
        base() + grams / 100
    }

    fn base() -> u32 {
        40
    }
}

use billing::fee;

fn main() {
    println!("{}", fee(500));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn adds_the_weight_part() {
        assert_eq!(fee(500), 45);
        assert_eq!(fee(99), 40);
    }
}
