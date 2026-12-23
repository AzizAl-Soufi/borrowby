fn free_run(wall: [bool; 8], wanted: u32) -> (bool, usize) {
    todo!()
}

fn main() {
    println!("{:?}", free_run([false; 8], 2));
}

#[cfg(test)]
mod tests {
    use super::*;

    const WALL: [bool; 8] = [true, false, true, false, false, false, true, false];

    #[test]
    fn finds_a_run_of_three() {
        assert_eq!(free_run(WALL, 3), (true, 3));
    }

    #[test]
    fn one_locker_is_the_first_free() {
        assert_eq!(free_run(WALL, 1), (true, 1));
    }

    #[test]
    fn no_run_of_four() {
        assert_eq!(free_run(WALL, 4), (false, 0));
    }

    #[test]
    fn an_empty_wall_fits_all() {
        assert_eq!(free_run([false; 8], 8), (true, 0));
    }

    #[test]
    fn more_than_the_wall_holds() {
        assert_eq!(free_run([false; 8], 9), (false, 0));
    }

    #[test]
    fn a_run_at_the_end() {
        assert_eq!(free_run([true, true, true, true, true, true, false, false], 2), (true, 6));
    }

    #[test]
    fn a_full_wall() {
        assert_eq!(free_run([true; 8], 1), (false, 0));
    }
}
