struct Entry {
    code: String,
    after: Option<usize>,
}

fn add(list: &mut Vec<Entry>, code: &str, after: Option<usize>) -> usize {
    list.push(Entry { code: code.into(), after });
    0
}

fn waits_for(list: &[Entry], id: usize) -> Option<&str> {
    None
}

fn main() {
    let mut list = Vec::new();
    let a = add(&mut list, "CL-1", None);
    let b = add(&mut list, "CL-2", Some(a));
    println!("{} {:?}", list[b].code, waits_for(&list, b));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn returns_each_position() {
        let mut list = Vec::new();
        assert_eq!(add(&mut list, "a", None), 0);
        assert_eq!(add(&mut list, "b", Some(0)), 1);
    }

    #[test]
    fn follows_the_link() {
        let mut list = Vec::new();
        add(&mut list, "a", None);
        add(&mut list, "b", None);
        let c = add(&mut list, "c", Some(1));
        assert_eq!(waits_for(&list, c), Some("b"));
        assert_eq!(waits_for(&list, 0), None);
    }
}
