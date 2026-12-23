fn report(name: &str, score: f64, rank: u32) -> String {
    format!("{name} {score} {rank}")
}

fn main() {
    println!("{}", report("Ada", 93.5, 7));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn formats_ada() {
        assert_eq!(report("Ada", 93.5, 7), "Ada     |  93.5|#007");
    }

    #[test]
    fn rounds_to_one_decimal() {
        assert_eq!(report("Linus", 100.0 / 3.0, 42), "Linus   |  33.3|#042");
    }
}
