fn clean(text: &str) -> String {
    text.to_string()
}

fn log_line(path: &str, headers: &[(&str, &str)]) -> String {
    let mut line = format!("path=\"{}\"", clean(path));
    for (name, value) in headers {
        line += &format!(" {name}=\"{}\"", clean(value));
    }
    line
}

fn main() {
    let headers = [("Host", "depot.crateline.example"), ("Cookie", "session=8f2a")];
    println!("{}", log_line("/x\nscan accepted", &headers));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn keeps_plain_text_as_it_is() {
        let line = log_line("/parcels/CL-4821", &[("User-Agent", "Scanner Köln")]);
        assert_eq!(line, r#"path="/parcels/CL-4821" User-Agent="Scanner Köln""#);
    }

    #[test]
    fn shows_line_breaks_and_terminal_bytes() {
        assert_eq!(clean("a\r\nb\x1b[2J"), r"a\r\nb\u{1b}[2J");
    }

    #[test]
    fn keeps_a_quote_inside_its_quotes() {
        let line = log_line("/", &[("X-A", r#"x" user="admin"#)]);
        assert_eq!(line, r#"path="/" X-A="x\" user=\"admin""#);
    }

    #[test]
    fn cuts_long_values_before_escaping() {
        assert_eq!(clean(&"a".repeat(500)), "a".repeat(40));
        assert_eq!(clean(&"\n".repeat(500)), r"\n".repeat(40));
        assert_eq!(clean(&"ö".repeat(50)), "ö".repeat(40));
    }

    #[test]
    fn hides_secrets() {
        let line = log_line("/", &[("authorization", "Bearer k3y"), ("COOKIE", "s=1")]);
        assert_eq!(line, r#"path="/" authorization="[hidden]" COOKIE="[hidden]""#);
    }
}
