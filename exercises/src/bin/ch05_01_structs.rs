// declare Courier here

fn hire(id: u32, name: &str) -> Courier {
    todo!()
}

fn main() {
    let c = hire(7, "Ada");
    println!("{} {}", c.id, c.name);
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn fills_both_fields() {
        let c = hire(7, "Ada");
        assert_eq!(c.id, 7);
        assert_eq!(c.name, "Ada");
    }
}
