fn log_line(typed: &str) -> String {
    format!("typed: {typed}")
}

fn main() {
    println!("{}", log_line("CL-9 "));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn shows_the_stray_space() {
        assert_eq!(log_line("CL-9 "), "{typed: \"CL-9 \"}");
    }

    #[test]
    fn shows_an_empty_text() {
        assert_eq!(log_line(""), "{typed: \"\"}");
    }
}
