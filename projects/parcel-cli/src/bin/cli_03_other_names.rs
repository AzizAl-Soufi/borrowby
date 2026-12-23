use serde::Deserialize;

#[derive(Deserialize)]
struct Scan {
    tracking_code: String,
    hub_name: String,
    kind: String,
}

fn read_scan(text: &str) -> serde_json::Result<Scan> {
    serde_json::from_str(text)
}

fn main() {
    match read_scan(r#"{"trackingCode":"CL-4821","hubName":"NORTH","type":"intake"}"#) {
        Ok(scan) => println!("{} {} {}", scan.tracking_code, scan.hub_name, scan.kind),
        Err(error) => println!("bad scan: {error}"),
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn reads_a_scan_from_the_app() {
        let text = r#"{"trackingCode":"CL-4821","hubName":"NORTH","type":"intake"}"#;
        let scan = read_scan(text).unwrap();
        assert_eq!(scan.tracking_code, "CL-4821");
        assert_eq!(scan.hub_name, "NORTH");
        assert_eq!(scan.kind, "intake");
    }

    #[test]
    fn asks_for_the_name_the_app_uses() {
        let error = read_scan(r#"{"trackingCode":"CL-4821","hubName":"NORTH"}"#).err().unwrap();
        assert!(error.to_string().starts_with("missing field `type`"), "{error}");
    }
}
