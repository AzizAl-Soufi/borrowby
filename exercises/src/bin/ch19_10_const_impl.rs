struct Rack<const R: usize, const C: usize> {
    cells: [[u32; C]; R],
}

impl<const R: usize, const C: usize> Rack<R, C> {
    fn row_totals(&self) -> [u32; R] {
        [0; R]
    }
}

fn main() {
    let rack = Rack { cells: [[1, 2], [3, 4]] };
    println!("{:?}", rack.row_totals());
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn one_total_per_row() {
        let rack = Rack { cells: [[1, 2, 3], [4, 5, 6]] };
        assert_eq!(rack.row_totals(), [6, 15]);
    }

    #[test]
    fn empty_rows_total_zero() {
        let rack: Rack<2, 0> = Rack { cells: [[], []] };
        assert_eq!(rack.row_totals(), [0, 0]);
    }
}
