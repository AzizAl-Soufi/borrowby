fn split_request_line(line: &[u8]) -> Option<[&[u8]; 3]> {
    let mut parts = line
        .split(|byte| byte.is_ascii_whitespace())
        .filter(|part| !part.is_empty());
    Some([parts.next()?, parts.next()?, parts.next()?])
}

fn main() {
    match split_request_line(b"GET /parcels/CL-4821 HTTP/1.1") {
        Some([method, target, version]) => {
            for part in [method, target, version] {
                println!("{}", String::from_utf8_lossy(part));
            }
        }
        None => println!("bad request line"),
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn refused(line: &str) {
        assert_eq!(split_request_line(line.as_bytes()), None, "{line:?}");
    }

    #[test]
    fn splits_a_good_line() {
        let parts = split_request_line(b"POST /scans HTTP/1.1").unwrap();
        assert_eq!(parts, [&b"POST"[..], b"/scans", b"HTTP/1.1"]);
    }

    #[test]
    fn refuses_extra_spaces() {
        refused("GET  /scans HTTP/1.1");
        refused(" GET /scans HTTP/1.1");
        refused("GET /scans HTTP/1.1 ");
    }

    #[test]
    fn refuses_the_wrong_number_of_parts() {
        refused("");
        refused("GET /scans");
        refused("GET /parcels/CL 4821 HTTP/1.1");
    }

    #[test]
    fn does_not_split_at_a_tab() {
        refused("GET\t/scans\tHTTP/1.1");
    }

    #[test]
    fn refuses_an_empty_part() {
        refused("GET  HTTP/1.1");
    }
}
