fn tagger(hub: String) -> impl Fn(u32) -> String {
    |number| format!("{hub}-{number}")
}

fn main() {
    let north = tagger(String::from("NORTH"));
    println!("{}", north(7));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn prefixes_the_number() {
        let north = tagger(String::from("NORTH"));
        assert_eq!(north(7), "NORTH-7");
        assert_eq!(north(8), "NORTH-8");
    }

    #[test]
    fn each_tagger_keeps_its_own_hub() {
        let a = tagger(String::from("A"));
        let b = tagger(String::from("B"));
        assert_eq!(a(1) + &b(1), "A-1B-1");
    }
}
