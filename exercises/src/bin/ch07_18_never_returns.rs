fn bad_row(row: &str) {
    panic!("bad shelf row: {row}");
}

fn shelves(row: &str) -> u32 {
    let Some((_, count)) = row.split_once('=') else {
        bad_row(row)
    };
    match count.parse() {
        Ok(n) => n,
        Err(_) => bad_row(row),
    }
}

fn main() {
    println!("{}", shelves("NORTH=40"));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn reads_a_good_row() {
        assert_eq!(shelves("NORTH=40"), 40);
    }

    #[test]
    #[should_panic(expected = "bad shelf row: NORTH 40")]
    fn names_a_row_without_a_sign() {
        shelves("NORTH 40");
    }

    #[test]
    #[should_panic(expected = "bad shelf row: EAST=many")]
    fn names_a_row_with_a_bad_count() {
        shelves("EAST=many");
    }
}
