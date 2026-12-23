#[derive(Debug, PartialEq)]
enum ScanError {
    NoAt(usize),
    BadCode(usize),
    BadHub(usize, String),
}

fn check(batch: &str) -> Result<usize, ScanError> {
    todo!()
}

fn main() {
    println!("{:?}", check("CL-1@NORTH"));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn counts_good_scans() {
        assert_eq!(check("CL-1@NORTH\nLOC-2@EAST"), Ok(2));
    }

    #[test]
    fn an_empty_batch_has_none() {
        assert_eq!(check(""), Ok(0));
    }

    #[test]
    fn needs_an_at_sign() {
        assert_eq!(check("CL-1@NORTH\nCL-2"), Err(ScanError::NoAt(2)));
    }

    #[test]
    fn checks_the_code_prefix() {
        assert_eq!(check("XY-1@EAST"), Err(ScanError::BadCode(1)));
        assert_eq!(check("CL1@EAST"), Err(ScanError::BadCode(1)));
    }

    #[test]
    fn names_the_unknown_hub() {
        assert_eq!(check("CL-1@WEST"), Err(ScanError::BadHub(1, String::from("WEST"))));
    }

    #[test]
    fn checks_the_code_before_the_hub() {
        assert_eq!(check("XY-1@WEST"), Err(ScanError::BadCode(1)));
    }

    #[test]
    fn stops_at_the_first_bad_line() {
        assert_eq!(check("CL-1@EAST\nbad\nXY@EAST"), Err(ScanError::NoAt(2)));
    }
}
