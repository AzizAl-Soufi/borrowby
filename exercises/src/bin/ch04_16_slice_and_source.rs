fn take_hub(buffer: &mut String) -> String {
    let hub = &buffer[buffer.len() - 5..];
    buffer.clear();
    hub.to_string()
}

fn main() {
    let mut buffer = String::from("CL-4821@NORTH");
    println!("{} [{buffer}]", take_hub(&mut buffer));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn takes_the_hub_and_empties() {
        let mut buffer = String::from("CL-4821@NORTH");
        assert_eq!(take_hub(&mut buffer), "NORTH");
        assert!(buffer.is_empty());
    }
}
