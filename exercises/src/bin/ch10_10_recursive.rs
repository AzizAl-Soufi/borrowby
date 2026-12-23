enum Route {
    Leg(u32, Route),
    Home,
}

fn total(route: &Route) -> u32 {
    0
}

fn main() {
    let route = Route::Leg(4, Box::new(Route::Leg(6, Box::new(Route::Home))));
    println!("{}", total(&route));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn adds_every_leg() {
        let route = Route::Leg(4, Box::new(Route::Leg(6, Box::new(Route::Home))));
        assert_eq!(total(&route), 10);
    }

    #[test]
    fn already_home() {
        assert_eq!(total(&Route::Home), 0);
    }
}
