fn slot_count(columns: usize, rows: usize) -> usize {
    columns * rows
}

const SLOTS: usize = slot_count(6, 4);

fn empty_wall() -> [bool; SLOTS] {
    [false; SLOTS]
}

fn main() {
    println!("{}", empty_wall().len());
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn the_wall_has_every_slot() {
        assert_eq!(empty_wall().len(), 24);
    }

    #[test]
    fn works_while_running_too() {
        let columns = std::hint::black_box(3);
        assert_eq!(slot_count(columns, 5), 15);
    }
}
