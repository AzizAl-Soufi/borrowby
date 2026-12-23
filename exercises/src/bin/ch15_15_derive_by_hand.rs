#[derive(Debug, PartialEq)]
struct Scan {
    code: String,
    hub: String,
    minute: u32,
}

fn main() {
    let a = Scan { code: "CL-4821".into(), hub: "NORTH".into(), minute: 5 };
    let b = Scan { code: "CL-4821".into(), hub: "NORTH".into(), minute: 9 };
    println!("{} {} {}", a == b, a.minute, b.minute);
}

#[cfg(test)]
mod tests {
    use super::*;

    fn scan(code: &str, hub: &str, minute: u32) -> Scan {
        Scan { code: code.into(), hub: hub.into(), minute }
    }

    #[test]
    fn time_is_ignored() {
        assert_eq!(scan("a", "N", 1), scan("a", "N", 2));
    }

    #[test]
    fn code_and_hub_still_count() {
        assert_ne!(scan("a", "N", 1), scan("b", "N", 1));
        assert_ne!(scan("a", "N", 1), scan("a", "E", 1));
    }
}
