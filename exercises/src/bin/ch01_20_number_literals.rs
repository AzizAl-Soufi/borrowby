const READY: u8 = 20;
const LOW_BATTERY: u8 = 101;
const ACK: u8 = 0;

fn main() {
    println!("{READY} {LOW_BATTERY} {ACK}");
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn ready_is_read_as_hex() {
        assert_eq!(READY, 32);
    }

    #[test]
    fn low_battery_is_read_as_binary() {
        assert_eq!(LOW_BATTERY, 5);
    }

    #[test]
    fn ack_is_the_byte_of_a_capital_a() {
        assert_eq!(ACK, 65);
    }
}
