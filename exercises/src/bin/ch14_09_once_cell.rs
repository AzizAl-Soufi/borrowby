use std::cell::OnceCell;

struct Manifest {
    stops: Vec<String>,
    summary: OnceCell<String>,
}

impl Manifest {
    fn summary(&self) -> &str {
        ""
    }
}

fn main() {
    let m = Manifest { stops: vec!["Elm".into(), "Oak".into()], summary: OnceCell::new() };
    println!("{}", m.summary());
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn joins_and_stores() {
        let m = Manifest { stops: vec!["a".into(), "b".into()], summary: OnceCell::new() };
        assert!(m.summary.get().is_none());
        assert_eq!(m.summary(), "a, b");
        assert_eq!(m.summary.get().map(String::as_str), Some("a, b"));
    }

    #[test]
    fn a_filled_cell_is_used() {
        let m = Manifest { stops: vec!["a".into()], summary: OnceCell::from(String::from("old")) };
        assert_eq!(m.summary(), "old");
    }
}
