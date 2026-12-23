enum Status {
    Sorted,
    OutForDelivery { courier: u32 },
}

fn courier_of(s: &Status) -> Option<u32> {
    None
}

fn label(s: &Status) -> String {
    String::new()
}

fn main() {
    println!("{}", label(&Status::Sorted));
    println!("{}", label(&Status::OutForDelivery { courier: 7 }));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn finds_the_courier() {
        assert_eq!(courier_of(&Status::OutForDelivery { courier: 0 }), Some(0));
        assert_eq!(courier_of(&Status::Sorted), None);
    }

    #[test]
    fn labels_both_cases() {
        assert_eq!(label(&Status::OutForDelivery { courier: 7 }), "courier 7");
        assert_eq!(label(&Status::Sorted), "unassigned");
    }
}
