fn choose(accept: Option<&str>, offers: &[&str]) -> Option<usize> {
    todo!()
}

fn main() {
    let offers = ["text/html", "application/json"];
    println!("{:?}", choose(Some("application/json, text/html;q=0.8"), &offers));
    println!("{:?}", choose(Some("image/png"), &offers));
}

#[cfg(test)]
mod tests {
    use super::*;

    const OFFERS: [&str; 3] = ["text/html", "application/json", "text/plain"];

    fn pick(accept: &str) -> Option<usize> {
        choose(Some(accept), &OFFERS)
    }

    #[test]
    fn takes_the_first_offer_without_a_header() {
        assert_eq!(choose(None, &OFFERS), Some(0));
        assert_eq!(choose(None, &[]), None);
        assert_eq!(pick(""), None);
    }

    #[test]
    fn prefers_the_higher_quality() {
        assert_eq!(pick("text/html;q=0.8, application/json"), Some(1));
        assert_eq!(pick("text/html;q=0.001, text/plain;q=0.002"), Some(2));
        assert_eq!(pick("image/png"), None);
    }

    #[test]
    fn understands_wildcards() {
        assert_eq!(pick("*/*"), Some(0));
        assert_eq!(pick("application/*"), Some(1));
    }

    #[test]
    fn lets_the_specific_range_win() {
        assert_eq!(pick("text/*;q=0.9, text/html;q=0.1, */*;q=0.5"), Some(2));
        assert_eq!(pick("text/html;q=0.2, text/html;q=1, application/json;q=0.5"), Some(1));
    }

    #[test]
    fn leaves_out_quality_zero() {
        assert_eq!(pick("*/*, text/html;q=0"), Some(1));
        assert_eq!(pick("*/*;q=0.000"), None);
    }

    #[test]
    fn breaks_ties_by_offer_order() {
        assert_eq!(pick("text/plain, application/json"), Some(1));
    }

    #[test]
    fn ignores_case_spaces_and_other_parameters() {
        assert_eq!(pick(" TEXT/Plain ;\tcharset=utf-8 ; Q=1. , text/html;q=0.5"), Some(2));
        assert_eq!(pick("application/json;q=0.5;q=1, text/plain;q=0.7"), Some(2));
    }

    #[test]
    fn skips_a_bad_quality() {
        for bad in ["1.5", "1.001", "0.1234", ".5", "2", "+1", "0.+5", "x", ""] {
            let accept = format!("text/html;q={bad}, text/plain;q=0.1");
            assert_eq!(pick(&accept), Some(2), "{bad:?}");
        }
    }

    #[test]
    fn skips_a_bad_range() {
        for bad in ["text", "/html", "text/", "*/html", "text /html", "text/html/x"] {
            let accept = format!("{bad}, application/json;q=0.1");
            assert_eq!(pick(&accept), Some(1), "{bad:?}");
        }
    }
}
