fn total_len(a: String, b: String) -> usize {
    a.len() + b.len()
}

fn main() {
    let a = String::from("CL-1");
    let b = String::from("LOC-22");
    let n = total_len(a, b);
    println!("{a} {b} {n}");
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn borrows_both() {
        let a = String::from("ab");
        let b = String::from("cde");
        assert_eq!(total_len(&a, &b), 5);
        assert_eq!(a, "ab");
    }
}
