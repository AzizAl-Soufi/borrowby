// Turns a count of days since 1 January 1970 into (year, month, day).
fn civil_from_days(days: u64) -> (u64, u64, u64) {
    // Count from 1 March of year 0, so that the leap day comes last in its year.
    let days = days + 719_468;
    let era = days / 146_097; // whole cycles of 400 years
    let day = days % 146_097;
    let year = (day - day / 1460 + day / 36_524 - day / 146_096) / 365;
    let day = day - (365 * year + year / 4 - year / 100); // day of that year
    let march = (5 * day + 2) / 153; // 0 is March
    let month = if march < 10 { march + 3 } else { march - 9 };
    let year = era * 400 + year + u64::from(month <= 2);
    (year, month, day - (153 * march + 2) / 5 + 1)
}

fn http_date(seconds: u64) -> String {
    todo!("weekday, date, time")
}

fn main() {
    println!("{:?}", civil_from_days(0));
    println!("{}", http_date(784_111_777));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn matches_the_example() {
        assert_eq!(http_date(784_111_777), "Sun, 06 Nov 1994 08:49:37 GMT");
    }

    #[test]
    fn starts_on_a_thursday() {
        assert_eq!(http_date(0), "Thu, 01 Jan 1970 00:00:00 GMT");
    }

    #[test]
    fn knows_leap_days() {
        assert_eq!(http_date(951_782_400), "Tue, 29 Feb 2000 00:00:00 GMT");
        assert_eq!(http_date(1_709_164_800), "Thu, 29 Feb 2024 00:00:00 GMT");
        assert_eq!(civil_from_days(47_541), (2100, 3, 1));
    }

    #[test]
    fn ends_a_year() {
        assert_eq!(http_date(946_684_799), "Fri, 31 Dec 1999 23:59:59 GMT");
        assert_eq!(http_date(946_684_800), "Sat, 01 Jan 2000 00:00:00 GMT");
    }

    #[test]
    fn names_every_day_of_a_week() {
        let names: Vec<String> = (0..7).map(|day| http_date(day * 86_400)[..3].to_string()).collect();
        assert_eq!(names, ["Thu", "Fri", "Sat", "Sun", "Mon", "Tue", "Wed"]);
    }
}
