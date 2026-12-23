#[derive(Debug, PartialEq)]
enum Method {
    Get,
    Head,
    Post,
    Put,
    Delete,
    Other(String),
}

fn is_token(bytes: &[u8]) -> bool {
    !bytes.is_empty()
        && bytes.iter().all(|&byte| {
            byte.is_ascii_alphanumeric()
                || matches!(byte, b'!' | b'#' | b'$' | b'%' | b'&' | b'\'' | b'*' | b'+')
                || matches!(byte, b'-' | b'.' | b'^' | b'_' | b'`' | b'|' | b'~')
        })
}

impl Method {
    fn parse(bytes: &[u8]) -> Option<Method> {
        let name = String::from_utf8_lossy(bytes).to_ascii_uppercase();
        Some(match name.as_str() {
            "GET" => Method::Get,
            _ => Method::Other(name),
        })
    }

    fn name(&self) -> &str {
        match self {
            Method::Get => "GET",
            Method::Head => "HEAD",
            Method::Post => "POST",
            Method::Put => "PUT",
            Method::Delete => "DELETE",
            Method::Other(name) => name,
        }
    }
}

fn main() {
    for bytes in [&b"GET"[..], b"get", b"PATCH", b"G T"] {
        match Method::parse(bytes) {
            Some(method) => println!("{method:?} is sent as {}", method.name()),
            None => println!("not a method"),
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn knows_the_five_methods() {
        let known = [Method::Get, Method::Head, Method::Post, Method::Put, Method::Delete];
        for method in known {
            assert_eq!(Method::parse(method.name().as_bytes()), Some(method));
        }
    }

    #[test]
    fn keeps_an_unknown_method() {
        assert_eq!(Method::parse(b"PATCH"), Some(Method::Other("PATCH".to_string())));
    }

    #[test]
    fn is_case_sensitive() {
        assert_eq!(Method::parse(b"get"), Some(Method::Other("get".to_string())));
        assert_eq!(Method::parse(b"Post"), Some(Method::Other("Post".to_string())));
    }

    #[test]
    fn refuses_what_is_not_a_token() {
        for bytes in [&b""[..], b"G T", b"GET:", b"G\xff"] {
            assert_eq!(Method::parse(bytes), None, "{bytes:?}");
        }
    }
}
