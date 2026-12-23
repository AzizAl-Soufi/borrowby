use std::collections::HashMap;

fn city_index(rows: &[(&str, &str)]) -> usize {
    let index = rows.iter().map(|&(code, city)| (code, city)).collect();
    index.len()
}

fn main() {
    println!("{}", city_index(&[("CL-1", "Oslo"), ("CL-2", "Bergen"), ("CL-1", "Moss")]));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn a_repeated_code_counts_once() {
        assert_eq!(city_index(&[("a", "x"), ("b", "y"), ("a", "z")]), 2);
    }

    #[test]
    fn empty_input() {
        assert_eq!(city_index(&[]), 0);
    }
}
