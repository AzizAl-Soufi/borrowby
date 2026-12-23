fn busiest(week: [u32; 7]) -> (u32, u32) {
    let low = 0;
    let high = 0;
    (low, high)
}

fn main() {
    println!("{:?}", busiest([40, 52, 61, 38, 70, 22, 15]));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn finds_both_ends() {
        assert_eq!(busiest([40, 52, 61, 38, 70, 22, 15]), (15, 70));
    }

    #[test]
    fn a_flat_week() {
        assert_eq!(busiest([9; 7]), (9, 9));
    }

    #[test]
    fn the_first_day_can_win() {
        assert_eq!(busiest([99, 9, 9, 9, 9, 9, 9]), (9, 99));
    }
}
