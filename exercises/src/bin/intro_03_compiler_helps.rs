enum Vehicle {
    Van,
    Truck,
    Bike,
}

fn capacity(vehicle: Vehicle) -> u32 {
    match vehicle {
        Vehicle::Van => 80,
        Vehicle::Truck => 400,
    }
}

fn main() {
    println!("{}", capacity(Vehicle::Van));
    println!("{}", capacity(Vehicle::Truck));
    println!("{}", capacity(Vehicle::Bike));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn a_bike_carries_three() {
        assert_eq!(capacity(Vehicle::Bike), 3);
    }

    #[test]
    fn the_others_stay_the_same() {
        assert_eq!(capacity(Vehicle::Van), 80);
        assert_eq!(capacity(Vehicle::Truck), 400);
    }
}
