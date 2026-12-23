fn check_set(args: &[&str]) -> String {
    match args {
        [code] => format!("{code} needs a status"),
        [code, status] => format!("{code} is {status}"),
    }
}

fn main() {
    println!("{}", check_set(&["CL-4821", "sorted"]));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn answers_every_length() {
        assert_eq!(check_set(&[]), "missing code");
        assert_eq!(check_set(&["CL-1"]), "CL-1 needs a status");
        assert_eq!(check_set(&["CL-1", "sorted"]), "CL-1 is sorted");
        assert_eq!(check_set(&["CL-1", "in", "van"]), "too many words");
        assert_eq!(check_set(&["a", "b", "c", "d"]), "too many words");
    }
}
