struct Parcel {
    grams: u32,
    note: String,
}

fn repack(p: &Parcel, extra: u32) {
    p.grams += extra;
}

fn main() {
    let p = Parcel { grams: 900, note: String::from("books") };
    repack(&p, 50);
    println!("{} {}", p.grams, p.note);
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn changes_both_fields() {
        let mut p = Parcel { grams: 100, note: String::from("glass") };
        repack(&mut p, 25);
        assert_eq!(p.grams, 125);
        assert_eq!(p.note, "glass (repacked)");
    }
}
