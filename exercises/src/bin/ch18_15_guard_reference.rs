use std::sync::Mutex;

fn next_courier(line: &Mutex<Vec<String>>) -> Option<&str> {
    line.lock().unwrap().first().map(|s| s.as_str())
}

fn main() {
    let line = Mutex::new(vec!["Ada".to_string()]);
    println!("{:?}", next_courier(&line));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn copies_the_name_out() {
        let line = Mutex::new(vec!["Ada".to_string(), "Ben".to_string()]);
        let first = next_courier(&line);
        line.lock().unwrap().clear();
        assert_eq!(first, Some("Ada".to_string()));
        assert_eq!(next_courier(&line), None);
    }
}
