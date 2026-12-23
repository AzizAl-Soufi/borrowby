use std::collections::HashMap;
use std::sync::Mutex;

struct Scan { hub: String }

#[derive(Default)]
struct Store { scans: Mutex<HashMap<String, Vec<Scan>>> }

impl Store {
    fn add(&self, code: &str, hub: &str) {
        let scan = Scan { hub: hub.to_string() };
        self.scans.lock().unwrap().entry(code.to_string()).or_default().push(scan);
    }

    fn last_hub(&self, code: &str) -> Option<String> {
        let scans = self.scans.lock().unwrap();
        scans.get(code)?.last().map(|scan| scan.hub.clone())
    }
}

struct Response { status: u16, headers: Vec<(String, String)>, body: Vec<u8> }

impl Response {
    fn new(status: u16) -> Response {
        Response { status, headers: Vec::new(), body: Vec::new() }
    }

    fn header(mut self, name: &str, value: &str) -> Response {
        self.headers.push((name.to_string(), value.to_string()));
        self
    }

    fn body(mut self, bytes: impl Into<Vec<u8>>) -> Response {
        self.body = bytes.into();
        self
    }
}

fn valid_code(code: &str) -> bool {
    code.strip_prefix("CL-")
        .is_some_and(|digits| digits.len() == 4 && digits.bytes().all(|b| b.is_ascii_digit()))
}

fn get_parcel(store: &Store, path: &str) -> Response {
    todo!("404, 400 or the hub")
}

fn main() {
    let store = Store::default();
    store.add("CL-4821", "NORTH");
    for path in ["/parcels/CL-4821", "/parcels/CL-1000", "/parcels/4821"] {
        let response = get_parcel(&store, path);
        let body = String::from_utf8_lossy(&response.body);
        println!("{} {:?} {body:?}", response.status, response.headers);
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn ask(path: &str) -> (u16, String) {
        let store = Store::default();
        store.add("CL-4821", "NORTH");
        store.add("CL-4821", "SOUTH");
        let response = get_parcel(&store, path);
        (response.status, String::from_utf8(response.body).unwrap())
    }

    #[test]
    fn answers_with_the_latest_hub() {
        assert_eq!(ask("/parcels/CL-4821"), (200, "SOUTH".to_string()));
    }

    #[test]
    fn labels_the_text() {
        let store = Store::default();
        store.add("CL-1000", "EAST");
        let response = get_parcel(&store, "/parcels/CL-1000");
        assert_eq!(response.headers, [("Content-Type".to_string(), "text/plain".to_string())]);
    }

    #[test]
    fn does_not_know_other_parcels_or_paths() {
        assert_eq!(ask("/parcels/CL-1000").0, 404);
        assert_eq!(ask("/vans/CL-4821").0, 404);
        assert_eq!(ask("/CL-4821").0, 404);
    }

    #[test]
    fn refuses_malformed_codes() {
        for code in ["", "4821", "CL-", "CL-482", "CL-48210", "CL-48x1", "cl-4821", "CL-4821/x"] {
            assert_eq!(ask(&format!("/parcels/{code}")).0, 400, "{code}");
        }
    }
}
