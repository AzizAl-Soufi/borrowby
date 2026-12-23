fn stops_text(stops: u32) -> String {
    if stops == 0 {
        "Arriving"
    } else {
        format!("{stops} stops")
    }
}

fn main() {
    println!("{}", stops_text(4));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn arriving() {
        assert_eq!(stops_text(0), "Arriving");
    }

    #[test]
    fn one_stop() {
        assert_eq!(stops_text(1), "1 stop");
    }

    #[test]
    fn many_stops() {
        assert_eq!(stops_text(4), "4 stops");
    }
}
