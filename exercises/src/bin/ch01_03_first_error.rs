fn main() {
    println("Courier app starting");
    println("Scanner ready");
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn starts_without_errors() {
        main();
    }
}
