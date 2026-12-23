fn longer<'a>(a: &'a str, b: &'a str) -> &'a str {
    if a.len() >= b.len() { a } else { b }
}

fn intake(street: &str, number: u32) -> String {
    let result;
    {
        let second = format!("Gate {number}");
        result = longer(street, &second);
    }
    result.to_string()
}

fn main() {
    println!("{}", intake("Elm St", 12));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn keeps_the_longer_line() {
        assert_eq!(intake("Elm St", 12), "Gate 12");
        assert_eq!(intake("Harbour Road", 1), "Harbour Road");
    }
}
