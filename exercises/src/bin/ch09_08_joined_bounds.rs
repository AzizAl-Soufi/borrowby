use std::fmt::Display;

fn cheaper<T: Display>(a: T, b: T) -> String {
    let low = if a < b { a } else { b };
    format!("best: {low}")
}

fn main() {
    println!("{}", cheaper(450, 300));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn picks_the_smaller_number() {
        assert_eq!(cheaper(450, 300), "best: 300");
        assert_eq!(cheaper(2.5, 3.0), "best: 2.5");
    }

    #[test]
    fn works_on_text() {
        assert_eq!(cheaper("van", "bike"), "best: bike");
    }
}
