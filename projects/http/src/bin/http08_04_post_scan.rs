use std::collections::HashMap;
use std::sync::Mutex;

struct Scan { hub: String }

#[derive(Clone)]
struct Response { status: u16, headers: Vec<(String, String)>, body: Vec<u8> }

impl Response {
    fn new(status: u16) -> Response {
        Response { status, headers: Vec::new(), body: Vec::new() }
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

fn parse_scan(body: &[u8]) -> Option<(&str, &str)> {
    let (code, hub) = std::str::from_utf8(body).ok()?.split_once('@')?;
    let hub_ok = !hub.is_empty() && hub.bytes().all(|b| b.is_ascii_uppercase());
    (valid_code(code) && hub_ok).then_some((code, hub))
}

#[derive(Default)]
struct State {
    scans: HashMap<String, Vec<Scan>>,
    answered: HashMap<String, (Vec<u8>, Response)>, // by Scan-Id: body and answer
}

#[derive(Default)]
struct Store { state: Mutex<State> }

impl Store {
    fn history(&self, code: &str) -> String {
        let state = self.state.lock().unwrap();
        let hubs = state.scans.get(code).into_iter().flatten().map(|scan| scan.hub.as_str());
        hubs.collect::<Vec<_>>().join(",")
    }

    fn post_scan(&self, id: Option<&str>, body: &[u8]) -> Response {
        todo!("remember the answer for each id")
    }
}

fn main() {
    let store = Store::default();
    for _attempt in 0..2 {
        let response = store.post_scan(Some("a1"), b"CL-4821@NORTH");
        println!("{} {}", response.status, String::from_utf8_lossy(&response.body));
    }
    let response = store.post_scan(Some("a1"), b"CL-4821@SOUTH");
    println!("{} {:?}", response.status, response.headers);
    println!("{}", store.history("CL-4821"));
}

#[cfg(test)]
mod tests {
    use super::*;

    fn post(store: &Store, id: Option<&str>, body: &str) -> (u16, String) {
        let response = store.post_scan(id, body.as_bytes());
        (response.status, String::from_utf8(response.body).unwrap())
    }

    fn recorded(scan: &str) -> (u16, String) {
        (201, format!("recorded {scan}"))
    }

    #[test]
    fn a_repeat_gets_the_same_answer_and_counts_once() {
        let store = Store::default();
        for _ in 0..3 {
            assert_eq!(post(&store, Some("a1"), "CL-4821@NORTH"), recorded("CL-4821@NORTH"));
        }
        assert_eq!(store.history("CL-4821"), "NORTH");
    }

    #[test]
    fn new_ids_record_new_scans() {
        let store = Store::default();
        post(&store, Some("a1"), "CL-4821@NORTH");
        assert_eq!(post(&store, Some("a2"), "CL-4821@SOUTH"), recorded("CL-4821@SOUTH"));
        assert_eq!(store.history("CL-4821"), "NORTH,SOUTH");
    }

    #[test]
    fn an_id_with_another_body_is_a_conflict() {
        let store = Store::default();
        post(&store, Some("a1"), "CL-4821@NORTH");
        assert_eq!(post(&store, Some("a1"), "CL-4821@SOUTH").0, 409);
        assert_eq!(store.history("CL-4821"), "NORTH");
    }

    #[test]
    fn without_an_id_every_request_counts() {
        let store = Store::default();
        post(&store, None, "CL-4821@NORTH");
        post(&store, None, "CL-4821@NORTH");
        assert_eq!(store.history("CL-4821"), "NORTH,NORTH");
    }

    #[test]
    fn a_bad_body_is_not_remembered() {
        let store = Store::default();
        for body in ["CL-4821", "CL-4821@", "CL-1@NORTH", "CL-4821@north"] {
            assert_eq!(post(&store, Some("a1"), body).0, 400, "{body}");
        }
        assert_eq!(post(&store, Some("a1"), "CL-4821@NORTH"), recorded("CL-4821@NORTH"));
    }

    #[test]
    fn copies_that_arrive_together_count_once() {
        let store = Store::default();
        std::thread::scope(|scope| {
            for _ in 0..8 {
                scope.spawn(|| post(&store, Some("a1"), "CL-4821@NORTH"));
            }
        });
        assert_eq!(store.history("CL-4821"), "NORTH");
    }
}
