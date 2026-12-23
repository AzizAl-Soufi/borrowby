import type { Chapter } from '../../src/lib/course/types.ts';

export default {
  id: 'http03',
  title: 'Bodies with a known end',
  summary: 'Read a body by its announced length, with limits and an error when it stops early.',
  lessons: [

{ id: "body-or-not", bin: "http03_01_body_or_not", title: "Does this request have a body", type: "quiz", kind: "step", difficulty: 5,
body: String.raw`Lookups end at the empty line. When a courier scans a parcel, the scanner sends more: a ~POST~ with the scan itself as the **body**. Noor captured one:

~~~rust
fn main() {
    let request = "POST /scans HTTP/1.1\r\nHost: depot.crateline.example\r\nContent-Type: text/plain\r\nContent-Length: 13\r\n\r\nCL-4821@NORTH";
    for line in request.split_inclusive('\n') {
        println!("{line:?}");
    }
}
~~~

~~~text
"POST /scans HTTP/1.1\r\n"
"Host: depot.crateline.example\r\n"
"Content-Type: text/plain\r\n"
"Content-Length: 13\r\n"
"\r\n"
"CL-4821@NORTH"
~~~

The body has no line end, and no empty line follows it. Only the number in ~Content-Length~ says where it stops.

RFC 9112, in its section on message body length, gives the rules for a request. A ~Transfer-Encoding~ header describes a body sent in another way, which a later chapter handles. Without it, a valid ~Content-Length~ gives the length in bytes. A request with neither header has a body of length zero.

The method does not decide this. A ~GET~ that announces five bytes has five bytes after its head, and a server that ignores them reads them as the start of the next request. A ~POST~ with neither header has nothing after its head, so waiting for bytes would hang.

Closing the connection is no way to mark the end of a request body either. The scanner keeps the connection open and waits for its answer there.

> Remember: the headers decide whether a body follows, and how long it is.`,
question: "A `POST /scans` request arrives with neither `Content-Length` nor `Transfer-Encoding`. How long is its body?",
options: ["Everything until the scanner closes", "Zero bytes", "Everything up to the next empty line", "Whatever the first `read` returned after the head"],
answer: 1,
explain: "RFC 9112 says that such a request has a body of length zero. It ends right after the empty line, whatever its method is.",
why: ["That rule exists for some responses. A request is never ended by closing, and the scanner is waiting for an answer.", null, "A body may hold empty lines, and HTTP does not use them to end it.", "The count of one read depends on how the network split the bytes."],
more: [{ question: "A `GET` request carries `Content-Length: 5`. What must the server do with the five bytes after the head?", options: ["Parse them as the next request line", "Nothing, because `GET` never has a body", "Treat them as this request's body", "Wait for the connection to close"], answer: 2, explain: "The header frames the message, whatever the method is. The server may have no use for those bytes, but they belong to this request.", why: ["That would turn body bytes into a request that nobody sent.", "The method does not decide where a message ends.", null, "The connection can stay open, since the length already says where the body ends."] }],
snippets: [
{ compiles: true, stdout: String.raw`"POST /scans HTTP/1.1\r\n"
"Host: depot.crateline.example\r\n"
"Content-Type: text/plain\r\n"
"Content-Length: 13\r\n"
"\r\n"
"CL-4821@NORTH"`, code: String.raw`fn main() {
    let request = "POST /scans HTTP/1.1\r\nHost: depot.crateline.example\r\nContent-Type: text/plain\r\nContent-Length: 13\r\n\r\nCL-4821@NORTH";
    for line in request.split_inclusive('\n') {
        println!("{line:?}");
    }
}` }] },

{ id: "content-length", bin: "http03_02_content_length", title: "Parse the length strictly", type: "code", kind: "step", difficulty: 5,
body: String.raw`The value of ~Content-Length~ reaches you as text. RFC 9110 defines it as one or more decimal digits, and nothing else. Calling ~parse~ looks like the whole job, but it accepts more than that:

~~~rust
fn main() {
    for text in ["13", "+5", "-1", " 5"] {
        println!("{text:?} {:?}", text.parse::<u64>().ok());
    }
}
~~~

~~~text
"13" Some(13)
"+5" Some(5)
"-1" None
" 5" None
~~~

Rust allows a leading ~+~ on unsigned numbers. HTTP does not.

A single extra character seems harmless until two programs handle the same bytes. Say a proxy in front of your server reads ~+5~ as invalid, or as no length at all, while your server reads five. They now disagree about where this request ends and the next one starts. An attacker can use that gap to slip a request past the proxy, which is called **request smuggling**.

So check the characters first, then parse. The parse still has work to do: it refuses the empty string, and it refuses numbers too large for ~u64~. RFC 9110 asks recipients to guard against that overflow. A wrapped or capped number would be a wrong length.

A value such as ~13, 13~ comes from a repeated header. The RFC lets a server refuse it, and yours does.

> Remember: digits only, and every other value is an error.`,
task: ["Pim found a request with `Content-Length: +5` in the log, and the server accepted it", "Make `parse_length` return `None` for anything but decimal digits", "Return `None` for an empty value and for a number that does not fit in `u64`"],
starter: String.raw`fn parse_length(value: &str) -> Option<u64> {
    value.parse().ok()
}

fn main() {
    for value in ["13", "+5", ""] {
        println!("{value:?} {:?}", parse_length(value));
    }
}
`,
tests: String.raw`#[test]
fn accepts_digits() {
    assert_eq!(parse_length("0"), Some(0));
    assert_eq!(parse_length("13"), Some(13));
    assert_eq!(parse_length("007"), Some(7));
    assert_eq!(parse_length("18446744073709551615"), Some(u64::MAX));
}

#[test]
fn refuses_signs() {
    assert_eq!(parse_length("+5"), None);
    assert_eq!(parse_length("-1"), None);
    assert_eq!(parse_length("+"), None);
}

#[test]
fn refuses_other_characters() {
    for text in [" 5", "5 ", "0x10", "1_000", "5a", "13, 13"] {
        assert_eq!(parse_length(text), None, "{text:?}");
    }
}

#[test]
fn refuses_nothing_and_too_much() {
    assert_eq!(parse_length(""), None);
    assert_eq!(parse_length("18446744073709551616"), None);
}`,
solution: String.raw`fn parse_length(value: &str) -> Option<u64> {
    if !value.bytes().all(|byte| byte.is_ascii_digit()) {
        return None;
    }
    value.parse().ok()
}

fn main() {
    for value in ["13", "+5", ""] {
        println!("{value:?} {:?}", parse_length(value));
    }
}
`,
expected: "\"13\" Some(13)\n\"+5\" None\n\"\" None",
hint: "`value.bytes().all(...)` with `is_ascii_digit` checks the characters. An empty string passes that check, so see what `parse` does with it.",
wrong: [["value.parse().ok()", "Some(value.parse().unwrap_or(u64::MAX))"], ["if !value.bytes().all(|byte| byte.is_ascii_digit()) {", "if value.starts_with('-') {"], ["value.parse().ok()", "Some(value.parse().unwrap_or(0))"]],
snippets: [
{ compiles: true, stdout: "\"13\" Some(13)\n\"+5\" Some(5)\n\"-1\" None\n\" 5\" None", code: String.raw`fn main() {
    for text in ["13", "+5", "-1", " 5"] {
        println!("{text:?} {:?}", text.parse::<u64>().ok());
    }
}` }] },

{ id: "read-exact", bin: "http03_03_read_exact", title: "Read exactly the body", type: "code", kind: "step", difficulty: 5,
body: String.raw`You know the length, so reading the body sounds easy. ~read_exact~ fills the whole slice you give it, calling ~read~ as often as needed. If the input ends first, it returns ~UnexpectedEof~. It never takes more than the slice holds.

The catch is **which reader** you call it on. Your ~BufReader~ read the head, and it reads ahead in large blocks. The first bytes of the body, often all of them, already sit in its buffer:

~~~rust
use std::io::{BufRead, BufReader, Read};

fn main() {
    let request: &[u8] = b"Content-Length: 4\r\n\r\nCL-7";
    let mut input = BufReader::new(request);
    let mut line = String::new();
    input.read_line(&mut line).unwrap();
    input.read_line(&mut line).unwrap();
    println!("buffered: {}", input.buffer().len());

    let mut raw = input.into_inner();
    let mut body = [0; 4];
    println!("failed: {}", raw.read_exact(&mut body).is_err());
}
~~~

~~~text
buffered: 4
failed: true
~~~

~into_inner~ hands back the stream underneath and drops whatever was buffered. The four body bytes are gone. On a socket the outcome is worse than an error: the read waits for bytes that the scanner has already sent, and nothing more arrives.

The rule is simple. Whatever reader took the head also takes the body. ~BufReader~ implements ~Read~, so ~read_exact~ works on it directly and empties the buffer before it touches the stream.

This also explains why the bug can hide in testing. When the head and the body arrive in separate pieces, nothing is buffered beyond the head, and the broken code passes.

> Remember: one reader per connection, from the first byte to the last.`,
task: ["Noor reports that scans are lost when they arrive in the same packet as the head", "Fix `read_scan` so that it returns the `length` bytes after the head", "It must work however the request is split into pieces"],
starter: String.raw`use std::collections::VecDeque;
use std::io::{self, BufRead, BufReader, Read};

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

fn skip_head(input: &mut impl BufRead) -> io::Result<()> {
    let mut line = String::new();
    loop {
        line.clear();
        if input.read_line(&mut line)? == 0 {
            return Err(io::ErrorKind::UnexpectedEof.into());
        }
        if line == "\r\n" {
            return Ok(());
        }
    }
}

fn read_scan(stream: impl Read, length: usize) -> io::Result<Vec<u8>> {
    let mut input = BufReader::new(stream);
    skip_head(&mut input)?;
    let mut raw = input.into_inner();
    let mut body = vec![0; length];
    raw.read_exact(&mut body)?;
    Ok(body)
}

fn main() -> io::Result<()> {
    let input = Pieces::new(&["POST /scans HTTP/1.1\r\n\r\nCL-4821@NORTH"]);
    let body = read_scan(input, 13)?;
    println!("{}", String::from_utf8_lossy(&body));
    Ok(())
}
`,
tests: String.raw`fn scan(parts: &[&str], length: usize) -> io::Result<Vec<u8>> {
    read_scan(Pieces::new(parts), length)
}

#[test]
fn reads_a_body_that_came_with_the_head() {
    let body = scan(&["POST /scans HTTP/1.1\r\n\r\nCL-4821@NORTH"], 13).unwrap();
    assert_eq!(body, b"CL-4821@NORTH");
}

#[test]
fn reads_a_body_in_pieces() {
    let body = scan(&["POST /scans HTTP/1.1\r\n\r\nCL-48", "21@", "NORTH"], 13).unwrap();
    assert_eq!(body, b"CL-4821@NORTH");
}

#[test]
fn stops_at_the_length() {
    let body = scan(&["X\r\n\r\nCL-1@A\nCL-2@BGET / HTTP/1.1"], 13).unwrap();
    assert_eq!(body, b"CL-1@A\nCL-2@B");
}

#[test]
fn reports_a_short_body() {
    let error = scan(&["X\r\n\r\nCL-4"], 13).unwrap_err();
    assert_eq!(error.kind(), io::ErrorKind::UnexpectedEof);
}`,
solution: String.raw`use std::collections::VecDeque;
use std::io::{self, BufRead, BufReader, Read};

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

fn skip_head(input: &mut impl BufRead) -> io::Result<()> {
    let mut line = String::new();
    loop {
        line.clear();
        if input.read_line(&mut line)? == 0 {
            return Err(io::ErrorKind::UnexpectedEof.into());
        }
        if line == "\r\n" {
            return Ok(());
        }
    }
}

fn read_scan(stream: impl Read, length: usize) -> io::Result<Vec<u8>> {
    let mut input = BufReader::new(stream);
    skip_head(&mut input)?;
    let mut body = vec![0; length];
    input.read_exact(&mut body)?;
    Ok(body)
}

fn main() -> io::Result<()> {
    let input = Pieces::new(&["POST /scans HTTP/1.1\r\n\r\nCL-4821@NORTH"]);
    let body = read_scan(input, 13)?;
    println!("{}", String::from_utf8_lossy(&body));
    Ok(())
}
`,
expected: "CL-4821@NORTH",
hint: "`input` can do everything that `raw` does. There is no reason to take the stream out of it.",
wrong: [["input.read_exact(&mut body)?;", "let _count = input.read(&mut body)?;"], ["input.read_exact(&mut body)?;", "body.clear();\n    input.read_to_end(&mut body)?;"], ["input.read_exact(&mut body)?;", "body.copy_from_slice(&input.fill_buf()?[..length]);"]],
snippets: [
{ compiles: true, stdout: "buffered: 4\nfailed: true", code: String.raw`use std::io::{BufRead, BufReader, Read};

fn main() {
    let request: &[u8] = b"Content-Length: 4\r\n\r\nCL-7";
    let mut input = BufReader::new(request);
    let mut line = String::new();
    input.read_line(&mut line).unwrap();
    input.read_line(&mut line).unwrap();
    println!("buffered: {}", input.buffer().len());

    let mut raw = input.into_inner();
    let mut body = [0; 4];
    println!("failed: {}", raw.read_exact(&mut body).is_err());
}` }] },

{ id: "body-limit", bin: "http03_04_body_limit", title: "Refuse a body that is too large", type: "code", kind: "step", difficulty: 5,
body: String.raw`Look at ~vec![0; length]~ again, and ask where ~length~ came from. A stranger typed it into a header. A request of a hundred bytes can announce a body of a thousand terabytes.

No machine can provide that much. ~try_reserve~ reports the failure as an error, but ~vec!~ has no way to return one, so it takes the whole program down, with every other connection in it:

~~~rust
fn main() {
    let announced: u64 = 1_000_000_000_000_000;
    let mut body: Vec<u8> = Vec::new();
    println!("{}", body.try_reserve(announced as usize).is_err());
}
~~~

~~~text
true
~~~

So the server decides how much it is willing to take, and compares the announced length with that **limit before it allocates anything**. A list of scans is small, and a limit of some kilobytes is generous.

The refusal has its own status code. RFC 9110 calls 413 ~Content Too Large~: the server will not process content this big. You can send it at once, without reading a byte of the body.

The error type keeps the two failures apart. ~TooLarge~ leads to an answer, while ~Io~ means that the connection itself failed and there may be nobody to answer. The ~From~ implementation lets ~?~ turn an ~io::Error~ into the second kind.

> Remember: check the number before you trust it with memory.`,
task: ["Make `read_body` return `BodyError::TooLarge` when `length` is above `limit`", "Decide before allocating and before reading", "A body of exactly `limit` bytes is allowed"],
starter: String.raw`use std::io::{self, BufRead, BufReader};

#[derive(Debug)]
enum BodyError {
    TooLarge,
    Io(io::Error),
}

impl From<io::Error> for BodyError {
    fn from(error: io::Error) -> Self {
        BodyError::Io(error)
    }
}

fn read_body(input: &mut impl BufRead, length: u64, limit: u64) -> Result<Vec<u8>, BodyError> {
    let mut body = vec![0; length as usize];
    input.read_exact(&mut body)?;
    Ok(body)
}

fn main() {
    let mut input = BufReader::new(&b"CL-4821@NORTH"[..]);
    match read_body(&mut input, 13, 1024) {
        Ok(body) => println!("{} bytes", body.len()),
        Err(BodyError::TooLarge) => println!("413 Content Too Large"),
        Err(BodyError::Io(error)) => println!("{error}"),
    }
}
`,
tests: String.raw`use std::io::Read;

fn input() -> BufReader<&'static [u8]> {
    BufReader::new(&b"CL-4821@NORTH"[..])
}

#[test]
fn reads_a_small_body() {
    assert_eq!(read_body(&mut input(), 13, 1024).unwrap(), b"CL-4821@NORTH");
}

#[test]
fn allows_exactly_the_limit() {
    assert_eq!(read_body(&mut input(), 13, 13).unwrap().len(), 13);
}

#[test]
fn refuses_one_byte_more_and_reads_nothing() {
    let mut input = input();
    assert!(matches!(read_body(&mut input, 13, 12), Err(BodyError::TooLarge)));
    let mut rest = Vec::new();
    input.read_to_end(&mut rest).unwrap();
    assert_eq!(rest, b"CL-4821@NORTH");
}

#[test]
fn judges_the_number_before_the_bytes_arrive() {
    assert!(matches!(read_body(&mut input(), 5000, 1024), Err(BodyError::TooLarge)));
    assert!(matches!(read_body(&mut input(), u64::MAX, 1024), Err(BodyError::TooLarge)));
}

#[test]
fn reports_a_short_body_as_io() {
    assert!(matches!(read_body(&mut input(), 20, 1024), Err(BodyError::Io(_))));
}`,
solution: String.raw`use std::io::{self, BufRead, BufReader};

#[derive(Debug)]
enum BodyError {
    TooLarge,
    Io(io::Error),
}

impl From<io::Error> for BodyError {
    fn from(error: io::Error) -> Self {
        BodyError::Io(error)
    }
}

fn read_body(input: &mut impl BufRead, length: u64, limit: u64) -> Result<Vec<u8>, BodyError> {
    if length > limit {
        return Err(BodyError::TooLarge);
    }
    let mut body = vec![0; length as usize];
    input.read_exact(&mut body)?;
    Ok(body)
}

fn main() {
    let mut input = BufReader::new(&b"CL-4821@NORTH"[..]);
    match read_body(&mut input, 13, 1024) {
        Ok(body) => println!("{} bytes", body.len()),
        Err(BodyError::TooLarge) => println!("413 Content Too Large"),
        Err(BodyError::Io(error)) => println!("{error}"),
    }
}
`,
expected: "13 bytes",
hint: "An `if` at the top of the function, with an early `return`, is all it takes.",
wrong: [["length > limit", "length >= limit"], ["if length > limit {", "if length > limit && length < 1_000_000 {"], ["return Err(BodyError::TooLarge);\n    }\n    let mut body = vec![0; length as usize];", "}\n    let mut body = vec![0; length.min(limit) as usize];"]],
snippets: [
{ compiles: true, stdout: "true", code: String.raw`fn main() {
    let announced: u64 = 1_000_000_000_000_000;
    let mut body: Vec<u8> = Vec::new();
    println!("{}", body.try_reserve(announced as usize).is_err());
}` },
{ compiles: true, panics: "memory allocation of", code: String.raw`fn main() {
    let announced: u64 = std::hint::black_box(1_000_000_000_000_000);
    let body = vec![0u8; announced as usize];
    println!("{}", body.len());
}` }] },

{ id: "grow-as-you-read", bin: "http03_05_grow_as_you_read", title: "Let memory follow the data", type: "code", kind: "step", difficulty: 6,
body: String.raw`A limit stops one absurd request. Now suppose Mara needs photo uploads of up to 10 MB, and 10,000 connections each announce that much and then send nothing. With ~vec![0; length]~, your server has asked for 100 GB to hold no data at all. The announcement cost the sender almost nothing.

Memory should grow with what **arrives**. Two methods of ~Read~ do that together. ~take(n)~ wraps a reader and reports the end after ~n~ bytes. ~read_to_end~ reads until the end and enlarges the ~Vec~ as it goes.

~~~rust
use std::io::Read;

fn main() -> std::io::Result<()> {
    let input: &[u8] = b"CL-4821";
    let mut body = Vec::new();
    let count = input.take(10_000_000).read_to_end(&mut body)?;
    println!("{count} bytes, small: {}", body.capacity() < 100_000);
    Ok(())
}
~~~

~~~text
7 bytes, small: true
~~~

The limit was ten million, yet the vector stayed small, because only seven bytes came. ~Vec::with_capacity(length)~ would bring the problem back, so start with ~Vec::new()~.

Notice the price. ~take~ sets a maximum, not a promise. If the input ends after seven of ten bytes, ~read_to_end~ sees a normal end and returns ~Ok~. ~read_exact~ would have complained.

For this task, return whatever arrived. The next step compares the count with the length and deals with the shortfall.

> Remember: reserve for the bytes you have, not for the bytes you were promised.`,
task: ["Rewrite `read_body` so that its memory grows with the bytes that arrive", "Read at most `length` bytes and leave the rest in `input`", "If the input ends early, return the bytes that did arrive"],
starter: String.raw`use std::io::{self, BufRead, Read};

fn read_body(input: &mut impl BufRead, length: u64) -> io::Result<Vec<u8>> {
    let mut body = vec![0; length as usize];
    input.read_exact(&mut body)?;
    Ok(body)
}

fn main() -> io::Result<()> {
    let mut input: &[u8] = b"CL-4821@NORTH";
    let body = read_body(&mut input, 13)?;
    println!("{}", String::from_utf8_lossy(&body));
    Ok(())
}
`,
tests: String.raw`#[test]
fn reads_the_body_and_no_more() {
    let mut input: &[u8] = b"CL-4821@NORTHGET /";
    assert_eq!(read_body(&mut input, 13).unwrap(), b"CL-4821@NORTH");
    assert_eq!(input, b"GET /");
}

#[test]
fn keeps_memory_small_for_a_big_promise() {
    let mut input: &[u8] = b"CL-4821";
    let body = read_body(&mut input, 10_000_000).unwrap();
    assert_eq!(body, b"CL-4821");
    assert!(body.capacity() < 100_000, "reserved {} bytes", body.capacity());
}

#[test]
fn reads_a_long_body_whole() {
    let long = vec![b'x'; 100_000];
    let mut input = &long[..];
    assert_eq!(read_body(&mut input, 100_000).unwrap().len(), 100_000);
}

#[test]
fn reads_nothing_for_length_zero() {
    let mut input: &[u8] = b"GET /";
    assert_eq!(read_body(&mut input, 0).unwrap(), b"");
    assert_eq!(input, b"GET /");
}`,
solution: String.raw`use std::io::{self, BufRead, Read};

fn read_body(input: &mut impl BufRead, length: u64) -> io::Result<Vec<u8>> {
    let mut body = Vec::new();
    input.take(length).read_to_end(&mut body)?;
    Ok(body)
}

fn main() -> io::Result<()> {
    let mut input: &[u8] = b"CL-4821@NORTH";
    let body = read_body(&mut input, 13)?;
    println!("{}", String::from_utf8_lossy(&body));
    Ok(())
}
`,
expected: "CL-4821@NORTH",
hint: "Chain the two calls: first limit the reader, then read it to its end into an empty `Vec`.",
wrong: [["let mut body = Vec::new();", "let mut body = Vec::with_capacity(length as usize);"], ["input.take(length).read_to_end", "let _ = length;\n    input.read_to_end"], ["input.take(length).read_to_end(&mut body)?;", "body.extend_from_slice(input.fill_buf()?);\n    body.truncate(length as usize);"]],
snippets: [
{ compiles: true, stdout: "7 bytes, small: true", code: String.raw`use std::io::Read;

fn main() -> std::io::Result<()> {
    let input: &[u8] = b"CL-4821";
    let mut body = Vec::new();
    let count = input.take(10_000_000).read_to_end(&mut body)?;
    println!("{count} bytes, small: {}", body.capacity() < 100_000);
    Ok(())
}` }] },

{ id: "cut-body", bin: "http03_06_cut_body", title: "A body that stops early", type: "code", kind: "step", difficulty: 5,
body: String.raw`A courier drives into a tunnel halfway through an upload. The head announced 13 bytes, 11 arrive, and the connection ends. Your reading code is content:

~~~rust
use std::io::Read;

fn main() -> std::io::Result<()> {
    let input: &[u8] = b"CL-4821@NOR";
    let mut body = Vec::new();
    let result = input.take(13).read_to_end(&mut body);
    println!("{result:?} {}", String::from_utf8_lossy(&body));
    Ok(())
}
~~~

~~~text
Ok(11) CL-4821@NOR
~~~

The result looks like a scan for a hub called ~NOR~. Store it, and the parcel is now recorded somewhere that does not exist. A cut list of scans is worse, because every complete line in it looks fine and the missing ones leave no trace.

RFC 9112 is firm here. A message with a ~Content-Length~ is **incomplete** when fewer bytes arrive than it gives. If the sender closes, or the wait times out, before that many are received, the recipient must treat the message as incomplete and close the connection. A server may still send an error response first.

For your code, that means a partial body never reaches the part that acts on it. The count is all you need. ~read_to_end~ returns it, or you can ask the vector for its ~len~. When it is below the announced length, return an error of kind ~UnexpectedEof~, the same kind that ~read_exact~ and your line reader use for this.

> Remember: a body is either whole or an error.`,
task: ["Make `read_body` return an `UnexpectedEof` error when fewer than `length` bytes arrive", "Keep reading through `take`, so that memory still follows the data", "Return a whole body as before"],
starter: String.raw`use std::io::{self, BufRead, Read};

fn read_body(input: &mut impl BufRead, length: u64) -> io::Result<Vec<u8>> {
    let mut body = Vec::new();
    input.take(length).read_to_end(&mut body)?;
    Ok(body)
}

fn main() {
    let mut input: &[u8] = b"CL-4821@NOR";
    match read_body(&mut input, 13) {
        Ok(body) => println!("{}", String::from_utf8_lossy(&body)),
        Err(error) => println!("{:?}", error.kind()),
    }
}
`,
tests: String.raw`fn read(mut input: &[u8], length: u64) -> Result<Vec<u8>, io::ErrorKind> {
    read_body(&mut input, length).map_err(|error| error.kind())
}

#[test]
fn returns_a_whole_body() {
    assert_eq!(read(b"CL-4821@NORTH", 13).unwrap(), b"CL-4821@NORTH");
    assert_eq!(read(b"", 0).unwrap(), b"");
}

#[test]
fn refuses_a_body_cut_off() {
    assert_eq!(read(b"CL-4821@NOR", 13), Err(io::ErrorKind::UnexpectedEof));
    assert_eq!(read(b"CL-4821@NORT", 13), Err(io::ErrorKind::UnexpectedEof));
}

#[test]
fn refuses_a_body_that_never_came() {
    assert_eq!(read(b"", 13), Err(io::ErrorKind::UnexpectedEof));
}

#[test]
fn does_not_reserve_the_announced_size() {
    assert_eq!(read(b"CL", u64::MAX), Err(io::ErrorKind::UnexpectedEof));
}

#[test]
fn stops_at_the_length() {
    assert_eq!(read(b"CL-4821@NORTHGET", 13).unwrap(), b"CL-4821@NORTH");
}`,
solution: String.raw`use std::io::{self, BufRead, Read};

fn read_body(input: &mut impl BufRead, length: u64) -> io::Result<Vec<u8>> {
    let mut body = Vec::new();
    input.take(length).read_to_end(&mut body)?;
    if (body.len() as u64) < length {
        return Err(io::ErrorKind::UnexpectedEof.into());
    }
    Ok(body)
}

fn main() {
    let mut input: &[u8] = b"CL-4821@NOR";
    match read_body(&mut input, 13) {
        Ok(body) => println!("{}", String::from_utf8_lossy(&body)),
        Err(error) => println!("{:?}", error.kind()),
    }
}
`,
expected: "UnexpectedEof",
hint: "Compare `body.len()` with `length` after reading. The two have different integer types, so convert one with `as u64`.",
wrong: [["if (body.len() as u64) < length {", "if body.is_empty() && length > 0 {"], ["(body.len() as u64) < length", "(body.len() as u64) + 1 < length"], ["return Err(io::ErrorKind::UnexpectedEof.into());", "body.clear();"]],
snippets: [
{ compiles: true, stdout: "Ok(11) CL-4821@NOR", code: String.raw`use std::io::Read;

fn main() -> std::io::Result<()> {
    let input: &[u8] = b"CL-4821@NOR";
    let mut body = Vec::new();
    let result = input.take(13).read_to_end(&mut body);
    println!("{result:?} {}", String::from_utf8_lossy(&body));
    Ok(())
}` }] },

{ id: "next-request", bin: "http03_07_next_request", title: "Leave the next request alone", type: "code", kind: "step", difficulty: 6,
body: String.raw`A scanner that has two scans waiting may send both requests back to back on one connection. The second head then starts right after the last byte of the first body, with nothing between them.

~take~ stops at the right byte, but it has a catch of its own: it takes the reader **by value**. A function that owns its reader gives it away to the wrapper, and cannot use it afterwards:

~~~rust
use std::io::{self, Read};

fn read_twice(mut input: impl Read) -> io::Result<()> {
    let mut body = Vec::new();
    input.take(13).read_to_end(&mut body)?;
    input.read_to_end(&mut body)?;
    Ok(())
}

fn main() -> io::Result<()> {
    read_twice(&b"CL-4821@NORTH"[..])
}
~~~

~~~text
error[E0382]: borrow of moved value
~~~

~by_ref~ solves this. It returns a mutable borrow of the reader, and a borrow of a reader is a reader too. ~take~ consumes that short borrow, and ~input~ is yours again when the wrapper is gone. Where you only hold a ~&mut~ reference, as in earlier tasks, Rust makes this short borrow for you in a method call.

~~~rust
use std::io::Read;

fn main() -> std::io::Result<()> {
    let mut input: &[u8] = b"CL-4821@NORTHPOST /scans";
    let mut body = String::new();
    input.by_ref().take(13).read_to_string(&mut body)?;
    println!("{body}");
    println!("{}", String::from_utf8_lossy(input));
    Ok(())
}
~~~

~~~text
CL-4821@NORTH
POST /scans
~~~

Reading through ~take~ moves the original reader forward, so the next read starts exactly at the second request. Wrapping the reader in a new ~BufReader~ would not: it reads ahead and loses those bytes.`,
task: ["Mara wants the server to handle several scans sent on one connection", "Fix the compile error in `read_bodies`", "Each body must be exactly as long as its head announces, and the next head must stay readable"],
starter: String.raw`use std::io::{self, BufRead, Read};

// The announced length of the next request, or None at the end of input.
fn next_length(input: &mut impl BufRead) -> io::Result<Option<u64>> {
    let mut line = String::new();
    let mut length = 0;
    if input.read_line(&mut line)? == 0 {
        return Ok(None);
    }
    while line != "\r\n" {
        if let Some(value) = line.trim_end().strip_prefix("Content-Length: ") {
            length = value.parse().map_err(|_| io::ErrorKind::InvalidData)?;
        }
        line.clear();
        if input.read_line(&mut line)? == 0 {
            return Err(io::ErrorKind::UnexpectedEof.into());
        }
    }
    Ok(Some(length))
}

fn read_bodies(mut input: impl BufRead) -> io::Result<Vec<Vec<u8>>> {
    let mut bodies = Vec::new();
    while let Some(length) = next_length(&mut input)? {
        let mut body = Vec::new();
        input.take(length).read_to_end(&mut body)?;
        if (body.len() as u64) < length {
            return Err(io::ErrorKind::UnexpectedEof.into());
        }
        bodies.push(body);
    }
    Ok(bodies)
}

fn main() -> io::Result<()> {
    let input: &[u8] = b"POST /scans HTTP/1.1\r\nContent-Length: 6\r\n\r\nCL-1@A";
    for body in read_bodies(input)? {
        println!("{}", String::from_utf8_lossy(&body));
    }
    Ok(())
}
`,
starterError: "E0382",
tests: String.raw`fn bodies(input: &[u8]) -> io::Result<Vec<Vec<u8>>> {
    read_bodies(input)
}

#[test]
fn reads_two_requests_in_a_row() {
    let found = bodies(b"A\r\nContent-Length: 6\r\n\r\nCL-1@AB\r\nContent-Length: 6\r\n\r\nCL-2@B").unwrap();
    assert_eq!(found, [b"CL-1@A", b"CL-2@B"]);
}

#[test]
fn handles_a_request_without_a_body() {
    let found = bodies(b"A\r\n\r\nB\r\nContent-Length: 2\r\n\r\nok").unwrap();
    assert_eq!(found, [&b""[..], b"ok"]);
}

#[test]
fn finds_nothing_in_an_empty_input() {
    assert!(bodies(b"").unwrap().is_empty());
}

#[test]
fn refuses_a_cut_body() {
    let error = bodies(b"A\r\nContent-Length: 9\r\n\r\nCL").unwrap_err();
    assert_eq!(error.kind(), io::ErrorKind::UnexpectedEof);
}`,
solution: String.raw`use std::io::{self, BufRead, Read};

// The announced length of the next request, or None at the end of input.
fn next_length(input: &mut impl BufRead) -> io::Result<Option<u64>> {
    let mut line = String::new();
    let mut length = 0;
    if input.read_line(&mut line)? == 0 {
        return Ok(None);
    }
    while line != "\r\n" {
        if let Some(value) = line.trim_end().strip_prefix("Content-Length: ") {
            length = value.parse().map_err(|_| io::ErrorKind::InvalidData)?;
        }
        line.clear();
        if input.read_line(&mut line)? == 0 {
            return Err(io::ErrorKind::UnexpectedEof.into());
        }
    }
    Ok(Some(length))
}

fn read_bodies(mut input: impl BufRead) -> io::Result<Vec<Vec<u8>>> {
    let mut bodies = Vec::new();
    while let Some(length) = next_length(&mut input)? {
        let mut body = Vec::new();
        input.by_ref().take(length).read_to_end(&mut body)?;
        if (body.len() as u64) < length {
            return Err(io::ErrorKind::UnexpectedEof.into());
        }
        bodies.push(body);
    }
    Ok(bodies)
}

fn main() -> io::Result<()> {
    let input: &[u8] = b"POST /scans HTTP/1.1\r\nContent-Length: 6\r\n\r\nCL-1@A";
    for body in read_bodies(input)? {
        println!("{}", String::from_utf8_lossy(&body));
    }
    Ok(())
}
`,
expected: "CL-1@A",
hint: "Lend the reader to `take` instead of giving it away. One method call before `take` does that.",
wrong: [["input.by_ref().take(length)", "input"], ["input.by_ref().take(length)", "io::BufReader::new(input.by_ref()).take(length)"], ["if (body.len() as u64) < length {", "if false {"]],
snippets: [
{ compiles: false, errorCode: "E0382", code: String.raw`use std::io::{self, Read};

fn read_twice(mut input: impl Read) -> io::Result<()> {
    let mut body = Vec::new();
    input.take(13).read_to_end(&mut body)?;
    input.read_to_end(&mut body)?;
    Ok(())
}

fn main() -> io::Result<()> {
    read_twice(&b"CL-4821@NORTH"[..])
}` },
{ compiles: true, stdout: "CL-4821@NORTH\nPOST /scans", code: String.raw`use std::io::Read;

fn main() -> std::io::Result<()> {
    let mut input: &[u8] = b"CL-4821@NORTHPOST /scans";
    let mut body = String::new();
    input.by_ref().take(13).read_to_string(&mut body)?;
    println!("{body}");
    println!("{}", String::from_utf8_lossy(input));
    Ok(())
}` }] },

{ id: "drain", bin: "http03_08_drain", title: "Bytes nobody read", type: "code", kind: "step", difficulty: 6,
body: String.raw`A request for a path that does not exist gets its answer from the head alone. The handler has no use for the body, so it never reads it. The bytes do not go away:

~~~rust
use std::io::BufRead;

fn main() {
    let request: &[u8] = b"POST /nowhere HTTP/1.1\r\nContent-Length: 14\r\n\r\nDELETE / HTTP/";
    let mut lines = request.lines();
    let head: Vec<_> = lines.by_ref().take(3).collect();
    println!("answered after {} lines", head.len());
    println!("next request: {}", lines.next().unwrap().unwrap());
}
~~~

~~~text
answered after 3 lines
next request: DELETE / HTTP/
~~~

The server took the body for a new request. Whoever wrote that body chose what your server does next.

Before you read another request on the connection, the unread body must be **drained**: read and thrown away. ~io::copy~ moves bytes from a reader to a writer in small blocks, and ~io::sink()~ is a writer that discards them. Memory use stays flat whatever the size.

~~~rust
use std::io::{self, Read};

fn main() -> io::Result<()> {
    let mut input: &[u8] = b"unwantedGET /";
    let count = io::copy(&mut input.by_ref().take(8), &mut io::sink())?;
    println!("{count} {}", String::from_utf8_lossy(input));
    Ok(())
}
~~~

~~~text
8 GET /
~~~

Draining still costs time and traffic. For a 3 GB body that you already refused, reading it all is a gift to the sender. So set a limit. Above it, read nothing and close the connection, which also gets rid of the bytes. Below it, drain and keep the connection for the next request.

> Remember: finish the body or close the connection.`,
task: ["Make `discard_body` return `Ok(false)`, reading nothing, when `length` is above `limit`", "Otherwise throw away exactly `length` bytes and return `Ok(true)`", "Return an `UnexpectedEof` error if the input ends first"],
starter: String.raw`use std::io::{self, BufRead, Read};

fn discard_body(input: &mut impl BufRead, length: u64, limit: u64) -> io::Result<bool> {
    // The caller closes the connection when this is false.
    Ok(true)
}

fn main() -> io::Result<()> {
    let mut input: &[u8] = b"unwantedGET /";
    let keep = discard_body(&mut input, 8, 1024)?;
    println!("keep: {keep}, left: {}", String::from_utf8_lossy(input));
    Ok(())
}
`,
tests: String.raw`#[test]
fn removes_exactly_the_body() {
    let mut input: &[u8] = b"unwantedGET /";
    assert!(discard_body(&mut input, 8, 8).unwrap());
    assert_eq!(input, b"GET /");
}

#[test]
fn gives_up_on_a_large_body_without_reading() {
    let mut input: &[u8] = b"unwanted";
    assert!(!discard_body(&mut input, 8, 7).unwrap());
    assert_eq!(input, b"unwanted");
}

#[test]
fn reports_a_body_that_stops_early() {
    let mut input: &[u8] = b"unw";
    let error = discard_body(&mut input, 8, 1024).unwrap_err();
    assert_eq!(error.kind(), io::ErrorKind::UnexpectedEof);
}

#[test]
fn has_nothing_to_do_for_no_body() {
    let mut input: &[u8] = b"GET /";
    assert!(discard_body(&mut input, 0, 1024).unwrap());
    assert_eq!(input, b"GET /");
}`,
solution: String.raw`use std::io::{self, BufRead, Read};

fn discard_body(input: &mut impl BufRead, length: u64, limit: u64) -> io::Result<bool> {
    // The caller closes the connection when this is false.
    if length > limit {
        return Ok(false);
    }
    let count = io::copy(&mut input.by_ref().take(length), &mut io::sink())?;
    if count < length {
        return Err(io::ErrorKind::UnexpectedEof.into());
    }
    Ok(true)
}

fn main() -> io::Result<()> {
    let mut input: &[u8] = b"unwantedGET /";
    let keep = discard_body(&mut input, 8, 1024)?;
    println!("keep: {keep}, left: {}", String::from_utf8_lossy(input));
    Ok(())
}
`,
expected: "keep: true, left: GET /",
hint: "`io::copy` returns how many bytes it moved. Limit the reader with `by_ref().take(length)` and compare that count.",
wrong: [["length > limit", "length >= limit"], ["if count < length {", "if false {"], ["&mut input.by_ref().take(length)", "input"]],
snippets: [
{ compiles: true, stdout: "answered after 3 lines\nnext request: DELETE / HTTP/", code: String.raw`use std::io::BufRead;

fn main() {
    let request: &[u8] = b"POST /nowhere HTTP/1.1\r\nContent-Length: 14\r\n\r\nDELETE / HTTP/";
    let mut lines = request.lines();
    let head: Vec<_> = lines.by_ref().take(3).collect();
    println!("answered after {} lines", head.len());
    println!("next request: {}", lines.next().unwrap().unwrap());
}` },
{ compiles: true, stdout: "8 GET /", code: String.raw`use std::io::{self, Read};

fn main() -> io::Result<()> {
    let mut input: &[u8] = b"unwantedGET /";
    let count = io::copy(&mut input.by_ref().take(8), &mut io::sink())?;
    println!("{count} {}", String::from_utf8_lossy(input));
    Ok(())
}` }] },

{ id: "text-body", bin: "http03_09_text_body", title: "From bytes to scans", type: "code", kind: "step", difficulty: 6,
body: String.raw`A body is bytes. The scan list is meant to be UTF-8 text, one scan per line, such as ~CL-4821@NORTH~. Nothing guarantees that the bytes you got are that.

std offers two conversions, and they differ in what they do with a bad byte:

~~~rust
fn main() {
    let body = b"CL-48\xFF1@NORTH";
    println!("{}", String::from_utf8_lossy(body));
    println!("{}", String::from_utf8(body.to_vec()).is_err());
}
~~~

~~~text
CL-48�1@NORTH
true
~~~

~from_utf8_lossy~ never fails. It puts a replacement character where the damage is and carries on. That suits a log message. For data that you store, it means saving a tracking code that nobody sent, and telling the scanner that all went well.

~String::from_utf8~ takes the ~Vec<u8>~ and returns an error instead. The server answers 400, and the sender learns that the upload failed.

The same thinking applies to lines. Skipping a line that makes no sense loses a parcel without anyone noticing. Reject the whole upload and say **which line** is wrong, counting from 1 as an editor does.

~str::lines~ splits at LF, removes a CR before it, and yields no extra line after a final LF. Inside a line, ~split_once('@')~ gives the two halves.`,
task: ["Return `NotText` when the body is not UTF-8", "A good line is `code@hub` with one `@` and neither half empty", "Return `BadLine` with the number of the first bad line, counting from 1", "Return the scans in order when every line is good"],
starter: String.raw`#[derive(Debug, PartialEq)]
struct Scan {
    code: String,
    hub: String,
}

#[derive(Debug, PartialEq)]
enum ScanError {
    NotText,
    BadLine(usize),
}

fn parse_scans(body: Vec<u8>) -> Result<Vec<Scan>, ScanError> {
    let text = String::from_utf8_lossy(&body);
    let mut scans = Vec::new();
    for line in text.lines() {
        if let Some((code, hub)) = line.split_once('@') {
            scans.push(Scan { code: code.to_string(), hub: hub.to_string() });
        }
    }
    Ok(scans)
}

fn main() {
    match parse_scans(b"CL-4821@NORTH\nCL-7@SOUTH\n".to_vec()) {
        Ok(scans) => {
            for scan in scans {
                println!("{} at {}", scan.code, scan.hub);
            }
        }
        Err(error) => println!("{error:?}"),
    }
}
`,
tests: String.raw`fn parse(body: &[u8]) -> Result<Vec<Scan>, ScanError> {
    parse_scans(body.to_vec())
}

fn scan(code: &str, hub: &str) -> Scan {
    Scan { code: code.to_string(), hub: hub.to_string() }
}

#[test]
fn reads_the_scans_in_order() {
    let found = parse(b"CL-4821@NORTH\r\nCL-7@SOUTH\n").unwrap();
    assert_eq!(found, [scan("CL-4821", "NORTH"), scan("CL-7", "SOUTH")]);
}

#[test]
fn accepts_an_empty_body() {
    assert_eq!(parse(b""), Ok(Vec::new()));
}

#[test]
fn refuses_bytes_that_are_not_text() {
    assert_eq!(parse(b"CL-48\xFF1@NORTH"), Err(ScanError::NotText));
}

#[test]
fn names_the_first_bad_line() {
    assert_eq!(parse(b"CL-4821@NORTH\nCL-7\nCL-8"), Err(ScanError::BadLine(2)));
    assert_eq!(parse(b"\nCL-7@SOUTH"), Err(ScanError::BadLine(1)));
}

#[test]
fn refuses_empty_halves_and_extra_signs() {
    for body in ["@NORTH", "CL-7@", "CL-7@A@B"] {
        assert_eq!(parse(body.as_bytes()), Err(ScanError::BadLine(1)), "{body}");
    }
}`,
solution: String.raw`#[derive(Debug, PartialEq)]
struct Scan {
    code: String,
    hub: String,
}

#[derive(Debug, PartialEq)]
enum ScanError {
    NotText,
    BadLine(usize),
}

fn parse_scans(body: Vec<u8>) -> Result<Vec<Scan>, ScanError> {
    let text = String::from_utf8(body).map_err(|_| ScanError::NotText)?;
    let mut scans = Vec::new();
    for (index, line) in text.lines().enumerate() {
        match line.split_once('@') {
            Some((code, hub)) if !code.is_empty() && !hub.is_empty() && !hub.contains('@') => {
                scans.push(Scan { code: code.to_string(), hub: hub.to_string() });
            }
            _ => return Err(ScanError::BadLine(index + 1)),
        }
    }
    Ok(scans)
}

fn main() {
    match parse_scans(b"CL-4821@NORTH\nCL-7@SOUTH\n".to_vec()) {
        Ok(scans) => {
            for scan in scans {
                println!("{} at {}", scan.code, scan.hub);
            }
        }
        Err(error) => println!("{error:?}"),
    }
}
`,
expected: "CL-4821 at NORTH\nCL-7 at SOUTH",
hint: "`enumerate` on the lines gives you the position. A `match` with a guard can accept the good shape and send everything else to one error arm.",
wrong: [["String::from_utf8(body).map_err(|_| ScanError::NotText)?", "String::from_utf8_lossy(&body).into_owned()"], ["BadLine(index + 1)", "BadLine(index)"], ["&& !hub.contains('@')", ""]],
snippets: [
{ compiles: true, stdout: "CL-48�1@NORTH\ntrue", code: String.raw`fn main() {
    let body = b"CL-48\xFF1@NORTH";
    println!("{}", String::from_utf8_lossy(body));
    println!("{}", String::from_utf8(body.to_vec()).is_err());
}` }] },

{ id: "content-type", bin: "http03_10_content_type", title: "What kind of body is this", type: "code", kind: "step", difficulty: 6,
body: String.raw`A JSON file sent to ~/scans~ by mistake is valid text, yet it is no scan list. The ~Content-Type~ header says what the sender meant. Its value is a **media type**, such as ~text/plain~, optionally followed by parameters after semicolons.

RFC 9110 makes the type and subtype case-insensitive, and parameter names too. The ~charset~ value is also matched without case, and it may stand in quotes. So these two mean the same, and both must pass:

- ~text/plain;charset=UTF-8~
- ~Text/Plain; charset="utf-8"~

Comparing whole strings fails on that. Take the value apart instead:

~~~rust
fn main() {
    let value = "Text/Plain; charset=\"UTF-8\"";
    for part in value.split(';') {
        println!("{:?}", part.trim_matches([' ', '\t']));
    }
    println!("{}", "Text/Plain".eq_ignore_ascii_case("text/plain"));
}
~~~

~~~text
"Text/Plain"
"charset=\"UTF-8\""
true
~~~

A server that cannot use a format answers 415, ~Unsupported Media Type~. Guessing from the bytes is risky, because a guess can give data a meaning its sender never intended. The RFC allows a server to assume a general binary type when the header is missing. Your endpoint takes text only, so a missing header gets 415 as well.

Splitting at every semicolon is a shortcut: a quoted value may contain one. A full parser would follow the quotes, and this endpoint accepts that roughness.`,
task: ["Accept `text/plain` in any mix of upper and lower case", "If there is a `charset` parameter, it must be `utf-8`, with or without quotes", "Ignore other parameters", "Return `Err(415)` for everything else, including a missing header"],
starter: String.raw`fn check_content_type(value: Option<&str>) -> Result<(), u16> {
    if value == Some("text/plain") { Ok(()) } else { Err(415) }
}

fn main() {
    for value in ["text/plain;charset=UTF-8", "application/json"] {
        println!("{value}: {:?}", check_content_type(Some(value)));
    }
}
`,
tests: String.raw`#[test]
fn accepts_plain_text_in_any_case() {
    for value in ["text/plain", "Text/Plain", "TEXT/PLAIN "] {
        assert_eq!(check_content_type(Some(value)), Ok(()), "{value}");
    }
}

#[test]
fn accepts_utf_8_as_charset() {
    for value in ["text/plain;charset=UTF-8", "Text/Plain; charset=utf-8", "text/plain ; Charset=\"Utf-8\""] {
        assert_eq!(check_content_type(Some(value)), Ok(()), "{value}");
    }
}

#[test]
fn ignores_other_parameters() {
    assert_eq!(check_content_type(Some("text/plain; format=flowed; charset=utf-8")), Ok(()));
    assert_eq!(check_content_type(Some("text/plain;")), Ok(()));
}

#[test]
fn refuses_another_charset() {
    assert_eq!(check_content_type(Some("text/plain; charset=iso-8859-1")), Err(415));
    assert_eq!(check_content_type(Some("text/plain; format=flowed; charset=utf-16")), Err(415));
}

#[test]
fn refuses_other_types_and_nothing() {
    for value in ["application/json", "text/plainer", "text/html; charset=utf-8", ""] {
        assert_eq!(check_content_type(Some(value)), Err(415), "{value}");
    }
    assert_eq!(check_content_type(None), Err(415));
}`,
solution: String.raw`fn check_content_type(value: Option<&str>) -> Result<(), u16> {
    let mut parts = value.ok_or(415u16)?.split(';').map(|part| part.trim_matches([' ', '\t']));
    if !parts.next().is_some_and(|media| media.eq_ignore_ascii_case("text/plain")) {
        return Err(415);
    }
    for parameter in parts {
        let Some((name, text)) = parameter.split_once('=') else { continue };
        if name.eq_ignore_ascii_case("charset") && !text.trim_matches('"').eq_ignore_ascii_case("utf-8") {
            return Err(415);
        }
    }
    Ok(())
}

fn main() {
    for value in ["text/plain;charset=UTF-8", "application/json"] {
        println!("{value}: {:?}", check_content_type(Some(value)));
    }
}
`,
expected: "text/plain;charset=UTF-8: Ok(())\napplication/json: Err(415)",
hint: "Split at `;`. The first part is the media type. For each later part, `split_once('=')` gives a name and a value, and `trim_matches` can strip the quotes.",
wrong: [["media.eq_ignore_ascii_case(\"text/plain\")", "media.starts_with(\"text/\")"], ["text.trim_matches('\"')", "text"], ["for parameter in parts {", "for parameter in parts.take(0) {"]],
snippets: [
{ compiles: true, stdout: String.raw`"Text/Plain"
"charset=\"UTF-8\""
true`, code: String.raw`fn main() {
    let value = "Text/Plain; charset=\"UTF-8\"";
    for part in value.split(';') {
        println!("{:?}", part.trim_matches([' ', '\t']));
    }
    println!("{}", "Text/Plain".eq_ignore_ascii_case("text/plain"));
}` }] },

{ id: "expect-continue", bin: "http03_11_expect_continue", title: "Ask before you send", type: "code", kind: "step", difficulty: 6,
body: String.raw`A client with a large upload can ask first. It sends the head with ~Expect: 100-continue~ and then **waits** before it sends the body. RFC 9110 describes the two answers a server can give.

If the head alone settles the matter, the server sends the final status at once. A body over your limit gets 413, and the upload never crosses the courier's mobile link. Otherwise it sends the interim response ~100 Continue~, a status line and an empty line:

~~~rust
fn main() {
    let head = "POST /scans HTTP/1.1\r\nContent-Length: 13\r\nExpect: 100-continue\r\n\r\n";
    let interim = "HTTP/1.1 100 Continue\r\n\r\n";
    print!("{head}{interim}");
}
~~~

~~~text
POST /scans HTTP/1.1
Content-Length: 13
Expect: 100-continue

HTTP/1.1 100 Continue
~~~

A server that reads the body without answering leaves both sides waiting, until one of them loses patience. So the ~100~ goes out, and is flushed, **before** the first read of the body. After it, the server still owes a final response.

Three details keep this correct. The header value is case-insensitive. A server must ignore the expectation in an HTTP/1.0 request, since such a client does not know interim responses. And without a body, there is nothing to invite.

The 413 here says ~Connection: close~. The unread body may or may not follow, so this connection cannot be used again.`,
task: ["Pim hears that large uploads hang for a while before they start", "Before reading, send `HTTP/1.1 100 Continue` and an empty line, then flush", "Send it only for HTTP/1.1, when `expect` is `100-continue` and `length` is above zero", "A body over the limit gets the 413 alone"],
starter: String.raw`use std::io::{self, BufRead, Read, Write};

#[derive(Clone, Copy, PartialEq)]
enum Version {
    Http10,
    Http11,
}

fn receive_body(
    input: &mut impl BufRead,
    output: &mut impl Write,
    version: Version,
    expect: Option<&str>,
    length: u64,
    limit: u64,
) -> io::Result<Option<Vec<u8>>> {
    if length > limit {
        output.write_all(b"HTTP/1.1 413 Content Too Large\r\nConnection: close\r\nContent-Length: 0\r\n\r\n")?;
        return Ok(None);
    }
    let mut body = Vec::new();
    input.take(length).read_to_end(&mut body)?;
    if (body.len() as u64) < length {
        return Err(io::ErrorKind::UnexpectedEof.into());
    }
    Ok(Some(body))
}

fn main() -> io::Result<()> {
    for version in [Version::Http11, Version::Http10] {
        let mut input: &[u8] = b"CL-4821@NORTH";
        let mut output = Vec::new();
        receive_body(&mut input, &mut output, version, Some("100-continue"), 13, 1024)?;
        println!("{:?}", String::from_utf8_lossy(&output));
    }
    Ok(())
}
`,
tests: String.raw`use std::cell::RefCell;
use std::io::BufReader;
use std::rc::Rc;

type Sent = Rc<RefCell<Vec<u8>>>;

// Bytes reach the client only when they are flushed.
struct Line {
    pending: Vec<u8>,
    sent: Sent,
}

impl Write for Line {
    fn write(&mut self, buf: &[u8]) -> io::Result<usize> {
        self.pending.extend_from_slice(buf);
        Ok(buf.len())
    }

    fn flush(&mut self) -> io::Result<()> {
        self.sent.borrow_mut().append(&mut self.pending);
        Ok(())
    }
}

// A client that sends its body only after it has heard from the server.
struct Client {
    sent: Sent,
    body: &'static [u8],
}

impl Read for Client {
    fn read(&mut self, buf: &mut [u8]) -> io::Result<usize> {
        if self.sent.borrow().is_empty() {
            return Err(io::ErrorKind::TimedOut.into());
        }
        self.body.read(buf)
    }
}

fn run(version: Version, expect: Option<&str>, length: u64) -> (Option<Vec<u8>>, String) {
    let mut input: &[u8] = b"CL-4821@NORTH";
    let mut output = Line { pending: Vec::new(), sent: Sent::default() };
    let body = receive_body(&mut input, &mut output, version, expect, length, 100).unwrap();
    output.flush().unwrap();
    let text = String::from_utf8(output.sent.borrow().clone()).unwrap();
    (body, text)
}

#[test]
fn invites_a_waiting_client() {
    let sent = Sent::default();
    let mut input = BufReader::new(Client { sent: sent.clone(), body: b"CL-4821@NORTH" });
    let mut output = Line { pending: Vec::new(), sent: sent.clone() };
    let body = receive_body(&mut input, &mut output, Version::Http11, Some("100-Continue"), 13, 100);
    assert_eq!(body.unwrap().unwrap(), b"CL-4821@NORTH");
    assert_eq!(*sent.borrow(), b"HTTP/1.1 100 Continue\r\n\r\n");
}

#[test]
fn says_nothing_without_the_header() {
    let (body, text) = run(Version::Http11, None, 13);
    assert_eq!(body.unwrap(), b"CL-4821@NORTH");
    assert_eq!(text, "");
}

#[test]
fn ignores_the_header_from_http_1_0() {
    assert_eq!(run(Version::Http10, Some("100-continue"), 13).1, "");
}

#[test]
fn has_nothing_to_invite_without_a_body() {
    assert_eq!(run(Version::Http11, Some("100-continue"), 0).1, "");
}

#[test]
fn refuses_a_large_body_without_inviting_it() {
    let (body, text) = run(Version::Http11, Some("100-continue"), 101);
    assert!(body.is_none());
    assert!(text.starts_with("HTTP/1.1 413 "), "{text:?}");
    assert!(!text.contains("100 Continue"));
}`,
solution: String.raw`use std::io::{self, BufRead, Read, Write};

#[derive(Clone, Copy, PartialEq)]
enum Version {
    Http10,
    Http11,
}

fn receive_body(
    input: &mut impl BufRead,
    output: &mut impl Write,
    version: Version,
    expect: Option<&str>,
    length: u64,
    limit: u64,
) -> io::Result<Option<Vec<u8>>> {
    if length > limit {
        output.write_all(b"HTTP/1.1 413 Content Too Large\r\nConnection: close\r\nContent-Length: 0\r\n\r\n")?;
        return Ok(None);
    }
    let asked = expect.is_some_and(|value| value.eq_ignore_ascii_case("100-continue"));
    if asked && version == Version::Http11 && length > 0 {
        output.write_all(b"HTTP/1.1 100 Continue\r\n\r\n")?;
        output.flush()?;
    }
    let mut body = Vec::new();
    input.take(length).read_to_end(&mut body)?;
    if (body.len() as u64) < length {
        return Err(io::ErrorKind::UnexpectedEof.into());
    }
    Ok(Some(body))
}

fn main() -> io::Result<()> {
    for version in [Version::Http11, Version::Http10] {
        let mut input: &[u8] = b"CL-4821@NORTH";
        let mut output = Vec::new();
        receive_body(&mut input, &mut output, version, Some("100-continue"), 13, 1024)?;
        println!("{:?}", String::from_utf8_lossy(&output));
    }
    Ok(())
}
`,
expected: String.raw`"HTTP/1.1 100 Continue\r\n\r\n"
""`,
hint: "The new lines go between the limit check and the reading. `is_some_and` with `eq_ignore_ascii_case` tests the header.",
wrong: [["output.flush()?;", ""], ["asked && version == Version::Http11 && length > 0", "asked && length > 0"], ["value.eq_ignore_ascii_case(\"100-continue\")", "value == \"100-continue\""]],
snippets: [
{ compiles: true, stdout: "POST /scans HTTP/1.1\r\nContent-Length: 13\r\nExpect: 100-continue\r\n\r\nHTTP/1.1 100 Continue\r\n\r\n", code: String.raw`fn main() {
    let head = "POST /scans HTTP/1.1\r\nContent-Length: 13\r\nExpect: 100-continue\r\n\r\n";
    let interim = "HTTP/1.1 100 Continue\r\n\r\n";
    print!("{head}{interim}");
}` }] },

{ id: "which-status", bin: "http03_12_which_status", title: "Pick the right refusal", type: "quiz", kind: "step", difficulty: 5,
body: String.raw`A scanner that is told why its upload failed can act on the answer, and so can Noor reading the log. RFC 9110 gives each kind of failure its own code. A single 400 for everything would say that something failed, but not what to fix.

| Code | Name | Meaning for a body |
| --- | --- | --- |
| 400 | Bad Request | the request is malformed, including its framing |
| 411 | Length Required | the server wants a ~Content-Length~ and got none |
| 413 | Content Too Large | the content is bigger than the server will process |
| 415 | Unsupported Media Type | the content is in a format this target does not take |
| 422 | Unprocessable Content | the type and syntax are fine, but the content cannot be carried out |

The order of the questions matters. First comes framing: can the server tell where the body ends? An invalid ~Content-Length~ means it cannot, so RFC 9112 requires 400 and then closing the connection. Next come size and type, which the head answers on its own. Only then is it worth reading the body and judging what is in it.

A request without any length has an empty body, as you saw earlier. An endpoint that needs content may still insist on the header and answer 411.

> Remember: 400 for broken, 415 for the wrong kind, 422 for sound but impossible.`,
question: "A scan upload arrives with `Content-Length: 13 bytes`. Which status does the server send?",
options: ["411 Length Required", "413 Content Too Large", "400 Bad Request", "422 Unprocessable Content"],
answer: 2,
explain: "The value is not a number, so the framing is invalid. RFC 9112 requires 400 and then closing the connection, because the server cannot find the next request.",
why: ["A length header is present. It is broken, which is a different fault from missing.", "No size is known at all, so nothing can be too large.", null, "That code is about content the server has understood. Here it cannot even tell where the content ends."],
more: [{ question: "The body is well formed `text/plain`, but it says `CL-4821@MOON`, and Crateline has no hub of that name. Which status fits best?", options: ["422 Unprocessable Content", "415 Unsupported Media Type", "411 Length Required", "413 Content Too Large"], answer: 0, explain: "The server understands the type and the syntax is right. What the line asks for cannot be done, which is the case RFC 9110 describes for 422.", why: [null, "The media type is the one the endpoint takes.", "The request has a valid length.", "The body is a dozen bytes long."] }] },

  ],
  challenges: [

{ id: "body-reader", bin: "http03_13_body_reader", title: "A body that reads itself", type: "code", kind: "challenge", difficulty: 7,
body: String.raw`Noor wants handlers to read a body like any other reader, without seeing past it. Complete ~Body~, which lends a connection for ~left~ bytes.

- ~read~ passes bytes from ~input~ through, never more than remain.
- At the end of the body it returns ~Ok(0)~ and leaves ~input~ alone.
- If ~input~ ends while bytes remain, it returns an ~UnexpectedEof~ error.
- Other errors pass through unchanged.
- An empty buffer gets ~Ok(0)~.
- ~finish~ throws away the rest of the body, so that ~input~ stands at the next request.`,
starter: String.raw`use std::io::{self, Read};

struct Body<'a, R> {
    input: &'a mut R,
    left: u64,
}

impl<'a, R: Read> Body<'a, R> {
    fn new(input: &'a mut R, length: u64) -> Self {
        Body { input, left: length }
    }

    fn finish(self) -> io::Result<()> {
        todo!()
    }
}

impl<R: Read> Read for Body<'_, R> {
    fn read(&mut self, buf: &mut [u8]) -> io::Result<usize> {
        todo!()
    }
}

fn main() -> io::Result<()> {
    let mut input: &[u8] = b"CL-4821@NORTHGET /";
    let mut body = Body::new(&mut input, 13);
    let mut start = [0; 7];
    body.read_exact(&mut start)?;
    body.finish()?;
    println!("{}", String::from_utf8_lossy(&start));
    println!("{}", String::from_utf8_lossy(input));
    Ok(())
}
`,
tests: String.raw`use std::io::ErrorKind;

struct Waiting;

impl Read for Waiting {
    fn read(&mut self, _buf: &mut [u8]) -> io::Result<usize> {
        panic!("this read would wait for ever");
    }
}

#[test]
fn stops_at_the_end_of_the_body() {
    let mut input: &[u8] = b"CL-4821@NORTHGET /";
    let mut text = String::new();
    Body::new(&mut input, 13).read_to_string(&mut text).unwrap();
    assert_eq!(text, "CL-4821@NORTH");
    assert_eq!(input, b"GET /");
}

#[test]
fn does_not_wait_once_the_body_is_complete() {
    let mut input = (&b"CL-7"[..]).chain(Waiting);
    let mut found = Vec::new();
    Body::new(&mut input, 4).read_to_end(&mut found).unwrap();
    assert_eq!(found, b"CL-7");
}

#[test]
fn hands_out_small_parts() {
    let mut input = (&b"CL-"[..]).chain(&b"4821GET"[..]);
    let mut body = Body::new(&mut input, 7);
    let mut buf = [0; 2];
    let mut found = Vec::new();
    loop {
        let n = body.read(&mut buf).unwrap();
        if n == 0 {
            break;
        }
        found.extend_from_slice(&buf[..n]);
    }
    assert_eq!(found, b"CL-4821");
}

#[test]
fn reports_an_early_end() {
    let mut input: &[u8] = b"CL-4";
    let mut found = Vec::new();
    let error = Body::new(&mut input, 9).read_to_end(&mut found).unwrap_err();
    assert_eq!(error.kind(), ErrorKind::UnexpectedEof);
}

#[test]
fn gives_zero_for_an_empty_buffer() {
    let mut input: &[u8] = b"CL-7";
    assert_eq!(Body::new(&mut input, 4).read(&mut []).unwrap(), 0);
}

#[test]
fn finish_skips_what_is_left() {
    let mut input: &[u8] = b"CL-4821@NORTHGET /";
    let mut body = Body::new(&mut input, 13);
    body.read_exact(&mut [0; 3]).unwrap();
    body.finish().unwrap();
    assert_eq!(input, b"GET /");
}

#[test]
fn finish_reports_an_early_end() {
    let mut input: &[u8] = b"CL";
    let error = Body::new(&mut input, 9).finish().unwrap_err();
    assert_eq!(error.kind(), ErrorKind::UnexpectedEof);
}

#[test]
fn passes_on_other_errors() {
    struct Reset;
    impl Read for Reset {
        fn read(&mut self, _buf: &mut [u8]) -> io::Result<usize> {
            Err(ErrorKind::ConnectionReset.into())
        }
    }
    let error = Body::new(&mut Reset, 4).read(&mut [0; 4]).unwrap_err();
    assert_eq!(error.kind(), ErrorKind::ConnectionReset);
}`,
solution: String.raw`use std::io::{self, Read};

struct Body<'a, R> {
    input: &'a mut R,
    left: u64,
}

impl<'a, R: Read> Body<'a, R> {
    fn new(input: &'a mut R, length: u64) -> Self {
        Body { input, left: length }
    }

    fn finish(mut self) -> io::Result<()> {
        io::copy(&mut self, &mut io::sink())?;
        Ok(())
    }
}

impl<R: Read> Read for Body<'_, R> {
    fn read(&mut self, buf: &mut [u8]) -> io::Result<usize> {
        if self.left == 0 || buf.is_empty() {
            return Ok(0);
        }
        let most = self.left.min(buf.len() as u64) as usize;
        let n = self.input.read(&mut buf[..most])?;
        if n == 0 {
            return Err(io::ErrorKind::UnexpectedEof.into());
        }
        self.left -= n as u64;
        Ok(n)
    }
}

fn main() -> io::Result<()> {
    let mut input: &[u8] = b"CL-4821@NORTHGET /";
    let mut body = Body::new(&mut input, 13);
    let mut start = [0; 7];
    body.read_exact(&mut start)?;
    body.finish()?;
    println!("{}", String::from_utf8_lossy(&start));
    println!("{}", String::from_utf8_lossy(input));
    Ok(())
}
`,
expected: "CL-4821\nGET /",
hint: "Settle the two cases that must not touch `input` first. Then pass it a shortened slice of `buf`. Once `read` is right, `finish` can be one copy into a sink.",
wrong: [["if self.left == 0 || buf.is_empty() {", "if buf.is_empty() {"], ["return Err(io::ErrorKind::UnexpectedEof.into());", "return Ok(0);"], ["io::copy(&mut self, &mut io::sink())?;", "let _ = self.read(&mut [0; 4])?;"]] },

{ id: "scan-upload", bin: "http03_14_scan_upload", title: "Take in a stack of scans", type: "code", kind: "challenge", difficulty: 8,
body: String.raw`Noor wants the whole of ~POST /scans~ in one call. Write ~receive_scans~, which returns the scans or a status code. Check in this order:

1. No ~Content-Length~ gives 411. Two of them, or a value that is not digits or overflows ~u64~, give 400.
2. A length above ~limit~ gives 413.
3. The ~Content-Type~ must be ~text/plain~, with no ~charset~ or ~utf-8~, else 415.
4. A body that stops early gives 400.
5. Text that is not UTF-8, or a line that is not ~code@hub~ with one ~@~ and two filled halves, gives 400.

Failures in the first three read nothing. A success consumes exactly the body.`,
starter: String.raw`use std::io::{BufRead, Read};

struct Headers {
    lines: Vec<(String, String)>,
}

impl Headers {
    fn add(&mut self, name: &str, value: &str) {
        self.lines.push((name.to_string(), value.to_string()));
    }

    fn all<'a>(&'a self, name: &'a str) -> impl Iterator<Item = &'a str> {
        let same = move |line: &&(String, String)| line.0.eq_ignore_ascii_case(name);
        self.lines.iter().filter(same).map(|line| line.1.as_str())
    }

    fn get<'a>(&'a self, name: &'a str) -> Option<&'a str> {
        self.all(name).next()
    }
}

#[derive(Debug, PartialEq)]
struct Scan {
    code: String,
    hub: String,
}

fn receive_scans(input: &mut impl BufRead, headers: &Headers, limit: u64) -> Result<Vec<Scan>, u16> {
    todo!()
}

fn main() {
    let mut headers = Headers { lines: Vec::new() };
    headers.add("Content-Type", "text/plain");
    headers.add("Content-Length", "13");
    let mut input: &[u8] = b"CL-4821@NORTH";
    match receive_scans(&mut input, &headers, 1024) {
        Ok(scans) => {
            for scan in scans {
                println!("{} at {}", scan.code, scan.hub);
            }
        }
        Err(status) => println!("{status}"),
    }
}
`,
tests: String.raw`fn headers(lines: &[(&str, &str)]) -> Headers {
    let mut headers = Headers { lines: Vec::new() };
    for (name, value) in lines {
        headers.add(name, value);
    }
    headers
}

fn run(lines: &[(&str, &str)], mut body: &[u8]) -> Result<usize, u16> {
    receive_scans(&mut body, &headers(lines), 100).map(|scans| scans.len())
}

fn plain(length: &str, body: &[u8]) -> Result<usize, u16> {
    run(&[("Content-Type", "text/plain"), ("Content-Length", length)], body)
}

#[test]
fn takes_exactly_the_body() {
    let head = headers(&[("content-type", "Text/Plain; charset=\"UTF-8\""), ("content-length", "25")]);
    let mut input: &[u8] = b"CL-4821@NORTH\nCL-7@SOUTH\nGET /";
    let scans = receive_scans(&mut input, &head, 100).unwrap();
    let last = Scan { code: "CL-7".to_string(), hub: "SOUTH".to_string() };
    assert_eq!(scans.len(), 2);
    assert_eq!(scans[1], last);
    assert_eq!(input, b"GET /");
}

#[test]
fn asks_for_a_length() {
    assert_eq!(run(&[("Content-Type", "text/plain")], b""), Err(411));
    assert_eq!(run(&[], b""), Err(411));
}

#[test]
fn refuses_a_bad_length() {
    for length in ["", "+6", "6 ", "0x6", "6, 6", "99999999999999999999"] {
        assert_eq!(plain(length, b"CL-1@A"), Err(400), "{length:?}");
    }
    assert_eq!(run(&[("Content-Length", "6"), ("Content-Length", "6")], b"CL-1@A"), Err(400));
}

#[test]
fn judges_the_size_before_the_type() {
    assert_eq!(run(&[("Content-Type", "image/png"), ("Content-Length", "101")], b""), Err(413));
    assert_eq!(plain("100", b"CL-1@A"), Err(400));
}

#[test]
fn refuses_the_type_without_reading() {
    for kind in ["application/json", "text/plain; charset=latin1"] {
        let head = headers(&[("Content-Type", kind), ("Content-Length", "6")]);
        let mut input: &[u8] = b"CL-1@A";
        assert_eq!(receive_scans(&mut input, &head, 100), Err(415), "{kind}");
        assert_eq!(input, b"CL-1@A");
    }
    assert_eq!(run(&[("Content-Length", "6")], b"CL-1@A"), Err(415));
}

#[test]
fn refuses_a_cut_body() {
    assert_eq!(plain("13", b"CL-4821@NOR"), Err(400));
}

#[test]
fn refuses_bad_content() {
    assert_eq!(plain("8", b"CL-\xFF@ABC"), Err(400));
    for body in ["CL-1\nC@A", "@ABCDEFG", "ABCDEFG@", "CL-1@A@B", "CL-1@A\n\n"] {
        assert_eq!(plain(&body.len().to_string(), body.as_bytes()), Err(400), "{body:?}");
    }
}

#[test]
fn accepts_an_empty_list() {
    assert_eq!(plain("0", b""), Ok(0));
}`,
solution: String.raw`use std::io::{BufRead, Read};

struct Headers {
    lines: Vec<(String, String)>,
}

impl Headers {
    fn add(&mut self, name: &str, value: &str) {
        self.lines.push((name.to_string(), value.to_string()));
    }

    fn all<'a>(&'a self, name: &'a str) -> impl Iterator<Item = &'a str> {
        let same = move |line: &&(String, String)| line.0.eq_ignore_ascii_case(name);
        self.lines.iter().filter(same).map(|line| line.1.as_str())
    }

    fn get<'a>(&'a self, name: &'a str) -> Option<&'a str> {
        self.all(name).next()
    }
}

#[derive(Debug, PartialEq)]
struct Scan {
    code: String,
    hub: String,
}

fn length_of(headers: &Headers) -> Result<u64, u16> {
    let mut values = headers.all("Content-Length");
    let value = values.next().ok_or(411u16)?;
    if values.next().is_some() || !value.bytes().all(|byte| byte.is_ascii_digit()) {
        return Err(400);
    }
    value.parse().map_err(|_| 400)
}

fn is_plain_text(value: &str) -> bool {
    let mut parts = value.split(';').map(|part| part.trim_matches([' ', '\t']));
    let media = parts.next().is_some_and(|media| media.eq_ignore_ascii_case("text/plain"));
    media && parts.filter_map(|part| part.split_once('=')).all(|(name, text)| {
        !name.eq_ignore_ascii_case("charset") || text.trim_matches('"').eq_ignore_ascii_case("utf-8")
    })
}

fn parse_line(line: &str) -> Result<Scan, u16> {
    match line.split_once('@') {
        Some((code, hub)) if !code.is_empty() && !hub.is_empty() && !hub.contains('@') => {
            Ok(Scan { code: code.to_string(), hub: hub.to_string() })
        }
        _ => Err(400),
    }
}

fn receive_scans(input: &mut impl BufRead, headers: &Headers, limit: u64) -> Result<Vec<Scan>, u16> {
    let length = length_of(headers)?;
    if length > limit {
        return Err(413);
    }
    if !headers.get("Content-Type").is_some_and(is_plain_text) {
        return Err(415);
    }
    let mut body = Vec::new();
    input.take(length).read_to_end(&mut body).map_err(|_| 400u16)?;
    if (body.len() as u64) < length {
        return Err(400);
    }
    let text = String::from_utf8(body).map_err(|_| 400u16)?;
    text.lines().map(parse_line).collect()
}

fn main() {
    let mut headers = Headers { lines: Vec::new() };
    headers.add("Content-Type", "text/plain");
    headers.add("Content-Length", "13");
    let mut input: &[u8] = b"CL-4821@NORTH";
    match receive_scans(&mut input, &headers, 1024) {
        Ok(scans) => {
            for scan in scans {
                println!("{} at {}", scan.code, scan.hub);
            }
        }
        Err(status) => println!("{status}"),
    }
}
`,
expected: "CL-4821 at NORTH",
hint: "Give each check its own small function that returns a `Result` with a status, and let `?` keep the order. An iterator of `Result` values can be collected into one `Result`.",
wrong: [["if values.next().is_some() || ", "if "], ["if (body.len() as u64) < length {", "if false {"], ["text.lines().map(parse_line).collect()", "Ok(text.lines().filter_map(|line| parse_line(line).ok()).collect())"]] },

  ],
} satisfies Chapter;
