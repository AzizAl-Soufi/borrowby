fn check_value(value: &[u8]) -> Result<&[u8], String> {
    if value.is_ascii() && !value.contains(&b'\n') {
        Ok(value)
    } else {
        Err(String::from_utf8_lossy(value).into_owned())
    }
}

fn main() {
    println!("{:?}", check_value(b"depot\r\n\0"));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn accepts_text_tabs_and_high_bytes() {
        for value in [&b"text/plain; q=1"[..], b"a\tb", b"K\xc3\xb6ln", b"\x80\xff", b"~", b""] {
            assert_eq!(check_value(value), Ok(value));
        }
    }

    #[test]
    fn refuses_cr_lf_and_nul() {
        for value in [&b"a\rb"[..], b"a\nb", b"a\0b"] {
            assert!(check_value(value).is_err(), "{value:?}");
        }
    }

    #[test]
    fn refuses_every_other_control_byte() {
        for byte in (0..32u8).chain([127]).filter(|&byte| byte != b'\t') {
            assert!(check_value(&[b'a', byte]).is_err(), "{byte}");
        }
    }

    #[test]
    fn reports_the_value_escaped() {
        assert_eq!(check_value(b"a\r\n\x1b\xf6"), Err(r"a\r\n\x1b\xf6".to_string()));
    }
}
