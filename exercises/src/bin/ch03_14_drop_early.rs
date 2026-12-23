fn close_day(mut sheet: String) -> usize {
    sheet.push_str(" closed");
    drop(sheet);
    let size = sheet.len();
    size
}

fn main() {
    println!("{}", close_day(String::from("Monday")));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn measures_the_closed_sheet() {
        assert_eq!(close_day(String::from("Monday")), 13);
        assert_eq!(close_day(String::new()), 7);
    }
}
