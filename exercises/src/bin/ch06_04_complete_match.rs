enum Status {
    Received,
    Sorted,
    Delivered,
}

fn board(s: Status) -> &'static str {
    match s {
        Status::Received => "new",
        Status::Sorted => "shelved",
    }
}

fn main() {
    println!("{}", board(Status::Delivered));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn names_every_status() {
        assert_eq!(board(Status::Received), "new");
        assert_eq!(board(Status::Sorted), "shelved");
        assert_eq!(board(Status::Delivered), "done");
    }
}
