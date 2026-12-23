fn stamp(label: String, hub: &str) -> String {
    label
}

fn main() {
    let label = stamp(String::from("CL-4821"), "NORTH");
    println!("{label}");
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn stamps_the_hub() {
        assert_eq!(stamp(String::from("CL-4821"), "NORTH"), "CL-4821/NORTH");
        assert_eq!(stamp(String::new(), "EAST"), "/EAST");
    }
}
