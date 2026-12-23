macro_rules! describe {
    ($value:expr) => {
        format!("{}", $value)
    };
}

fn main() {
    let price = 250;
    println!("{}", describe!(price * 2));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn names_the_expression() {
        let price = 250;
        assert_eq!(describe!(price * 2), "price * 2 is 500");
        assert_eq!(describe!(7), "7 is 7");
    }
}
