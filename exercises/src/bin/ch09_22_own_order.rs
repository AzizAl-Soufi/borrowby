use std::cmp::Ordering;

#[derive(Debug, PartialEq, Eq, PartialOrd, Ord)]
struct Ticket {
    code: String,
    priority: u8,
}

fn main() {
    let mut list = vec![
        Ticket { code: "CL-1".to_string(), priority: 1 },
        Ticket { code: "CL-2".to_string(), priority: 9 },
    ];
    list.sort();
    println!("{}", list[0].code);
}

#[cfg(test)]
mod tests {
    use super::*;

    fn sorted(rows: &[(&str, u8)]) -> Vec<String> {
        let mut list: Vec<Ticket> = rows
            .iter()
            .map(|&(code, priority)| Ticket { code: code.to_string(), priority })
            .collect();
        list.sort();
        list.into_iter().map(|t| t.code).collect()
    }

    #[test]
    fn urgent_first() {
        assert_eq!(sorted(&[("a", 1), ("b", 3), ("c", 2)]), ["b", "c", "a"]);
    }

    #[test]
    fn ties_go_by_code() {
        assert_eq!(sorted(&[("c", 5), ("a", 5), ("d", 9), ("b", 5)]), ["d", "a", "b", "c"]);
    }

    #[test]
    fn comparisons_agree() {
        let low = Ticket { code: "a".to_string(), priority: 1 };
        let high = Ticket { code: "b".to_string(), priority: 2 };
        assert_eq!(high.cmp(&low), Ordering::Less);
        assert_eq!(high.partial_cmp(&low), Some(Ordering::Less));
    }
}
