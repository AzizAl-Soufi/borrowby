#[derive(Debug, Clone, Copy, PartialEq)]
struct Money {
    cents: u64,
}

fn total(lines: &[Money]) -> Money {
    lines.iter().fold(Money { cents: 0 }, |sum, &line| sum + line)
}

fn main() {
    println!("{:?}", total(&[Money { cents: 250 }, Money { cents: 100 }]));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn adds_lines() {
        let lines = [Money { cents: 250 }, Money { cents: 100 }];
        assert_eq!(total(&lines), Money { cents: 350 });
    }

    #[test]
    fn starts_at_zero() {
        assert_eq!(total(&[]), Money::default());
        assert_eq!(Money::default().cents, 0);
    }
}
