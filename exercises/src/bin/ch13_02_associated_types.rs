trait Reading {
    type Value;
    fn read(&self) -> Self::Value;
}

struct Scale(u32);
struct Scanner(String);

impl Reading for Scale {
    fn read(&self) -> u32 {
        self.0
    }
}

fn main() {
    println!("{}", Scale(900).read());
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn each_device_has_its_own_value() {
        let grams = Scale(900).read();
        assert_eq!(grams, 900u32);
        let code = Scanner("CL-4821".to_string()).read();
        assert_eq!(code, String::from("CL-4821"));
    }
}
