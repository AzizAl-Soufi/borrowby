fn is_token(bytes: &[u8]) -> bool {
    bytes.iter().all(|byte| byte.is_ascii_graphic())
}

fn main() {
    for name in ["GET", "Content-Length", "Host:"] {
        println!("{name} {}", is_token(name.as_bytes()));
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn accepts_common_names() {
        for name in ["GET", "Host", "Content-Length", "X-Scan-2"] {
            assert!(is_token(name.as_bytes()), "{name}");
        }
    }

    #[test]
    fn accepts_all_the_marks() {
        assert!(is_token(b"!#$%&'*+-.^_`|~"));
    }

    #[test]
    fn refuses_the_delimiters() {
        for &byte in b"\"(),/:;<=>?@[\\]{}" {
            assert!(!is_token(&[b'a', byte]), "{}", byte as char);
        }
    }

    #[test]
    fn refuses_spaces_controls_and_high_bytes() {
        for byte in [b' ', b'\t', b'\r', 0, 127, 200] {
            assert!(!is_token(&[b'a', byte]), "{byte}");
        }
    }

    #[test]
    fn refuses_an_empty_name() {
        assert!(!is_token(b""));
    }
}
