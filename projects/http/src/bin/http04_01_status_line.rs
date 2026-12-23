#[derive(Debug, Clone, Copy, PartialEq)]
struct Status(u16);

impl Status {
    fn new(code: u16) -> Option<Status> {
        Some(Status(code))
    }

    fn reason(self) -> &'static str {
        match self.0 {
            200 => "OK",
            201 => "Created",
            404 => "Not Found",
            409 => "Conflict",
            _ => "",
        }
    }

    fn class(self) -> u16 {
        todo!("the first digit")
    }

    fn line(self) -> String {
        let line = format!("HTTP/1.1 {} {}", self.0, self.reason());
        format!("{}\r\n", line.trim_end())
    }
}

fn main() {
    for code in [200, 299, 700] {
        match Status::new(code) {
            Some(status) => println!("class {} {:?}", status.class(), status.line()),
            None => println!("{code} is not a status code"),
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn accepts_the_whole_range() {
        assert_eq!(Status::new(100), Some(Status(100)));
        assert_eq!(Status::new(599), Some(Status(599)));
    }

    #[test]
    fn refuses_other_numbers() {
        for code in [0, 99, 600, 999, u16::MAX] {
            assert_eq!(Status::new(code), None, "{code}");
        }
    }

    #[test]
    fn knows_the_class() {
        assert_eq!(Status(100).class(), 1);
        assert_eq!(Status(204).class(), 2);
        assert_eq!(Status(471).class(), 4);
        assert_eq!(Status(599).class(), 5);
    }

    #[test]
    fn writes_the_reason() {
        assert_eq!(Status(404).line(), "HTTP/1.1 404 Not Found\r\n");
    }

    #[test]
    fn keeps_the_space_without_a_reason() {
        assert_eq!(Status(299).line(), "HTTP/1.1 299 \r\n");
    }
}
