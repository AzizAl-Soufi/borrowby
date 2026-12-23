fn hub(scan: &str) -> &str {
    let upper = scan.to_uppercase();
    if let Some(i) = upper.find('@') {
        &upper[i + 1..]
    } else {
        ""
    }
}

fn main() {
    println!("{}", hub("cl-4821@north"));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn reads_the_hub() {
        assert_eq!(hub("cl-4821@north"), "NORTH");
    }

    #[test]
    fn no_sign_gives_nothing() {
        assert_eq!(hub("cl-4821"), "");
    }
}
