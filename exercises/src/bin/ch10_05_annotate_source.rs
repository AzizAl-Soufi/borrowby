fn after(text: &str, marker: &str) -> &str {
    ""
}

fn main() {
    println!("{}", after("Lost: CL-4821", ": "));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn takes_the_rest() {
        assert_eq!(after("a=b=c", "="), "b=c");
    }

    #[test]
    fn missing_marker() {
        assert_eq!(after("abc", "#"), "");
    }

    #[test]
    fn result_outlives_the_marker() {
        let text = String::from("key -> value");
        let out;
        {
            let marker = String::from("-> ");
            out = after(&text, &marker);
        }
        assert_eq!(out, "value");
    }
}
