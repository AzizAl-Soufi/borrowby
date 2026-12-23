struct Customer {
    id: u32,
    name: String,
}

fn same_person(a: &Customer, b: &Customer) -> bool {
    a == b
}

fn main() {
    let a = Customer { id: 1, name: String::from("Bo") };
    let b = Customer { id: 1, name: String::from("Bo L") };
    println!("{} {} {}", same_person(&a, &b), a.name, b.name);
}

#[cfg(test)]
mod tests {
    use super::*;

    fn customer(id: u32, name: &str) -> Customer {
        Customer { id, name: name.to_string() }
    }

    #[test]
    fn the_same_id_is_the_same_person() {
        assert!(same_person(&customer(1, "Bo"), &customer(1, "Bo L")));
    }

    #[test]
    fn a_different_id_is_not() {
        assert!(!same_person(&customer(1, "Bo"), &customer(2, "Bo")));
    }
}
