fn postage(grams: u32) -> u32 {
    if grams == 0 {
        0
    } else if grams < 2000 {
        50
    } else {
        90
    }
}

fn main() {
    println!("{}", postage(2000));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn nothing_is_free() {
        assert_eq!(postage(0), 0);
    }

    #[test]
    fn light_parcels_cost_50() {
        assert_eq!(postage(1), 50);
    }

    #[test]
    fn the_limit_is_still_light() {
        assert_eq!(postage(2000), 50);
    }

    #[test]
    fn one_past_the_limit_costs_90() {
        assert_eq!(postage(2001), 90);
    }
}
