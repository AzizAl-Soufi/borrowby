trait Label {
    fn label(&self) -> String;
}

struct Courier {
    id: u32,
}

impl Label for Courier {
    fn label(&self) -> String {
        format!("courier {}", self.id)
    }
}

fn log_line(item: &Courier) -> String {
    item.label()
}

fn main() {
    println!("{}", log_line(&Courier { id: 31 }));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn logs_a_courier() {
        assert_eq!(log_line(&Courier { id: 31 }), "[courier 31]");
    }

    #[test]
    fn logs_a_hub_name() {
        assert_eq!(log_line(&String::from("NORTH")), "[hub NORTH]");
    }
}
