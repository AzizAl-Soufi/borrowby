#[derive(Debug, PartialEq)]
enum FieldError { EarlySpace, Folded, BadName }

fn parse_fields(lines: &[&str]) -> Result<Vec<(String, String)>, FieldError> {
    let mut fields = Vec::new();
    for line in lines {
        let Some((name, value)) = line.split_once(':') else { continue };
        fields.push((name.trim().to_string(), value.trim().to_string()));
    }
    Ok(fields)
}

fn main() {
    let lines = ["Host: depot.crateline.example", " Content-Length: 0"];
    println!("{:?}", parse_fields(&lines));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn reads_ordinary_fields() {
        let found = parse_fields(&["Host: depot", "Content-Length:\t13 "]).unwrap();
        assert_eq!(found[0], ("Host".to_string(), "depot".to_string()));
        assert_eq!(found[1], ("Content-Length".to_string(), "13".to_string()));
    }

    #[test]
    fn refuses_space_before_the_first_field() {
        assert_eq!(parse_fields(&[" Host: depot"]), Err(FieldError::EarlySpace));
        assert_eq!(parse_fields(&["\tHost: depot"]), Err(FieldError::EarlySpace));
    }

    #[test]
    fn refuses_a_folded_line() {
        for next in [" next to the red bin", "\tmore", " Content-Length: 0", "   "] {
            assert_eq!(parse_fields(&["X-Note: a", next]), Err(FieldError::Folded), "{next:?}");
        }
    }

    #[test]
    fn refuses_space_around_the_name() {
        for line in ["Content-Length : 5", "Content-Length\t: 5", "Content Length: 5"] {
            assert_eq!(parse_fields(&[line]), Err(FieldError::BadName), "{line:?}");
        }
    }

    #[test]
    fn refuses_a_line_without_a_name_or_colon() {
        assert_eq!(parse_fields(&["no colon here"]), Err(FieldError::BadName));
        assert_eq!(parse_fields(&[": value"]), Err(FieldError::BadName));
    }
}
