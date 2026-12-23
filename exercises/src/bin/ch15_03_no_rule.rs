macro_rules! bay {
    ($number:literal, $side:ident) => {
        format!("bay {} {}", $number, stringify!($side))
    };
}

fn main() {
    println!("{}", bay!(3, left));
    println!("{}", bay!("cold"));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn both_shapes_work() {
        assert_eq!(bay!(3, left), "bay 3 left");
        assert_eq!(bay!("cold"), "bay cold");
    }
}
