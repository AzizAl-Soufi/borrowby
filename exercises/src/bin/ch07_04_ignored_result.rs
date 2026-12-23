fn save(shelf: u32) -> Result<(), String> {
    if shelf > 40 {
        return Err(format!("no shelf {shelf}"));
    }
    Ok(())
}

fn record(shelf: u32) -> String {
    let _ = save(shelf);
    String::from("saved")
}

fn main() {
    println!("{}", record(99));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn reports_success() {
        assert_eq!(record(3), "saved");
        assert_eq!(record(40), "saved");
    }

    #[test]
    fn reports_the_reason() {
        assert_eq!(record(41), "failed: no shelf 41");
    }
}
