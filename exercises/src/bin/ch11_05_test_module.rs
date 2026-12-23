fn is_local(code: &str) -> bool {
    code.starts_with("LOC-")
}

mod check {
    pub fn run() -> bool {
        is_local("LOC-1") && !is_local("CL-1")
    }
}

fn main() {
    println!("{}", check::run());
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn the_rule_holds() {
        assert!(check::run());
    }

    #[test]
    fn needs_the_dash() {
        assert!(!is_local("LOCKER-2"));
    }
}
