fn urgent(note: &String) -> String {
    note.push('!');
    note.clone()
}

fn main() {
    let note = String::from("ring twice");
    println!("{} / {note}", urgent(&note));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn returns_a_marked_copy() {
        let note = String::from("fragile");
        assert_eq!(urgent(&note), "fragile!");
        assert_eq!(note, "fragile");
    }
}
