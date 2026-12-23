fn decode(text: &str) -> Option<String> {
    let mut out = Vec::new();
    let mut at = 0;
    while at < text.len() {
        let byte = text.as_bytes()[at];
        if byte == b'%' {
            out.push(u8::from_str_radix(&text[at + 1..at + 3], 16).ok()?);
            at += 3;
        } else {
            out.push(byte);
            at += 1;
        }
    }
    String::from_utf8(out).ok()
}

fn main() {
    for text in ["CL%2D4821", "100%", "%FF"] {
        println!("{:?}", decode(text));
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn gives(text: &str, expected: &str) {
        assert_eq!(decode(text).as_deref(), Some(expected), "{text}");
    }

    fn refused(text: &str) {
        assert_eq!(decode(text), None, "{text}");
    }

    #[test]
    fn leaves_plain_text_alone() {
        gives("", "");
        gives("/parcels/CL-4821+x", "/parcels/CL-4821+x");
    }

    #[test]
    fn decodes_groups_in_either_case() {
        gives("NORTH%202", "NORTH 2");
        gives("%c3%A9t%C3%a9", "été");
        gives("100%25", "100%");
    }

    #[test]
    fn refuses_a_cut_off_group() {
        refused("%");
        refused("a%4");
    }

    #[test]
    fn refuses_what_is_not_hexadecimal() {
        refused("%+5");
        refused("%G1");
        refused("%4é");
    }

    #[test]
    fn refuses_bytes_that_are_not_utf8() {
        refused("Bad%FF");
        refused("%C3");
    }
}
