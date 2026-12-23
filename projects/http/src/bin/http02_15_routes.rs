fn decode(text: &str) -> Option<String> {
    let mut bytes = text.bytes();
    let mut out = Vec::new();
    while let Some(byte) = bytes.next() {
        if byte == b'%' {
            let high = (bytes.next()? as char).to_digit(16)?;
            let low = (bytes.next()? as char).to_digit(16)?;
            out.push((high * 16 + low) as u8);
        } else {
            out.push(byte);
        }
    }
    String::from_utf8(out).ok()
}

fn match_route(pattern: &str, path: &str) -> Option<Vec<(String, String)>> {
    todo!()
}

fn main() {
    let found = match_route("/parcels/{code}", "/parcels/CL%2D4821");
    println!("{found:?}");
}

#[cfg(test)]
mod tests {
    use super::*;

    fn found(pattern: &str, path: &str) -> Option<Vec<(String, String)>> {
        match_route(pattern, path)
    }

    fn pairs(list: &[(&str, &str)]) -> Option<Vec<(String, String)>> {
        Some(list.iter().map(|&(name, value)| (name.to_string(), value.to_string())).collect())
    }

    #[test]
    fn matches_fixed_paths() {
        assert_eq!(found("/scans", "/scans"), pairs(&[]));
        assert_eq!(found("/", "/"), pairs(&[]));
        assert_eq!(found("/scans", "/parcels"), None);
    }

    #[test]
    fn captures_in_order() {
        let result = found("/parcels/{code}/scans/{number}", "/parcels/CL-4821/scans/3");
        assert_eq!(result, pairs(&[("code", "CL-4821"), ("number", "3")]));
    }

    #[test]
    fn needs_the_same_number_of_segments() {
        assert_eq!(found("/parcels/{code}", "/parcels"), None);
        assert_eq!(found("/parcels/{code}", "/parcels/a/b"), None);
        assert_eq!(found("/scans", "/scans/"), None);
        assert_eq!(found("/scans/", "/scans"), None);
    }

    #[test]
    fn keeps_an_encoded_slash_in_one_segment() {
        assert_eq!(found("/shelves/{label}", "/shelves/A%2F7"), pairs(&[("label", "A/7")]));
        assert_eq!(found("/shelves/A/7", "/shelves/A%2F7"), None);
    }

    #[test]
    fn decodes_fixed_segments_too() {
        assert_eq!(found("/scans", "/sc%61ns"), pairs(&[]));
    }

    #[test]
    fn refuses_an_empty_value() {
        assert_eq!(found("/parcels/{code}", "/parcels/"), None);
    }

    #[test]
    fn refuses_a_bad_escape() {
        assert_eq!(found("/parcels/{code}", "/parcels/%4"), None);
        assert_eq!(found("/parcels/{code}", "/parcels/%FF"), None);
    }
}
