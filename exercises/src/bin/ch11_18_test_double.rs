use std::cell::RefCell;
use std::collections::HashMap;

trait Carrier {
    fn price_cents(&self, city: &str) -> Option<u64>;
}

struct FakeCarrier {
    prices: HashMap<String, u64>,
    calls: RefCell<Vec<String>>,
}

impl Carrier for FakeCarrier {
    fn price_cents(&self, city: &str) -> Option<u64> {
        // record the city, then look up its price
        None
    }
}

fn quote(carrier: &impl Carrier, cities: &[&str]) -> Option<u64> {
    let mut total = 0;
    for &city in cities {
        total += carrier.price_cents(city)?;
    }
    Some(total)
}

fn main() {
    let fake = FakeCarrier {
        prices: HashMap::from([("Lund".to_string(), 900)]),
        calls: RefCell::new(Vec::new()),
    };
    println!("{:?}", quote(&fake, &["Lund", "Lund"]));
    println!("{}", fake.calls.borrow().len());
}

#[cfg(test)]
mod tests {
    use super::*;

    fn fake() -> FakeCarrier {
        FakeCarrier {
            prices: HashMap::from([("Lund".to_string(), 900), ("Umea".to_string(), 1500)]),
            calls: RefCell::new(Vec::new()),
        }
    }

    #[test]
    fn adds_every_parcel() {
        assert_eq!(quote(&fake(), &["Lund", "Umea", "Lund"]), Some(3300));
        assert_eq!(quote(&fake(), &[]), Some(0));
    }

    #[test]
    fn asks_once_for_each_city() {
        let carrier = fake();
        quote(&carrier, &["Lund", "Umea", "Lund", "Lund"]);
        assert_eq!(*carrier.calls.borrow(), ["Lund", "Umea"]);
    }

    #[test]
    fn an_unknown_city_gives_no_quote() {
        assert_eq!(quote(&fake(), &["Lund", "Oslo"]), None);
    }
}
