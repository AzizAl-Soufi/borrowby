fn label(number: u32) -> String {
    let kept;
    {
        let text = format!("CL-{number}");
        kept = &text;
    }
    kept.clone()
}

fn main() {
    println!("{}", label(4821));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn builds_the_label() {
        assert_eq!(label(4821), "CL-4821");
        assert_eq!(label(7), "CL-7");
    }
}
