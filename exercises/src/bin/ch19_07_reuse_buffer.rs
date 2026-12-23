fn label(buf: &mut String, code: &str, grams: u32) {
    write!(buf, "{code} {grams}g").unwrap();
}

fn main() {
    let mut buf = String::new();
    label(&mut buf, "CL-1", 250);
    println!("{buf}");
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn replaces_the_old_label() {
        let mut buf = String::with_capacity(64);
        let first = buf.as_ptr();
        label(&mut buf, "CL-4821", 900);
        label(&mut buf, "LOC-1", 5);
        assert_eq!(buf, "LOC-1 5g");
        assert_eq!(buf.as_ptr(), first);
    }
}
