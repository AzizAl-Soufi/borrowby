fn is_token(bytes: &[u8]) -> bool {
    !bytes.is_empty()
        && bytes.iter().all(|&byte| {
            byte.is_ascii_alphanumeric()
                || matches!(byte, b'!' | b'#' | b'$' | b'%' | b'&' | b'\'' | b'*' | b'+')
                || matches!(byte, b'-' | b'.' | b'^' | b'_' | b'`' | b'|' | b'~')
        })
}

fn parse_field(line: &[u8]) -> Result<(String, String), u16> {
    let text = String::from_utf8_lossy(line);
    let (name, value) = text.split_once(':').ok_or(400u16)?;
    Ok((name.trim().to_string(), value.trim().to_string()))
}

fn main() {
    println!("{:?}", parse_field(b"Host: depot.crateline.example"));
    println!("{:?}", parse_field(b"Host : depot.crateline.example"));
}

#[cfg(test)]
mod tests {
    use super::*;

    fn field(name: &str, value: &str) -> Result<(String, String), u16> {
        Ok((name.to_string(), value.to_string()))
    }

    #[test]
    fn splits_name_and_value() {
        assert_eq!(parse_field(b"Host: depot"), field("Host", "depot"));
        assert_eq!(parse_field(b"Host:depot"), field("Host", "depot"));
    }

    #[test]
    fn trims_spaces_and_tabs_around_the_value() {
        assert_eq!(parse_field(b"X-Note: \t two words \t "), field("X-Note", "two words"));
        assert_eq!(parse_field(b"X-Note:"), field("X-Note", ""));
    }

    #[test]
    fn keeps_other_characters_in_the_value() {
        assert_eq!(parse_field("X-Note: a\u{a0}".as_bytes()), field("X-Note", "a\u{a0}"));
    }

    #[test]
    fn cuts_at_the_first_colon() {
        assert_eq!(parse_field(b"Host: depot:8080"), field("Host", "depot:8080"));
    }

    #[test]
    fn refuses_whitespace_around_the_name() {
        for line in [&b"Host : depot"[..], b"Host\t: depot", b" Host: depot"] {
            assert_eq!(parse_field(line), Err(400), "{line:?}");
        }
    }

    #[test]
    fn refuses_other_bad_lines() {
        for line in [&b"Host depot"[..], b": depot", b"Scan Time: 10", b"X-Note: \xff"] {
            assert_eq!(parse_field(line), Err(400), "{line:?}");
        }
    }
}
