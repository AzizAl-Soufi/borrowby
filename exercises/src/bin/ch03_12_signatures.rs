fn weigh(manifest: String) -> (String, usize) {
    manifest.chars().count()
}

fn main() {
    let (manifest, size) = weigh(String::from("2 boxes"));
    println!("{manifest}: {size}");
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn returns_the_manifest_and_its_size() {
        assert_eq!(weigh(String::from("2 boxes")), (String::from("2 boxes"), 7));
        assert_eq!(weigh(String::from("é")), (String::from("é"), 1));
    }
}
