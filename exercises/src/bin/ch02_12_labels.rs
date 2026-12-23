fn first_free(racks: [[bool; 3]; 2]) -> (usize, usize) {
    let mut found = (9, 9);
    for (r, row) in racks.iter().enumerate() {
        for (c, taken) in row.iter().enumerate() {
            if !*taken {
                found = (r, c);
                break;
            }
        }
    }
    found
}

fn main() {
    println!("{:?}", first_free([[true, false, true], [false, true, true]]));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn takes_the_first_free_slot() {
        assert_eq!(first_free([[true, false, true], [false, true, true]]), (0, 1));
    }

    #[test]
    fn looks_in_later_rows() {
        assert_eq!(first_free([[true; 3], [true, true, false]]), (1, 2));
    }

    #[test]
    fn reports_a_full_rack() {
        assert_eq!(first_free([[true; 3]; 2]), (9, 9));
    }
}
