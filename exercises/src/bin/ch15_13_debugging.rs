macro_rules! rule {
    ($cond:expr) => {
        if $cond {
            Ok(())
        } else {
            Err(String::from("failed"))
        }
    };
}

fn main() {
    let grams = 900;
    println!("{:?}", rule!(grams < 500));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn passes_and_reports() {
        let grams = 900;
        assert_eq!(rule!(grams > 0), Ok::<(), String>(()));
        assert_eq!(rule!(grams < 500), Err("failed: grams < 500".to_string()));
    }

    #[test]
    fn the_condition_runs_once() {
        let mut calls = 0;
        let _ = rule!({
            calls += 1;
            false
        });
        assert_eq!(calls, 1);
    }
}
