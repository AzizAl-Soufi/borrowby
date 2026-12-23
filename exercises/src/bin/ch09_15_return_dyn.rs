trait Vehicle {
    fn name(&self) -> &'static str;
}

struct Bike;
struct Van;

impl Vehicle for Bike {
    fn name(&self) -> &'static str {
        "bike"
    }
}

impl Vehicle for Van {
    fn name(&self) -> &'static str {
        "van"
    }
}

fn pick(grams: u32) -> impl Vehicle {
    if grams <= 3000 { Bike } else { Van }
}

fn main() {
    println!("{}", pick(500).name());
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn small_parcels_go_by_bike() {
        assert_eq!(pick(500).name(), "bike");
        assert_eq!(pick(3000).name(), "bike");
    }

    #[test]
    fn heavy_parcels_go_by_van() {
        assert_eq!(pick(3001).name(), "van");
    }
}
