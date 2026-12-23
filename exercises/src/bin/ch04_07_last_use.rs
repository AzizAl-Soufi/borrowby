fn arrive(shelf: &mut Vec<String>) -> (String, usize) {
    let first = &shelf[0];
    shelf.push(String::from("CL-new"));
    (first.clone(), shelf.len())
}

fn main() {
    let mut shelf = vec![String::from("CL-1")];
    println!("{:?}", arrive(&mut shelf));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn reports_and_adds() {
        let mut shelf = vec![String::from("CL-1"), String::from("CL-2")];
        assert_eq!(arrive(&mut shelf), (String::from("CL-1"), 3));
        assert_eq!(shelf[2], "CL-new");
    }
}
