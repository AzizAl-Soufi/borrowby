macro_rules! statuses {
    ($name:ident { $($variant:ident = $code:literal, $label:literal);* $(;)? }) => {
        #[derive(Debug, Clone, Copy, PartialEq)]
        enum $name {
            $($variant),*
        }
    };
}

statuses!(Status { Received = 1, "received"; Sorted = 2, "sorted"; });

fn main() {
    println!("{:?}", Status::from_code(2));
}

#[cfg(test)]
mod tests {
    use super::*;

    statuses!(Trip { Booked = 10, "booked"; Moving = 30, "moving"; Done = 20, "done" });

    #[test]
    fn counts_the_variants() {
        assert_eq!(Status::COUNT, 2);
        assert_eq!(Trip::COUNT, 3);
    }

    #[test]
    fn gives_codes() {
        assert_eq!(Status::Sorted.code(), 2);
        assert_eq!(Trip::Moving.code(), 30);
    }

    #[test]
    fn gives_labels() {
        assert_eq!(Status::Received.label(), "received");
        assert_eq!(Trip::Done.label(), "done");
    }

    #[test]
    fn reads_a_code() {
        assert_eq!(Trip::from_code(20), Some(Trip::Done));
        assert_eq!(Status::from_code(1), Some(Status::Received));
    }

    #[test]
    fn unknown_codes_give_none() {
        assert_eq!(Trip::from_code(0), None);
        assert_eq!(Status::from_code(3), None);
    }

    #[test]
    fn next_follows_the_list_order() {
        assert_eq!(Trip::Booked.next(), Some(Trip::Moving));
        assert_eq!(Trip::Moving.next(), Some(Trip::Done));
    }

    #[test]
    fn the_last_has_no_next() {
        assert_eq!(Trip::Done.next(), None);
        assert_eq!(Status::Sorted.next(), None);
    }
}
