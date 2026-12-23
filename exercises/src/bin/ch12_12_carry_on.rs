fn check(weights: &str) -> String {
    let mut out = Vec::new();
    for line in weights.lines() {
        let Ok(grams) = line.parse::<u32>() else {
            return format!("bad {line}");
        };
        out.push(format!("ok {grams}"));
    }
    out.join("\n")
}

fn main() {
    println!("{}", check("250\n9x\n40"));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn keeps_going_after_a_bad_line() {
        assert_eq!(check("250\n9x\n40"), "ok 250\nbad 9x\nok 40");
    }

    #[test]
    fn handles_no_lines() {
        assert_eq!(check(""), "");
    }
}
