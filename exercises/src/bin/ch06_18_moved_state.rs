enum Gate {
    Shut,
    Moving,
    Open,
}

fn press(gate: Gate) -> Gate {
    match gate {
        Gate::Shut => Gate::Moving,
        Gate::Moving => Gate::Open,
        Gate::Open => Gate::Shut,
    }
}

fn twice(start: Gate) -> Gate {
    let first = press(start);
    press(start)
}

fn is_open(gate: &Gate) -> bool {
    false
}

fn main() {
    println!("{}", is_open(&twice(Gate::Shut)));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn two_presses_open_a_shut_gate() {
        assert!(is_open(&twice(Gate::Shut)));
    }

    #[test]
    fn other_starts() {
        assert!(matches!(twice(Gate::Moving), Gate::Shut));
        assert!(matches!(twice(Gate::Open), Gate::Moving));
        assert!(!is_open(&Gate::Moving));
    }
}
