#[cfg(target_os = "windows")]
fn line_end() -> &'static str {
    "\r\n"
}

fn manifest_line(code: &str) -> String {
    let end = if cfg!(target_os = "windows") {
        line_end()
    } else {
        "\n"
    };
    format!("{code}{end}")
}

fn main() {
    print!("{}", manifest_line("CL-4821"));
}

#[cfg(test)]
mod tests {
    use super::*;

    fn want(code: &str) -> String {
        let start = if cfg!(debug_assertions) { "DEBUG " } else { "" };
        let end = if cfg!(target_os = "windows") { "\r\n" } else { "\n" };
        format!("{start}{code}{end}")
    }

    #[test]
    fn builds_the_line() {
        assert_eq!(manifest_line("CL-4821"), want("CL-4821"));
        assert_eq!(manifest_line("LOC-17"), want("LOC-17"));
    }
}
