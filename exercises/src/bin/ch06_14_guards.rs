fn action(locker: (u32, bool, u32)) -> &'static str {
    match locker {
        (_, true, _) => "close",
        _ => "ok",
    }
}

fn main() {
    println!("{}", action((4, true, 0)));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn an_open_empty_locker() {
        assert_eq!(action((1, true, 0)), "report");
    }

    #[test]
    fn an_open_locker() {
        assert_eq!(action((1, true, 1)), "close");
    }

    #[test]
    fn too_many_parcels() {
        assert_eq!(action((2, false, 2)), "check");
    }

    #[test]
    fn all_good() {
        assert_eq!(action((3, false, 1)), "ok");
        assert_eq!(action((3, false, 0)), "ok");
    }
}
