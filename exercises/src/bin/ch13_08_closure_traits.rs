fn send<F: Fn() -> String>(message: F) -> String {
    format!("sent: {}", message())
}

fn farewell(courier: String) -> String {
    send(move || courier)
}

fn main() {
    println!("{}", farewell(String::from("Noor")));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn sends_the_text() {
        assert_eq!(farewell("Ada".to_string()), "sent: Ada");
    }
}
