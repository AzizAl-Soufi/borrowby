use serde::{Deserialize, Serialize};

#[derive(Debug, PartialEq, Serialize, Deserialize)]
enum Status {
    Received,
    Sorted,
    OutForDelivery { courier: u32 },
    InLocker { locker: u32 },
    Delivered,
}

fn main() {
    let status = Status::OutForDelivery { courier: 7 };
    println!("{}", serde_json::to_string(&status).unwrap());

    let text = r#"{"state":"out_for_delivery","courier":7}"#;
    match serde_json::from_str::<Status>(text) {
        Ok(status) => println!("{status:?}"),
        Err(error) => println!("bad status: {error}"),
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn writes_a_flat_object() {
        let json = serde_json::to_string(&Status::OutForDelivery { courier: 7 }).unwrap();
        assert_eq!(json, r#"{"state":"out_for_delivery","courier":7}"#);
    }

    #[test]
    fn writes_an_object_without_data_too() {
        let json = serde_json::to_string(&Status::Received).unwrap();
        assert_eq!(json, r#"{"state":"received"}"#);
    }

    #[test]
    fn reads_a_parcel_in_a_locker() {
        let status: Status = serde_json::from_str(r#"{"state":"in_locker","locker":12}"#).unwrap();
        assert_eq!(status, Status::InLocker { locker: 12 });
    }
}
