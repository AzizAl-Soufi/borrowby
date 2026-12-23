fn fizzbuzz(n: u32) -> String {
    String::new()
}

fn main() {
    for n in 1..=15 {
        println!("{}", fizzbuzz(n));
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn plain_number() {
        assert_eq!(fizzbuzz(1), "1");
        assert_eq!(fizzbuzz(7), "7");
    }

    #[test]
    fn multiples_of_three() {
        assert_eq!(fizzbuzz(9), "Fizz");
    }

    #[test]
    fn multiples_of_five() {
        assert_eq!(fizzbuzz(10), "Buzz");
    }

    #[test]
    fn multiples_of_both() {
        assert_eq!(fizzbuzz(15), "FizzBuzz");
        assert_eq!(fizzbuzz(30), "FizzBuzz");
    }
}
