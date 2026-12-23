#[allow(dead_code)]
enum Payment {
    Cash { cents: u32 },
    Card { cents: u32, last4: u16 },
}

fn total(a: &Payment, b: &Payment) -> u32 {
    a.cents + b.cents
}

fn main() {
    let a = Payment::Cash { cents: 300 };
    let b = Payment::Card { cents: 450, last4: 4242 };
    println!("{}", total(&a, &b));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn adds_cash_and_card() {
        let a = Payment::Cash { cents: 300 };
        let b = Payment::Card { cents: 450, last4: 1 };
        assert_eq!(a.cents(), 300);
        assert_eq!(total(&a, &b), 750);
    }
}
