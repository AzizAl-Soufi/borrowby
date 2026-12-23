macro_rules! hub {
    ($name:ident, $code:expr) => {};
}

hub!(north, "NORTH");
hub!(east, "EAST");

fn main() {
    println!("{} {}", north(), east());
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn creates_named_functions() {
        hub!(west, "WEST");
        assert_eq!(north(), "NORTH");
        assert_eq!(east(), "EAST");
        assert_eq!(west(), "WEST");
    }
}
