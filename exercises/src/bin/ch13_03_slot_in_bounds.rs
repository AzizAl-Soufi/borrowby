trait Source {
    type Error;
    fn scan(&mut self) -> Result<String, Self::Error>;
}

struct Queue(Vec<String>);

impl Source for Queue {
    type Error = &'static str;
    fn scan(&mut self) -> Result<String, &'static str> {
        self.0.pop().ok_or("queue is empty")
    }
}

fn pair<S: Source>(source: &mut S) -> Result<(String, String), S::Error> {
    Ok((String::new(), String::new()))
}

fn main() {
    let mut queue = Queue(vec!["CL-2".into(), "CL-1".into()]);
    println!("{:?}", pair(&mut queue));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn returns_the_scans_in_order() {
        let mut q = Queue(vec!["b".into(), "a".into()]);
        assert_eq!(pair(&mut q), Ok(("a".to_string(), "b".to_string())));
    }

    #[test]
    fn passes_the_error_on() {
        assert_eq!(pair(&mut Queue(vec!["a".into()])), Err("queue is empty"));
    }
}
