import type { Chapter } from '../../src/lib/course/types.ts';

export default {
  id: 'http06',
  title: 'Open connections',
  summary: 'Reuse connections, stop slow clients and serve many clients at once.',
  lessons: [

{ id: "why-reuse", bin: 'http06_01_why_reuse', title: "What a new connection costs", type: 'quiz', kind: 'step', difficulty: 4,
body: String.raw`A courier scans parcel after parcel at a locker. Noor sees that the old server closes the connection after each answer, so every scan starts with a new one.

Opening a TCP connection takes a handshake. The client sends a SYN packet, the server answers with SYN-ACK, and only then can the client send its first request byte. A **round trip** is the time for something to go there and back. So one round trip passes before the request leaves, and the request and its answer take a second one. On a weak mobile signal a round trip can last hundreds of milliseconds.

RFC 9112 lets a connection carry many requests, one after another. This is called a **persistent** connection:

| Version of the request | After the answer, by default |
| --- | --- |
| HTTP/1.1 | the connection stays open |
| HTTP/1.0 | the connection closes |

Either side can ask for something else with a header, which comes next.

Staying open is not free. Each open connection holds memory and a socket on the server, and a client that goes silent keeps holding them. This chapter first reuses connections, then protects the server from clients that abuse that. It serves many clients with threads. Async code is the other way to do that, and the web services course uses it.`,
question: "A scanner sends 10 scans one after another and waits for each answer. A round trip takes 200 ms and the server answers at once. How much time does one connection save, compared with a new connection for every scan?",
options: ["200 ms", "1800 ms", "2000 ms", "3800 ms"],
answer: 1,
explain: "With a new connection each scan costs two round trips, so 4000 ms in all. One connection costs one handshake and then one round trip for each scan: 2200 ms. The difference is 9 handshakes.",
why: ["That is a single handshake. Nine of the ten handshakes are avoided.", null, "One connection still needs its own handshake, so only nine are saved.", "The ten exchanges themselves still take one round trip each."],
more: [{
question: "An old client sends an `HTTP/1.0` request without any `Connection` header. What does a server following RFC 9112 do after the answer?",
options: ["It closes the connection", "It waits for the next request", "It refuses the request with an error", "It asks the client whether to stay"],
answer: 0,
explain: "In HTTP/1.0 a connection closes after the answer unless the client asked to keep it. Only HTTP/1.1 and later stay open by default.",
why: [null, "That is the default of HTTP/1.1, not of HTTP/1.0.", "The version is old but valid, so the request is answered as usual.", "HTTP has no such question. The server decides from the version and the headers."],
}],
snippets: [] },

{ id: "keep-alive", bin: 'http06_02_keep_alive', title: "Stay open or close", type: 'code', kind: 'step', difficulty: 5,
body: String.raw`Before the server can reuse a connection, it must decide for each request whether the connection goes on. The answer depends on the version and on the ~Connection~ header.

RFC 9112, in its section on persistence, gives the rules in this order:

1. With the ~close~ option, the connection ends after the answer.
2. Otherwise, HTTP/1.1 and later stay open.
3. Otherwise, HTTP/1.0 stays open only with the ~keep-alive~ option.

The order matters. A message that carries both options must close.

~Connection~ is not a single word. Its value is a **list** of options separated by commas, the header may appear on several lines, and RFC 9110 says that the options ignore letter case:

~~~rust
fn main() {
    let value = "Keep-Alive, Upgrade";
    for option in value.split(',') {
        println!("{:?}", option.trim());
    }
}
~~~

~~~text
"Keep-Alive"
"Upgrade"
~~~

A comparison of the whole value with ~"close"~ passes a test with a simple client. It then misses ~Close~, and it misses ~close, TE~. The server waits for another request on a connection that the client is about to drop.

~Version~ derives ~PartialOrd~, so ~>=~ compares versions in the order of their declaration. That reads like the rule "HTTP/1.1 or later".

> Remember: ~close~ wins, then the version decides.`,
task: ["Pim sees that some tracking pages hang until the browser gives up", "Make `keep_alive` follow the three rules of RFC 9112", "Search every `Connection` line and every option in its list, ignoring case"],
starter: String.raw`#[derive(PartialEq, PartialOrd)]
enum Version { Http10, Http11 }

struct Headers { lines: Vec<(String, String)> }

impl Headers {
    fn add(&mut self, name: &str, value: &str) {
        self.lines.push((name.to_string(), value.to_string()));
    }

    fn all<'a>(&'a self, name: &'a str) -> impl Iterator<Item = &'a str> {
        let same = move |line: &&(String, String)| line.0.eq_ignore_ascii_case(name);
        self.lines.iter().filter(same).map(|line| line.1.as_str())
    }
}

fn keep_alive(version: Version, headers: &Headers) -> bool {
    headers.all("Connection").next() != Some("close")
}

fn main() {
    let mut headers = Headers { lines: Vec::new() };
    println!("{}", keep_alive(Version::Http11, &headers));
    println!("{}", keep_alive(Version::Http10, &headers));
    headers.add("Connection", "close");
    println!("{}", keep_alive(Version::Http11, &headers));
}
`,
tests: String.raw`fn check(version: Version, values: &[&str]) -> bool {
    let mut headers = Headers { lines: Vec::new() };
    for value in values {
        headers.add("connection", value);
    }
    keep_alive(version, &headers)
}

#[test]
fn defaults_follow_the_version() {
    assert!(check(Version::Http11, &[]));
    assert!(!check(Version::Http10, &[]));
}

#[test]
fn old_clients_can_ask_to_stay() {
    assert!(check(Version::Http10, &["Keep-Alive"]));
}

#[test]
fn close_ignores_case() {
    assert!(!check(Version::Http11, &["CLOSE"]));
}

#[test]
fn close_is_found_in_a_list() {
    assert!(!check(Version::Http11, &["TE , close"]));
}

#[test]
fn close_is_found_on_a_second_line() {
    assert!(!check(Version::Http11, &["TE", "close"]));
}

#[test]
fn close_wins_over_keep_alive() {
    assert!(!check(Version::Http10, &["keep-alive, close"]));
}

#[test]
fn other_options_change_nothing() {
    assert!(check(Version::Http11, &["closed, TE"]));
    assert!(!check(Version::Http10, &["TE"]));
}`,
solution: String.raw`#[derive(PartialEq, PartialOrd)]
enum Version { Http10, Http11 }

struct Headers { lines: Vec<(String, String)> }

impl Headers {
    fn add(&mut self, name: &str, value: &str) {
        self.lines.push((name.to_string(), value.to_string()));
    }

    fn all<'a>(&'a self, name: &'a str) -> impl Iterator<Item = &'a str> {
        let same = move |line: &&(String, String)| line.0.eq_ignore_ascii_case(name);
        self.lines.iter().filter(same).map(|line| line.1.as_str())
    }
}

fn has_option(headers: &Headers, wanted: &str) -> bool {
    headers
        .all("Connection")
        .flat_map(|value| value.split(','))
        .any(|option| option.trim().eq_ignore_ascii_case(wanted))
}

fn keep_alive(version: Version, headers: &Headers) -> bool {
    if has_option(headers, "close") {
        return false;
    }
    version >= Version::Http11 || has_option(headers, "keep-alive")
}

fn main() {
    let mut headers = Headers { lines: Vec::new() };
    println!("{}", keep_alive(Version::Http11, &headers));
    println!("{}", keep_alive(Version::Http10, &headers));
    headers.add("Connection", "close");
    println!("{}", keep_alive(Version::Http11, &headers));
}
`,
expected: "true\nfalse\nfalse",
hint: "Write a helper that looks for one option. It goes through every `Connection` line, splits each at commas, trims the parts and compares them without case.",
wrong: [[".all(\"Connection\")\n", ".all(\"Connection\")\n        .take(1)\n"], ["option.trim().eq_ignore_ascii_case(wanted)", "option.trim() == wanted"], ["version >= Version::Http11 || has_option(headers, \"keep-alive\")", "version >= Version::Http11"]],
snippets: [
{ compiles: true, stdout: "\"Keep-Alive\"\n\"Upgrade\"", code: String.raw`fn main() {
    let value = "Keep-Alive, Upgrade";
    for option in value.split(',') {
        println!("{:?}", option.trim());
    }
}` }] },

{ id: "request-loop", bin: 'http06_03_request_loop', title: "Serve one request after another", type: 'code', kind: 'step', difficulty: 5,
body: String.raw`The server you have answers one request and drops the connection. To reuse it, put the reading and the answering in a loop.

The loop needs one reader for the **whole connection**. A ~BufReader~ takes as many bytes from the stream as it can, often past the end of the current request. If you build a new one for each request, those bytes vanish with the old one:

~~~rust
use std::io::{BufRead, BufReader};

fn main() -> std::io::Result<()> {
    let mut stream: &[u8] = b"GET /a\nGET /b\n";
    for _ in 0..2 {
        let mut reader = BufReader::new(&mut stream);
        let mut line = String::new();
        reader.read_line(&mut line)?;
        println!("{line:?}");
    }
    Ok(())
}
~~~

~~~text
"GET /a\n"
""
~~~

The second request was swallowed. So ~serve~ takes a ~BufRead~ that the caller made once.

The answer needs a ~Content-Length~ too. While the connection stays open, the client cannot use its end to find the end of the body. RFC 9112 requires every message on a persistent connection to define its own length.

The loop ends in three ways. ~read_head~ returns ~None~ when the client closed between requests. It returns an error when the input stops inside a request. And ~stays_open~, which applies the rules of the last step, can say that this answer was the last one.`,
task: ["Noor wants a scanner to send all its requests on one connection", "Make `serve` answer requests until the client closes or `stays_open` says no", "Give each answer a `Content-Length` with the length of the path", "Return the error when the input ends inside a request"],
starter: String.raw`use std::io::{self, BufRead, Write};

fn read_head(input: &mut impl BufRead) -> io::Result<Option<Vec<String>>> {
    let mut lines = Vec::new();
    loop {
        let mut line = String::new();
        if input.read_line(&mut line)? == 0 && lines.is_empty() {
            return Ok(None);
        }
        if !line.ends_with('\n') {
            return Err(io::ErrorKind::UnexpectedEof.into());
        }
        let line = line.trim_end();
        if line.is_empty() {
            return Ok(Some(lines));
        }
        lines.push(line.to_string());
    }
}

fn stays_open(head: &[String]) -> bool {
    let says = |wanted: &str| {
        let fields = head.iter().filter_map(|line| line.split_once(':'));
        let mut options = fields
            .filter(|(name, _)| name.eq_ignore_ascii_case("Connection"))
            .flat_map(|(_, value)| value.split(','));
        options.any(|option| option.trim().eq_ignore_ascii_case(wanted))
    };
    let new = head.first().is_some_and(|line| line.ends_with("HTTP/1.1"));
    !says("close") && (new || says("keep-alive"))
}

fn serve(input: &mut impl BufRead, output: &mut impl Write) -> io::Result<()> {
    if let Some(head) = read_head(input)? {
        let path = head.first().and_then(|line| line.split(' ').nth(1)).unwrap_or("/");
        write!(output, "HTTP/1.1 200 OK\r\n\r\n{path}")?;
        output.flush()?;
        if !stays_open(&head) {}
    }
    Ok(())
}

fn main() -> io::Result<()> {
    let mut input: &[u8] = b"GET /parcels/CL-4821 HTTP/1.1\r\n\r\nGET /scans HTTP/1.1\r\n\r\n";
    let mut output = Vec::new();
    serve(&mut input, &mut output)?;
    println!("{}", String::from_utf8_lossy(&output).matches("200 OK").count());
    Ok(())
}
`,
tests: String.raw`fn run(text: &str) -> (io::Result<()>, String) {
    let mut output = Vec::new();
    let result = serve(&mut text.as_bytes(), &mut output);
    (result, String::from_utf8(output).unwrap())
}

fn ok(path: &str) -> String {
    format!("HTTP/1.1 200 OK\r\nContent-Length: {}\r\n\r\n{path}", path.len())
}

#[test]
fn answers_every_request() {
    let (result, output) = run("GET /a HTTP/1.1\r\n\r\nGET /scans HTTP/1.1\r\nHost: d\r\n\r\n");
    result.unwrap();
    assert_eq!(output, ok("/a") + &ok("/scans"));
}

#[test]
fn a_silent_client_gets_nothing() {
    let (result, output) = run("");
    result.unwrap();
    assert_eq!(output, "");
}

#[test]
fn stops_when_the_client_asks_to_close() {
    let (result, output) = run("GET /a HTTP/1.1\r\nConnection: close\r\n\r\nGET /b HTTP/1.1\r\n\r\n");
    result.unwrap();
    assert_eq!(output, ok("/a"));
}

#[test]
fn stops_after_an_old_request() {
    let (result, output) = run("GET /a HTTP/1.0\r\n\r\nGET /b HTTP/1.0\r\n\r\n");
    result.unwrap();
    assert_eq!(output, ok("/a"));
}

#[test]
fn reports_a_cut_request_after_a_good_one() {
    let (result, output) = run("GET /a HTTP/1.1\r\n\r\nGET /b HT");
    assert_eq!(result.unwrap_err().kind(), io::ErrorKind::UnexpectedEof);
    assert_eq!(output, ok("/a"));
}`,
solution: String.raw`use std::io::{self, BufRead, Write};

fn read_head(input: &mut impl BufRead) -> io::Result<Option<Vec<String>>> {
    let mut lines = Vec::new();
    loop {
        let mut line = String::new();
        if input.read_line(&mut line)? == 0 && lines.is_empty() {
            return Ok(None);
        }
        if !line.ends_with('\n') {
            return Err(io::ErrorKind::UnexpectedEof.into());
        }
        let line = line.trim_end();
        if line.is_empty() {
            return Ok(Some(lines));
        }
        lines.push(line.to_string());
    }
}

fn stays_open(head: &[String]) -> bool {
    let says = |wanted: &str| {
        let fields = head.iter().filter_map(|line| line.split_once(':'));
        let mut options = fields
            .filter(|(name, _)| name.eq_ignore_ascii_case("Connection"))
            .flat_map(|(_, value)| value.split(','));
        options.any(|option| option.trim().eq_ignore_ascii_case(wanted))
    };
    let new = head.first().is_some_and(|line| line.ends_with("HTTP/1.1"));
    !says("close") && (new || says("keep-alive"))
}

fn serve(input: &mut impl BufRead, output: &mut impl Write) -> io::Result<()> {
    while let Some(head) = read_head(input)? {
        let path = head.first().and_then(|line| line.split(' ').nth(1)).unwrap_or("/");
        write!(output, "HTTP/1.1 200 OK\r\nContent-Length: {}\r\n\r\n{path}", path.len())?;
        output.flush()?;
        if !stays_open(&head) {
            break;
        }
    }
    Ok(())
}

fn main() -> io::Result<()> {
    let mut input: &[u8] = b"GET /parcels/CL-4821 HTTP/1.1\r\n\r\nGET /scans HTTP/1.1\r\n\r\n";
    let mut output = Vec::new();
    serve(&mut input, &mut output)?;
    println!("{}", String::from_utf8_lossy(&output).matches("200 OK").count());
    Ok(())
}
`,
expected: "2",
hint: "`while let Some(head) = read_head(input)?` ends the loop on a clean close and passes errors on. Count the bytes of `path` for the header, and `break` when the connection does not stay open.",
wrong: [["if !stays_open(&head) {\n            break;", "if false {\n            break;"], ["while let Some(head) = read_head(input)? {", "while let Ok(Some(head)) = read_head(input) {"], ["Content-Length: {}\\r\\n\\r\\n{path}\", path.len()", "Content-Length: {}\\r\\n\\r\\n{path}\", path.len() + 2"]],
snippets: [
{ compiles: true, stdout: "\"GET /a\\n\"\n\"\"", code: String.raw`use std::io::{BufRead, BufReader};

fn main() -> std::io::Result<()> {
    let mut stream: &[u8] = b"GET /a\nGET /b\n";
    for _ in 0..2 {
        let mut reader = BufReader::new(&mut stream);
        let mut line = String::new();
        reader.read_line(&mut line)?;
        println!("{line:?}");
    }
    Ok(())
}` }] },

{ id: "announce-close", bin: 'http06_04_announce_close', title: "Say that you will close", type: 'code', kind: 'step', difficulty: 5,
body: String.raw`A server may end a connection for its own reasons. Mara wants no scanner to hold one connection all day, so after a set number of requests the server closes it.

Closing without a word is allowed, but it hurts. The scanner may already be sending its next request into a connection that is going away, and it cannot know whether the server acted on it. For a ~POST~ with a scan, that is a bad thing to guess.

So RFC 9112 says that a server should send ~Connection: close~ in its last answer. The client that reads it must stop sending requests on this connection. The server, for its part, must not process any request that arrives after that answer, even if it is already in the buffer.

Both cases lead to the same header: the client asked to close, or the server decided to. Work that out **before** you write the answer, because headers cannot be added afterwards. An empty string keeps the line out of the other answers:

~~~rust
fn main() {
    for last in [false, true] {
        let close = if last { "Connection: close\r\n" } else { "" };
        println!("{:?}", format!("HTTP/1.1 200 OK\r\n{close}Content-Length: 0\r\n\r\n"));
    }
}
~~~

~~~text
"HTTP/1.1 200 OK\r\nContent-Length: 0\r\n\r\n"
"HTTP/1.1 200 OK\r\nConnection: close\r\nContent-Length: 0\r\n\r\n"
~~~

> Remember: announce the close in the last answer, then read no more.`,
task: ["Extend `serve` so that it answers at most `most` requests", "Put `Connection: close` after the status line of the last answer, whether the client or the limit ends the connection", "Read nothing after that answer"],
starter: String.raw`use std::io::{self, BufRead, Write};

fn read_head(input: &mut impl BufRead) -> io::Result<Option<Vec<String>>> {
    let mut lines = Vec::new();
    loop {
        let mut line = String::new();
        if input.read_line(&mut line)? == 0 && lines.is_empty() {
            return Ok(None);
        }
        if !line.ends_with('\n') {
            return Err(io::ErrorKind::UnexpectedEof.into());
        }
        let line = line.trim_end();
        if line.is_empty() {
            return Ok(Some(lines));
        }
        lines.push(line.to_string());
    }
}

fn stays_open(head: &[String]) -> bool {
    let says = |wanted: &str| {
        let fields = head.iter().filter_map(|line| line.split_once(':'));
        let mut options = fields
            .filter(|(name, _)| name.eq_ignore_ascii_case("Connection"))
            .flat_map(|(_, value)| value.split(','));
        options.any(|option| option.trim().eq_ignore_ascii_case(wanted))
    };
    let new = head.first().is_some_and(|line| line.ends_with("HTTP/1.1"));
    !says("close") && (new || says("keep-alive"))
}

fn serve(input: &mut impl BufRead, output: &mut impl Write, most: usize) -> io::Result<()> {
    while let Some(head) = read_head(input)? {
        let path = head.first().and_then(|line| line.split(' ').nth(1)).unwrap_or("/");
        write!(output, "HTTP/1.1 200 OK\r\nContent-Length: {}\r\n\r\n{path}", path.len())?;
        output.flush()?;
        if !stays_open(&head) {
            break;
        }
    }
    Ok(())
}

fn main() -> io::Result<()> {
    let mut input: &[u8] = b"GET /a HTTP/1.1\r\n\r\nGET /b HTTP/1.1\r\n\r\n";
    let mut output = Vec::new();
    serve(&mut input, &mut output, 1)?;
    println!("{:?}", String::from_utf8_lossy(&output));
    Ok(())
}
`,
tests: String.raw`fn run(mut input: &[u8], most: usize) -> (String, usize) {
    let mut output = Vec::new();
    serve(&mut input, &mut output, most).unwrap();
    (String::from_utf8(output).unwrap(), input.len())
}

const ONE: &str = "GET /a HTTP/1.1\r\n\r\n";
const BYE: &str = "GET /a HTTP/1.1\r\nConnection: close\r\n\r\n";
const KEPT: &str = "HTTP/1.1 200 OK\r\nContent-Length: 2\r\n\r\n/a";
const LAST: &str = "HTTP/1.1 200 OK\r\nConnection: close\r\nContent-Length: 2\r\n\r\n/a";

#[test]
fn an_ordinary_answer_keeps_quiet_about_closing() {
    assert_eq!(run(ONE.as_bytes(), 5).0, KEPT);
}

#[test]
fn announces_a_close_that_the_client_asked_for() {
    assert_eq!(run(BYE.as_bytes(), 5).0, LAST);
}

#[test]
fn announces_the_last_allowed_answer() {
    assert_eq!(run(ONE.repeat(2).as_bytes(), 2).0, KEPT.to_string() + LAST);
}

#[test]
fn reads_nothing_after_the_last_answer() {
    let (output, unread) = run(ONE.repeat(3).as_bytes(), 1);
    assert_eq!(output, LAST);
    assert_eq!(unread, 2 * ONE.len());
}

#[test]
fn reads_nothing_after_the_client_said_close() {
    let text = BYE.to_string() + ONE;
    assert_eq!(run(text.as_bytes(), 5).1, ONE.len());
}`,
solution: String.raw`use std::io::{self, BufRead, Write};

fn read_head(input: &mut impl BufRead) -> io::Result<Option<Vec<String>>> {
    let mut lines = Vec::new();
    loop {
        let mut line = String::new();
        if input.read_line(&mut line)? == 0 && lines.is_empty() {
            return Ok(None);
        }
        if !line.ends_with('\n') {
            return Err(io::ErrorKind::UnexpectedEof.into());
        }
        let line = line.trim_end();
        if line.is_empty() {
            return Ok(Some(lines));
        }
        lines.push(line.to_string());
    }
}

fn stays_open(head: &[String]) -> bool {
    let says = |wanted: &str| {
        let fields = head.iter().filter_map(|line| line.split_once(':'));
        let mut options = fields
            .filter(|(name, _)| name.eq_ignore_ascii_case("Connection"))
            .flat_map(|(_, value)| value.split(','));
        options.any(|option| option.trim().eq_ignore_ascii_case(wanted))
    };
    let new = head.first().is_some_and(|line| line.ends_with("HTTP/1.1"));
    !says("close") && (new || says("keep-alive"))
}

fn serve(input: &mut impl BufRead, output: &mut impl Write, most: usize) -> io::Result<()> {
    for count in 1..=most {
        let Some(head) = read_head(input)? else { break };
        let path = head.first().and_then(|line| line.split(' ').nth(1)).unwrap_or("/");
        let last = count == most || !stays_open(&head);
        let close = if last { "Connection: close\r\n" } else { "" };
        write!(output, "HTTP/1.1 200 OK\r\n{close}Content-Length: {}\r\n\r\n{path}", path.len())?;
        output.flush()?;
        if last {
            break;
        }
    }
    Ok(())
}

fn main() -> io::Result<()> {
    let mut input: &[u8] = b"GET /a HTTP/1.1\r\n\r\nGET /b HTTP/1.1\r\n\r\n";
    let mut output = Vec::new();
    serve(&mut input, &mut output, 1)?;
    println!("{:?}", String::from_utf8_lossy(&output));
    Ok(())
}
`,
expected: "\"HTTP/1.1 200 OK\\r\\nConnection: close\\r\\nContent-Length: 2\\r\\n\\r\\n/a\"",
hint: "Count the requests with a `for` over `1..=most`. The answer is the last one when the count reaches `most` or the connection does not stay open. Use that one value for the header and for leaving the loop.",
wrong: [["let last = count == most || !stays_open(&head);", "let last = !stays_open(&head);"], ["let close = if last {", "let close = if !stays_open(&head) {"], ["if last {\n            break;", "if false {\n            break;"]],
snippets: [
{ compiles: true, stdout: "\"HTTP/1.1 200 OK\\r\\nContent-Length: 0\\r\\n\\r\\n\"\n\"HTTP/1.1 200 OK\\r\\nConnection: close\\r\\nContent-Length: 0\\r\\n\\r\\n\"", code: String.raw`fn main() {
    for last in [false, true] {
        let close = if last { "Connection: close\r\n" } else { "" };
        println!("{:?}", format!("HTTP/1.1 200 OK\r\n{close}Content-Length: 0\r\n\r\n"));
    }
}` }] },

{ id: "pipelining", bin: 'http06_05_pipelining', title: "Answers in the right order", type: 'code', kind: 'step', difficulty: 6,
body: String.raw`A client does not have to wait for an answer before it sends the next request. Sending several in a row is called **pipelining**, and it saves round trips. Your loop already copes: later requests wait in the buffer until their turn.

HTTP/1.1 has no request number. The client matches answers to requests by **order** alone, so RFC 9112 says that a server must send the answers in the order in which the requests arrived.

That matters once the work runs in parallel, which the RFC allows when all the requests have safe methods, such as ~GET~. Three lookups on three threads finish in any order. If the server writes each answer as soon as it is ready, the screen shows one parcel's status under another parcel's code.

The cure is to number the requests and to hold back an answer until all earlier ones have gone out. A ~BTreeMap~ from number to answer does the holding, and ~remove~ takes an entry out only if it is there:

~~~rust
use std::collections::BTreeMap;

fn main() {
    let mut waiting = BTreeMap::from([(2, "third"), (1, "second")]);
    println!("{:?}", waiting.remove(&0));
    println!("{:?} {waiting:?}", waiting.remove(&1));
}
~~~

~~~text
None
Some("second") {2: "third"}
~~~

One arrival can release several answers, so keep removing until the next number is missing.`,
task: ["Pim sees tracking pages that show the status of a different parcel", "Make `finished` return the answers that can be sent now, in request order", "Keep the others in `waiting`, and remember in `next` which number is due"],
starter: String.raw`use std::collections::BTreeMap;
use std::sync::mpsc;
use std::thread;

#[derive(Default)]
struct InOrder {
    next: usize,
    waiting: BTreeMap<usize, String>,
}

impl InOrder {
    fn finished(&mut self, index: usize, answer: String) -> Vec<String> {
        vec![answer]
    }
}

fn main() {
    let (sender, receiver) = mpsc::channel();
    for (index, code) in ["CL-4821", "CL-7", "CL-90"].into_iter().enumerate() {
        let sender = sender.clone();
        thread::spawn(move || sender.send((index, format!("found {code}"))));
    }
    drop(sender);
    let mut order = InOrder::default();
    for (index, answer) in receiver {
        for ready in order.finished(index, answer) {
            println!("{ready}");
        }
    }
}
`,
tests: String.raw`fn answer(order: &mut InOrder, index: usize) -> Vec<String> {
    order.finished(index, format!("answer {index}"))
}

#[test]
fn sends_the_next_answer_at_once() {
    let mut order = InOrder::default();
    assert_eq!(answer(&mut order, 0), ["answer 0"]);
    assert_eq!(answer(&mut order, 1), ["answer 1"]);
}

#[test]
fn holds_back_an_early_answer() {
    let mut order = InOrder::default();
    assert!(answer(&mut order, 1).is_empty());
}

#[test]
fn releases_what_was_waiting() {
    let mut order = InOrder::default();
    answer(&mut order, 2);
    answer(&mut order, 1);
    assert_eq!(answer(&mut order, 0), ["answer 0", "answer 1", "answer 2"]);
}

#[test]
fn stops_at_a_gap() {
    let mut order = InOrder::default();
    answer(&mut order, 3);
    answer(&mut order, 1);
    assert_eq!(answer(&mut order, 0), ["answer 0", "answer 1"]);
    assert_eq!(answer(&mut order, 2), ["answer 2", "answer 3"]);
}`,
solution: String.raw`use std::collections::BTreeMap;
use std::sync::mpsc;
use std::thread;

#[derive(Default)]
struct InOrder {
    next: usize,
    waiting: BTreeMap<usize, String>,
}

impl InOrder {
    fn finished(&mut self, index: usize, answer: String) -> Vec<String> {
        self.waiting.insert(index, answer);
        let mut ready = Vec::new();
        while let Some(answer) = self.waiting.remove(&self.next) {
            ready.push(answer);
            self.next += 1;
        }
        ready
    }
}

fn main() {
    let (sender, receiver) = mpsc::channel();
    for (index, code) in ["CL-4821", "CL-7", "CL-90"].into_iter().enumerate() {
        let sender = sender.clone();
        thread::spawn(move || sender.send((index, format!("found {code}"))));
    }
    drop(sender);
    let mut order = InOrder::default();
    for (index, answer) in receiver {
        for ready in order.finished(index, answer) {
            println!("{ready}");
        }
    }
}
`,
expected: "found CL-4821\nfound CL-7\nfound CL-90",
hint: "Insert the new answer first. Then loop with `while let` on `remove(&self.next)`, and move `next` forward for each answer you take out.",
wrong: [["while let Some(answer)", "if let Some(answer)"], ["while let Some(answer) = self.waiting.remove(&self.next) {", "while let Some((_, answer)) = self.waiting.pop_first() {"]],
snippets: [
{ compiles: true, stdout: "None\nSome(\"second\") {2: \"third\"}", code: String.raw`use std::collections::BTreeMap;

fn main() {
    let mut waiting = BTreeMap::from([(2, "third"), (1, "second")]);
    println!("{:?}", waiting.remove(&0));
    println!("{:?} {waiting:?}", waiting.remove(&1));
}` }] },

{ id: "idle-timeout", bin: 'http06_06_idle_timeout', title: "A client that says nothing", type: 'code', kind: 'step', difficulty: 6,
body: String.raw`A scanner drops into a lift and loses its signal. It never closes the connection, so the server's ~read~ waits, and the thread and the socket wait with it.

~TcpStream::set_read_timeout~ limits how long one read may wait. When the time runs out, the read returns an error. The kind of that error depends on the system: the std documentation says that Unix typically gives ~WouldBlock~, while Windows may give ~TimedOut~. Code that checks for only one of them works on your laptop and fails elsewhere.

A zero duration does not mean "do not wait". The call refuses it:

~~~rust
use std::net::{TcpListener, TcpStream};
use std::time::Duration;

fn main() -> std::io::Result<()> {
    let listener = TcpListener::bind("127.0.0.1:0")?;
    let stream = TcpStream::connect(listener.local_addr()?)?;
    let error = stream.set_read_timeout(Some(Duration::ZERO)).unwrap_err();
    println!("{:?}", error.kind());
    Ok(())
}
~~~

~~~text
InvalidInput
~~~

What a timeout means depends on where it happens. **Between** requests, the client is merely idle, and RFC 9112 says that a side which times out should close the connection in an orderly way. There is nothing to answer. **Inside** a request, the client started something and stopped. The status for that is 408 (Request Timeout), defined in RFC 9110.

~read_until~ keeps the bytes that it has already read when it returns an error. So an empty buffer tells you that no request had begun.`,
task: ["Noor finds server threads that have waited since the morning", "In `next_head`, treat a timeout before the first byte as `Next::Closed`", "Treat a timeout after that as `Next::TooSlow`, and pass other errors on", "Accept both error kinds that a timeout can have"],
starter: String.raw`use std::io::{self, BufRead, BufReader, Write};
use std::net::{TcpListener, TcpStream};
use std::time::Duration;

#[derive(Debug, PartialEq)]
enum Next { Head(Vec<u8>), Closed, TooSlow }

fn next_head(input: &mut impl BufRead) -> io::Result<Next> {
    let mut head = Vec::new();
    loop {
        let start = head.len();
        match input.read_until(b'\n', &mut head) {
            Ok(0) if head.is_empty() => return Ok(Next::Closed),
            Ok(0) => return Err(io::ErrorKind::UnexpectedEof.into()),
            Ok(_) if &head[start..] == b"\r\n" => return Ok(Next::Head(head)),
            Ok(_) => {}
            Err(error) => return Err(error),
        }
    }
}

fn main() -> io::Result<()> {
    let listener = TcpListener::bind("127.0.0.1:0")?;
    for sent in ["", "GET /"] {
        let mut scanner = TcpStream::connect(listener.local_addr()?)?;
        let (server, _) = listener.accept()?;
        server.set_read_timeout(Some(Duration::from_millis(50)))?;
        scanner.write_all(sent.as_bytes())?;
        println!("{:?}", next_head(&mut BufReader::new(server))?);
    }
    Ok(())
}
`,
tests: String.raw`use std::collections::VecDeque;
use std::io::{ErrorKind, Read};

struct Script { steps: VecDeque<Result<&'static str, io::ErrorKind>> }

impl Read for Script {
    fn read(&mut self, buf: &mut [u8]) -> io::Result<usize> {
        match self.steps.pop_front() {
            None => Ok(0),
            Some(Err(kind)) => Err(kind.into()),
            Some(Ok(text)) => {
                buf[..text.len()].copy_from_slice(text.as_bytes());
                Ok(text.len())
            }
        }
    }
}

fn run(steps: &[Result<&'static str, ErrorKind>]) -> io::Result<Next> {
    next_head(&mut BufReader::new(Script { steps: steps.iter().copied().collect() }))
}

#[test]
fn returns_a_whole_head() {
    let steps = [Ok("GET / HTTP/1.1\r\n"), Ok("\r\n")];
    assert_eq!(run(&steps).unwrap(), Next::Head(b"GET / HTTP/1.1\r\n\r\n".to_vec()));
}

#[test]
fn an_idle_client_is_a_normal_end() {
    assert_eq!(run(&[Err(ErrorKind::WouldBlock)]).unwrap(), Next::Closed);
    assert_eq!(run(&[Err(ErrorKind::TimedOut)]).unwrap(), Next::Closed);
}

#[test]
fn a_stalled_request_is_too_slow() {
    for kind in [ErrorKind::WouldBlock, ErrorKind::TimedOut] {
        assert_eq!(run(&[Ok("GET / HT"), Err(kind)]).unwrap(), Next::TooSlow);
        assert_eq!(run(&[Ok("GET / HTTP/1.1\r\n"), Err(kind)]).unwrap(), Next::TooSlow);
    }
}

#[test]
fn other_errors_are_passed_on() {
    let error = run(&[Ok("GET"), Err(ErrorKind::ConnectionReset)]).unwrap_err();
    assert_eq!(error.kind(), ErrorKind::ConnectionReset);
}`,
solution: String.raw`use std::io::{self, BufRead, BufReader, Write};
use std::net::{TcpListener, TcpStream};
use std::time::Duration;

#[derive(Debug, PartialEq)]
enum Next { Head(Vec<u8>), Closed, TooSlow }

fn next_head(input: &mut impl BufRead) -> io::Result<Next> {
    let mut head = Vec::new();
    loop {
        let start = head.len();
        match input.read_until(b'\n', &mut head) {
            Ok(0) if head.is_empty() => return Ok(Next::Closed),
            Ok(0) => return Err(io::ErrorKind::UnexpectedEof.into()),
            Ok(_) if &head[start..] == b"\r\n" => return Ok(Next::Head(head)),
            Ok(_) => {}
            Err(error) => match error.kind() {
                io::ErrorKind::WouldBlock | io::ErrorKind::TimedOut => {
                    let idle = head.is_empty();
                    return Ok(if idle { Next::Closed } else { Next::TooSlow });
                }
                _ => return Err(error),
            },
        }
    }
}

fn main() -> io::Result<()> {
    let listener = TcpListener::bind("127.0.0.1:0")?;
    for sent in ["", "GET /"] {
        let mut scanner = TcpStream::connect(listener.local_addr()?)?;
        let (server, _) = listener.accept()?;
        server.set_read_timeout(Some(Duration::from_millis(50)))?;
        scanner.write_all(sent.as_bytes())?;
        println!("{:?}", next_head(&mut BufReader::new(server))?);
    }
    Ok(())
}
`,
expected: "Closed\nTooSlow",
hint: "Match on `error.kind()` for the two timeout kinds. Then `head.is_empty()` separates an idle client from a stalled one.",
wrong: [["io::ErrorKind::WouldBlock | io::ErrorKind::TimedOut", "io::ErrorKind::WouldBlock"], ["if idle { Next::Closed } else { Next::TooSlow }", "if idle { Next::Closed } else { Next::Closed }"], ["let idle = head.is_empty();", "let idle = start == 0 || head.is_empty();"]],
snippets: [
{ compiles: true, stdout: "InvalidInput", code: String.raw`use std::net::{TcpListener, TcpStream};
use std::time::Duration;

fn main() -> std::io::Result<()> {
    let listener = TcpListener::bind("127.0.0.1:0")?;
    let stream = TcpStream::connect(listener.local_addr()?)?;
    let error = stream.set_read_timeout(Some(Duration::ZERO)).unwrap_err();
    println!("{:?}", error.kind());
    Ok(())
}` }] },

{ id: "deadline", bin: 'http06_07_deadline', title: "One byte per second", type: 'code', kind: 'step', difficulty: 7,
body: String.raw`A read timeout seems to protect the server, but it limits **one read**. Every read that gets a byte starts the next one with a full allowance. A client that sends one byte every few seconds never triggers it, and a head of a thousand bytes then holds the connection for more than an hour.

What you need is a **deadline** for the whole head. Before each read, subtract the time already used from the budget, and give the read only what is left:

~~~rust
use std::time::Duration;

fn main() {
    let budget = Duration::from_secs(10);
    for spent in [4, 10, 12] {
        println!("{:?}", budget.checked_sub(Duration::from_secs(spent)));
    }
}
~~~

~~~text
Some(6s)
Some(0ns)
None
~~~

~checked_sub~ returns ~None~ when more time is used than you had. ~Some(0ns)~ also means that nothing is left, and a socket refuses a zero timeout, so both cases must end the loop with a ~TimedOut~ error.

A test should not sleep to see a deadline pass. So the clock is a parameter: ~elapsed~ is a closure that says how long the request has been running. The server passes ~Instant::elapsed~, and a test passes a clock that it moves by hand. ~Timed~ is a small trait for "a reader whose timeout can be set", so that a test reader can record what it was given.`,
task: ["Make `read_head_by` enforce `budget` for the whole head", "Before each read, set the timeout to the time that is left", "Return an error of kind `TimedOut` when no time is left, without reading"],
starter: String.raw`use std::io::{self, Read, Write};
use std::net::{TcpListener, TcpStream};
use std::time::{Duration, Instant};

trait Timed: Read {
    fn set_timeout(&mut self, limit: Duration) -> io::Result<()>;
}

impl Timed for TcpStream {
    fn set_timeout(&mut self, limit: Duration) -> io::Result<()> {
        self.set_read_timeout(Some(limit))
    }
}

fn read_head_by(input: &mut impl Timed, budget: Duration, mut elapsed: impl FnMut() -> Duration) -> io::Result<Vec<u8>> {
    let mut head = Vec::new();
    let mut chunk = [0; 64];
    input.set_timeout(budget)?;
    while !head.windows(4).any(|end| end == b"\r\n\r\n") {
        let n = input.read(&mut chunk)?;
        if n == 0 {
            return Err(io::ErrorKind::UnexpectedEof.into());
        }
        head.extend_from_slice(&chunk[..n]);
    }
    Ok(head)
}

fn main() -> io::Result<()> {
    let listener = TcpListener::bind("127.0.0.1:0")?;
    let mut scanner = TcpStream::connect(listener.local_addr()?)?;
    let (mut server, _) = listener.accept()?;
    scanner.write_all(b"GET / HTTP/1.1\r\n\r\n")?;
    let start = Instant::now();
    let head = read_head_by(&mut server, Duration::from_secs(2), || start.elapsed())?;
    println!("{}", head.len());
    Ok(())
}
`,
tests: String.raw`use std::cell::Cell;

// Sends one part for each read, and each part takes two seconds to arrive.
struct Drip<'a> {
    clock: &'a Cell<u64>,
    parts: Vec<&'static str>,
    given: Vec<u64>,
    limit: Duration,
}

impl Read for Drip<'_> {
    fn read(&mut self, buf: &mut [u8]) -> io::Result<usize> {
        if self.limit < Duration::from_secs(2) {
            return Err(io::ErrorKind::WouldBlock.into());
        }
        self.clock.set(self.clock.get() + 2);
        if self.parts.is_empty() {
            return Ok(0);
        }
        let part = self.parts.remove(0).as_bytes();
        buf[..part.len()].copy_from_slice(part);
        Ok(part.len())
    }
}

impl Timed for Drip<'_> {
    fn set_timeout(&mut self, limit: Duration) -> io::Result<()> {
        if limit.is_zero() {
            return Err(io::ErrorKind::InvalidInput.into());
        }
        self.limit = limit;
        self.given.push(limit.as_secs());
        Ok(())
    }
}

fn run(parts: &[&'static str], budget: u64) -> (io::Result<Vec<u8>>, Vec<u64>) {
    let clock = Cell::new(0);
    let mut drip = Drip { clock: &clock, parts: parts.to_vec(), given: Vec::new(), limit: Duration::MAX };
    let result = read_head_by(&mut drip, Duration::from_secs(budget), || Duration::from_secs(clock.get()));
    (result, drip.given)
}

const PARTS: [&str; 3] = ["GET / ", "HTTP/1.1\r\n", "\r\n"];

#[test]
fn reads_a_head_within_the_budget() {
    assert_eq!(run(&PARTS, 10).0.unwrap(), b"GET / HTTP/1.1\r\n\r\n");
}

#[test]
fn each_read_gets_only_what_is_left() {
    assert_eq!(run(&PARTS, 10).1, [10, 8, 6]);
}

#[test]
fn a_slow_drip_runs_out_of_time() {
    let (result, given) = run(&["G", "E", "T", " ", "/"], 6);
    assert_eq!(result.unwrap_err().kind(), io::ErrorKind::TimedOut);
    assert_eq!(given, [6, 4, 2]);
}

#[test]
fn an_overrun_budget_is_also_a_timeout() {
    let clock = Cell::new(9);
    let mut drip = Drip { clock: &clock, parts: PARTS.to_vec(), given: Vec::new(), limit: Duration::MAX };
    let result = read_head_by(&mut drip, Duration::from_secs(5), || Duration::from_secs(clock.get()));
    assert_eq!(result.unwrap_err().kind(), io::ErrorKind::TimedOut);
}

#[test]
fn early_end_is_still_reported() {
    assert_eq!(run(&["GET /"], 10).0.unwrap_err().kind(), io::ErrorKind::UnexpectedEof);
}`,
solution: String.raw`use std::io::{self, Read, Write};
use std::net::{TcpListener, TcpStream};
use std::time::{Duration, Instant};

trait Timed: Read {
    fn set_timeout(&mut self, limit: Duration) -> io::Result<()>;
}

impl Timed for TcpStream {
    fn set_timeout(&mut self, limit: Duration) -> io::Result<()> {
        self.set_read_timeout(Some(limit))
    }
}

fn read_head_by(input: &mut impl Timed, budget: Duration, mut elapsed: impl FnMut() -> Duration) -> io::Result<Vec<u8>> {
    let mut head = Vec::new();
    let mut chunk = [0; 64];
    while !head.windows(4).any(|end| end == b"\r\n\r\n") {
        let left = budget.checked_sub(elapsed()).filter(|left| !left.is_zero());
        let Some(left) = left else { return Err(io::ErrorKind::TimedOut.into()) };
        input.set_timeout(left)?;
        let n = input.read(&mut chunk)?;
        if n == 0 {
            return Err(io::ErrorKind::UnexpectedEof.into());
        }
        head.extend_from_slice(&chunk[..n]);
    }
    Ok(head)
}

fn main() -> io::Result<()> {
    let listener = TcpListener::bind("127.0.0.1:0")?;
    let mut scanner = TcpStream::connect(listener.local_addr()?)?;
    let (mut server, _) = listener.accept()?;
    scanner.write_all(b"GET / HTTP/1.1\r\n\r\n")?;
    let start = Instant::now();
    let head = read_head_by(&mut server, Duration::from_secs(2), || start.elapsed())?;
    println!("{}", head.len());
    Ok(())
}
`,
expected: "18",
hint: "Move the timeout into the loop. Compute `budget.checked_sub(elapsed())` before each read, and return `TimedOut` when the result is `None` or zero.",
wrong: [["input.set_timeout(left)?;", "let _ = left;\n        input.set_timeout(budget)?;"], [".filter(|left| !left.is_zero())", ""], ["budget.checked_sub(elapsed())", "Some(budget.saturating_sub(elapsed()).max(Duration::from_secs(1)))"]],
snippets: [
{ compiles: true, stdout: "Some(6s)\nSome(0ns)\nNone", code: String.raw`use std::time::Duration;

fn main() {
    let budget = Duration::from_secs(10);
    for spent in [4, 10, 12] {
        println!("{:?}", budget.checked_sub(Duration::from_secs(spent)));
    }
}` }] },

{ id: "thread-each", bin: 'http06_08_thread_each', title: "A thread for each connection", type: 'code', kind: 'step', difficulty: 6,
body: String.raw`One silent client now costs a few seconds instead of the whole day. During those seconds, though, nobody else is served: the loop calls ~handle~ and cannot reach ~accept~ again until it returns.

~thread::spawn~ runs ~handle~ on a new thread and returns at once, so the loop goes straight back to ~accept~. You know it from the Rust course. The new thread may outlive the function that started it, so its closure cannot borrow that function's variables:

~~~rust
use std::io::Write;
use std::net::TcpStream;
use std::thread;

fn greet(stream: TcpStream) {
    thread::spawn(|| (&stream).write_all(b"hello"));
}

fn main() {
    let _ = greet;
}
~~~

~~~text
error[E0373]: closure may outlive the current function, but it borrows ${'`'}stream${'`'}, which is owned by the current function
~~~

Writing ~move~ before the closure hands the stream over to the thread. The connection then closes when that thread is done with it, and the loop can't touch it by mistake.

~spawn~ returns a ~JoinHandle~. Calling ~join~ on it **waits** for the thread, so joining inside the accept loop brings the old problem back. Collect the handles instead.

A thread per connection is simple and serves a depot well. Each thread reserves memory for its stack, though, so tens of thousands of idle connections call for a different design.`,
task: ["A single silent scanner stops every other scanner at the depot", "Make `serve` run `handle` on a new thread for each connection", "Return the handles, and do not wait for any thread inside the loop"],
starter: String.raw`use std::io::{self, Read, Write};
use std::net::{TcpListener, TcpStream};
use std::thread::{self, JoinHandle};

fn handle(mut stream: TcpStream) {
    let mut request = [0; 512];
    if stream.read(&mut request).is_ok_and(|n| n > 0) {
        let _ = stream.write_all(b"HTTP/1.1 200 OK\r\nContent-Length: 0\r\n\r\n");
    }
}

fn serve(listener: &TcpListener, clients: usize) -> io::Result<Vec<JoinHandle<()>>> {
    let workers = Vec::new();
    for _ in 0..clients {
        let (stream, _) = listener.accept()?;
        handle(stream);
    }
    Ok(workers)
}

fn main() -> io::Result<()> {
    let listener = TcpListener::bind("127.0.0.1:0")?;
    let mut scanner = TcpStream::connect(listener.local_addr()?)?;
    scanner.write_all(b"GET / HTTP/1.1\r\n\r\n")?;
    for worker in serve(&listener, 1)? {
        let _ = worker.join();
    }
    let mut answer = String::new();
    scanner.read_to_string(&mut answer)?;
    println!("{:?}", answer.lines().next());
    Ok(())
}
`,
tests: String.raw`use std::time::Duration;

fn ask(address: std::net::SocketAddr) -> TcpStream {
    let mut client = TcpStream::connect(address).unwrap();
    client.set_read_timeout(Some(Duration::from_secs(2))).unwrap();
    client.write_all(b"GET / HTTP/1.1\r\n\r\n").unwrap();
    client
}

fn answer(mut client: TcpStream) -> String {
    let mut text = String::new();
    client.read_to_string(&mut text).expect("no answer in two seconds");
    text
}

#[test]
fn a_silent_client_blocks_nobody() {
    let listener = TcpListener::bind("127.0.0.1:0").unwrap();
    let address = listener.local_addr().unwrap();
    thread::spawn(move || serve(&listener, 2).map(drop));
    let _silent = TcpStream::connect(address).unwrap();
    assert!(answer(ask(address)).starts_with("HTTP/1.1 200"));
}

#[test]
fn returns_one_handle_for_each_client() {
    let listener = TcpListener::bind("127.0.0.1:0").unwrap();
    let address = listener.local_addr().unwrap();
    let clients = [ask(address), ask(address), ask(address)];
    let workers = serve(&listener, 3).unwrap();
    assert_eq!(workers.len(), 3);
    for client in clients {
        assert!(answer(client).starts_with("HTTP/1.1 200"));
    }
}`,
solution: String.raw`use std::io::{self, Read, Write};
use std::net::{TcpListener, TcpStream};
use std::thread::{self, JoinHandle};

fn handle(mut stream: TcpStream) {
    let mut request = [0; 512];
    if stream.read(&mut request).is_ok_and(|n| n > 0) {
        let _ = stream.write_all(b"HTTP/1.1 200 OK\r\nContent-Length: 0\r\n\r\n");
    }
}

fn serve(listener: &TcpListener, clients: usize) -> io::Result<Vec<JoinHandle<()>>> {
    let mut workers = Vec::new();
    for _ in 0..clients {
        let (stream, _) = listener.accept()?;
        workers.push(thread::spawn(move || handle(stream)));
    }
    Ok(workers)
}

fn main() -> io::Result<()> {
    let listener = TcpListener::bind("127.0.0.1:0")?;
    let mut scanner = TcpStream::connect(listener.local_addr()?)?;
    scanner.write_all(b"GET / HTTP/1.1\r\n\r\n")?;
    for worker in serve(&listener, 1)? {
        let _ = worker.join();
    }
    let mut answer = String::new();
    scanner.read_to_string(&mut answer)?;
    println!("{:?}", answer.lines().next());
    Ok(())
}
`,
expected: "Some(\"HTTP/1.1 200 OK\")",
hint: "Inside the loop, `thread::spawn(move || handle(stream))` gives a handle. Push it into `workers` and go on without joining.",
wrong: [["workers.push(thread::spawn(move || handle(stream)));", "let _ = thread::spawn(move || handle(stream)).join();"], ["workers.push(thread::spawn(move || handle(stream)));", "workers.push(thread::spawn(|| ()));\n        handle(stream);"]],
snippets: [
{ compiles: false, errorCode: "E0373", code: String.raw`use std::io::Write;
use std::net::TcpStream;
use std::thread;

fn greet(stream: TcpStream) {
    thread::spawn(|| (&stream).write_all(b"hello"));
}

fn main() {
    let _ = greet;
}` }] },

{ id: "connection-limit", bin: 'http06_09_connection_limit', title: "A limit on threads", type: 'code', kind: 'step', difficulty: 6,
body: String.raw`A thread for each connection means that clients decide how many threads you have. A broken scanner that reconnects in a loop can use up the memory of the server. So count the open connections and refuse new ones above a limit.

RFC 9110 has 503 (Service Unavailable) for a server that is overloaded for a while. Send it with ~Connection: close~, so that the client does not wait on this connection.

The hard part is giving a place back. A connection can end at its last line, at an early ~return~, at a ~?~ or in a panic. A decrease written at the end of the function misses the last three, and each miss lowers the limit for good.

A **guard** solves this. ~Slot~ stands for one taken place, and its ~Drop~ gives the place back, which Rust runs on every way out. Move the slot into the connection's thread and bind it to a name. The pattern ~_~ does not keep a value:

~~~rust
struct Ticket;

impl Drop for Ticket {
    fn drop(&mut self) {
        println!("given back");
    }
}

fn main() {
    let _ = Ticket;
    println!("working");
    let _held = Ticket;
    println!("done");
}
~~~

~~~text
given back
working
done
given back
~~~

Check the count and raise it under **one** lock. With two locks, two threads can both see the last free place.

> Remember: take in one step, and let ~Drop~ give back.`,
task: ["Mara wants the server to survive a scanner that reconnects without end", "Make `admit` refuse with status 503, `Connection: close` and an empty body when `most` places are taken", "Implement `Drop` for `Slot` so that the place comes back"],
starter: String.raw`use std::io::{self, Write};
use std::sync::{Arc, Mutex};

struct Limit {
    open: Arc<Mutex<usize>>,
    most: usize,
}

struct Slot {
    open: Arc<Mutex<usize>>,
}

impl Limit {
    fn admit(&self, output: &mut impl Write) -> io::Result<Option<Slot>> {
        let mut open = self.open.lock().unwrap();
        *open += 1;
        Ok(Some(Slot { open: Arc::clone(&self.open) }))
    }
}

fn main() -> io::Result<()> {
    let limit = Limit { open: Arc::new(Mutex::new(0)), most: 1 };
    let mut output = Vec::new();
    let first = limit.admit(&mut output)?;
    let second = limit.admit(&mut output)?;
    println!("{} {}", first.is_some(), second.is_some());
    println!("{:?}", String::from_utf8_lossy(&output).lines().next());
    Ok(())
}
`,
tests: String.raw`use std::thread;

fn limit(most: usize) -> Limit {
    Limit { open: Arc::new(Mutex::new(0)), most }
}

fn admit(limit: &Limit) -> (Option<Slot>, String) {
    let mut output = Vec::new();
    let slot = limit.admit(&mut output).unwrap();
    (slot, String::from_utf8(output).unwrap())
}

#[test]
fn admits_up_to_the_limit() {
    let limit = limit(2);
    let (first, a) = admit(&limit);
    let (second, b) = admit(&limit);
    assert!(first.is_some() && second.is_some());
    assert_eq!(a + &b, "");
}

#[test]
fn refuses_the_next_one_with_503() {
    let limit = limit(1);
    let _held = admit(&limit);
    let (slot, output) = admit(&limit);
    assert!(slot.is_none());
    assert_eq!(output, "HTTP/1.1 503 Service Unavailable\r\nConnection: close\r\nContent-Length: 0\r\n\r\n");
}

#[test]
fn a_dropped_slot_is_free_again() {
    let limit = limit(1);
    drop(admit(&limit));
    assert!(admit(&limit).0.is_some());
    assert!(admit(&limit).0.is_some());
}

#[test]
fn a_panic_frees_the_slot() {
    let limit = limit(1);
    let slot = admit(&limit).0.unwrap();
    let worker = thread::spawn(move || {
        let _slot = slot;
        panic!("a broken handler");
    });
    assert!(worker.join().is_err());
    assert!(admit(&limit).0.is_some());
}

#[test]
fn a_refusal_takes_no_place() {
    let limit = limit(1);
    let first = admit(&limit);
    admit(&limit);
    drop(first);
    assert!(admit(&limit).0.is_some());
}`,
solution: String.raw`use std::io::{self, Write};
use std::sync::{Arc, Mutex};

struct Limit {
    open: Arc<Mutex<usize>>,
    most: usize,
}

struct Slot {
    open: Arc<Mutex<usize>>,
}

impl Limit {
    fn admit(&self, output: &mut impl Write) -> io::Result<Option<Slot>> {
        let mut open = self.open.lock().unwrap();
        if *open >= self.most {
            drop(open);
            output.write_all(b"HTTP/1.1 503 Service Unavailable\r\nConnection: close\r\nContent-Length: 0\r\n\r\n")?;
            return Ok(None);
        }
        *open += 1;
        Ok(Some(Slot { open: Arc::clone(&self.open) }))
    }
}

impl Drop for Slot {
    fn drop(&mut self) {
        *self.open.lock().unwrap() -= 1;
    }
}

fn main() -> io::Result<()> {
    let limit = Limit { open: Arc::new(Mutex::new(0)), most: 1 };
    let mut output = Vec::new();
    let first = limit.admit(&mut output)?;
    let second = limit.admit(&mut output)?;
    println!("{} {}", first.is_some(), second.is_some());
    println!("{:?}", String::from_utf8_lossy(&output).lines().next());
    Ok(())
}
`,
expected: "true false\nSome(\"HTTP/1.1 503 Service Unavailable\")",
hint: "In `admit`, compare `*open` with `most` before you add one. Then implement `Drop` for `Slot` and lower the count there.",
wrong: [["*self.open.lock().unwrap() -= 1;", ""], ["if *open >= self.most {", "if *open > self.most {"], ["if *open >= self.most {\n            drop(open);", "if *open >= self.most {\n            *open += 1;\n            drop(open);"]],
snippets: [
{ compiles: true, stdout: "given back\nworking\ndone\ngiven back", code: String.raw`struct Ticket;

impl Drop for Ticket {
    fn drop(&mut self) {
        println!("given back");
    }
}

fn main() {
    let _ = Ticket;
    println!("working");
    let _held = Ticket;
    println!("done");
}` }] },

{ id: "accept-errors", bin: 'http06_10_accept_errors', title: "Keep accepting", type: 'code', kind: 'step', difficulty: 5,
body: String.raw`~accept~ can fail. The std documentation names a client that gave up before it was accepted, and a process that has no free file descriptors left. Neither one says that the listener is broken. The next call may well succeed.

The handling of one client can fail too, when a courier walks out of signal halfway.

Inside an accept loop, ~?~ is the wrong tool for both. It returns from the function, so one bad client stops the server for everyone:

~~~rust
use std::io;

fn serve_all(clients: [io::Result<u32>; 3]) -> io::Result<()> {
    for client in clients {
        println!("serving {}", client?);
    }
    Ok(())
}

fn main() {
    let failed = Err(io::ErrorKind::ConnectionAborted.into());
    println!("{}", serve_all([Ok(1), failed, Ok(3)]).is_err());
}
~~~

~~~text
serving 1
true
~~~

Client 3 was never served. ~?~ is right **inside** the handling of one client, where giving up on that client is the wish. The loop above it must catch the error, note it in a log and go on.

To test this without provoking a failing network, the loop takes any iterator of ~io::Result~. The server passes ~listener.incoming()~, and a test passes an array.

A server that has run out of file descriptors fails again at once, so production code pauses briefly after such an error instead of spinning.`,
task: ["Noor finds the server gone after a single aborted connection", "Change `run` so that no error ends the loop", "Add the kind of each error to the returned log, from `accept` and from `handle` alike"],
starter: String.raw`use std::io;

fn run<S>(
    incoming: impl IntoIterator<Item = io::Result<S>>,
    mut handle: impl FnMut(S) -> io::Result<()>,
) -> Vec<io::ErrorKind> {
    let mut log = Vec::new();
    let serve_all = || -> io::Result<()> {
        for client in incoming {
            handle(client?)?;
        }
        Ok(())
    };
    if let Err(error) = serve_all() {
        log.push(error.kind());
    }
    log
}

fn main() {
    let incoming = [Ok("CL-4821"), Err(io::ErrorKind::ConnectionAborted.into()), Ok("CL-7")];
    let log = run(incoming, |code| {
        println!("serving {code}");
        Ok(())
    });
    println!("{log:?}");
}
`,
tests: String.raw`use std::io::ErrorKind::{BrokenPipe, ConnectionAborted, TimedOut};

fn serve(incoming: Vec<io::Result<u32>>) -> (Vec<u32>, Vec<io::ErrorKind>) {
    let mut served = Vec::new();
    let log = run(incoming, |client| {
        served.push(client);
        if client == 0 { Err(BrokenPipe.into()) } else { Ok(()) }
    });
    (served, log)
}

#[test]
fn serves_every_client() {
    assert_eq!(serve(vec![Ok(1), Ok(2)]), (vec![1, 2], vec![]));
}

#[test]
fn goes_on_after_a_failed_accept() {
    let incoming = vec![Err(ConnectionAborted.into()), Ok(2)];
    assert_eq!(serve(incoming), (vec![2], vec![ConnectionAborted]));
}

#[test]
fn goes_on_after_a_failed_client() {
    assert_eq!(serve(vec![Ok(0), Ok(2)]), (vec![0, 2], vec![BrokenPipe]));
}

#[test]
fn logs_every_error_in_order() {
    let incoming = vec![Ok(0), Err(TimedOut.into()), Err(TimedOut.into()), Ok(4)];
    assert_eq!(serve(incoming), (vec![0, 4], vec![BrokenPipe, TimedOut, TimedOut]));
}`,
solution: String.raw`use std::io;

fn run<S>(
    incoming: impl IntoIterator<Item = io::Result<S>>,
    mut handle: impl FnMut(S) -> io::Result<()>,
) -> Vec<io::ErrorKind> {
    let mut log = Vec::new();
    for client in incoming {
        if let Err(error) = client.and_then(&mut handle) {
            log.push(error.kind());
        }
    }
    log
}

fn main() {
    let incoming = [Ok("CL-4821"), Err(io::ErrorKind::ConnectionAborted.into()), Ok("CL-7")];
    let log = run(incoming, |code| {
        println!("serving {code}");
        Ok(())
    });
    println!("{log:?}");
}
`,
expected: "serving CL-4821\nserving CL-7\n[ConnectionAborted]",
hint: "Keep the loop in `run` itself and handle each result there. `match`, or `and_then` with `if let Err`, lets an error go into the log without leaving the loop.",
wrong: [["if let Err(error) = client.and_then(&mut handle) {\n            log.push(error.kind());\n        }", "let Ok(client) = client else { break };\n        if let Err(error) = handle(client) {\n            log.push(error.kind());\n        }"], ["log.push(error.kind());", "log.push(error.kind());\n            break;"], ["if let Err(error) = client.and_then(&mut handle) {\n            log.push(error.kind());\n        }", "if let Ok(client) = client {\n            let _ = handle(client);\n        }"]],
snippets: [
{ compiles: true, stdout: "serving 1\ntrue", code: String.raw`use std::io;

fn serve_all(clients: [io::Result<u32>; 3]) -> io::Result<()> {
    for client in clients {
        println!("serving {}", client?);
    }
    Ok(())
}

fn main() {
    let failed = Err(io::ErrorKind::ConnectionAborted.into());
    println!("{}", serve_all([Ok(1), failed, Ok(3)]).is_err());
}` }] },

{ id: "orderly-close", bin: 'http06_11_orderly_close', title: "Close without losing the answer", type: 'code', kind: 'step', difficulty: 7,
body: String.raw`The last answer is written, ~Connection: close~ and all, and the server drops the stream. Sometimes the client then reports a broken connection and never shows the answer.

The cause is bytes that the server did not read, such as a pipelined request. RFC 9112, in its section on tear-down, warns that a server which closes fully while the client still sends makes its TCP stack reply with a **reset**. A reset can wipe out data on the client's side before the client has read it, and your answer is that data.

The RFC describes closing in stages:

1. Close only the **write** side. The client sees the end of the answers.
2. Keep reading, and throw the bytes away, until the client closes too.
3. Then close fully, which in Rust means dropping the stream.

~shutdown(Shutdown::Write)~ on a ~TcpStream~ does the first. Step two needs bounds, or a client that never stops can hold you there. Bound the number of bytes with ~take~, and let the read timeout of the stream end a silent wait. Any error at this stage is fine to ignore, since you were leaving anyway.

~io::copy~ into ~io::sink()~ reads and discards. The ~Connection~ trait lets a test check the order of these steps.`,
task: ["Pim reports that some clients lose the last answer of a connection", "Make `close_gently` close the write side first", "Then read and discard until the client closes, or until `most` bytes", "Treat a read error at that stage as the end, not as a failure"],
starter: String.raw`use std::io::{self, Read, Write};
use std::net::{Shutdown, TcpListener, TcpStream};
use std::thread;
use std::time::Duration;

trait Connection: Read {
    fn close_writing(&mut self) -> io::Result<()>;
}

impl Connection for TcpStream {
    fn close_writing(&mut self) -> io::Result<()> {
        self.shutdown(Shutdown::Write)
    }
}

fn close_gently(connection: &mut impl Connection, most: u64) -> io::Result<()> {
    Ok(())
}

fn main() -> io::Result<()> {
    let listener = TcpListener::bind("127.0.0.1:0")?;
    let address = listener.local_addr()?;
    thread::scope(|scope| {
        scope.spawn(move || -> io::Result<()> {
            let mut scanner = TcpStream::connect(address)?;
            scanner.write_all(b"GET /a HTTP/1.1\r\n\r\nGET /b HTTP/1.1\r\n\r\n")?;
            let mut answer = String::new();
            scanner.read_to_string(&mut answer)?;
            println!("{:?}", answer.lines().next());
            Ok(())
        });
        let (mut server, _) = listener.accept()?;
        server.set_read_timeout(Some(Duration::from_secs(1)))?;
        server.write_all(b"HTTP/1.1 200 OK\r\nConnection: close\r\nContent-Length: 0\r\n\r\n")?;
        close_gently(&mut server, 4096)
    })
}
`,
tests: String.raw`struct Fake {
    unread: u64,
    timeout: bool,
    shut: bool,
    taken: u64,
}

impl Read for Fake {
    fn read(&mut self, buf: &mut [u8]) -> io::Result<usize> {
        assert!(self.shut, "close the write side before reading");
        if self.unread == 0 && self.timeout {
            return Err(io::ErrorKind::WouldBlock.into());
        }
        let n = self.unread.min(buf.len() as u64);
        self.unread -= n;
        self.taken += n;
        assert!(self.taken < 1_000_000, "reading without a limit");
        Ok(n as usize)
    }
}

impl Connection for Fake {
    fn close_writing(&mut self) -> io::Result<()> {
        self.shut = true;
        Ok(())
    }
}

fn close(unread: u64, timeout: bool) -> Fake {
    let mut fake = Fake { unread, timeout, shut: false, taken: 0 };
    close_gently(&mut fake, 10_000).unwrap();
    fake
}

#[test]
fn closes_the_write_side() {
    assert!(close(0, false).shut);
}

#[test]
fn reads_what_the_client_still_sends() {
    assert_eq!(close(9_000, false).unread, 0);
}

#[test]
fn stops_at_the_limit() {
    assert_eq!(close(u64::MAX, false).taken, 10_000);
}

#[test]
fn a_timeout_is_not_a_failure() {
    assert_eq!(close(40, true).taken, 40);
}`,
solution: String.raw`use std::io::{self, Read, Write};
use std::net::{Shutdown, TcpListener, TcpStream};
use std::thread;
use std::time::Duration;

trait Connection: Read {
    fn close_writing(&mut self) -> io::Result<()>;
}

impl Connection for TcpStream {
    fn close_writing(&mut self) -> io::Result<()> {
        self.shutdown(Shutdown::Write)
    }
}

fn close_gently(connection: &mut impl Connection, most: u64) -> io::Result<()> {
    connection.close_writing()?;
    let _ = io::copy(&mut connection.take(most), &mut io::sink());
    Ok(())
}

fn main() -> io::Result<()> {
    let listener = TcpListener::bind("127.0.0.1:0")?;
    let address = listener.local_addr()?;
    thread::scope(|scope| {
        scope.spawn(move || -> io::Result<()> {
            let mut scanner = TcpStream::connect(address)?;
            scanner.write_all(b"GET /a HTTP/1.1\r\n\r\nGET /b HTTP/1.1\r\n\r\n")?;
            let mut answer = String::new();
            scanner.read_to_string(&mut answer)?;
            println!("{:?}", answer.lines().next());
            Ok(())
        });
        let (mut server, _) = listener.accept()?;
        server.set_read_timeout(Some(Duration::from_secs(1)))?;
        server.write_all(b"HTTP/1.1 200 OK\r\nConnection: close\r\nContent-Length: 0\r\n\r\n")?;
        close_gently(&mut server, 4096)
    })
}
`,
expected: "Some(\"HTTP/1.1 200 OK\")",
hint: "Call `close_writing` first. Then copy from `connection.take(most)` into `io::sink()`, and ignore the result of the copy.",
wrong: [["let _ = io::copy(&mut connection.take(most), &mut io::sink());", "let _ = most;"], ["let _ = io::copy(&mut connection.take(most), &mut io::sink());", "io::copy(&mut connection.take(most), &mut io::sink())?;"], ["connection.take(most)", "connection.take(most.max(u64::MAX))"], ["let _ = io::copy(&mut connection.take(most), &mut io::sink());", "let _ = connection.take(most).read(&mut [0; 64]);"]],
snippets: [] },

{ id: "stop-server", bin: 'http06_12_stop_server', title: "Stop without cutting anyone off", type: 'code', kind: 'step', difficulty: 7,
body: String.raw`A new version of the server is ready. Killing the old process cuts off couriers halfway through an upload. A **graceful shutdown** stops accepting, lets the open connections finish and then returns.

The accept loop needs to hear that it should stop. An ~AtomicBool~ is a boolean that several threads can read and change safely without a lock. ~store~ writes it and ~load~ reads it, and ~Ordering::SeqCst~ is the strictest ordering, a safe choice when in doubt:

~~~rust
use std::sync::atomic::{AtomicBool, Ordering};
use std::thread;

fn main() {
    let stop = AtomicBool::new(false);
    thread::scope(|scope| {
        scope.spawn(|| stop.store(true, Ordering::SeqCst));
    });
    println!("{}", stop.load(Ordering::SeqCst));
}
~~~

~~~text
true
~~~

A flag alone is not enough, because the loop sleeps inside ~accept~ and looks at nothing until a client arrives. So **be** that client: after setting the flag, connect to your own address. The loop wakes, sees the flag and breaks.

Then join the worker threads, so that each one finishes its client. Finally, ~stop~ joins the accepting thread, and its return means that all the work is done.

A connection that stays open between requests would delay this. That is one more reason for the idle timeout.`,
task: ["Make `stop` return only after every accepted client has been served", "In the accept loop, leave when the flag is set, then join the workers", "In `stop`, set the flag, wake the loop with a connection and wait for it"],
starter: String.raw`use std::io::{self, Read, Write};
use std::net::{SocketAddr, TcpListener, TcpStream};
use std::sync::Arc;
use std::sync::atomic::{AtomicBool, Ordering};
use std::thread::{self, JoinHandle};

struct Server {
    address: SocketAddr,
    stop: Arc<AtomicBool>,
    accepting: JoinHandle<()>,
}

fn start(listener: TcpListener, handle: fn(TcpStream)) -> io::Result<Server> {
    let address = listener.local_addr()?;
    let stop = Arc::new(AtomicBool::new(false));
    let flag = Arc::clone(&stop);
    let accepting = thread::spawn(move || {
        for stream in listener.incoming() {
            if let Ok(stream) = stream {
                thread::spawn(move || handle(stream));
            }
        }
    });
    Ok(Server { address, stop, accepting })
}

impl Server {
    fn stop(self) {
        self.stop.store(true, Ordering::SeqCst);
    }
}

fn greet(mut stream: TcpStream) {
    let _ = stream.write_all(b"ready");
}

fn main() -> io::Result<()> {
    let server = start(TcpListener::bind("127.0.0.1:0")?, greet)?;
    let mut text = String::new();
    TcpStream::connect(server.address)?.read_to_string(&mut text)?;
    server.stop();
    println!("{text}");
    Ok(())
}
`,
tests: String.raw`use std::sync::mpsc;
use std::time::Duration;

// Greets, waits for one byte and answers it.
fn patient(mut stream: TcpStream) {
    let _ = stream.set_read_timeout(Some(Duration::from_secs(2)));
    let _ = stream.write_all(b"ready");
    if stream.read_exact(&mut [0]).is_ok() {
        let _ = stream.write_all(b"done");
    }
}

fn started() -> Server {
    start(TcpListener::bind("127.0.0.1:0").unwrap(), patient).unwrap()
}

fn stop_in_background(server: Server) -> mpsc::Receiver<()> {
    let (sender, receiver) = mpsc::channel();
    thread::spawn(move || {
        server.stop();
        let _ = sender.send(());
    });
    receiver
}

fn connect(address: SocketAddr) -> TcpStream {
    let mut client = TcpStream::connect(address).unwrap();
    client.set_read_timeout(Some(Duration::from_secs(2))).unwrap();
    let mut ready = [0; 5];
    client.read_exact(&mut ready).unwrap();
    client
}

#[test]
fn stops_when_nobody_is_connected() {
    let stopped = stop_in_background(started());
    stopped.recv_timeout(Duration::from_secs(2)).expect("stop never returned");
}

#[test]
fn waits_for_a_client_that_is_being_served() {
    let server = started();
    let mut client = connect(server.address);
    let stopped = stop_in_background(server);
    assert!(stopped.recv_timeout(Duration::from_millis(100)).is_err(), "stop did not wait");
    client.write_all(b"!").unwrap();
    let mut answer = String::new();
    client.read_to_string(&mut answer).unwrap();
    assert_eq!(answer, "done");
    stopped.recv_timeout(Duration::from_secs(2)).expect("stop never returned");
}

#[test]
fn serves_clients_before_stopping() {
    let server = started();
    for _ in 0..3 {
        connect(server.address).write_all(b"!").unwrap();
    }
    let stopped = stop_in_background(server);
    stopped.recv_timeout(Duration::from_secs(2)).expect("stop never returned");
}`,
solution: String.raw`use std::io::{self, Read, Write};
use std::net::{SocketAddr, TcpListener, TcpStream};
use std::sync::Arc;
use std::sync::atomic::{AtomicBool, Ordering};
use std::thread::{self, JoinHandle};

struct Server {
    address: SocketAddr,
    stop: Arc<AtomicBool>,
    accepting: JoinHandle<()>,
}

fn start(listener: TcpListener, handle: fn(TcpStream)) -> io::Result<Server> {
    let address = listener.local_addr()?;
    let stop = Arc::new(AtomicBool::new(false));
    let flag = Arc::clone(&stop);
    let accepting = thread::spawn(move || {
        let mut workers = Vec::new();
        for stream in listener.incoming() {
            if flag.load(Ordering::SeqCst) {
                break;
            }
            if let Ok(stream) = stream {
                workers.push(thread::spawn(move || handle(stream)));
            }
        }
        for worker in workers {
            let _ = worker.join();
        }
    });
    Ok(Server { address, stop, accepting })
}

impl Server {
    fn stop(self) {
        self.stop.store(true, Ordering::SeqCst);
        let _ = TcpStream::connect(self.address);
        let _ = self.accepting.join();
    }
}

fn greet(mut stream: TcpStream) {
    let _ = stream.write_all(b"ready");
}

fn main() -> io::Result<()> {
    let server = start(TcpListener::bind("127.0.0.1:0")?, greet)?;
    let mut text = String::new();
    TcpStream::connect(server.address)?.read_to_string(&mut text)?;
    server.stop();
    println!("{text}");
    Ok(())
}
`,
expected: "ready",
hint: "The loop checks `flag.load` after each accept and keeps the handles of its workers, which it joins after the loop. `stop` sets the flag, connects once to `address` and joins `accepting`.",
wrong: [["let _ = TcpStream::connect(self.address);\n", ""], ["let _ = worker.join();", "drop(worker);"], ["if flag.load(Ordering::SeqCst) {\n                break;", "if false && flag.load(Ordering::SeqCst) {\n                break;"], ["let _ = self.accepting.join();", "drop(self.accepting);"]],
snippets: [
{ compiles: true, stdout: "true", code: String.raw`use std::sync::atomic::{AtomicBool, Ordering};
use std::thread;

fn main() {
    let stop = AtomicBool::new(false);
    thread::scope(|scope| {
        scope.spawn(|| stop.store(true, Ordering::SeqCst));
    });
    println!("{}", stop.load(Ordering::SeqCst));
}` }] },
  ],
  challenges: [

{ id: "worker-pool", bin: 'http06_13_worker_pool', title: "A pool of connection workers", type: 'code', kind: 'challenge', difficulty: 8,
body: String.raw`A thread for each connection has no ceiling. Write ~Pool~ instead: ~size~ worker threads that share one queue of at most ~queue~ waiting jobs.

- ~execute~ never blocks. With a full queue it returns the job in ~Err~.
- A job that panics must not cost the pool a worker.
- Dropping the pool waits until every accepted job has run.

Two tools help. ~mpsc::sync_channel(n)~ is a channel that holds at most ~n~ messages, and its ~try_send~ fails instead of waiting:

~~~rust
use std::sync::mpsc;

fn main() {
    let (sender, receiver) = mpsc::sync_channel(1);
    println!("{}", sender.try_send("first").is_ok());
    println!("{}", sender.try_send("second").is_ok());
    println!("{:?}", receiver.recv());
}
~~~

~catch_unwind~ runs a closure and turns a panic in it into an ~Err~. ~AssertUnwindSafe~ is your promise that no half-changed data is used afterwards:

~~~rust
use std::panic::{AssertUnwindSafe, catch_unwind};

fn main() {
    let job: Box<dyn FnOnce()> = Box::new(|| panic!("bad scan"));
    let result = catch_unwind(AssertUnwindSafe(job));
    println!("caught: {}", result.is_err());
}
~~~

Workers share the receiver behind ~Arc<Mutex<_>>~. Take care that no worker holds that lock while its job runs.`,
starter: String.raw`use std::panic::{AssertUnwindSafe, catch_unwind};
use std::sync::mpsc::{self, Receiver, SyncSender};
use std::sync::{Arc, Mutex};
use std::thread::{self, JoinHandle};

type Job = Box<dyn FnOnce() + Send>;

struct Pool {
    // Your fields.
}

impl Pool {
    fn new(size: usize, queue: usize) -> Pool {
        todo!()
    }

    fn execute(&self, job: impl FnOnce() + Send + 'static) -> Result<(), Job> {
        todo!()
    }
}

impl Drop for Pool {
    fn drop(&mut self) {
        // Wait for the jobs.
    }
}

fn main() {
    let (sender, receiver) = mpsc::channel();
    let pool = Pool::new(2, 4);
    for number in 1..=3 {
        let sender = sender.clone();
        if pool.execute(move || sender.send(number).unwrap()).is_err() {
            println!("busy");
        }
    }
    drop(pool);
    println!("{}", receiver.try_iter().sum::<u32>());
}
`,
tests: String.raw`use std::sync::mpsc::Sender;
use std::time::Duration;

const PATIENCE: Duration = Duration::from_secs(2);

// A job that reports that it started and then waits until the test lets it go.
fn held(pool: &Pool) -> Sender<()> {
    let (open, gate) = mpsc::channel();
    let (started, running) = mpsc::channel();
    let accepted = pool.execute(move || {
        started.send(()).unwrap();
        let _ = gate.recv_timeout(PATIENCE);
    });
    assert!(accepted.is_ok());
    running.recv_timeout(PATIENCE).expect("the job never started");
    open
}

fn report(pool: &Pool, number: u32) -> Receiver<u32> {
    let (sender, receiver) = mpsc::channel();
    assert!(pool.execute(move || sender.send(number).unwrap()).is_ok());
    receiver
}

#[test]
fn runs_a_job() {
    let pool = Pool::new(1, 1);
    assert_eq!(report(&pool, 7).recv_timeout(PATIENCE), Ok(7));
}

#[test]
fn runs_two_jobs_at_once() {
    let pool = Pool::new(2, 2);
    let _first = held(&pool);
    assert_eq!(report(&pool, 2).recv_timeout(Duration::from_secs(1)), Ok(2));
}

#[test]
fn starts_no_more_jobs_than_it_has_workers() {
    let pool = Pool::new(1, 2);
    let open = held(&pool);
    let second = report(&pool, 2);
    assert!(second.recv_timeout(Duration::from_millis(50)).is_err());
    open.send(()).unwrap();
    assert_eq!(second.recv_timeout(PATIENCE), Ok(2));
}

#[test]
fn gives_the_job_back_when_the_queue_is_full() {
    let pool = Pool::new(1, 1);
    let open = held(&pool);
    let queued = report(&pool, 2);
    let (sender, receiver) = mpsc::channel();
    let refused = pool.execute(move || sender.send(3).unwrap());
    let Err(job) = refused else { panic!("a third job was accepted") };
    job();
    assert_eq!(receiver.try_recv(), Ok(3));
    open.send(()).unwrap();
    assert_eq!(queued.recv_timeout(PATIENCE), Ok(2));
}

#[test]
fn a_panic_costs_no_worker() {
    let pool = Pool::new(1, 2);
    assert!(pool.execute(|| panic!("a broken handler")).is_ok());
    assert_eq!(report(&pool, 4).recv_timeout(PATIENCE), Ok(4));
}

#[test]
fn drop_waits_for_every_job() {
    let pool = Pool::new(2, 8);
    let (sender, receiver) = mpsc::channel();
    for number in 0..6 {
        let sender = sender.clone();
        let accepted = pool.execute(move || {
            thread::sleep(Duration::from_millis(10));
            sender.send(number).unwrap();
        });
        assert!(accepted.is_ok());
    }
    drop(pool);
    assert_eq!(receiver.try_iter().count(), 6);
}`,
solution: String.raw`use std::panic::{AssertUnwindSafe, catch_unwind};
use std::sync::mpsc::{self, Receiver, SyncSender};
use std::sync::{Arc, Mutex};
use std::thread::{self, JoinHandle};

type Job = Box<dyn FnOnce() + Send>;

struct Pool {
    sender: Option<SyncSender<Job>>,
    workers: Vec<JoinHandle<()>>,
}

fn work(jobs: &Mutex<Receiver<Job>>) {
    loop {
        let next = jobs.lock().unwrap().recv();
        let Ok(job) = next else { break };
        let _ = catch_unwind(AssertUnwindSafe(job));
    }
}

impl Pool {
    fn new(size: usize, queue: usize) -> Pool {
        let (sender, receiver) = mpsc::sync_channel(queue);
        let receiver = Arc::new(Mutex::new(receiver));
        let workers = (0..size)
            .map(|_| {
                let jobs = Arc::clone(&receiver);
                thread::spawn(move || work(&jobs))
            })
            .collect();
        Pool { sender: Some(sender), workers }
    }

    fn execute(&self, job: impl FnOnce() + Send + 'static) -> Result<(), Job> {
        let job: Job = Box::new(job);
        let Some(sender) = &self.sender else { return Err(job) };
        sender.try_send(job).map_err(|error| match error {
            mpsc::TrySendError::Full(job) | mpsc::TrySendError::Disconnected(job) => job,
        })
    }
}

impl Drop for Pool {
    fn drop(&mut self) {
        drop(self.sender.take());
        for worker in self.workers.drain(..) {
            let _ = worker.join();
        }
    }
}

fn main() {
    let (sender, receiver) = mpsc::channel();
    let pool = Pool::new(2, 4);
    for number in 1..=3 {
        let sender = sender.clone();
        if pool.execute(move || sender.send(number).unwrap()).is_err() {
            println!("busy");
        }
    }
    drop(pool);
    println!("{}", receiver.try_iter().sum::<u32>());
}
`,
expected: "6",
hint: "Keep the sender in an `Option`, so that `drop` can take it away before it joins. The workers then see the channel close once the queue is empty. Receive with `let next = jobs.lock().unwrap().recv();` as its own statement.",
wrong: [["let next = jobs.lock().unwrap().recv();\n        let Ok(job) = next else { break };", "let guard = jobs.lock().unwrap();\n        let Ok(job) = guard.recv() else { break };"], ["let _ = catch_unwind(AssertUnwindSafe(job));", "job();"], ["let _ = worker.join();", "drop(worker);"], ["sender.try_send(job).map_err(|error| match error {\n            mpsc::TrySendError::Full(job) | mpsc::TrySendError::Disconnected(job) => job,\n        })", "sender.send(job).map_err(|error| error.0)"]],
snippets: [
{ compiles: true, stdout: "true\nfalse\nOk(\"first\")", code: String.raw`use std::sync::mpsc;

fn main() {
    let (sender, receiver) = mpsc::sync_channel(1);
    println!("{}", sender.try_send("first").is_ok());
    println!("{}", sender.try_send("second").is_ok());
    println!("{:?}", receiver.recv());
}` },
{ compiles: true, stdout: "caught: true", code: String.raw`use std::panic::{AssertUnwindSafe, catch_unwind};

fn main() {
    let job: Box<dyn FnOnce()> = Box::new(|| panic!("bad scan"));
    let result = catch_unwind(AssertUnwindSafe(job));
    println!("caught: {}", result.is_err());
}` }] },

{ id: "connection", bin: 'http06_14_connection', title: "Serve a whole connection", type: 'code', kind: 'challenge', difficulty: 8,
body: String.raw`Write ~serve_connection(input, output, most)~, which serves requests until the connection ends. ~read_head~ is given.

A good request has a line ~METHOD path HTTP/1.1~ (or ~1.0~), header lines with a colon, and a body of ~Content-Length~ bytes, or none. Answer it with the method, path and body length:

~~~text
HTTP/1.1 200 OK\r\nContent-Length: 14\r\n\r\nPOST /scans 13
~~~

The answer is the last one when the version and ~Connection~ options say so, or when it is number ~most~. Then add ~Connection: close~ after the status line.

A bad request gets an empty answer with ~Connection: close~, and nothing more is read:

| Cause | Status |
| --- | --- |
| broken line, repeated or non-digit length, input ends early | 400 Bad Request |
| timeout inside a request | 408 Request Timeout |
| length over ~MAX_BODY~ (body left unread) | 413 Content Too Large |
| any ~Transfer-Encoding~ | 501 Not Implemented |

Return other I/O errors.`,
starter: String.raw`use std::io::{self, BufRead, Write};

const MAX_BODY: u64 = 1000;

// None: the client closed or timed out before a new request began.
fn read_head(input: &mut impl BufRead) -> io::Result<Option<Vec<String>>> {
    let mut lines = Vec::new();
    let mut line = Vec::new();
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
        let Some(text) = line.strip_suffix(b"\r\n") else {
            return Err(io::ErrorKind::UnexpectedEof.into());
        };
        if text.is_empty() {
            return Ok(Some(lines));
        }
        lines.push(String::from_utf8_lossy(text).into_owned());
    }
}

fn serve_connection(input: &mut impl BufRead, output: &mut impl Write, most: usize) -> io::Result<()> {
    todo!()
}

fn main() -> io::Result<()> {
    let mut input: &[u8] = b"POST /scans HTTP/1.1\r\nContent-Length: 13\r\n\r\nCL-4821@NORTH";
    let mut output = Vec::new();
    serve_connection(&mut input, &mut output, 10)?;
    println!("{:?}", String::from_utf8_lossy(&output));
    Ok(())
}
`,
tests: String.raw`use std::collections::VecDeque;
use std::io::{BufReader, ErrorKind, Read};

struct Script { steps: VecDeque<Result<&'static str, ErrorKind>> }

impl Read for Script {
    fn read(&mut self, buf: &mut [u8]) -> io::Result<usize> {
        match self.steps.pop_front() {
            None => Ok(0),
            Some(Err(kind)) => Err(kind.into()),
            Some(Ok(text)) => {
                buf[..text.len()].copy_from_slice(text.as_bytes());
                Ok(text.len())
            }
        }
    }
}

fn script(steps: &[Result<&'static str, ErrorKind>], most: usize) -> (io::Result<()>, String) {
    let mut input = BufReader::new(Script { steps: steps.iter().copied().collect() });
    let mut output = Vec::new();
    let result = serve_connection(&mut input, &mut output, most);
    (result, String::from_utf8(output).unwrap())
}

fn run(text: &'static str) -> String {
    let (result, output) = script(&[Ok(text)], 10);
    result.unwrap();
    output
}

fn ok(body: &str) -> String {
    format!("HTTP/1.1 200 OK\r\nContent-Length: {}\r\n\r\n{body}", body.len())
}

fn last(body: &str) -> String {
    ok(body).replace("OK\r\n", "OK\r\nConnection: close\r\n")
}

fn refusal(status: &str) -> String {
    format!("HTTP/1.1 {status}\r\nConnection: close\r\nContent-Length: 0\r\n\r\n")
}

const GET: &str = "GET /a HTTP/1.1\r\n\r\n";

#[test]
fn reads_each_body_before_the_next_request() {
    let parts = [Ok("POST /scans HTTP/1.1\r\ncontent-length: 13\r\n\r\nCL-48"), Ok("21@NORTH"), Ok(GET)];
    let (result, output) = script(&parts, 10);
    result.unwrap();
    assert_eq!(output, ok("POST /scans 13") + &ok("GET /a 0"));
}

#[test]
fn closes_when_the_client_asks() {
    let text = "GET /a HTTP/1.1\r\nConnection: TE, Close\r\n\r\nGET /b HTTP/1.1\r\n\r\n";
    assert_eq!(run(text), last("GET /a 0"));
    assert_eq!(run("GET /a HTTP/1.0\r\n\r\nGET /b HTTP/1.0\r\n\r\n"), last("GET /a 0"));
    let kept = "GET /a HTTP/1.0\r\nConnection: keep-alive\r\n\r\n";
    assert_eq!(run(kept), ok("GET /a 0"));
}

#[test]
fn closes_after_the_last_allowed_request() {
    let (result, output) = script(&[Ok(GET), Ok(GET), Ok(GET)], 2);
    result.unwrap();
    assert_eq!(output, ok("GET /a 0") + &last("GET /a 0"));
}

#[test]
fn an_idle_end_writes_nothing() {
    for steps in [&[][..], &[Err(ErrorKind::WouldBlock)][..], &[Err(ErrorKind::TimedOut)][..]] {
        let (result, output) = script(steps, 10);
        result.unwrap();
        assert_eq!(output, "");
    }
}

#[test]
fn refuses_broken_requests() {
    let bad = refusal("400 Bad Request");
    assert_eq!(run("GET /a\r\n\r\n"), bad);
    assert_eq!(run("\r\n"), bad);
    assert_eq!(run("GET /a HTTP/1.1\r\nHost\r\n\r\n"), bad);
    assert_eq!(run("POST /a HTTP/1.1\r\nContent-Length: +1\r\n\r\nx"), bad);
    assert_eq!(run("POST /a HTTP/1.1\r\nContent-Length: 1\r\nContent-Length: 1\r\n\r\nx"), bad);
}

#[test]
fn an_early_end_is_a_bad_request() {
    assert_eq!(run("GET /a HT"), refusal("400 Bad Request"));
    assert_eq!(run("POST /a HTTP/1.1\r\nContent-Length: 5\r\n\r\nab"), refusal("400 Bad Request"));
}

#[test]
fn a_stalled_request_times_out() {
    let head = "POST /a HTTP/1.1\r\nContent-Length: 5\r\n\r\n";
    for steps in [[Ok("GET /a HT"), Err(ErrorKind::TimedOut)], [Ok(head), Err(ErrorKind::WouldBlock)]] {
        let (result, output) = script(&steps, 10);
        result.unwrap();
        assert_eq!(output, refusal("408 Request Timeout"));
    }
}

#[test]
fn refuses_bodies_it_will_not_read() {
    let large = "POST /a HTTP/1.1\r\nContent-Length: 1001\r\n\r\n";
    assert_eq!(run(large), refusal("413 Content Too Large"));
    let huge = "POST /a HTTP/1.1\r\nContent-Length: 99999999999999999999\r\n\r\n";
    assert_eq!(run(huge), refusal("413 Content Too Large"));
    let chunked = "POST /a HTTP/1.1\r\nTransfer-Encoding: chunked\r\n\r\n0\r\n\r\n";
    assert_eq!(run(chunked), refusal("501 Not Implemented"));
}

#[test]
fn passes_other_errors_on() {
    let (result, output) = script(&[Ok("GET /a"), Err(ErrorKind::ConnectionReset)], 10);
    assert_eq!(result.unwrap_err().kind(), ErrorKind::ConnectionReset);
    assert_eq!(output, "");
}`,
solution: String.raw`use std::io::{self, BufRead, Write};

const MAX_BODY: u64 = 1000;

// None: the client closed or timed out before a new request began.
fn read_head(input: &mut impl BufRead) -> io::Result<Option<Vec<String>>> {
    let mut lines = Vec::new();
    let mut line = Vec::new();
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
        let Some(text) = line.strip_suffix(b"\r\n") else {
            return Err(io::ErrorKind::UnexpectedEof.into());
        };
        if text.is_empty() {
            return Ok(Some(lines));
        }
        lines.push(String::from_utf8_lossy(text).into_owned());
    }
}

// The method, path and body length, and whether the connection stays open.
fn take(input: &mut impl BufRead, head: &[String]) -> io::Result<Result<(String, bool), u16>> {
    let parts: Vec<&str> = head.first().map_or("", |line| line).split(' ').collect();
    let [method, path, version @ ("HTTP/1.0" | "HTTP/1.1")] = parts[..] else { return Ok(Err(400)) };
    let mut length = None;
    let mut options = Vec::new();
    for line in &head[1..] {
        let Some((name, value)) = line.split_once(':') else { return Ok(Err(400)) };
        let value = value.trim();
        if name.eq_ignore_ascii_case("Transfer-Encoding") {
            return Ok(Err(501));
        }
        if name.eq_ignore_ascii_case("Content-Length") {
            if length.is_some() || value.is_empty() || !value.bytes().all(|b| b.is_ascii_digit()) {
                return Ok(Err(400));
            }
            length = Some(value.parse().unwrap_or(u64::MAX));
        }
        if name.eq_ignore_ascii_case("Connection") {
            options.extend(value.split(',').map(|option| option.trim().to_ascii_lowercase()));
        }
    }
    let length = length.unwrap_or(0);
    if length > MAX_BODY {
        return Ok(Err(413));
    }
    let mut body = vec![0; length as usize];
    input.read_exact(&mut body)?;
    let says = |wanted: &str| options.iter().any(|option| option == wanted);
    let stays = !says("close") && (version == "HTTP/1.1" || says("keep-alive"));
    Ok(Ok((format!("{method} {path} {length}"), stays)))
}

fn refuse(output: &mut impl Write, status: u16) -> io::Result<()> {
    let reason = match status {
        408 => "Request Timeout",
        413 => "Content Too Large",
        501 => "Not Implemented",
        _ => "Bad Request",
    };
    write!(output, "HTTP/1.1 {status} {reason}\r\nConnection: close\r\nContent-Length: 0\r\n\r\n")?;
    output.flush()
}

fn serve_connection(input: &mut impl BufRead, output: &mut impl Write, most: usize) -> io::Result<()> {
    for count in 1..=most {
        let request = read_head(input).and_then(|head| head.map(|head| take(input, &head)).transpose());
        let (text, stays) = match request {
            Ok(None) => break,
            Ok(Some(Ok(good))) => good,
            Ok(Some(Err(status))) => return refuse(output, status),
            Err(error) => match error.kind() {
                io::ErrorKind::UnexpectedEof => return refuse(output, 400),
                io::ErrorKind::WouldBlock | io::ErrorKind::TimedOut => return refuse(output, 408),
                _ => return Err(error),
            },
        };
        let last = count == most || !stays;
        let close = if last { "Connection: close\r\n" } else { "" };
        write!(output, "HTTP/1.1 200 OK\r\n{close}Content-Length: {}\r\n\r\n{text}", text.len())?;
        output.flush()?;
        if last {
            break;
        }
    }
    Ok(())
}

fn main() -> io::Result<()> {
    let mut input: &[u8] = b"POST /scans HTTP/1.1\r\nContent-Length: 13\r\n\r\nCL-4821@NORTH";
    let mut output = Vec::new();
    serve_connection(&mut input, &mut output, 10)?;
    println!("{:?}", String::from_utf8_lossy(&output));
    Ok(())
}
`,
expected: "\"HTTP/1.1 200 OK\\r\\nContent-Length: 14\\r\\n\\r\\nPOST /scans 13\"",
hint: "Put the reading of one request in its own function that returns either the answer text or a status. Read errors then arrive in one place, where their kind picks 400 or 408. `read_exact` reports a short body as `UnexpectedEof`.",
wrong: [["input.read_exact(&mut body)?;", "let _ = &mut body;"], ["let last = count == most || !stays;", "let last = !stays;"], ["return Ok(Err(501));", ""], ["io::ErrorKind::WouldBlock | io::ErrorKind::TimedOut => return refuse(output, 408),", ""], ["length = Some(value.parse().unwrap_or(u64::MAX));", "length = Some(value.parse().unwrap_or(0));"]],
snippets: [] },
  ],
} satisfies Chapter;
