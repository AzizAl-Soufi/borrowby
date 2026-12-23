macro_rules! round_step {
    ($plan:ident;) => {};
    ($plan:ident; route $hub:ident stops $stops:literal; $($rest:tt)*) => {
        $plan.push((stringify!($hub), $stops));
        round_step!($plan; $($rest)*);
    };
}

macro_rules! round {
    ($($body:tt)*) => {{
        #[allow(unused_mut)]
        let mut plan: Vec<(&str, u32)> = Vec::new();
        round_step!(plan; $($body)*);
        plan
    }};
}

fn main() {
    let plan = round! {
        route NORTH stops 4;
        pickup at EAST;
    };
    println!("{plan:?}");
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn keeps_routes_and_pickups_in_order() {
        let plan = round! {
            pickup at EAST;
            route NORTH stops 4;
            pickup at WEST;
        };
        assert_eq!(plan, [("EAST", 1), ("NORTH", 4), ("WEST", 1)]);
    }

    #[test]
    fn cancel_removes_earlier_entries_only() {
        let plan = round! {
            route NORTH stops 4;
            route EAST stops 2;
            pickup at NORTH;
            cancel NORTH;
            pickup at NORTH;
        };
        assert_eq!(plan, [("EAST", 2), ("NORTH", 1)]);
    }

    #[test]
    fn statements_after_a_cancel_still_count() {
        let plan = round! {
            cancel WEST;
            route WEST stops 3;
        };
        assert_eq!(plan, [("WEST", 3)]);
    }

    #[test]
    fn an_empty_round_works() {
        assert!(round!().is_empty());
    }
}
