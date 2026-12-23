fn handover(parcel: String) -> String {
    let courier_bag = parcel;
    format!("{parcel} is with the courier, {courier_bag} left the depot")
}

fn main() {
    println!("{}", handover(String::from("CL-4821")));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn logs_the_handover() {
        assert_eq!(handover(String::from("CL-9")), "CL-9 is with the courier, CL-9 left the depot");
    }
}
