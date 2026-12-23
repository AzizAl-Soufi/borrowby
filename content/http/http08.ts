import type { Chapter } from '../../src/lib/course/types.ts';

export default {
  id: 'http08',
  title: 'The scan server',
  summary: 'Put all parts together, then see what HTTP/2 and HTTP/3 change.',
  lessons: [

{ id: 'scan-store', bin: 'http08_01_scan_store', title: "One store for all threads", type: 'code', kind: 'step', difficulty: 6,
body: String.raw`The workers of your pool answer many scanners at once, and all of them need the same scans. Noor asks for one **store** that every thread shares.

~Arc~ gives each thread a handle to the same value, and ~Mutex~ lets one of them at a time touch what is inside. The methods of the store take ~&self~, because an ~Arc~ only hands out shared references. The lock makes changing the map through them safe.

A lock also makes threads wait. While one thread holds it, every other scan and lookup stands still. Writing an answer to the network can take seconds on a weak signal, so never write while you hold the lock. Copy what the answer needs, release the lock, and then write.

The guard releases the lock when it is dropped, and that can be later than you expect:

~~~rust
use std::sync::Mutex;

fn main() {
    let hubs = Mutex::new(vec!["NORTH"]);
    match hubs.lock().unwrap().len() {
        count => println!("{count} scan, still locked: {}", hubs.try_lock().is_err()),
    }
    let count = hubs.lock().unwrap().len();
    println!("{count} scan, still locked: {}", hubs.try_lock().is_err());
}
~~~

~~~text
1 scan, still locked: true
1 scan, still locked: false
~~~

A guard created in the value that ~match~ looks at lives until the end of the whole ~match~. One created in a ~let~ statement is gone at the semicolon, as long as the result does not borrow from it. ~try_lock~ never waits, which makes it a handy probe.

> Remember: take the lock, copy, release, and only then talk to the network.`,
task: ["Implement `add`, so that each parcel keeps all of its scans in order", "Lookups stall the whole depot when one phone has a bad signal: fix `report`", "`report` must not hold the lock while it writes to `output`"],
starter: String.raw`use std::collections::HashMap;
use std::io::{self, Write};
use std::sync::{Arc, Mutex};
use std::thread;

struct Scan { hub: String }

struct Store { scans: Mutex<HashMap<String, Vec<Scan>>> }

impl Store {
    fn new() -> Store {
        Store { scans: Mutex::new(HashMap::new()) }
    }

    fn add(&self, code: &str, hub: &str) {
        todo!("record one scan")
    }
}

fn report(store: &Store, code: &str, output: &mut impl Write) -> io::Result<()> {
    let scans = store.scans.lock().unwrap();
    match scans.get(code).and_then(|list| list.last()) {
        Some(scan) => writeln!(output, "{code} is at {}", scan.hub),
        None => writeln!(output, "{code} is unknown"),
    }
}

fn main() -> io::Result<()> {
    let store = Arc::new(Store::new());
    let north = Arc::clone(&store);
    thread::spawn(move || north.add("CL-4821", "NORTH")).join().unwrap();
    report(&store, "CL-4821", &mut io::stdout())
}
`,
tests: String.raw`use std::io::Write;

struct Probe<'a> { store: &'a Store, blocked: bool, sent: Vec<u8> }

impl Write for Probe<'_> {
    fn write(&mut self, buf: &[u8]) -> io::Result<usize> {
        if self.store.scans.try_lock().is_err() {
            self.blocked = true;
        }
        self.sent.extend_from_slice(buf);
        Ok(buf.len())
    }

    fn flush(&mut self) -> io::Result<()> {
        Ok(())
    }
}

fn ask(store: &Store, code: &str) -> String {
    let mut probe = Probe { store, blocked: false, sent: Vec::new() };
    report(store, code, &mut probe).unwrap();
    assert!(!probe.blocked, "the store was locked while the answer went out");
    String::from_utf8(probe.sent).unwrap()
}

#[test]
fn reports_the_latest_hub() {
    let store = Store::new();
    store.add("CL-4821", "NORTH");
    store.add("CL-4821", "SOUTH");
    store.add("CL-7", "EAST");
    assert_eq!(ask(&store, "CL-4821"), "CL-4821 is at SOUTH\n");
}

#[test]
fn says_when_a_parcel_is_unknown() {
    assert_eq!(ask(&Store::new(), "CL-9"), "CL-9 is unknown\n");
}

#[test]
fn keeps_every_scan_from_every_thread() {
    let store = Arc::new(Store::new());
    let workers: Vec<_> = (0..4)
        .map(|_| {
            let store = Arc::clone(&store);
            thread::spawn(move || for _ in 0..50 { store.add("CL-4821", "NORTH") })
        })
        .collect();
    for worker in workers {
        worker.join().unwrap();
    }
    assert_eq!(store.scans.lock().unwrap()["CL-4821"].len(), 200);
}`,
solution: String.raw`use std::collections::HashMap;
use std::io::{self, Write};
use std::sync::{Arc, Mutex};
use std::thread;

struct Scan { hub: String }

struct Store { scans: Mutex<HashMap<String, Vec<Scan>>> }

impl Store {
    fn new() -> Store {
        Store { scans: Mutex::new(HashMap::new()) }
    }

    fn add(&self, code: &str, hub: &str) {
        let scan = Scan { hub: hub.to_string() };
        self.scans.lock().unwrap().entry(code.to_string()).or_default().push(scan);
    }
}

fn report(store: &Store, code: &str, output: &mut impl Write) -> io::Result<()> {
    let hub = {
        let scans = store.scans.lock().unwrap();
        scans.get(code).and_then(|list| list.last()).map(|scan| scan.hub.clone())
    };
    match hub {
        Some(hub) => writeln!(output, "{code} is at {hub}"),
        None => writeln!(output, "{code} is unknown"),
    }
}

fn main() -> io::Result<()> {
    let store = Arc::new(Store::new());
    let north = Arc::clone(&store);
    thread::spawn(move || north.add("CL-4821", "NORTH")).join().unwrap();
    report(&store, "CL-4821", &mut io::stdout())
}
`,
expected: String.raw`CL-4821 is at NORTH`,
hint: "`entry(..).or_default()` gives the list of a parcel. In `report`, finish with the map in a `let` statement or a block that returns an owned `Option<String>`.",
wrong: [["self.scans.lock().unwrap().entry(code.to_string()).or_default().push(scan);", "self.scans.lock().unwrap().insert(code.to_string(), vec![scan]);"], ["    match hub {", "    let _ = hub;\n    match store.scans.lock().unwrap().get(code).and_then(|list| list.last()).map(|scan| scan.hub.clone()) {"], ["list.last()", "list.first()"]],
snippets: [
{ compiles: true, stdout: "1 scan, still locked: true\n1 scan, still locked: false", code: String.raw`use std::sync::Mutex;

fn main() {
    let hubs = Mutex::new(vec!["NORTH"]);
    match hubs.lock().unwrap().len() {
        count => println!("{count} scan, still locked: {}", hubs.try_lock().is_err()),
    }
    let count = hubs.lock().unwrap().len();
    println!("{count} scan, still locked: {}", hubs.try_lock().is_err());
}` } ] },

{ id: 'handler-trait', bin: 'http08_02_handler_trait', title: "Anything that answers", type: 'code', kind: 'step', difficulty: 6,
body: String.raw`Your connection code reads requests and writes responses. What happens in between is the business of the depot, and the two should not know each other. The border between them is a trait with one method: a request and its body go in, and a ~Response~ comes out.

The server is then generic over ~Handler~. A test can call the handler or the server with a request built by hand, and no socket is involved.

Small handlers are nicest as closures. A **blanket impl** gives a trait to every type that meets a bound, so one block covers all closures of the right shape:

~~~rust
trait Price {
    fn cents(&self, grams: u32) -> u32;
}

impl<F: Fn(u32) -> u32> Price for F {
    fn cents(&self, grams: u32) -> u32 {
        self(grams)
    }
}

struct Flat(u32);

impl Price for Flat {
    fn cents(&self, _grams: u32) -> u32 {
        self.0
    }
}

fn quote(price: &impl Price) -> u32 {
    price.cents(1500)
}

fn main() {
    println!("{}", quote(&Flat(500)));
    println!("{}", quote(&|grams: u32| grams / 10));
}
~~~

~Flat~ and the closure both fit ~quote~. The compiler allows the hand-written impl beside the blanket one because it can see that your own struct is no closure.

The server shares one handler among its threads, which is why its bound also asks for ~Send~ and ~Sync~. ~Sync~ means that several threads may use it through shared references. A closure that captured an ~Rc~, for example, is neither:

~~~rust
use std::rc::Rc;

fn share(handler: impl Fn() -> usize + Send + Sync) -> usize {
    handler()
}

fn main() {
    let hubs = Rc::new(vec!["NORTH"]);
    println!("{}", share(move || hubs.len()));
}
~~~

This fails with error E0277. Better to hear that from the compiler than to find a corrupted counter on a busy morning.`,
task: ["Make every closure `Fn(&Request, &[u8]) -> Response` that is `Send + Sync` a `Handler`", "Implement `answer_all`: write one response for each request, in order", "Pass each handler call the body that belongs to its request"],
starter: String.raw`use std::io::{self, Write};

enum Method { Get, Post }
struct Target { path: String }
struct Request { method: Method, target: Target }
struct Response { status: u16, body: Vec<u8> }

impl Response {
    fn new(status: u16) -> Response {
        Response { status, body: Vec::new() }
    }

    fn body(mut self, bytes: impl Into<Vec<u8>>) -> Response {
        self.body = bytes.into();
        self
    }

    fn write_to(&self, output: &mut impl Write) -> io::Result<()> {
        write!(output, "HTTP/1.1 {}\r\nContent-Length: {}\r\n\r\n", self.status, self.body.len())?;
        output.write_all(&self.body)
    }
}

trait Handler {
    fn handle(&self, request: &Request, body: &[u8]) -> Response;
}

// Let every suitable closure be a Handler.

fn answer_all(handler: &impl Handler, requests: &[(Request, Vec<u8>)], output: &mut impl Write) -> io::Result<()> {
    todo!("one answer for each request, in order")
}

fn main() -> io::Result<()> {
    let depot = |request: &Request, body: &[u8]| match request.method {
        Method::Get => Response::new(200).body(request.target.path.as_str()),
        Method::Post => Response::new(201).body(body),
    };
    let requests = [
        (Request { method: Method::Get, target: Target { path: "/parcels/CL-4821".to_string() } }, Vec::new()),
        (Request { method: Method::Post, target: Target { path: "/scans".to_string() } }, b"CL-4821@NORTH".to_vec()),
    ];
    let mut output = Vec::new();
    answer_all(&depot, &requests, &mut output)?;
    println!("{:?}", String::from_utf8_lossy(&output));
    Ok(())
}
`,
starterError: "E0277",
tests: String.raw`struct Fixed(u16);

impl Handler for Fixed {
    fn handle(&self, _request: &Request, _body: &[u8]) -> Response {
        Response::new(self.0)
    }
}

fn get(path: &str, body: &str) -> (Request, Vec<u8>) {
    let target = Target { path: path.to_string() };
    (Request { method: Method::Get, target }, body.as_bytes().to_vec())
}

fn run(handler: &impl Handler, requests: &[(Request, Vec<u8>)]) -> String {
    let mut output = Vec::new();
    answer_all(handler, requests, &mut output).unwrap();
    String::from_utf8(output).unwrap()
}

#[test]
fn a_closure_answers() {
    let depot = String::from("NORTH");
    let handler = move |request: &Request, _: &[u8]| {
        Response::new(200).body(format!("{depot} {}", request.target.path))
    };
    assert_eq!(run(&handler, &[get("/a", "")]), "HTTP/1.1 200\r\nContent-Length: 8\r\n\r\nNORTH /a");
}

#[test]
fn a_struct_still_answers() {
    assert_eq!(run(&Fixed(404), &[get("/a", "")]), "HTTP/1.1 404\r\nContent-Length: 0\r\n\r\n");
}

#[test]
fn each_request_gets_its_own_body_in_order() {
    let echo = |_: &Request, body: &[u8]| Response::new(200).body(body);
    let text = run(&echo, &[get("/a", "one"), get("/b", "three")]);
    let first = "HTTP/1.1 200\r\nContent-Length: 3\r\n\r\none";
    let second = "HTTP/1.1 200\r\nContent-Length: 5\r\n\r\nthree";
    assert_eq!(text, format!("{first}{second}"));
}

#[test]
fn no_requests_give_no_answers() {
    assert_eq!(run(&Fixed(200), &[]), "");
}`,
solution: String.raw`use std::io::{self, Write};

enum Method { Get, Post }
struct Target { path: String }
struct Request { method: Method, target: Target }
struct Response { status: u16, body: Vec<u8> }

impl Response {
    fn new(status: u16) -> Response {
        Response { status, body: Vec::new() }
    }

    fn body(mut self, bytes: impl Into<Vec<u8>>) -> Response {
        self.body = bytes.into();
        self
    }

    fn write_to(&self, output: &mut impl Write) -> io::Result<()> {
        write!(output, "HTTP/1.1 {}\r\nContent-Length: {}\r\n\r\n", self.status, self.body.len())?;
        output.write_all(&self.body)
    }
}

trait Handler {
    fn handle(&self, request: &Request, body: &[u8]) -> Response;
}

impl<F> Handler for F
where
    F: Fn(&Request, &[u8]) -> Response + Send + Sync,
{
    fn handle(&self, request: &Request, body: &[u8]) -> Response {
        self(request, body)
    }
}

fn answer_all(handler: &impl Handler, requests: &[(Request, Vec<u8>)], output: &mut impl Write) -> io::Result<()> {
    for (request, body) in requests {
        handler.handle(request, body).write_to(output)?;
    }
    Ok(())
}

fn main() -> io::Result<()> {
    let depot = |request: &Request, body: &[u8]| match request.method {
        Method::Get => Response::new(200).body(request.target.path.as_str()),
        Method::Post => Response::new(201).body(body),
    };
    let requests = [
        (Request { method: Method::Get, target: Target { path: "/parcels/CL-4821".to_string() } }, Vec::new()),
        (Request { method: Method::Post, target: Target { path: "/scans".to_string() } }, b"CL-4821@NORTH".to_vec()),
    ];
    let mut output = Vec::new();
    answer_all(&depot, &requests, &mut output)?;
    println!("{:?}", String::from_utf8_lossy(&output));
    Ok(())
}
`,
expected: String.raw`"HTTP/1.1 200\r\nContent-Length: 16\r\n\r\n/parcels/CL-4821HTTP/1.1 201\r\nContent-Length: 13\r\n\r\nCL-4821@NORTH"`,
hint: "Write `impl<F> Handler for F where F: ...`. Inside `handle`, `self` is the closure, so you can call it like a function.",
wrong: [["        self(request, body)\n", "        let _ = body;\n        self(request, &[])\n"], ["        handler.handle(request, body).write_to(output)?;\n", "        handler.handle(request, body).write_to(output)?;\n        break;\n"], ["for (request, body) in requests {", "for (request, body) in requests.iter().rev() {"]],
snippets: [
{ compiles: true, stdout: "500\n150", code: String.raw`trait Price {
    fn cents(&self, grams: u32) -> u32;
}

impl<F: Fn(u32) -> u32> Price for F {
    fn cents(&self, grams: u32) -> u32 {
        self(grams)
    }
}

struct Flat(u32);

impl Price for Flat {
    fn cents(&self, _grams: u32) -> u32 {
        self.0
    }
}

fn quote(price: &impl Price) -> u32 {
    price.cents(1500)
}

fn main() {
    println!("{}", quote(&Flat(500)));
    println!("{}", quote(&|grams: u32| grams / 10));
}` },
{ compiles: false, errorCode: "E0277", code: String.raw`use std::rc::Rc;

fn share(handler: impl Fn() -> usize + Send + Sync) -> usize {
    handler()
}

fn main() {
    let hubs = Rc::new(vec!["NORTH"]);
    println!("{}", share(move || hubs.len()));
}` } ] },

{ id: 'get-parcel', bin: 'http08_03_get_parcel', title: "Look up a parcel", type: 'code', kind: 'step', difficulty: 6,
body: String.raw`Pim's tracking page and the scanners ask the same question: where is this parcel? The answer to ~GET /parcels/CL-4821~ is the hub of its latest scan, as plain text.

A lookup can go wrong in two ways, and the client should be able to tell them apart. A code that has the right shape but no scans is **404 Not Found**: asking again later may well succeed. Text that can never be a tracking code, such as ~4821~ or ~CL-48x1~, is **400 Bad Request**: the client has to change what it sends. Checking the shape first also means that strange text from a stranger never reaches your store.

In this server a code is ~CL-~ followed by four digits, and ~valid_code~ checks that. The parcel part of the path comes from ~strip_prefix~:

~~~rust
fn main() {
    for path in ["/parcels/CL-4821", "/parcels/", "/vans/3"] {
        println!("{:?}", path.strip_prefix("/parcels/"));
    }
}
~~~

~~~text
Some("CL-4821")
Some("")
None
~~~

~None~ means that the path belongs to something else. An empty rest is still under ~/parcels/~, and it is a malformed code.

The function returns a ~Response~ and never writes to a socket. Methods are the router's job, and the same router leaves out the body for ~HEAD~, as you built it in the Answers chapter.`,
task: ["Complete `get_parcel` for a `GET` request with this path", "Answer 200 with the latest hub as the body and `Content-Type: text/plain`", "Answer 404 for an unknown parcel and for paths outside `/parcels/`", "Answer 400 for a malformed code"],
starter: String.raw`use std::collections::HashMap;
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
`,
tests: String.raw`fn ask(path: &str) -> (u16, String) {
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
}`,
solution: String.raw`use std::collections::HashMap;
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
    let Some(code) = path.strip_prefix("/parcels/") else {
        return Response::new(404);
    };
    if !valid_code(code) {
        return Response::new(400);
    }
    match store.last_hub(code) {
        Some(hub) => Response::new(200).header("Content-Type", "text/plain").body(hub),
        None => Response::new(404),
    }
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
`,
expected: String.raw`200 [("Content-Type", "text/plain")] "NORTH"
404 [] ""
400 [] ""`,
hint: "Three exits in order: no prefix, bad shape, then what `last_hub` says.",
wrong: [["return Response::new(400);", "return Response::new(404);"], ["scans.get(code)?.last()", "scans.get(code)?.first()"], ["digits.len() == 4 && ", ""]],
snippets: [
{ compiles: true, stdout: "Some(\"CL-4821\")\nSome(\"\")\nNone", code: String.raw`fn main() {
    for path in ["/parcels/CL-4821", "/parcels/", "/vans/3"] {
        println!("{:?}", path.strip_prefix("/parcels/"));
    }
}` } ] },

{ id: 'post-scan', bin: 'http08_04_post_scan', title: "Record a scan once", type: 'code', kind: 'step', difficulty: 7,
body: String.raw`A scanner sends ~POST /scans~, the signal drops, and no answer arrives. The scan may or may not be stored. ~POST~ is not idempotent, so RFC 9110 says that a client should not repeat it on its own unless it has a way to know that repeating is harmless.

Noor checks a capture of a repeated scan and finds a header: ~Scan-Id~, a value that is new for each scan and stays the same when that scan is sent again. It is Crateline's own name. Other services use one such as ~Idempotency-Key~ for the same idea.

With it the server can remember what it answered:

~~~rust
use std::collections::HashMap;

fn main() {
    let mut answered = HashMap::new();
    for id in ["a1", "a2", "a1"] {
        let new = !answered.contains_key(id);
        answered.entry(id).or_insert("201 recorded");
        println!("{id} new: {new}, answer: {}", answered[id]);
    }
}
~~~

~~~text
a1 new: true, answer: 201 recorded
a2 new: true, answer: 201 recorded
a1 new: false, answer: 201 recorded
~~~

A new id records the scan and gets **201 Created**. A repeat gets the stored answer and records nothing. The same id with a different body is a client bug, and **409 Conflict** says so instead of dropping a scan without a word.

Looking up the id and recording the scan must happen under **one** lock. With two separate locks, two copies of a request can both find nothing, and both get recorded.

A server that runs for months also has to expire old ids, or the map grows without end.`,
task: ["Complete `post_scan`, holding one lock from the lookup to the last change", "A new scan is stored and answered with 201 and the body `recorded CL-4821@NORTH`", "A repeated id with the same body gets that answer again, with another body 409", "A body that `parse_scan` rejects gets 400 and is not remembered", "Without an id, every request records a scan"],
starter: String.raw`use std::collections::HashMap;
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
`,
tests: String.raw`fn post(store: &Store, id: Option<&str>, body: &str) -> (u16, String) {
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
}`,
solution: String.raw`use std::collections::HashMap;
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
        let mut state = self.state.lock().unwrap();
        if let Some(id) = id
            && let Some((first, answer)) = state.answered.get(id)
        {
            return if first == body { answer.clone() } else { Response::new(409) };
        }
        let Some((code, hub)) = parse_scan(body) else {
            return Response::new(400);
        };
        let scan = Scan { hub: hub.to_string() };
        state.scans.entry(code.to_string()).or_default().push(scan);
        let answer = Response::new(201).body(format!("recorded {code}@{hub}"));
        if let Some(id) = id {
            state.answered.insert(id.to_string(), (body.to_vec(), answer.clone()));
        }
        answer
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
`,
expected: String.raw`201 recorded CL-4821@NORTH
201 recorded CL-4821@NORTH
409 []
NORTH`,
hint: "First ask `state.answered` about the id and return early. Only then parse, store the scan, build the answer and keep a clone of it.",
wrong: [["return if first == body { answer.clone() } else { Response::new(409) };", "let _ = first;\n            return answer.clone();"], ["if first == body { answer.clone() }", "if first == body { let _ = answer; Response::new(200) }"], ["state.answered.insert(id.to_string(), (body.to_vec(), answer.clone()));", "let _ = id;"]],
snippets: [
{ compiles: true, stdout: "a1 new: true, answer: 201 recorded\na2 new: true, answer: 201 recorded\na1 new: false, answer: 201 recorded", code: String.raw`use std::collections::HashMap;

fn main() {
    let mut answered = HashMap::new();
    for id in ["a1", "a2", "a1"] {
        let new = !answered.contains_key(id);
        answered.entry(id).or_insert("201 recorded");
        println!("{id} new: {new}, answer: {}", answered[id]);
    }
}` } ] },

{ id: 'json-by-hand', bin: 'http08_05_json_by_hand', title: "Escape text for JSON", type: 'code', kind: 'step', difficulty: 6,
body: String.raw`Pim's tracking page wants JSON, including the note that a courier typed at the door. The quickest code puts the text between two quotes:

~~~rust
fn main() {
    let note = r#"left at "Depot 2""#;
    println!("{{\"note\":\"{note}\"}}");
}
~~~

~~~text
{"note":"left at "Depot 2""}
~~~

That is broken JSON. The quote before ~Depot~ ends the string early, and whoever typed the note now decides how the rest is read. A crafted note could even add fields of its own.

Inside a JSON string, three kinds of character must not appear as they are:

| Character | Written as |
| --- | --- |
| quote | ~\"~ |
| backslash | ~\\~ |
| control characters below 0x20 | ~\n~, ~\r~, ~\t~, or ~\u~ and four hex digits |

Everything else, including ~ö~ and emoji, may stay as it is in UTF-8. Go through the text one ~char~ at a time and build the result, so that a backslash you add is never escaped a second time, as can happen with a chain of ~replace~ calls.

At work you would use the ~serde_json~ crate, which does this and much more. Writing it once shows you what it protects you from. The answer goes out with ~Content-Type: application/json~.`,
task: ["Make `json_string` return `text` as a JSON string, with the surrounding quotes", "Escape the quote and the backslash with a backslash", "Write line feed, carriage return and tab as `\\n`, `\\r` and `\\t`", "Write every other character below 0x20 as `\\u` and four lowercase hex digits"],
starter: String.raw`fn json_string(text: &str) -> String {
    format!("\"{text}\"")
}

fn main() {
    let note = "left at \"Depot 2\"\nrang twice";
    println!("{{\"note\":{}}}", json_string(note));
}
`,
tests: String.raw`#[test]
fn keeps_plain_text() {
    assert_eq!(json_string("CL-4821 Köln 📦"), r#""CL-4821 Köln 📦""#);
    assert_eq!(json_string(""), r#""""#);
}

#[test]
fn escapes_quotes_and_backslashes() {
    assert_eq!(json_string(r#"a "b" c\d"#), r#""a \"b\" c\\d""#);
    assert_eq!(json_string(r#"\""#), r#""\\\"""#);
}

#[test]
fn uses_the_short_forms() {
    assert_eq!(json_string("a\nb\rc\td"), r#""a\nb\rc\td""#);
}

#[test]
fn numbers_the_other_control_characters() {
    assert_eq!(json_string("\0\x07\x1f"), r#""\u0000\u0007\u001f""#);
    assert_eq!(json_string(" \x7f"), "\" \x7f\"");
}`,
solution: String.raw`fn json_string(text: &str) -> String {
    let mut out = String::from("\"");
    for c in text.chars() {
        match c {
            '"' => out.push_str("\\\""),
            '\\' => out.push_str("\\\\"),
            '\n' => out.push_str("\\n"),
            '\r' => out.push_str("\\r"),
            '\t' => out.push_str("\\t"),
            c if c < ' ' => out.push_str(&format!("\\u{:04x}", c as u32)),
            c => out.push(c),
        }
    }
    out.push('"');
    out
}

fn main() {
    let note = "left at \"Depot 2\"\nrang twice";
    println!("{{\"note\":{}}}", json_string(note));
}
`,
expected: String.raw`{"note":"left at \"Depot 2\"\nrang twice"}`,
hint: "Match on each `char`. A guard such as `c if c < ' '` catches the remaining control characters, and `{:04x}` pads the number.",
wrong: [["            '\\\\' => out.push_str(\"\\\\\\\\\"),\n", ""], ["c if c < ' ' =>", "c if c == '\\0' =>"], ["\"\\\\u{:04x}\"", "\"\\\\u{:x}\""]],
snippets: [
{ compiles: true, stdout: "{\"note\":\"left at \"Depot 2\"\"}", code: String.raw`fn main() {
    let note = r#"left at "Depot 2""#;
    println!("{{\"note\":\"{note}\"}}");
}` } ] },

{ id: 'end-to-end', bin: 'http08_06_end_to_end', title: "Test through the socket", type: 'code', kind: 'step', difficulty: 7,
body: String.raw`Tests that call a handler directly are fast and exact, but they skip the parts that join things up: the listener, the threads and the bytes on the wire. A few **end-to-end** tests send a request through a socket and read what comes back.

They need a small client. The tempting one reads until the server closes:

~~~rust
use std::io::{Read, Write};
use std::net::{Shutdown, TcpListener, TcpStream};

fn main() -> std::io::Result<()> {
    let listener = TcpListener::bind("127.0.0.1:0")?;
    let mut client = TcpStream::connect(listener.local_addr()?)?;
    let (mut server, _) = listener.accept()?;
    server.write_all(b"NORTH")?;
    server.shutdown(Shutdown::Write)?;
    let mut text = String::new();
    client.read_to_string(&mut text)?;
    println!("{text}");
    Ok(())
}
~~~

That works here because the server shuts its side down. Yours keeps connections open for the next request, so a client that waits for the end waits until something times out. An end of the connection also says nothing about whether the body is complete or was cut.

A good test client reads the way a careful client does. It takes the status line, then header lines up to the empty one, then exactly as many body bytes as ~Content-Length~ says. What follows stays in the reader for the next response.

Two settings keep such tests from causing trouble. Port ~0~ lets many of them run side by side. A read timeout turns a server that never answers into a failed test instead of a stuck one.`,
task: ["Complete `read_response`, using `read_line` for the lines", "Read the status code, the header lines and the empty line", "Read exactly `Content-Length` body bytes and leave the rest unread", "Return `InvalidData` for a status line or length you cannot use"],
starter: String.raw`use std::io::{self, BufRead, BufReader, Write};
use std::net::{SocketAddr, TcpListener, TcpStream};
use std::thread;
use std::time::Duration;

struct Response { status: u16, headers: Vec<(String, String)>, body: Vec<u8> }

fn read_line(input: &mut impl BufRead) -> io::Result<String> {
    let mut line = String::new();
    input.read_line(&mut line)?;
    let text = line.strip_suffix("\r\n").ok_or(io::ErrorKind::UnexpectedEof)?;
    Ok(text.to_string())
}

fn read_response(input: &mut impl BufRead) -> io::Result<Response> {
    todo!("status, headers, then the body")
}

fn exchange(address: SocketAddr, request: &str) -> io::Result<Response> {
    let mut stream = TcpStream::connect(address)?;
    stream.set_read_timeout(Some(Duration::from_secs(2)))?;
    stream.write_all(request.as_bytes())?;
    read_response(&mut BufReader::new(stream))
}

fn serve_one(listener: TcpListener) -> io::Result<()> {
    let (stream, _) = listener.accept()?;
    let mut input = BufReader::new(&stream);
    while !read_line(&mut input)?.is_empty() {}
    (&stream).write_all(b"HTTP/1.1 200 OK\r\nContent-Length: 5\r\n\r\nNORTH")
}

fn main() -> io::Result<()> {
    let listener = TcpListener::bind("127.0.0.1:0")?;
    let address = listener.local_addr()?;
    let server = thread::spawn(move || serve_one(listener));
    let request = "GET /parcels/CL-4821 HTTP/1.1\r\nHost: depot.crateline.example\r\n\r\n";
    let response = exchange(address, request)?;
    println!("{} {:?}", response.status, response.headers);
    println!("{}", String::from_utf8_lossy(&response.body));
    server.join().unwrap()
}
`,
tests: String.raw`use std::collections::VecDeque;
use std::io::{ErrorKind, Read};
use std::sync::mpsc;

struct Pieces {
    parts: VecDeque<Vec<u8>>,
}

impl Pieces {
    fn new(parts: &[&str]) -> Pieces {
        Pieces { parts: parts.iter().map(|part| part.as_bytes().to_vec()).collect() }
    }
}

impl Read for Pieces {
    fn read(&mut self, buf: &mut [u8]) -> io::Result<usize> {
        let Some(mut piece) = self.parts.pop_front() else { return Ok(0) };
        let n = piece.len().min(buf.len());
        buf[..n].copy_from_slice(&piece[..n]);
        piece.drain(..n);
        if !piece.is_empty() {
            self.parts.push_front(piece);
        }
        Ok(n)
    }
}

fn parse(parts: &[&str]) -> io::Result<Response> {
    read_response(&mut BufReader::new(Pieces::new(parts)))
}

#[test]
fn reads_a_response_in_pieces() {
    let response = parse(&["HTTP/1.1 201 Cre", "ated\r\nX-Hub:  NORTH \r\ncontent-length: 9\r\n", "\r\nCL-4", "821@N"]).unwrap();
    assert_eq!(response.status, 201);
    assert_eq!(response.headers[0], ("X-Hub".to_string(), "NORTH".to_string()));
    assert_eq!(response.body, b"CL-4821@N");
}

#[test]
fn leaves_the_next_response_unread() {
    let text = "HTTP/1.1 200 OK\r\nContent-Length: 1\r\n\r\naHTTP/1.1 404 Not Found\r\nContent-Length: 0\r\n\r\n";
    let mut input = text.as_bytes();
    assert_eq!(read_response(&mut input).unwrap().body, b"a");
    assert_eq!(read_response(&mut input).unwrap().status, 404);
}

#[test]
fn notices_a_response_cut_short() {
    for text in ["", "HTTP/1.1 200 OK\r\nContent-", "HTTP/1.1 200 OK\r\nContent-Length: 5\r\n\r\nNOR"] {
        let error = parse(&[text]).err().expect("a cut response was accepted");
        assert_eq!(error.kind(), ErrorKind::UnexpectedEof);
    }
}

#[test]
fn rejects_what_it_cannot_use() {
    for text in ["HELLO\r\n\r\n", "HTTP/1.1 200 OK\r\n\r\n", "HTTP/1.1 200 OK\r\nContent-Length: x\r\n\r\n"] {
        let error = parse(&[text]).err().expect("a broken response was accepted");
        assert_eq!(error.kind(), ErrorKind::InvalidData);
    }
}

#[test]
fn works_while_the_server_stays_connected() {
    let listener = TcpListener::bind("127.0.0.1:0").unwrap();
    let address = listener.local_addr().unwrap();
    let (done, wait) = mpsc::channel::<()>();
    let server = thread::spawn(move || {
        let (mut stream, _) = listener.accept().unwrap();
        stream.write_all(b"HTTP/1.1 200 OK\r\nContent-Length: 5\r\n\r\nNORTH").unwrap();
        let _ = wait.recv_timeout(Duration::from_secs(2));
    });
    let stream = TcpStream::connect(address).unwrap();
    stream.set_read_timeout(Some(Duration::from_secs(1))).unwrap();
    let response = read_response(&mut BufReader::new(stream));
    drop(done);
    server.join().unwrap();
    assert_eq!(response.unwrap().body, b"NORTH");
}`,
solution: String.raw`use std::io::{self, BufRead, BufReader, Write};
use std::net::{SocketAddr, TcpListener, TcpStream};
use std::thread;
use std::time::Duration;

struct Response { status: u16, headers: Vec<(String, String)>, body: Vec<u8> }

fn read_line(input: &mut impl BufRead) -> io::Result<String> {
    let mut line = String::new();
    input.read_line(&mut line)?;
    let text = line.strip_suffix("\r\n").ok_or(io::ErrorKind::UnexpectedEof)?;
    Ok(text.to_string())
}

fn read_response(input: &mut impl BufRead) -> io::Result<Response> {
    let bad = || io::Error::from(io::ErrorKind::InvalidData);
    let first = read_line(input)?;
    let status = first.split(' ').nth(1).and_then(|code| code.parse().ok()).ok_or_else(bad)?;
    let mut headers = Vec::new();
    loop {
        let line = read_line(input)?;
        if line.is_empty() {
            break;
        }
        let (name, value) = line.split_once(':').ok_or_else(bad)?;
        headers.push((name.to_string(), value.trim().to_string()));
    }
    let length: usize = headers
        .iter()
        .find(|(name, _)| name.eq_ignore_ascii_case("Content-Length"))
        .and_then(|(_, value)| value.parse().ok())
        .ok_or_else(bad)?;
    let mut body = vec![0; length];
    input.read_exact(&mut body)?;
    Ok(Response { status, headers, body })
}

fn exchange(address: SocketAddr, request: &str) -> io::Result<Response> {
    let mut stream = TcpStream::connect(address)?;
    stream.set_read_timeout(Some(Duration::from_secs(2)))?;
    stream.write_all(request.as_bytes())?;
    read_response(&mut BufReader::new(stream))
}

fn serve_one(listener: TcpListener) -> io::Result<()> {
    let (stream, _) = listener.accept()?;
    let mut input = BufReader::new(&stream);
    while !read_line(&mut input)?.is_empty() {}
    (&stream).write_all(b"HTTP/1.1 200 OK\r\nContent-Length: 5\r\n\r\nNORTH")
}

fn main() -> io::Result<()> {
    let listener = TcpListener::bind("127.0.0.1:0")?;
    let address = listener.local_addr()?;
    let server = thread::spawn(move || serve_one(listener));
    let request = "GET /parcels/CL-4821 HTTP/1.1\r\nHost: depot.crateline.example\r\n\r\n";
    let response = exchange(address, request)?;
    println!("{} {:?}", response.status, response.headers);
    println!("{}", String::from_utf8_lossy(&response.body));
    server.join().unwrap()
}
`,
expected: String.raw`200 [("Content-Length", "5")]
NORTH`,
hint: "The status is the second word of the first line. Find the length among the headers without regard to case, make a `vec!` of that size and call `read_exact`.",
wrong: [["let mut body = vec![0; length];\n    input.read_exact(&mut body)?;", "let _: usize = length;\n    let mut body = Vec::new();\n    input.read_to_end(&mut body)?;"], ["input.read_exact(&mut body)?;", "let n = input.read(&mut body)?;\n    body.truncate(n);"], ["name.eq_ignore_ascii_case(\"Content-Length\")", "name == \"Content-Length\""]],
snippets: [
{ compiles: true, stdout: "NORTH", code: String.raw`use std::io::{Read, Write};
use std::net::{Shutdown, TcpListener, TcpStream};

fn main() -> std::io::Result<()> {
    let listener = TcpListener::bind("127.0.0.1:0")?;
    let mut client = TcpStream::connect(listener.local_addr()?)?;
    let (mut server, _) = listener.accept()?;
    server.write_all(b"NORTH")?;
    server.shutdown(Shutdown::Write)?;
    let mut text = String::new();
    client.read_to_string(&mut text)?;
    println!("{text}");
    Ok(())
}` } ] },

{ id: 'access-log', bin: 'http08_07_access_log', title: "One line per request", type: 'code', kind: 'step', difficulty: 6,
body: String.raw`Mara asks why the depot felt slow at eight this morning, and you have nothing to look at. An **access log** holds one line for each request: the method, the path, the status, the size of the body and the time the handler took.

The function that writes it wraps the call to the handler, so no handler has to remember to log. It sends each line into a channel. A separate thread can then write the lines to a file, and a slow disk does not hold up the answer. A test reads the same channel. If nobody is receiving any more, ~send~ returns an error, and a lost log line is no reason to fail a request.

Time is a problem for tests, because no two runs take equally long. So the clock is a **parameter**: a closure that says how much time has passed. The server passes one built on ~Instant~, whose readings never go backwards:

~~~rust
use std::time::Instant;

fn main() {
    let started = Instant::now();
    let mut clock = || started.elapsed();
    let before = clock();
    let after = clock();
    println!("{}", after >= before);
}
~~~

A test passes a clock that it sets by hand, and can then expect exact numbers.

The path comes from a stranger. As you saw with hostile input, cut it first and then escape it, so that one request stays one line.`,
task: ["Complete `logged`: run the handler once and return its response unchanged", "Read the clock just before and just after the handler", "Send `GET /parcels/CL-4821 200 5 120us`: method, path, status, body length, microseconds", "Keep at most 100 characters of the path, escaped with `escape_debug`", "A closed channel must not cause a panic"],
starter: String.raw`use std::sync::mpsc::{self, Sender};
use std::time::Duration;

struct Response { status: u16, body: Vec<u8> }

fn logged(
    method: &str,
    path: &str,
    clock: &mut impl FnMut() -> Duration,
    log: &Sender<String>,
    handle: impl FnOnce() -> Response,
) -> Response {
    todo!("time the handler and send one line")
}

fn main() {
    let (log, lines) = mpsc::channel();
    let mut now = 0;
    let mut clock = || {
        now += 120;
        Duration::from_micros(now)
    };
    logged("GET", "/parcels/CL-4821", &mut clock, &log, || Response { status: 200, body: b"NORTH".to_vec() });
    for line in lines.try_iter() {
        println!("{line}");
    }
}
`,
tests: String.raw`use std::cell::Cell;

fn run(path: &str) -> String {
    let (log, lines) = mpsc::channel();
    let time = Cell::new(1000);
    let response = logged("POST", path, &mut || Duration::from_micros(time.get()), &log, || {
        time.set(time.get() + 250);
        Response { status: 201, body: b"ok".to_vec() }
    });
    assert_eq!((response.status, response.body), (201, b"ok".to_vec()));
    let line = lines.try_recv().expect("nothing was logged");
    assert!(lines.try_recv().is_err(), "more than one line");
    line
}

#[test]
fn logs_the_whole_line() {
    assert_eq!(run("/scans"), "POST /scans 201 2 250us");
}

#[test]
fn keeps_a_hostile_path_on_one_line() {
    assert_eq!(run("/a\r\nGET /b"), r"POST /a\r\nGET /b 201 2 250us");
}

#[test]
fn cuts_a_long_path_before_escaping() {
    let line = run(&"\n".repeat(500));
    assert_eq!(line, format!("POST {} 201 2 250us", r"\n".repeat(100)));
}

#[test]
fn answers_even_when_nobody_reads_the_log() {
    let (log, lines) = mpsc::channel();
    drop(lines);
    let response = logged("GET", "/", &mut || Duration::ZERO, &log, || Response { status: 404, body: Vec::new() });
    assert_eq!((response.status, response.body.len()), (404, 0));
}`,
solution: String.raw`use std::sync::mpsc::{self, Sender};
use std::time::Duration;

struct Response { status: u16, body: Vec<u8> }

fn logged(
    method: &str,
    path: &str,
    clock: &mut impl FnMut() -> Duration,
    log: &Sender<String>,
    handle: impl FnOnce() -> Response,
) -> Response {
    let start = clock();
    let response = handle();
    let micros = (clock() - start).as_micros();
    let short: String = path.chars().take(100).collect();
    let line = format!(
        "{method} {} {} {} {micros}us",
        short.escape_debug(),
        response.status,
        response.body.len()
    );
    let _ = log.send(line);
    response
}

fn main() {
    let (log, lines) = mpsc::channel();
    let mut now = 0;
    let mut clock = || {
        now += 120;
        Duration::from_micros(now)
    };
    logged("GET", "/parcels/CL-4821", &mut clock, &log, || Response { status: 200, body: b"NORTH".to_vec() });
    for line in lines.try_iter() {
        println!("{line}");
    }
}
`,
expected: String.raw`GET /parcels/CL-4821 200 5 120us`,
hint: "`Duration` values can be subtracted, and `as_micros` turns the result into a number. Ignore the result of `send` with `let _ =`.",
wrong: [["short.escape_debug(),", "short,"], ["let start = clock();\n    let response = handle();", "let response = handle();\n    let start = clock();"], ["let _ = log.send(line);", "log.send(line).unwrap();"]],
snippets: [
{ compiles: true, stdout: "true", code: String.raw`use std::time::Instant;

fn main() {
    let started = Instant::now();
    let mut clock = || started.elapsed();
    let before = clock();
    let after = clock();
    println!("{}", after >= before);
}` } ] },

{ id: 'middleware', bin: 'http08_08_middleware', title: "Wrap a handler", type: 'code', kind: 'step', difficulty: 7,
body: String.raw`Idris finds a parcel that was billed twice, and nobody can tell which line in your log belongs to which answer. Each response should carry a number of its own. Adding that to every handler would be easy to forget, so you **wrap** them.

A wrapper holds a handler and is a handler. This one tells caches to keep no copy of the answer:

~~~rust
struct Target { path: String }
struct Request { target: Target }
struct Response { status: u16, headers: Vec<(String, String)> }

impl Response {
    fn new(status: u16) -> Response {
        Response { status, headers: Vec::new() }
    }

    fn header(mut self, name: &str, value: &str) -> Response {
        self.headers.push((name.to_string(), value.to_string()));
        self
    }
}

trait Handler {
    fn handle(&self, request: &Request, body: &[u8]) -> Response;
}

impl<F: Fn(&Request, &[u8]) -> Response + Send + Sync> Handler for F {
    fn handle(&self, request: &Request, body: &[u8]) -> Response {
        self(request, body)
    }
}

struct NoStore<H> { inner: H }

impl<H: Handler> Handler for NoStore<H> {
    fn handle(&self, request: &Request, body: &[u8]) -> Response {
        self.inner.handle(request, body).header("Cache-Control", "no-store")
    }
}

fn main() {
    let server = NoStore { inner: |request: &Request, _: &[u8]| {
        Response::new(if request.target.path == "/scans" { 201 } else { 404 })
    } };
    let request = Request { target: Target { path: "/scans".to_string() } };
    let response = server.handle(&request, b"");
    println!("{} {:?}", response.status, response.headers);
}
~~~

~NoStore<H>~ works around any ~H~ that handles requests, a closure or another wrapper. The compiler writes out each combination, so no ~Box~ and no lookup at run time is needed. Frameworks call such layers **middleware**.

A request counter has to change inside ~handle~, which only has ~&self~, and many threads call it at once. A ~Mutex<u64>~ would work. For a lone number the standard library also has **atomics**, in ~std::sync::atomic~. ~fetch_add~ adds and returns the old value in one indivisible step, so two threads never get the same number:

~~~rust
use std::sync::atomic::{AtomicU64, Ordering};

fn main() {
    let next = AtomicU64::new(1);
    let first = next.fetch_add(1, Ordering::Relaxed);
    let second = next.fetch_add(1, Ordering::Relaxed);
    println!("{first} {second}");
}
~~~

~Ordering::Relaxed~ says that no other memory has to be ordered around this step. That is enough for a counter that guards nothing else.`,
task: ["Implement `handle` for `WithRequestId<H>`", "Ask the inner handler, and keep its status and headers", "Add `X-Request-Id` with 1 for the first request, then 2, and so on", "No two requests may get the same number, from any thread"],
starter: String.raw`use std::sync::atomic::{AtomicU64, Ordering};

struct Target { path: String }
struct Request { target: Target }
struct Response { status: u16, headers: Vec<(String, String)> }

impl Response {
    fn new(status: u16) -> Response {
        Response { status, headers: Vec::new() }
    }

    fn header(mut self, name: &str, value: &str) -> Response {
        self.headers.push((name.to_string(), value.to_string()));
        self
    }
}

trait Handler {
    fn handle(&self, request: &Request, body: &[u8]) -> Response;
}

impl<F: Fn(&Request, &[u8]) -> Response + Send + Sync> Handler for F {
    fn handle(&self, request: &Request, body: &[u8]) -> Response {
        self(request, body)
    }
}

struct NoStore<H> { inner: H }

impl<H: Handler> Handler for NoStore<H> {
    fn handle(&self, request: &Request, body: &[u8]) -> Response {
        self.inner.handle(request, body).header("Cache-Control", "no-store")
    }
}

struct WithRequestId<H> { inner: H, next: AtomicU64 }

impl<H> WithRequestId<H> {
    fn new(inner: H) -> WithRequestId<H> {
        WithRequestId { inner, next: AtomicU64::new(1) }
    }
}

impl<H: Handler> Handler for WithRequestId<H> {
    fn handle(&self, request: &Request, body: &[u8]) -> Response {
        // Number the request and ask the inner handler.
        let _ = (&self.inner, &self.next, Ordering::Relaxed, request, body);
        todo!()
    }
}

fn main() {
    let found = |request: &Request, _: &[u8]| {
        Response::new(if request.target.path == "/scans" { 201 } else { 404 })
    };
    let server = WithRequestId::new(NoStore { inner: found });
    let request = Request { target: Target { path: "/scans".to_string() } };
    for _ in 0..2 {
        let response = server.handle(&request, b"");
        println!("{} {:?}", response.status, response.headers);
    }
}
`,
tests: String.raw`fn echo(request: &Request, body: &[u8]) -> Response {
    Response::new(200)
        .header("X-Path", &request.target.path)
        .header("X-Length", &body.len().to_string())
}

fn call<H: Handler>(server: &H) -> Response {
    let request = Request { target: Target { path: "/scans".to_string() } };
    server.handle(&request, b"abc")
}

fn id(response: &Response) -> u64 {
    let (name, value) = response.headers.last().expect("no headers");
    assert_eq!(name, "X-Request-Id");
    value.parse().unwrap()
}

#[test]
fn passes_the_request_on() {
    let response = call(&WithRequestId::new(echo));
    assert_eq!(response.status, 200);
    assert_eq!(response.headers[0].1, "/scans");
    assert_eq!(response.headers[1].1, "3");
    assert_eq!(response.headers.len(), 3);
}

#[test]
fn numbers_requests_from_one() {
    let server = WithRequestId::new(echo);
    assert_eq!([id(&call(&server)), id(&call(&server)), id(&call(&server))], [1, 2, 3]);
}

#[test]
fn wraps_another_wrapper() {
    let server = WithRequestId::new(NoStore { inner: echo });
    let response = call(&server);
    assert_eq!(response.headers[2].0, "Cache-Control");
    assert_eq!(id(&response), 1);
}

#[test]
fn threads_get_different_numbers() {
    let server = WithRequestId::new(echo);
    let mut ids: Vec<u64> = std::thread::scope(|scope| {
        let workers: Vec<_> = (0..4)
            .map(|_| scope.spawn(|| (0..50).map(|_| id(&call(&server))).collect::<Vec<_>>()))
            .collect();
        workers.into_iter().flat_map(|worker| worker.join().unwrap()).collect()
    });
    ids.sort();
    assert_eq!(ids, (1..=200).collect::<Vec<_>>());
}`,
solution: String.raw`use std::sync::atomic::{AtomicU64, Ordering};

struct Target { path: String }
struct Request { target: Target }
struct Response { status: u16, headers: Vec<(String, String)> }

impl Response {
    fn new(status: u16) -> Response {
        Response { status, headers: Vec::new() }
    }

    fn header(mut self, name: &str, value: &str) -> Response {
        self.headers.push((name.to_string(), value.to_string()));
        self
    }
}

trait Handler {
    fn handle(&self, request: &Request, body: &[u8]) -> Response;
}

impl<F: Fn(&Request, &[u8]) -> Response + Send + Sync> Handler for F {
    fn handle(&self, request: &Request, body: &[u8]) -> Response {
        self(request, body)
    }
}

struct NoStore<H> { inner: H }

impl<H: Handler> Handler for NoStore<H> {
    fn handle(&self, request: &Request, body: &[u8]) -> Response {
        self.inner.handle(request, body).header("Cache-Control", "no-store")
    }
}

struct WithRequestId<H> { inner: H, next: AtomicU64 }

impl<H> WithRequestId<H> {
    fn new(inner: H) -> WithRequestId<H> {
        WithRequestId { inner, next: AtomicU64::new(1) }
    }
}

impl<H: Handler> Handler for WithRequestId<H> {
    fn handle(&self, request: &Request, body: &[u8]) -> Response {
        let id = self.next.fetch_add(1, Ordering::Relaxed);
        self.inner.handle(request, body).header("X-Request-Id", &id.to_string())
    }
}

fn main() {
    let found = |request: &Request, _: &[u8]| {
        Response::new(if request.target.path == "/scans" { 201 } else { 404 })
    };
    let server = WithRequestId::new(NoStore { inner: found });
    let request = Request { target: Target { path: "/scans".to_string() } };
    for _ in 0..2 {
        let response = server.handle(&request, b"");
        println!("{} {:?}", response.status, response.headers);
    }
}
`,
expected: String.raw`201 [("Cache-Control", "no-store"), ("X-Request-Id", "1")]
201 [("Cache-Control", "no-store"), ("X-Request-Id", "2")]`,
hint: "One `fetch_add` gives you the number. Do not load it and store it in two steps, and then call `header` on what the inner handler returns.",
wrong: [["self.next.fetch_add(1, Ordering::Relaxed);", "self.next.load(Ordering::Relaxed);"], ["self.next.fetch_add(1, Ordering::Relaxed);", "self.next.fetch_add(1, Ordering::Relaxed) + 1;"], ["self.inner.handle(request, body).header", "Response::new(200).header"]],
snippets: [
{ compiles: true, stdout: "201 [(\"Cache-Control\", \"no-store\")]", code: String.raw`struct Target { path: String }
struct Request { target: Target }
struct Response { status: u16, headers: Vec<(String, String)> }

impl Response {
    fn new(status: u16) -> Response {
        Response { status, headers: Vec::new() }
    }

    fn header(mut self, name: &str, value: &str) -> Response {
        self.headers.push((name.to_string(), value.to_string()));
        self
    }
}

trait Handler {
    fn handle(&self, request: &Request, body: &[u8]) -> Response;
}

impl<F: Fn(&Request, &[u8]) -> Response + Send + Sync> Handler for F {
    fn handle(&self, request: &Request, body: &[u8]) -> Response {
        self(request, body)
    }
}

struct NoStore<H> { inner: H }

impl<H: Handler> Handler for NoStore<H> {
    fn handle(&self, request: &Request, body: &[u8]) -> Response {
        self.inner.handle(request, body).header("Cache-Control", "no-store")
    }
}

fn main() {
    let server = NoStore { inner: |request: &Request, _: &[u8]| {
        Response::new(if request.target.path == "/scans" { 201 } else { 404 })
    } };
    let request = Request { target: Target { path: "/scans".to_string() } };
    let response = server.handle(&request, b"");
    println!("{} {:?}", response.status, response.headers);
}` },
{ compiles: true, stdout: "1 2", code: String.raw`use std::sync::atomic::{AtomicU64, Ordering};

fn main() {
    let next = AtomicU64::new(1);
    let first = next.fetch_add(1, Ordering::Relaxed);
    let second = next.fetch_add(1, Ordering::Relaxed);
    println!("{first} {second}");
}` } ] },

{ id: 'proxy-in-front', bin: 'http08_09_proxy_in_front', title: "What stands before the server", type: 'quiz', kind: 'step', difficulty: 6,
body: String.raw`Your server is rarely what a browser talks to. In a typical setup a **reverse proxy** stands in front of it, which RFC 9110 also calls a gateway. It accepts connections from outside and sends the requests on to your program, often over plain HTTP/1.1 on a private network.

Such a proxy commonly takes over work that is hard to do well:

- **TLS**, the encryption behind ~https~, with its certificates.
- **HTTP/2 or HTTP/3** towards browsers.
- **Slow clients**: it can take in a request at their pace and pass it on quickly.

Your code still matters. The proxy and your server both read the same stream of requests, and they must agree on where each one ends. RFC 9112 describes **request smuggling**, which exploits differences between two parsers to hide a request inside another. The strict framing rules you wrote are your half of that agreement.

The proxy also changes what your server sees: every connection now comes from the proxy. Many proxies pass the client's address on in ~X-Forwarded-For~, a widely used header that these RFCs do not define. It is a comma-separated list, and each proxy that appends to it adds the address it saw. A client can send the header too, with anything in it.`,
question: "The proxy takes the end of a body from one header, and your server takes it from another. What can happen on the connection between them?",
options: ["TCP notices the difference and sends the bytes again", "Only the sizes in the two access logs differ", "Bytes that the proxy saw as body are read by your server as a new request", "The proxy corrects the length before your server reads it"],
answer: 2,
explain: "The two no longer agree where the next request starts. The leftover bytes become a request that the proxy never checked, and its answer can reach the wrong client.",
why: ["TCP delivers the bytes faithfully. It knows nothing about where one request ends.", "The extra bytes do not just get counted, they get parsed as whatever follows.", null, "The proxy believes its own reading is right, so it has nothing to correct."],
more: [{
question: "A request from your proxy has `X-Forwarded-For: 203.0.113.9, 198.51.100.7`. The proxy appends the address it saw. Which address can you rely on as the one that reached the proxy?",
options: ["`203.0.113.9`, because the first entry is the original client", "`198.51.100.7`, the entry that your proxy added", "Both, because the request came from your proxy", "Neither, because no header can ever be trusted"],
answer: 1,
explain: "Only the last entry was written by a machine you control. Everything before it arrived from outside and may be made up. On a connection that does not come from your proxy, ignore the whole header.",
why: ["The sender of the request could have typed that address into the header.", null, "The proxy passed on what the client sent and vouches only for what it added.", "Your own proxy writes its entry after reading the address from the connection."],
}], },

{ id: 'frames', bin: 'http08_10_frames', title: "HTTP/2 sends frames", type: 'code', kind: 'step', difficulty: 6,
body: String.raw`HTTP/2, defined in RFC 9113, keeps the methods, headers and status codes of RFC 9110. What changes is how they travel. Instead of lines of text, the connection carries binary **frames**, and header fields are compressed.

Every frame starts with nine bytes:

| Bytes | Field |
| --- | --- |
| 3 | length of the payload |
| 1 | type, where 0 is ~DATA~ and 1 is ~HEADERS~ |
| 1 | flags, whose meaning depends on the type |
| 4 | one reserved bit, then a 31-bit **stream** identifier |

A reader takes nine bytes, then exactly ~length~ more. No searching for CRLF is needed, and there are no two ways to say how long something is. The reserved bit must be ignored by a receiver, so you clear it instead of checking it.

Numbers are in **network byte order**, with the most significant byte first. That is called big-endian, and ~from_be_bytes~ reads it:

~~~rust
fn main() {
    let bytes = [0x00, 0x00, 0x40, 0x00];
    println!("{}", u32::from_be_bytes(bytes));
    println!("{}", u32::from_le_bytes(bytes));
}
~~~

~~~text
16384
4194304
~~~

The length has only three bytes. Put a zero in front to make the four that a ~u32~ needs. A payload may be at most 16,384 bytes, unless the receiver has said that it takes more.`,
task: ["A captured frame decodes to nonsense: fix `parse_header`", "Read the length from three bytes, most significant first", "Leave the reserved bit out of the stream identifier"],
starter: String.raw`#[derive(Debug, PartialEq)]
struct FrameHeader { length: u32, kind: u8, flags: u8, stream: u32 }

fn parse_header(bytes: &[u8; 9]) -> FrameHeader {
    let [l0, l1, l2, kind, flags, s0, s1, s2, s3] = *bytes;
    FrameHeader {
        length: u32::from_le_bytes([l0, l1, l2, 0]),
        kind,
        flags,
        stream: u32::from_be_bytes([s0, s1, s2, s3]),
    }
}

fn main() {
    let header = parse_header(&[0, 0, 13, 0, 1, 0, 0, 0, 1]);
    println!("length {} type {}", header.length, header.kind);
    println!("flags {} stream {}", header.flags, header.stream);
}
`,
tests: String.raw`fn header(length: u32, kind: u8, flags: u8, stream: u32) -> FrameHeader {
    FrameHeader { length, kind, flags, stream }
}

#[test]
fn reads_a_data_frame() {
    assert_eq!(parse_header(&[0, 0, 13, 0, 1, 0, 0, 0, 1]), header(13, 0, 1, 1));
}

#[test]
fn reads_all_three_length_bytes() {
    assert_eq!(parse_header(&[1, 2, 3, 1, 4, 0, 0, 1, 5]), header(0x010203, 1, 4, 261));
}

#[test]
fn ignores_the_reserved_bit() {
    assert_eq!(parse_header(&[0, 0, 0, 4, 0, 0x80, 0, 0, 0]), header(0, 4, 0, 0));
    assert_eq!(parse_header(&[0, 0, 0, 0, 0, 0xff, 0xff, 0xff, 0xff]), header(0, 0, 0, 0x7fff_ffff));
}`,
solution: String.raw`#[derive(Debug, PartialEq)]
struct FrameHeader { length: u32, kind: u8, flags: u8, stream: u32 }

fn parse_header(bytes: &[u8; 9]) -> FrameHeader {
    let [l0, l1, l2, kind, flags, s0, s1, s2, s3] = *bytes;
    FrameHeader {
        length: u32::from_be_bytes([0, l0, l1, l2]),
        kind,
        flags,
        stream: u32::from_be_bytes([s0, s1, s2, s3]) & 0x7fff_ffff,
    }
}

fn main() {
    let header = parse_header(&[0, 0, 13, 0, 1, 0, 0, 0, 1]);
    println!("length {} type {}", header.length, header.kind);
    println!("flags {} stream {}", header.flags, header.stream);
}
`,
expected: String.raw`length 13 type 0
flags 1 stream 1`,
hint: "For the length, the zero byte goes in front. To drop the top bit of a `u32`, combine it with `0x7fff_ffff` using `&`.",
wrong: [[" & 0x7fff_ffff", ""], ["[0, l0, l1, l2]", "[0, 0, l1, l2]"], ["& 0x7fff_ffff", "& 0x7fff"]],
snippets: [
{ compiles: true, stdout: "16384\n4194304", code: String.raw`fn main() {
    let bytes = [0x00, 0x00, 0x40, 0x00];
    println!("{}", u32::from_be_bytes(bytes));
    println!("{}", u32::from_le_bytes(bytes));
}` } ] },

{ id: 'one-connection', bin: 'http08_11_one_connection', title: "Many answers at once", type: 'quiz', kind: 'step', difficulty: 6,
body: String.raw`An HTTP/1.1 client may **pipeline**: send several requests without waiting. RFC 9112 requires the server to send the responses in the same order as the requests came. A slow export at the front therefore holds back every small answer behind it. This is called **head-of-line blocking**, and clients work around it by opening several connections.

HTTP/2 gives each request and its response a **stream** with a number. Frames of different streams may be mixed on one connection, and each says which stream it belongs to. A short answer can overtake a long one.

All those streams still share one TCP connection, and TCP delivers bytes strictly in order. When a packet is lost, the bytes that arrived after it wait until it has been sent again, whichever stream they belong to. RFC 9114 gives this as a reason for HTTP/3.

HTTP/3 runs on **QUIC**, a transport built on UDP that has streams of its own and includes TLS 1.3. QUIC keeps the bytes of each stream in order, not the bytes of all streams together. A lost packet holds up the streams whose data it carried, and the others carry on. A courier on a weak signal gains the most from that.`,
question: "A client sends a request for a large export and then one for a small status, on one connection. The status is ready first. What may the server do?",
options: ["Over HTTP/1.1, send the status first and name the request it answers", "Over HTTP/2, send the status on its stream while the export is still going", "Over either version, send whichever answer is ready first", "Over either version, hold the status until the export is done"],
answer: 1,
explain: "Each HTTP/2 frame carries a stream identifier, so the client knows which request a piece belongs to. HTTP/1.1 has no such label and relies on the order.",
why: ["An HTTP/1.1 response has nothing that names its request, so the order is all the client has.", null, "That would give an HTTP/1.1 client the status as the answer to its export request.", "HTTP/2 has no such rule between streams, which is the point of them."],
more: [{
question: "A packet with part of the export is lost. The packets with the status arrive. What happens?",
options: ["With HTTP/2, the status waits; with HTTP/3, it can be delivered", "With HTTP/2, it can be delivered; with HTTP/3, it waits", "With both, the status is delivered at once", "With both, the status is lost and must be requested again"],
answer: 0,
explain: "TCP cannot hand over bytes that follow a gap, and it does not know about HTTP/2 streams. QUIC orders each stream separately.",
why: [null, "It is the other way round: TCP is the one that keeps everything in a single order.", "Over TCP, the bytes behind the gap stay in the buffer until the gap is filled.", "Both transports resend what was lost, and nothing has to be requested again."],
}], },

{ id: 'what-stays', bin: 'http08_12_what_stays', title: "What you keep from here", type: 'code', kind: 'step', difficulty: 7,
body: String.raw`If Crateline moves to HTTP/2, the reading and framing code is replaced, usually by a library or by the proxy. Methods, status codes, header fields and your handlers stay, because RFC 9110 defines them for every version.

The request line is gone. Its parts arrive as **pseudo-header fields**, whose names start with a colon:

~~~rust
fn main() {
    let fields = [(":method", "GET"), (":scheme", "https"), (":path", "/parcels/CL-4821"), ("accept", "text/plain")];
    for (name, value) in fields {
        println!("{} {name} {value}", name.starts_with(':'));
    }
}
~~~

~~~text
true :method GET
true :scheme https
true :path /parcels/CL-4821
false accept text/plain
~~~

RFC 9113 is strict about them. A request has exactly one ~:method~, ~:scheme~ and ~:path~ (the ~CONNECT~ method is an exception that you can leave out). ~:authority~ takes the place of ~Host~. All pseudo-headers come before the ordinary fields. A repeated one, an unknown one or a late one makes the request **malformed**, and so do fields about the connection itself, such as ~Connection~ and ~Transfer-Encoding~.

If a ~Host~ field disagrees with ~:authority~, a server should call the request malformed too. To stay short, yours lets ~:authority~ win.

These rules exist for the reason you know from framing: two programs that read one message must not come to different answers. A full implementation checks more, for example the characters in names and values.

With a second front end that builds the same ~Request~, ~handle~ cannot tell the versions apart.`,
task: ["Complete `from_fields`, so that `handle` serves both versions", "Require `:method`, `:scheme` and a `:path` that is not empty, and allow `:authority`", "Reject repeated or unknown pseudo-headers, and any after an ordinary field", "Reject `Connection`, `Proxy-Connection`, `Keep-Alive`, `Transfer-Encoding` and `Upgrade`", "Make `:authority` the first `Host` of the request"],
starter: String.raw`enum Method { Get, Post, Other(String) }
struct Target { path: String }
struct Headers { lines: Vec<(String, String)> }
struct Request { method: Method, target: Target, headers: Headers }
#[derive(Debug, PartialEq)]
enum ParseError { BadRequest }

impl Headers {
    fn get(&self, name: &str) -> Option<&str> {
        let line = self.lines.iter().find(|(n, _)| n.eq_ignore_ascii_case(name))?;
        Some(&line.1)
    }

    fn add(&mut self, name: &str, value: &str) {
        self.lines.push((name.to_string(), value.to_string()));
    }
}

fn method(name: &str) -> Method {
    match name {
        "GET" => Method::Get,
        "POST" => Method::Post,
        other => Method::Other(other.to_string()),
    }
}

// HTTP/1.1: text
fn from_text(head: &str) -> Result<Request, ParseError> {
    let mut lines = head.split("\r\n");
    let mut parts = lines.next().unwrap_or("").split(' ');
    let (Some(verb), Some(path), Some("HTTP/1.1")) = (parts.next(), parts.next(), parts.next()) else {
        return Err(ParseError::BadRequest);
    };
    let mut headers = Headers { lines: Vec::new() };
    for line in lines.take_while(|line| !line.is_empty()) {
        let (name, value) = line.split_once(':').ok_or(ParseError::BadRequest)?;
        headers.add(name, value.trim());
    }
    Ok(Request { method: method(verb), target: Target { path: path.to_string() }, headers })
}

// HTTP/2 and HTTP/3: a list of fields, already decompressed
fn from_fields(fields: &[(&str, &str)]) -> Result<Request, ParseError> {
    todo!("pseudo-headers first, then ordinary fields")
}

fn handle(request: &Request) -> (u16, String) {
    let host = request.headers.get("Host").unwrap_or("unknown");
    match (&request.method, request.target.path.as_str()) {
        (Method::Get, "/parcels/CL-4821") => (200, format!("NORTH from {host}")),
        (Method::Post, "/scans") => (201, format!("recorded at {host}")),
        (Method::Other(name), _) => (501, name.clone()),
        _ => (404, String::new()),
    }
}

fn main() {
    let text = "GET /parcels/CL-4821 HTTP/1.1\r\nHost: depot.crateline.example\r\n\r\n";
    let fields = [(":method", "GET"), (":scheme", "https"), (":path", "/parcels/CL-4821"), (":authority", "depot.crateline.example")];
    for request in [from_text(text), from_fields(&fields)] {
        println!("{:?}", request.map(|request| handle(&request)));
    }
}
`,
tests: String.raw`type Fields<'a> = Vec<(&'a str, &'a str)>;

const BASE: [(&str, &str); 3] = [(":method", "POST"), (":scheme", "https"), (":path", "/scans")];

fn with(extra: &[(&'static str, &'static str)]) -> Fields<'static> {
    [&BASE[..], extra].concat()
}

fn run(fields: &[(&str, &str)]) -> Result<(u16, String), ParseError> {
    from_fields(fields).map(|request| handle(&request))
}

#[test]
fn matches_the_text_front_end() {
    let text = "POST /scans HTTP/1.1\r\nHost: depot\r\n\r\n";
    let wanted = from_text(text).map(|request| handle(&request));
    assert_eq!(run(&with(&[(":authority", "depot")])), wanted);
    assert_eq!(run(&with(&[("host", "depot")])), wanted);
}

#[test]
fn prefers_the_authority_to_a_host_field() {
    let fields = with(&[(":authority", "depot"), ("host", "other")]);
    assert_eq!(run(&fields), Ok((201, "recorded at depot".to_string())));
}

#[test]
fn needs_method_scheme_and_path() {
    for missing in 0..3 {
        let mut fields = BASE.to_vec();
        fields.remove(missing);
        assert_eq!(run(&fields), Err(ParseError::BadRequest), "{fields:?}");
    }
    let empty = [(":method", "GET"), (":scheme", "https"), (":path", "")];
    assert_eq!(run(&empty), Err(ParseError::BadRequest));
}

#[test]
fn rejects_repeated_and_unknown_pseudo_headers() {
    for extra in [(":path", "/scans"), (":method", "GET"), (":status", "200")] {
        assert_eq!(run(&with(&[extra])), Err(ParseError::BadRequest), "{extra:?}");
    }
}

#[test]
fn rejects_a_late_pseudo_header() {
    let fields = with(&[("accept", "*/*"), (":authority", "depot")]);
    assert_eq!(run(&fields), Err(ParseError::BadRequest));
}

#[test]
fn rejects_connection_fields() {
    for name in ["connection", "proxy-connection", "keep-alive", "transfer-encoding", "upgrade"] {
        assert_eq!(run(&with(&[(name, "x")])), Err(ParseError::BadRequest), "{name}");
    }
}`,
solution: String.raw`enum Method { Get, Post, Other(String) }
struct Target { path: String }
struct Headers { lines: Vec<(String, String)> }
struct Request { method: Method, target: Target, headers: Headers }
#[derive(Debug, PartialEq)]
enum ParseError { BadRequest }

impl Headers {
    fn get(&self, name: &str) -> Option<&str> {
        let line = self.lines.iter().find(|(n, _)| n.eq_ignore_ascii_case(name))?;
        Some(&line.1)
    }

    fn add(&mut self, name: &str, value: &str) {
        self.lines.push((name.to_string(), value.to_string()));
    }
}

fn method(name: &str) -> Method {
    match name {
        "GET" => Method::Get,
        "POST" => Method::Post,
        other => Method::Other(other.to_string()),
    }
}

// HTTP/1.1: text
fn from_text(head: &str) -> Result<Request, ParseError> {
    let mut lines = head.split("\r\n");
    let mut parts = lines.next().unwrap_or("").split(' ');
    let (Some(verb), Some(path), Some("HTTP/1.1")) = (parts.next(), parts.next(), parts.next()) else {
        return Err(ParseError::BadRequest);
    };
    let mut headers = Headers { lines: Vec::new() };
    for line in lines.take_while(|line| !line.is_empty()) {
        let (name, value) = line.split_once(':').ok_or(ParseError::BadRequest)?;
        headers.add(name, value.trim());
    }
    Ok(Request { method: method(verb), target: Target { path: path.to_string() }, headers })
}

// HTTP/2 and HTTP/3: a list of fields, already decompressed
fn from_fields(fields: &[(&str, &str)]) -> Result<Request, ParseError> {
    let (mut verb, mut scheme, mut path, mut authority) = (None, None, None, None);
    let mut headers = Headers { lines: Vec::new() };
    for &(name, value) in fields {
        if name.starts_with(':') {
            let slot = match name {
                ":method" => &mut verb,
                ":scheme" => &mut scheme,
                ":path" => &mut path,
                ":authority" => &mut authority,
                _ => return Err(ParseError::BadRequest),
            };
            if !headers.lines.is_empty() || slot.replace(value).is_some() {
                return Err(ParseError::BadRequest);
            }
        } else if ["Connection", "Proxy-Connection", "Keep-Alive", "Transfer-Encoding", "Upgrade"]
            .iter()
            .any(|banned| name.eq_ignore_ascii_case(banned))
        {
            return Err(ParseError::BadRequest);
        } else {
            headers.add(name, value);
        }
    }
    let (Some(verb), Some(_), Some(path)) = (verb, scheme, path) else {
        return Err(ParseError::BadRequest);
    };
    if path.is_empty() {
        return Err(ParseError::BadRequest);
    }
    if let Some(authority) = authority {
        headers.lines.insert(0, ("host".to_string(), authority.to_string()));
    }
    Ok(Request { method: method(verb), target: Target { path: path.to_string() }, headers })
}

fn handle(request: &Request) -> (u16, String) {
    let host = request.headers.get("Host").unwrap_or("unknown");
    match (&request.method, request.target.path.as_str()) {
        (Method::Get, "/parcels/CL-4821") => (200, format!("NORTH from {host}")),
        (Method::Post, "/scans") => (201, format!("recorded at {host}")),
        (Method::Other(name), _) => (501, name.clone()),
        _ => (404, String::new()),
    }
}

fn main() {
    let text = "GET /parcels/CL-4821 HTTP/1.1\r\nHost: depot.crateline.example\r\n\r\n";
    let fields = [(":method", "GET"), (":scheme", "https"), (":path", "/parcels/CL-4821"), (":authority", "depot.crateline.example")];
    for request in [from_text(text), from_fields(&fields)] {
        println!("{:?}", request.map(|request| handle(&request)));
    }
}
`,
expected: String.raw`Ok((200, "NORTH from depot.crateline.example"))
Ok((200, "NORTH from depot.crateline.example"))`,
hint: "Keep an `Option` for each pseudo-header. `replace` returns the earlier value, which tells you about a repeat, and a non-empty `headers` tells you that a pseudo-header is late.",
wrong: [["|| slot.replace(value).is_some()", "|| (slot.replace(value).is_some() && false)"], ["!headers.lines.is_empty() || ", ""], ["_ => return Err(ParseError::BadRequest),\n            };", "_ => continue,\n            };"]],
snippets: [
{ compiles: true, stdout: "true :method GET\ntrue :scheme https\ntrue :path /parcels/CL-4821\nfalse accept text/plain", code: String.raw`fn main() {
    let fields = [(":method", "GET"), (":scheme", "https"), (":path", "/parcels/CL-4821"), ("accept", "text/plain")];
    for (name, value) in fields {
        println!("{} {name} {value}", name.starts_with(':'));
    }
}` } ] },

  ],
  challenges: [

{ id: 'scan-server', bin: 'http08_13_scan_server', title: "The whole scan server", type: 'code', kind: 'challenge', difficulty: 8,
body: String.raw`Put the server together. Write ~serve_connection(input, output, store)~, which answers requests until the connection ends. The store, ~Response~ and ~read_head~ are given.

| Request | Answer |
| --- | --- |
| ~GET~ or ~HEAD /parcels/{code}~ | 200 with the latest hub and ~Content-Type: text/plain~; 404 unknown; 400 malformed code |
| ~POST /scans~ | ~post_scan~ with the ~Scan-Id~ value, if any |
| other method on these paths | 405 with ~Allow: GET, HEAD~ or ~Allow: POST~ |
| other path | 404 |

The connection stays open after these. ~HEAD~ gets no body. For HTTP/1.0 or the ~close~ option, add ~Connection: close~ last and stop.

The following get an empty answer with ~Connection: close~, and nothing more is read:

- **400**: cut-off input or a head over 8000 bytes, a request line that is not three parts with version 1.1 or 1.0, a bad field line or name, a repeated or non-digit length, two ~Host~ lines, or none in 1.1
- **413**: a body over ~MAX_BODY~
- **501**: any ~Transfer-Encoding~

Return other I/O errors.`,
starter: String.raw`use std::collections::HashMap;
use std::io::{self, BufRead, Read, Write};
use std::sync::Mutex;

const MAX_BODY: u64 = 1000;

#[derive(Clone)]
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
    // Status line, headers, Content-Length and the empty line.
    fn write_head(&self, output: &mut impl Write) -> io::Result<()> {
        let reason = match self.status {
            200 => "OK", 201 => "Created", 400 => "Bad Request", 404 => "Not Found",
            405 => "Method Not Allowed", 409 => "Conflict", 413 => "Content Too Large",
            501 => "Not Implemented", _ => "",
        };
        write!(output, "HTTP/1.1 {} {reason}\r\n", self.status)?;
        for (name, value) in &self.headers {
            write!(output, "{name}: {value}\r\n")?;
        }
        write!(output, "Content-Length: {}\r\n\r\n", self.body.len())
    }
    fn write_to(&self, output: &mut impl Write) -> io::Result<()> {
        self.write_head(output)?;
        output.write_all(&self.body)
    }
}

fn valid_code(code: &str) -> bool {
    code.strip_prefix("CL-").is_some_and(|d| d.len() == 4 && d.bytes().all(|b| b.is_ascii_digit()))
}

struct Scan { hub: String }

#[derive(Default)]
struct State { scans: HashMap<String, Vec<Scan>>, answered: HashMap<String, (Vec<u8>, Response)> }

#[derive(Default)]
struct Store { state: Mutex<State> }

impl Store {
    fn last_hub(&self, code: &str) -> Option<String> {
        let state = self.state.lock().unwrap();
        state.scans.get(code)?.last().map(|scan| scan.hub.clone())
    }

    // The whole answer to POST /scans: 201, 400 or 409.
    fn post_scan(&self, id: Option<&str>, body: &[u8]) -> Response {
        let mut state = self.state.lock().unwrap();
        if let Some((first, answer)) = id.and_then(|id| state.answered.get(id)) {
            return if first == body { answer.clone() } else { Response::new(409) };
        }
        let scan = std::str::from_utf8(body).ok().and_then(|text| text.split_once('@'));
        let Some((code, hub)) = scan.filter(|(code, hub)| {
            valid_code(code) && !hub.is_empty() && hub.bytes().all(|b| b.is_ascii_uppercase())
        }) else {
            return Response::new(400);
        };
        state.scans.entry(code.to_string()).or_default().push(Scan { hub: hub.to_string() });
        let answer = Response::new(201).body(format!("recorded {code}@{hub}"));
        if let Some(id) = id {
            state.answered.insert(id.to_string(), (body.to_vec(), answer.clone()));
        }
        answer
    }
}

// The lines of one head. None: the client closed or timed out between requests.
// A head that is cut off or longer than 8000 bytes gives UnexpectedEof.
fn read_head(input: &mut impl BufRead) -> io::Result<Option<Vec<String>>> {
    let mut input = Read::take(input, 8000);
    let (mut lines, mut line) = (Vec::new(), Vec::new());
    loop {
        line.clear();
        if let Err(error) = input.read_until(b'\n', &mut line) {
            let timeout = matches!(error.kind(), io::ErrorKind::WouldBlock | io::ErrorKind::TimedOut);
            let idle = lines.is_empty() && line.is_empty();
            return if timeout && idle { Ok(None) } else { Err(error) };
        }
        if line.is_empty() && lines.is_empty() {
            return Ok(None);
        }
        let text = line.strip_suffix(b"\r\n").ok_or(io::ErrorKind::UnexpectedEof)?;
        if text.is_empty() {
            return Ok(Some(lines));
        }
        lines.push(String::from_utf8_lossy(text).into_owned());
    }
}

fn serve_connection(input: &mut impl BufRead, output: &mut impl Write, store: &Store) -> io::Result<()> {
    todo!()
}

fn main() -> io::Result<()> {
    let store = Store::default();
    let text = "POST /scans HTTP/1.1\r\nHost: depot\r\nContent-Length: 13\r\n\r\nCL-4821@NORTH\
                GET /parcels/CL-4821 HTTP/1.1\r\nHost: depot\r\n\r\n";
    let mut output = Vec::new();
    serve_connection(&mut text.as_bytes(), &mut output, &store)?;
    println!("{:?}", String::from_utf8_lossy(&output));
    Ok(())
}
`,
tests: String.raw`use std::collections::VecDeque;
use std::io::{BufReader, ErrorKind};

struct Pieces {
    parts: VecDeque<Vec<u8>>,
}

impl Pieces {
    fn new(parts: &[&str]) -> Pieces {
        Pieces { parts: parts.iter().map(|part| part.as_bytes().to_vec()).collect() }
    }
}

impl Read for Pieces {
    fn read(&mut self, buf: &mut [u8]) -> io::Result<usize> {
        let Some(mut piece) = self.parts.pop_front() else { return Ok(0) };
        let n = piece.len().min(buf.len());
        buf[..n].copy_from_slice(&piece[..n]);
        piece.drain(..n);
        if !piece.is_empty() {
            self.parts.push_front(piece);
        }
        Ok(n)
    }
}

// Fails instead of letting a server loop run for ever.
struct Guard { input: Pieces, failure: Option<ErrorKind>, calls: u32 }

impl Read for Guard {
    fn read(&mut self, buf: &mut [u8]) -> io::Result<usize> {
        self.calls += 1;
        assert!(self.calls < 1000, "the server keeps reading after the end");
        match self.input.read(buf)? {
            0 => self.failure.map_or(Ok(0), |kind| Err(kind.into())),
            n => Ok(n),
        }
    }
}

fn feed(parts: &[&str], failure: Option<ErrorKind>, store: &Store) -> (io::Result<()>, String) {
    let mut input = BufReader::new(Guard { input: Pieces::new(parts), failure, calls: 0 });
    let mut output = Vec::new();
    let result = serve_connection(&mut input, &mut output, store);
    (result, String::from_utf8(output).unwrap())
}

fn run(store: &Store, text: &str) -> String {
    let (result, output) = feed(&[text], None, store);
    result.unwrap();
    output
}

fn req(line: &str, fields: &str, body: &str) -> String {
    let length = if body.is_empty() { String::new() } else { format!("Content-Length: {}\r\n", body.len()) };
    format!("{line} HTTP/1.1\r\nHost: depot\r\n{fields}{length}\r\n{body}")
}

fn answer(status: &str, fields: &str, body: &str) -> String {
    format!("HTTP/1.1 {status}\r\n{fields}Content-Length: {}\r\n\r\n{body}", body.len())
}

fn empty(status: &str) -> String {
    answer(status, "", "")
}

fn refusal(status: &str) -> String {
    answer(status, "Connection: close\r\n", "")
}

fn hub(name: &str) -> String {
    answer("200 OK", "Content-Type: text/plain\r\n", name)
}

fn created(scan: &str) -> String {
    answer("201 Created", "", &format!("recorded {scan}"))
}

fn get() -> String {
    req("GET /parcels/CL-4821", "", "")
}

#[test]
fn records_and_looks_up_on_one_connection() {
    let text = get() + &req("POST /scans", "", "CL-4821@NORTH") + &get() + &req("GET /parcels/48", "", "") + &req("GET /vans", "", "");
    let wanted = empty("404 Not Found") + &created("CL-4821@NORTH") + &hub("NORTH") + &empty("400 Bad Request") + &empty("404 Not Found");
    assert_eq!(run(&Store::default(), &text), wanted);
}

#[test]
fn passes_the_scan_id_on() {
    let post = |body| req("POST /scans", "scan-id: a1\r\n", body);
    let text = post("CL-4821@NORTH") + &post("CL-4821@NORTH") + &post("CL-4821@SOUTH") + &get();
    let wanted = created("CL-4821@NORTH").repeat(2) + &empty("409 Conflict") + &hub("NORTH");
    assert_eq!(run(&Store::default(), &text), wanted);
}

#[test]
fn leaves_out_the_body_for_head() {
    let store = Store::default();
    store.post_scan(None, b"CL-4821@NORTH");
    let text = req("HEAD /parcels/CL-4821", "", "") + &get();
    let head = hub("NORTH").replace("\r\n\r\nNORTH", "\r\n\r\n");
    assert_eq!(run(&store, &text), head + &hub("NORTH"));
}

#[test]
fn names_the_allowed_methods_and_keeps_going() {
    let text = req("POST /parcels/CL-4821", "", "xyz") + &req("DELETE /scans", "", "") + &get();
    let wanted = answer("405 Method Not Allowed", "Allow: GET, HEAD\r\n", "")
        + &answer("405 Method Not Allowed", "Allow: POST\r\n", "")
        + &empty("404 Not Found");
    assert_eq!(run(&Store::default(), &text), wanted);
}

#[test]
fn closes_when_asked() {
    let closing = req("GET /x", "Connection: TE, Close\r\n", "") + &get();
    assert_eq!(run(&Store::default(), &closing), refusal("404 Not Found"));
    let old = "GET /x HTTP/1.0\r\n\r\nGET /x HTTP/1.0\r\n\r\n";
    assert_eq!(run(&Store::default(), old), refusal("404 Not Found"));
}

#[test]
fn limits_the_body() {
    let store = Store::default();
    let fits = req("POST /scans", "", &"x".repeat(1000)) + &get();
    assert_eq!(run(&store, &fits), empty("400 Bad Request") + &empty("404 Not Found"));
    for length in ["1001", "99999999999999999999"] {
        let text = format!("POST /scans HTTP/1.1\r\nHost: depot\r\nContent-Length: {length}\r\n\r\n") + &get();
        assert_eq!(run(&store, &text), refusal("413 Content Too Large"));
    }
}

#[test]
fn refuses_requests_it_cannot_trust() {
    let store = Store::default();
    let bad = refusal("400 Bad Request");
    for head in ["\r\n", "GET /x\r\n", "GET /x HTTP/2.0\r\nHost: d\r\n", "GET /x HTTP/1.1\r\n",
        "GET /x HTTP/1.1\r\nHost: d\r\nHost: d\r\n", "GET /x HTTP/1.1\r\nHost : d\r\n",
        "GET /x HTTP/1.1\r\nHost: d\r\nnonsense\r\n", "GET /x HTTP/1.1\r\nHost: d\r\nContent-Length: +1\r\n",
        "GET /x HTTP/1.1\r\nHost: d\r\nContent-Length: 0\r\nContent-Length: 0\r\n"] {
        assert_eq!(run(&store, &format!("{head}\r\n{}", get())), bad, "{head:?}");
    }
    let coded = req("POST /scans", "Transfer-Encoding: chunked\r\n", "") + &get();
    assert_eq!(run(&store, &coded), refusal("501 Not Implemented"));
}

#[test]
fn refuses_input_that_is_cut_off() {
    let store = Store::default();
    let whole = req("POST /scans", "", "CL-4821@NORTH");
    for end in [5, 30, whole.len() - 1] {
        assert_eq!(run(&store, &whole[..end]), refusal("400 Bad Request"), "{end}");
    }
    assert_eq!(run(&store, &get()), empty("404 Not Found"));
}

#[test]
fn works_with_pieces() {
    let store = Store::default();
    let parts = ["POST /sc", "ans HTTP/1.1\r\nHost: d\r\nContent-Le", "ngth: 13\r\n\r\nCL-48", "21@NORTH"];
    let (result, output) = feed(&parts, None, &store);
    result.unwrap();
    assert_eq!(output, created("CL-4821@NORTH"));
}

#[test]
fn ends_on_idle_and_passes_errors_on() {
    let store = Store::default();
    let (result, output) = feed(&[], Some(ErrorKind::TimedOut), &store);
    assert!(result.is_ok() && output.is_empty());
    let (result, output) = feed(&[], Some(ErrorKind::ConnectionReset), &store);
    assert_eq!(result.unwrap_err().kind(), ErrorKind::ConnectionReset);
    assert!(output.is_empty());
}`,
solution: String.raw`use std::collections::HashMap;
use std::io::{self, BufRead, Read, Write};
use std::sync::Mutex;

const MAX_BODY: u64 = 1000;

#[derive(Clone)]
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
    // Status line, headers, Content-Length and the empty line.
    fn write_head(&self, output: &mut impl Write) -> io::Result<()> {
        let reason = match self.status {
            200 => "OK", 201 => "Created", 400 => "Bad Request", 404 => "Not Found",
            405 => "Method Not Allowed", 409 => "Conflict", 413 => "Content Too Large",
            501 => "Not Implemented", _ => "",
        };
        write!(output, "HTTP/1.1 {} {reason}\r\n", self.status)?;
        for (name, value) in &self.headers {
            write!(output, "{name}: {value}\r\n")?;
        }
        write!(output, "Content-Length: {}\r\n\r\n", self.body.len())
    }
    fn write_to(&self, output: &mut impl Write) -> io::Result<()> {
        self.write_head(output)?;
        output.write_all(&self.body)
    }
}

fn valid_code(code: &str) -> bool {
    code.strip_prefix("CL-").is_some_and(|d| d.len() == 4 && d.bytes().all(|b| b.is_ascii_digit()))
}

struct Scan { hub: String }

#[derive(Default)]
struct State { scans: HashMap<String, Vec<Scan>>, answered: HashMap<String, (Vec<u8>, Response)> }

#[derive(Default)]
struct Store { state: Mutex<State> }

impl Store {
    fn last_hub(&self, code: &str) -> Option<String> {
        let state = self.state.lock().unwrap();
        state.scans.get(code)?.last().map(|scan| scan.hub.clone())
    }

    // The whole answer to POST /scans: 201, 400 or 409.
    fn post_scan(&self, id: Option<&str>, body: &[u8]) -> Response {
        let mut state = self.state.lock().unwrap();
        if let Some((first, answer)) = id.and_then(|id| state.answered.get(id)) {
            return if first == body { answer.clone() } else { Response::new(409) };
        }
        let scan = std::str::from_utf8(body).ok().and_then(|text| text.split_once('@'));
        let Some((code, hub)) = scan.filter(|(code, hub)| {
            valid_code(code) && !hub.is_empty() && hub.bytes().all(|b| b.is_ascii_uppercase())
        }) else {
            return Response::new(400);
        };
        state.scans.entry(code.to_string()).or_default().push(Scan { hub: hub.to_string() });
        let answer = Response::new(201).body(format!("recorded {code}@{hub}"));
        if let Some(id) = id {
            state.answered.insert(id.to_string(), (body.to_vec(), answer.clone()));
        }
        answer
    }
}

// The lines of one head. None: the client closed or timed out between requests.
// A head that is cut off or longer than 8000 bytes gives UnexpectedEof.
fn read_head(input: &mut impl BufRead) -> io::Result<Option<Vec<String>>> {
    let mut input = Read::take(input, 8000);
    let (mut lines, mut line) = (Vec::new(), Vec::new());
    loop {
        line.clear();
        if let Err(error) = input.read_until(b'\n', &mut line) {
            let timeout = matches!(error.kind(), io::ErrorKind::WouldBlock | io::ErrorKind::TimedOut);
            let idle = lines.is_empty() && line.is_empty();
            return if timeout && idle { Ok(None) } else { Err(error) };
        }
        if line.is_empty() && lines.is_empty() {
            return Ok(None);
        }
        let text = line.strip_suffix(b"\r\n").ok_or(io::ErrorKind::UnexpectedEof)?;
        if text.is_empty() {
            return Ok(Some(lines));
        }
        lines.push(String::from_utf8_lossy(text).into_owned());
    }
}

fn route(store: &Store, method: &str, path: &str, id: Option<&str>, body: &[u8]) -> Response {
    if let Some(code) = path.strip_prefix("/parcels/") {
        if method != "GET" && method != "HEAD" {
            return Response::new(405).header("Allow", "GET, HEAD");
        }
        if !valid_code(code) {
            return Response::new(400);
        }
        return match store.last_hub(code) {
            Some(hub) => Response::new(200).header("Content-Type", "text/plain").body(hub),
            None => Response::new(404),
        };
    }
    match (method, path) {
        ("POST", "/scans") => store.post_scan(id, body),
        (_, "/scans") => Response::new(405).header("Allow", "POST"),
        _ => Response::new(404),
    }
}

fn refuse(output: &mut impl Write, status: u16) -> io::Result<()> {
    Response::new(status).header("Connection", "close").write_to(output)
}

fn serve_connection(input: &mut impl BufRead, output: &mut impl Write, store: &Store) -> io::Result<()> {
    loop {
        let lines = match read_head(input) {
            Ok(Some(lines)) => lines,
            Ok(None) => return Ok(()),
            Err(error) if error.kind() == io::ErrorKind::UnexpectedEof => return refuse(output, 400),
            Err(error) => return Err(error),
        };
        let mut parts = lines.first().map_or("", String::as_str).split(' ');
        let (Some(method), Some(path), Some(version @ ("HTTP/1.1" | "HTTP/1.0")), None) =
            (parts.next(), parts.next(), parts.next(), parts.next())
        else {
            return refuse(output, 400);
        };
        let (mut length, mut id, mut hosts) = (None, None, 0);
        let mut close = version == "HTTP/1.0";
        for line in &lines[1..] {
            let Some((name, value)) = line.split_once(':') else {
                return refuse(output, 400);
            };
            if name.is_empty() || !name.bytes().all(|b| b.is_ascii_graphic()) {
                return refuse(output, 400);
            }
            let value = value.trim_matches([' ', '\t']);
            match name.to_ascii_lowercase().as_str() {
                "content-length" => {
                    let digits = !value.is_empty() && value.bytes().all(|b| b.is_ascii_digit());
                    if !digits || length.is_some() {
                        return refuse(output, 400);
                    }
                    // Digits that do not fit a u64 are certainly over the limit.
                    length = Some(value.parse().unwrap_or(u64::MAX));
                }
                "transfer-encoding" => return refuse(output, 501),
                "connection" => {
                    close |= value.split(',').any(|option| option.trim().eq_ignore_ascii_case("close"));
                }
                "host" => hosts += 1,
                "scan-id" => id = Some(value),
                _ => {}
            }
        }
        if hosts > 1 || (hosts == 0 && version == "HTTP/1.1") {
            return refuse(output, 400);
        }
        let length = length.unwrap_or(0);
        if length > MAX_BODY {
            return refuse(output, 413);
        }
        let mut body = vec![0; length as usize];
        match input.read_exact(&mut body) {
            Err(error) if error.kind() == io::ErrorKind::UnexpectedEof => return refuse(output, 400),
            result => result?,
        }
        let mut response = route(store, method, path, id, &body);
        if close {
            response = response.header("Connection", "close");
        }
        if method == "HEAD" {
            response.write_head(output)?;
        } else {
            response.write_to(output)?;
        }
        if close {
            return Ok(());
        }
    }
}

fn main() -> io::Result<()> {
    let store = Store::default();
    let text = "POST /scans HTTP/1.1\r\nHost: depot\r\nContent-Length: 13\r\n\r\nCL-4821@NORTH\
                GET /parcels/CL-4821 HTTP/1.1\r\nHost: depot\r\n\r\n";
    let mut output = Vec::new();
    serve_connection(&mut text.as_bytes(), &mut output, &store)?;
    println!("{:?}", String::from_utf8_lossy(&output));
    Ok(())
}
`,
expected: String.raw`"HTTP/1.1 201 Created\r\nContent-Length: 22\r\n\r\nrecorded CL-4821@NORTHHTTP/1.1 200 OK\r\nContent-Type: text/plain\r\nContent-Length: 5\r\n\r\nNORTH"`,
hint: "Loop: head, request line, field lines, checks, body, route, write. Put the routing in its own function that returns a `Response`, so that `Connection: close` and `HEAD` are handled in one place.",
wrong: [["if method == \"HEAD\" {", "if false {"], ["if !digits || length.is_some() {", "if !digits {"], ["if length > MAX_BODY {\n            return refuse(output, 413);", "if length > MAX_BODY + 1000 {\n            return refuse(output, 413);"]], },

{ id: 'frame-reader', bin: 'http08_14_frame_reader', title: "Put streams back together", type: 'code', kind: 'challenge', difficulty: 9,
body: String.raw`Noor captured uploads that travel in HTTP/2 frames. Your function ~read_bodies(input, max_frame)~ collects the ~DATA~ payloads of each stream and returns the pairs of stream and body **in the order in which the streams end**.

- A frame is a 9-byte header, then ~length~ payload bytes. ~parse_header~ is given.
- ~END_STREAM~ on a ~DATA~ frame ends its stream. Other flags don't matter, and nobody here uses padding.
- Skip the payload of every other frame type.
- A length over ~max_frame~, in any frame, gives ~FrameSize~. Say so before you make room for the payload.
- ~DATA~ on stream 0 gives ~Protocol~, and after its stream ended ~StreamClosed~. RFC 9113 names these errors.
- Input may end between frames: leave out unfinished streams. Ending inside a frame gives ~CutOff~. Other I/O errors give ~Io~.

This is a part of the protocol. A server also has to limit the streams and the sum of their bodies.`,
starter: String.raw`use std::io::{self, Read};

const DATA: u8 = 0;
const END_STREAM: u8 = 0x1;

struct FrameHeader { length: u32, kind: u8, flags: u8, stream: u32 }

fn parse_header(bytes: &[u8; 9]) -> FrameHeader {
    let [l0, l1, l2, kind, flags, s0, s1, s2, s3] = *bytes;
    FrameHeader {
        length: u32::from_be_bytes([0, l0, l1, l2]),
        kind,
        flags,
        stream: u32::from_be_bytes([s0, s1, s2, s3]) & 0x7fff_ffff,
    }
}

#[derive(Debug, PartialEq)]
enum FrameError {
    FrameSize,    // FRAME_SIZE_ERROR
    Protocol,     // PROTOCOL_ERROR
    StreamClosed, // STREAM_CLOSED
    CutOff,
    Io(io::ErrorKind),
}

fn read_bodies(input: &mut impl Read, max_frame: u32) -> Result<Vec<(u32, Vec<u8>)>, FrameError> {
    todo!()
}

fn main() {
    let bytes = [
        0, 0, 3, 0, 0, 0, 0, 0, 1, b'C', b'L', b'-',
        0, 0, 2, 0, 1, 0, 0, 0, 3, b'o', b'k',
        0, 0, 4, 0, 1, 0, 0, 0, 1, b'4', b'8', b'2', b'1',
    ];
    match read_bodies(&mut &bytes[..], 16_384) {
        Ok(bodies) => {
            for (stream, body) in bodies {
                println!("{stream}: {}", String::from_utf8_lossy(&body));
            }
        }
        Err(error) => println!("{error:?}"),
    }
}
`,
tests: String.raw`// Hands out a few bytes at a time, then ends or fails.
struct Chunks { bytes: Vec<u8>, at: usize, step: usize, failure: Option<io::ErrorKind>, calls: u32 }

impl Read for Chunks {
    fn read(&mut self, buf: &mut [u8]) -> io::Result<usize> {
        self.calls += 1;
        assert!(self.calls < 1000, "the reader keeps reading after the end");
        let n = self.step.min(buf.len()).min(self.bytes.len() - self.at);
        if n == 0 && !buf.is_empty() && let Some(kind) = self.failure {
            return Err(kind.into());
        }
        buf[..n].copy_from_slice(&self.bytes[self.at..self.at + n]);
        self.at += n;
        Ok(n)
    }
}

fn frame(kind: u8, flags: u8, stream: u32, payload: &str) -> Vec<u8> {
    let mut out = (payload.len() as u32).to_be_bytes()[1..].to_vec();
    out.extend([kind, flags]);
    out.extend(stream.to_be_bytes());
    out.extend(payload.bytes());
    out
}

fn read(bytes: Vec<u8>, step: usize, max: u32) -> Result<Vec<(u32, String)>, FrameError> {
    let mut input = Chunks { bytes, at: 0, step, failure: None, calls: 0 };
    let bodies = read_bodies(&mut input, max)?;
    Ok(bodies.into_iter().map(|(stream, body)| (stream, String::from_utf8(body).unwrap())).collect())
}

fn done(list: &[(u32, &str)]) -> Result<Vec<(u32, String)>, FrameError> {
    Ok(list.iter().map(|&(stream, body)| (stream, body.to_string())).collect())
}

fn mixed() -> Vec<u8> {
    [frame(0, 0, 1, "CL-"), frame(0, 0, 3, "NOR"), frame(0, 0, 5, "open"), frame(0, 1, 3, "TH"), frame(0, 1, 1, "4821")].concat()
}

#[test]
fn joins_interleaved_streams_in_the_order_they_end() {
    assert_eq!(read(mixed(), 64, 100), done(&[(3, "NORTH"), (1, "CL-4821")]));
}

#[test]
fn takes_input_cut_anywhere() {
    for step in [1, 2, 7, 10] {
        assert_eq!(read(mixed(), step, 100), done(&[(3, "NORTH"), (1, "CL-4821")]), "{step}");
    }
}

#[test]
fn skips_other_frames_and_flags() {
    let bytes = [frame(4, 0, 0, "abcdef"), frame(1, 1, 1, "head"), frame(0, 0xf6, 1, "a"), frame(0xee, 1, 1, "??"), frame(0, 0x41, 1, "")];
    assert_eq!(read(bytes.concat(), 64, 100), done(&[(1, "a")]));
}

#[test]
fn ignores_the_reserved_bit() {
    let bytes = [frame(0, 0, 0x8000_0007, "a"), frame(0, 1, 7, "b")].concat();
    assert_eq!(read(bytes, 64, 100), done(&[(7, "ab")]));
}

#[test]
fn refuses_a_frame_over_the_limit() {
    assert_eq!(read(frame(0, 1, 1, "1234"), 64, 4), done(&[(1, "1234")]));
    assert_eq!(read(frame(0, 1, 1, "12345"), 64, 4), Err(FrameError::FrameSize));
    assert_eq!(read(frame(4, 0, 0, "12345"), 64, 4), Err(FrameError::FrameSize));
    let header_only = vec![0xff, 0xff, 0xff, 0, 0, 0, 0, 0, 1];
    assert_eq!(read(header_only, 64, 4), Err(FrameError::FrameSize));
}

#[test]
fn refuses_data_on_stream_zero() {
    assert_eq!(read(frame(0, 0, 0, "a"), 64, 100), Err(FrameError::Protocol));
}

#[test]
fn refuses_data_after_the_end() {
    let bytes = [frame(0, 1, 1, "a"), frame(0, 0, 1, "b")].concat();
    assert_eq!(read(bytes, 64, 100), Err(FrameError::StreamClosed));
}

#[test]
fn notices_a_cut_frame() {
    let whole = frame(0, 1, 1, "abc");
    for end in [1, 8, 9, 11] {
        assert_eq!(read(whole[..end].to_vec(), 64, 100), Err(FrameError::CutOff), "{end}");
    }
    assert_eq!(read(Vec::new(), 64, 100), done(&[]));
}

#[test]
fn passes_other_errors_on() {
    for bytes in [Vec::new(), vec![0, 0, 1]] {
        let failure = Some(io::ErrorKind::ConnectionReset);
        let mut input = Chunks { bytes, at: 0, step: 64, failure, calls: 0 };
        let result = read_bodies(&mut input, 100);
        assert_eq!(result, Err(FrameError::Io(io::ErrorKind::ConnectionReset)));
    }
}`,
solution: String.raw`use std::collections::{HashMap, HashSet};
use std::io::{self, Read};

const DATA: u8 = 0;
const END_STREAM: u8 = 0x1;

struct FrameHeader { length: u32, kind: u8, flags: u8, stream: u32 }

fn parse_header(bytes: &[u8; 9]) -> FrameHeader {
    let [l0, l1, l2, kind, flags, s0, s1, s2, s3] = *bytes;
    FrameHeader {
        length: u32::from_be_bytes([0, l0, l1, l2]),
        kind,
        flags,
        stream: u32::from_be_bytes([s0, s1, s2, s3]) & 0x7fff_ffff,
    }
}

#[derive(Debug, PartialEq)]
enum FrameError {
    FrameSize,    // FRAME_SIZE_ERROR
    Protocol,     // PROTOCOL_ERROR
    StreamClosed, // STREAM_CLOSED
    CutOff,
    Io(io::ErrorKind),
}

fn failed(error: io::Error) -> FrameError {
    match error.kind() {
        io::ErrorKind::UnexpectedEof => FrameError::CutOff,
        kind => FrameError::Io(kind),
    }
}

fn read_bodies(input: &mut impl Read, max_frame: u32) -> Result<Vec<(u32, Vec<u8>)>, FrameError> {
    let mut open: HashMap<u32, Vec<u8>> = HashMap::new();
    let mut ended = HashSet::new();
    let mut finished = Vec::new();
    loop {
        let mut bytes = [0; 9];
        // The input may end here, but nowhere later in a frame.
        match input.read_exact(&mut bytes[..1]) {
            Err(error) if error.kind() == io::ErrorKind::UnexpectedEof => return Ok(finished),
            result => result.map_err(failed)?,
        }
        input.read_exact(&mut bytes[1..]).map_err(failed)?;
        let header = parse_header(&bytes);
        if header.length > max_frame {
            return Err(FrameError::FrameSize);
        }
        let mut payload = vec![0; header.length as usize];
        input.read_exact(&mut payload).map_err(failed)?;
        if header.kind != DATA {
            continue;
        }
        if header.stream == 0 {
            return Err(FrameError::Protocol);
        }
        if ended.contains(&header.stream) {
            return Err(FrameError::StreamClosed);
        }
        open.entry(header.stream).or_default().extend_from_slice(&payload);
        if header.flags & END_STREAM != 0 {
            ended.insert(header.stream);
            let body = open.remove(&header.stream).unwrap_or_default();
            finished.push((header.stream, body));
        }
    }
}

fn main() {
    let bytes = [
        0, 0, 3, 0, 0, 0, 0, 0, 1, b'C', b'L', b'-',
        0, 0, 2, 0, 1, 0, 0, 0, 3, b'o', b'k',
        0, 0, 4, 0, 1, 0, 0, 0, 1, b'4', b'8', b'2', b'1',
    ];
    match read_bodies(&mut &bytes[..], 16_384) {
        Ok(bodies) => {
            for (stream, body) in bodies {
                println!("{stream}: {}", String::from_utf8_lossy(&body));
            }
        }
        Err(error) => println!("{error:?}"),
    }
}
`,
expected: String.raw`3: ok
1: CL-4821`,
hint: "Keep the open bodies in a `HashMap` and the ended stream numbers in a set. Read the first header byte on its own: only there is the end of input no error.",
wrong: [["open.entry(header.stream).or_default().extend_from_slice(&payload);", "open.insert(header.stream, payload);"], ["if ended.contains(&header.stream) {", "if false {"], ["Err(error) if error.kind() == io::ErrorKind::UnexpectedEof => return Ok(finished),\n            result => result.map_err(failed)?,", "Err(_) => return Ok(finished),\n            Ok(()) => {}"]], },

  ],
} satisfies Chapter;
