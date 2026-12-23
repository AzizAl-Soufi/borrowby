fn check_content_type(value: Option<&str>) -> Result<(), u16> {
    if value == Some("text/plain") { Ok(()) } else { Err(415) }
}

fn main() {
    for value in ["text/plain;charset=UTF-8", "application/json"] {
        println!("{value}: {:?}", check_content_type(Some(value)));
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn accepts_plain_text_in_any_case() {
        for value in ["text/plain", "Text/Plain", "TEXT/PLAIN "] {
            assert_eq!(check_content_type(Some(value)), Ok(()), "{value}");
        }
    }

    #[test]
    fn accepts_utf_8_as_charset() {
        for value in ["text/plain;charset=UTF-8", "Text/Plain; charset=utf-8", "text/plain ; Charset=\"Utf-8\""] {
            assert_eq!(check_content_type(Some(value)), Ok(()), "{value}");
        }
    }

    #[test]
    fn ignores_other_parameters() {
        assert_eq!(check_content_type(Some("text/plain; format=flowed; charset=utf-8")), Ok(()));
        assert_eq!(check_content_type(Some("text/plain;")), Ok(()));
    }

    #[test]
    fn refuses_another_charset() {
        assert_eq!(check_content_type(Some("text/plain; charset=iso-8859-1")), Err(415));
        assert_eq!(check_content_type(Some("text/plain; format=flowed; charset=utf-16")), Err(415));
    }

    #[test]
    fn refuses_other_types_and_nothing() {
        for value in ["application/json", "text/plainer", "text/html; charset=utf-8", ""] {
            assert_eq!(check_content_type(Some(value)), Err(415), "{value}");
        }
        assert_eq!(check_content_type(None), Err(415));
    }
}
