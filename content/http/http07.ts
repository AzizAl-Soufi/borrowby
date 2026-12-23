import type { Chapter } from '../../src/lib/course/types.ts';

export default {
  id: 'http07',
  title: 'Input you cannot trust',
  summary: 'Set limits, refuse unclear messages and test the parser with random input.',
  lessons: [

{ id: 'line-limit', bin: 'http07_01_line_limit', title: 'A line without an end', type: 'code', kind: 'step', difficulty: 5,
body: String.raw`Anyone who can reach your server can send it any bytes at all. ~read_until~ collects until it finds the delimiter or the input ends. A client that keeps sending and never sends a line feed therefore makes your ~Vec~ grow until the memory is gone.

The cure is to stop reading at a limit. ~take(n)~ wraps a reader and hands out at most ~n~ bytes, and ~by_ref~ lends the reader to it, so that you still own it afterwards:

~~~rust
use std::io::{BufRead, Read};

fn main() -> std::io::Result<()> {
    let mut input: &[u8] = b"AAAAAAAAAA\n";
    let mut line = Vec::new();
    input.by_ref().take(5).read_until(b'\n', &mut line)?;
    println!("{} read, {} left", line.len(), input.len());
    Ok(())
}
~~~

~~~text
5 read, 6 left
~~~

Ask for **one byte more** than you allow. If that extra byte arrives, the line is too long. A shorter result without a line feed means that the input ended early. The two deserve different answers, so keep them apart.

RFC 9112 recommends that a server supports request lines of at least 8000 octets. Your limit has to leave room for that.

> Remember: every read from a stranger needs a limit.`,
task: ['Noor asks what happens if a broken scanner never stops sending', 'Make `read_line` return lines of at most `limit` bytes, counting the line ending', 'Return `TooLong` for a longer line, after reading no more than it takes to know', 'Keep `CutOff` for input that ends inside a line, and `Ok(None)` for a clean end'],
starter: String.raw`use std::io::{self, BufRead, Read};

#[derive(Debug, PartialEq)]
enum LineError { Io(io::ErrorKind), TooLong, CutOff }

fn read_line(input: &mut impl BufRead, limit: usize) -> Result<Option<Vec<u8>>, LineError> {
    let mut line = Vec::new();
    input.read_until(b'\n', &mut line).map_err(|error| LineError::Io(error.kind()))?;
    if line.is_empty() {
        return Ok(None);
    }
    if line.pop() != Some(b'\n') {
        return Err(LineError::CutOff);
    }
    if line.last() == Some(&b'\r') {
        line.pop();
    }
    Ok(Some(line))
}

fn main() {
    let mut input: &[u8] = b"GET /parcels/CL-4821 HTTP/1.1\r\n";
    println!("{:?}", read_line(&mut input, 8192).map(|line| line.map(|line| line.len())));
}
`,
tests: String.raw`use std::io::BufReader;

// Sends the letter A for as long as anyone reads, but fails the test after 100,000 bytes.
struct Flood { sent: usize }

impl Read for Flood {
    fn read(&mut self, buf: &mut [u8]) -> io::Result<usize> {
        assert!(self.sent < 100_000, "the server never stops reading");
        buf.fill(b'A');
        self.sent += buf.len();
        Ok(buf.len())
    }
}

fn line(text: &str, limit: usize) -> Result<Option<Vec<u8>>, LineError> {
    read_line(&mut text.as_bytes(), limit)
}

#[test]
fn stops_reading_an_endless_line() {
    let mut input = BufReader::new(Flood { sent: 0 });
    assert_eq!(read_line(&mut input, 64), Err(LineError::TooLong));
}

#[test]
fn accepts_a_line_of_exactly_the_limit() {
    assert_eq!(line("GET /\r\n", 7), Ok(Some(b"GET /".to_vec())));
}

#[test]
fn refuses_one_byte_more() {
    assert_eq!(line("GET /a\r\n", 7), Err(LineError::TooLong));
    assert_eq!(line("GET /ab\r\n", 7), Err(LineError::TooLong));
}

#[test]
fn tells_a_cut_line_from_a_long_one() {
    assert_eq!(line("GET", 7), Err(LineError::CutOff));
    assert_eq!(line("", 7), Ok(None));
}

#[test]
fn leaves_the_next_line() {
    let mut input: &[u8] = b"a\r\nb\r\n";
    assert_eq!(read_line(&mut input, 8), Ok(Some(b"a".to_vec())));
    assert_eq!(read_line(&mut input, 8), Ok(Some(b"b".to_vec())));
}`,
solution: String.raw`use std::io::{self, BufRead, Read};

#[derive(Debug, PartialEq)]
enum LineError { Io(io::ErrorKind), TooLong, CutOff }

fn read_line(input: &mut impl BufRead, limit: usize) -> Result<Option<Vec<u8>>, LineError> {
    let mut line = Vec::new();
    let mut limited = input.by_ref().take(limit as u64 + 1);
    limited.read_until(b'\n', &mut line).map_err(|error| LineError::Io(error.kind()))?;
    if line.is_empty() {
        return Ok(None);
    }
    if line.len() > limit {
        return Err(LineError::TooLong);
    }
    if line.pop() != Some(b'\n') {
        return Err(LineError::CutOff);
    }
    if line.last() == Some(&b'\r') {
        line.pop();
    }
    Ok(Some(line))
}

fn main() {
    let mut input: &[u8] = b"GET /parcels/CL-4821 HTTP/1.1\r\n";
    println!("{:?}", read_line(&mut input, 8192).map(|line| line.map(|line| line.len())));
}
`,
expected: 'Ok(Some(29))',
hint: 'Call `read_until` on `input.by_ref().take(...)` with one more than the limit. Check the length before you look for the line feed.',
wrong: [['take(limit as u64 + 1)', 'take(limit as u64)'], ['line.len() > limit', 'line.len() >= limit'], ['return Err(LineError::TooLong);', 'return Err(LineError::CutOff);']],
snippets: [
{ compiles: true, stdout: '5 read, 6 left', code: String.raw`use std::io::{BufRead, Read};

fn main() -> std::io::Result<()> {
    let mut input: &[u8] = b"AAAAAAAAAA\n";
    let mut line = Vec::new();
    input.by_ref().take(5).read_until(b'\n', &mut line)?;
    println!("{} read, {} left", line.len(), input.len());
    Ok(())
}` }] },

{ id: 'header-limits', bin: 'http07_02_header_limits', title: 'Too many headers', type: 'code', kind: 'step', difficulty: 6,
body: String.raw`A limit on one line is not enough. A client can send short, valid header lines one after another and never send the empty line. Each passes your check, and together they fill the memory.

So the header section needs two more limits: how **many lines** it has, and how many **bytes** it takes in total. The count matters as well, because each line you keep costs memory of its own and time in every later search.

The total also gives you the limit for each read. Keep the number of bytes that are still allowed, ask ~take~ for one more than that, and subtract what arrived. No separate line limit is needed for the memory to stay bounded.

RFC 9110, in its section on field limits, says that a server which receives a field line, value or set of fields larger than it wishes to process must answer with a 4xx status. It also warns against ignoring the surplus: a header you skip may be one that another program on the way obeys, such as a length. RFC 6585 adds the status code made for this case, **431 Request Header Fields Too Large**.

> Remember: limit each thing that a stranger can repeat.`,
task: ['Mara saw the depot server swell while one client sent headers for minutes', 'Make `read_fields` accept at most `max_lines` field lines', 'Let the section, line endings and final empty line included, take at most `max_bytes`', 'Return 431 when either limit is passed, and 400 when the input ends early'],
starter: String.raw`use std::io::{BufRead, Read};

fn read_fields(input: &mut impl BufRead, max_lines: usize, max_bytes: usize) -> Result<Vec<Vec<u8>>, u16> {
    let mut fields = Vec::new();
    loop {
        let mut line = Vec::new();
        input.read_until(b'\n', &mut line).map_err(|_| 400u16)?;
        if line.pop() != Some(b'\n') {
            return Err(400);
        }
        if line.last() == Some(&b'\r') {
            line.pop();
        }
        if line.is_empty() {
            return Ok(fields);
        }
        fields.push(line);
    }
}

fn main() {
    let mut input: &[u8] = b"Host: depot.crateline.example\r\nContent-Length: 13\r\n\r\n";
    println!("{:?}", read_fields(&mut input, 50, 8192).map(|fields| fields.len()));
}
`,
tests: String.raw`use std::io::{self, BufReader};

// Repeats one header line for ever, but fails the test after 100,000 bytes.
struct Flood { line: &'static [u8], sent: usize }

impl Read for Flood {
    fn read(&mut self, buf: &mut [u8]) -> io::Result<usize> {
        assert!(self.sent < 100_000, "the server never stops reading");
        for byte in buf.iter_mut() {
            *byte = self.line[self.sent % self.line.len()];
            self.sent += 1;
        }
        Ok(buf.len())
    }
}

fn fields(text: &str, lines: usize, bytes: usize) -> Result<usize, u16> {
    read_fields(&mut text.as_bytes(), lines, bytes).map(|found| found.len())
}

#[test]
fn stops_endless_headers() {
    let mut input = BufReader::new(Flood { line: b"X-A: 1\r\n", sent: 0 });
    assert_eq!(read_fields(&mut input, 10, 4096), Err(431));
}

#[test]
fn stops_an_endless_line() {
    let mut input = BufReader::new(Flood { line: b"A", sent: 0 });
    assert_eq!(read_fields(&mut input, 10, 64), Err(431));
}

#[test]
fn counts_the_lines() {
    assert_eq!(fields("a: 1\r\nb: 2\r\n\r\n", 2, 100), Ok(2));
    assert_eq!(fields("a: 1\r\nb: 2\r\nc: 3\r\n\r\n", 2, 100), Err(431));
}

#[test]
fn counts_the_bytes_of_all_lines() {
    assert_eq!(fields("a: 1\r\nb: 2\r\n\r\n", 9, 14), Ok(2));
    assert_eq!(fields("a: 1\r\nb: 2\r\n\r\n", 9, 13), Err(431));
}

#[test]
fn refuses_a_section_that_ends_early() {
    assert_eq!(fields("a: 1\r\n", 9, 100), Err(400));
    assert_eq!(fields("a: 1", 9, 100), Err(400));
}`,
solution: String.raw`use std::io::{BufRead, Read};

fn read_fields(input: &mut impl BufRead, max_lines: usize, max_bytes: usize) -> Result<Vec<Vec<u8>>, u16> {
    let mut fields = Vec::new();
    let mut left = max_bytes;
    loop {
        let mut line = Vec::new();
        let mut limited = input.by_ref().take(left as u64 + 1);
        limited.read_until(b'\n', &mut line).map_err(|_| 400u16)?;
        if line.len() > left {
            return Err(431);
        }
        left -= line.len();
        if line.pop() != Some(b'\n') {
            return Err(400);
        }
        if line.last() == Some(&b'\r') {
            line.pop();
        }
        if line.is_empty() {
            return Ok(fields);
        }
        if fields.len() == max_lines {
            return Err(431);
        }
        fields.push(line);
    }
}

fn main() {
    let mut input: &[u8] = b"Host: depot.crateline.example\r\nContent-Length: 13\r\n\r\n";
    println!("{:?}", read_fields(&mut input, 50, 8192).map(|fields| fields.len()));
}
`,
expected: 'Ok(2)',
hint: 'Start with `left` at `max_bytes`. Read through `take` with one more than `left`, compare, then subtract before you shorten the line.',
wrong: [['left -= line.len();', 'left -= 0;'], ['fields.len() == max_lines', 'fields.len() > max_lines'], ['return Err(431);\n        }\n        left', 'return Err(400);\n        }\n        left']] },

{ id: 'equal-lengths', bin: 'http07_03_equal_lengths', title: 'Two lengths that disagree', type: 'code', kind: 'step', difficulty: 6,
body: String.raw`~Content-Length~ decides where a request ends, so a request that states it twice needs care. ~Headers::get~ returns the first match and says nothing about a second. A server built on it picks one number in silence, while another program that passes the request along may pick the other.

RFC 9112, in its section on message body length, treats an invalid ~Content-Length~ as an error that cannot be repaired. The server must answer 400 and then close the connection, because it no longer knows where the next request starts.

One case is allowed through. If every value is a valid number and all are **the same**, the request may be processed with that single value. They can sit on several lines or in one comma-separated list such as ~5, 5~, which some program made by joining two lines. RFC 9110 lets you reject that too.

So collect each element of each line. Check that it holds only digits before you parse, since Rust's parser also takes a plus sign:

~~~rust
fn main() {
    println!("{:?}", "+5".parse::<u64>());
}
~~~

~~~text
Ok(5)
~~~

> Remember: never choose between two answers to the same question.`,
task: ['Idris finds a request that the server and the billing proxy read differently', 'Make `content_length` look at every element of every `Content-Length` line', 'Return the number when all elements are digits and equal, and `None` when the header is absent', 'Return `Err(400)` for anything else, including a number too large for `u64`'],
starter: String.raw`struct Headers { lines: Vec<(String, String)> }

impl Headers {
    fn add(&mut self, name: &str, value: &str) {
        self.lines.push((name.to_string(), value.to_string()));
    }

    fn all<'a>(&'a self, name: &'a str) -> impl Iterator<Item = &'a str> {
        let same = move |line: &&(String, String)| line.0.eq_ignore_ascii_case(name);
        self.lines.iter().filter(same).map(|line| line.1.as_str())
    }
}

fn content_length(headers: &Headers) -> Result<Option<u64>, u16> {
    match headers.all("Content-Length").next() {
        Some(value) => value.parse().map(Some).map_err(|_| 400),
        None => Ok(None),
    }
}

fn main() {
    let mut headers = Headers { lines: Vec::new() };
    headers.add("Content-Length", "13");
    headers.add("content-length", "13");
    println!("{:?}", content_length(&headers));
}
`,
tests: String.raw`fn length(values: &[&str]) -> Result<Option<u64>, u16> {
    let mut headers = Headers { lines: Vec::new() };
    for value in values {
        headers.add("Content-Length", value);
    }
    content_length(&headers)
}

#[test]
fn reads_one_length_or_none() {
    assert_eq!(length(&["13"]), Ok(Some(13)));
    assert_eq!(length(&[]), Ok(None));
}

#[test]
fn accepts_repeats_that_agree() {
    assert_eq!(length(&["5", "5"]), Ok(Some(5)));
    assert_eq!(length(&["5, 5 ,\t5"]), Ok(Some(5)));
}

#[test]
fn refuses_lines_that_disagree() {
    assert_eq!(length(&["5", "6"]), Err(400));
    assert_eq!(length(&["6", "5"]), Err(400));
}

#[test]
fn refuses_a_list_that_disagrees() {
    assert_eq!(length(&["5, 6"]), Err(400));
}

#[test]
fn refuses_what_is_not_a_number() {
    for value in ["+5", "-1", "0x5", "5 5", "", "5,", "99999999999999999999"] {
        assert_eq!(length(&[value]), Err(400), "{value:?}");
    }
}`,
solution: String.raw`struct Headers { lines: Vec<(String, String)> }

impl Headers {
    fn add(&mut self, name: &str, value: &str) {
        self.lines.push((name.to_string(), value.to_string()));
    }

    fn all<'a>(&'a self, name: &'a str) -> impl Iterator<Item = &'a str> {
        let same = move |line: &&(String, String)| line.0.eq_ignore_ascii_case(name);
        self.lines.iter().filter(same).map(|line| line.1.as_str())
    }
}

fn content_length(headers: &Headers) -> Result<Option<u64>, u16> {
    let mut found = None;
    for value in headers.all("Content-Length") {
        for element in value.split(',') {
            let digits = element.trim_matches([' ', '\t']);
            if !digits.bytes().all(|byte| byte.is_ascii_digit()) {
                return Err(400);
            }
            let number: u64 = digits.parse().map_err(|_| 400u16)?;
            if found.is_some_and(|earlier| earlier != number) {
                return Err(400);
            }
            found = Some(number);
        }
    }
    Ok(found)
}

fn main() {
    let mut headers = Headers { lines: Vec::new() };
    headers.add("Content-Length", "13");
    headers.add("content-length", "13");
    println!("{:?}", content_length(&headers));
}
`,
expected: 'Ok(Some(13))',
hint: 'Two loops: one over `headers.all`, one over `split`. Remember the first number in an `Option` and compare each later one with it.',
wrong: [['earlier != number', 'earlier > number'], ['if !digits.bytes().all(|byte| byte.is_ascii_digit()) {', 'if false {'], ['for value in headers.all("Content-Length") {', 'for value in headers.all("Content-Length").take(1) {']],
snippets: [
{ compiles: true, stdout: 'Ok(5)', code: String.raw`fn main() {
    println!("{:?}", "+5".parse::<u64>());
}` }] },

{ id: 'smuggling', bin: 'http07_04_smuggling', title: 'When two servers count differently', type: 'quiz', kind: 'step', difficulty: 6,
body: String.raw`Requests often pass through another program before they reach yours, such as a proxy that sends the traffic of many clients down one connection to the server. Both have to agree on where each request ends.

Here is the same run of bytes, cut at two different places. The proxy believes the body has 13 bytes, and the server believes it has 7:

~~~rust
fn main() {
    let stream = "CL-4821@NORTHGET /parcels/CL-7";
    for (who, length) in [("proxy", 13), ("server", 7)] {
        let (body, rest) = stream.split_at(length);
        println!("{who:6} body {body:?}, then {rest:?}");
    }
}
~~~

~~~text
proxy  body "CL-4821@NORTH", then "GET /parcels/CL-7"
server body "CL-4821", then "@NORTHGET /parcels/CL-7"
~~~

For the server, the bytes ~@NORTH~ are the start of the **next** request. That request may belong to a different client, whose own request line now follows your leftovers. A stranger who can cause such a disagreement on purpose can change what another client asks for, or get past a check that the proxy makes.

This is **request smuggling**, and RFC 9112 has a section on it. The defence is strictness about framing: when a message can be read in two ways, refuse it.

> Remember: a length you had to guess poisons everything after it.`,
question: 'A request has two `Content-Length` lines with different values. Why is rejecting it better than picking the larger one?',
options: ['A larger body would use more memory than the server has', 'Another program on the way may have picked the other one', 'The smaller value is always the one the client meant', 'Rust cannot hold two values of the same header'],
answer: 1,
explain: 'No choice is safe unless everyone makes the same one, and your server cannot know what the others do. A 400 ends the disagreement before any bytes are misread.',
why: ['The body limit already handles large values, whichever one is chosen.', null, 'Nothing says which value was meant, and a sender that contradicts itself cannot be trusted on either.', 'The `Headers` type keeps every line, so both values are there to compare.'],
more: [{
question: 'After answering such a request with 400, why does the server close the connection?',
options: ['A 400 status always closes a connection by itself', 'Closing frees the memory that the headers took', 'It cannot tell where the next request begins', 'The client is not allowed to read the answer otherwise'],
answer: 2,
explain: 'The length is what marks the end of this request. Without it, any later byte could be body or a new request, so RFC 9112 says to close.',
why: ['A status code does not close anything. Your code has to do it.', 'The memory is freed when the values are dropped, whether the connection stays open or not.', null, 'The client can read an answer on an open connection too.'],
}],
snippets: [
{ compiles: true, stdout: String.raw`proxy  body "CL-4821@NORTH", then "GET /parcels/CL-7"
server body "CL-4821", then "@NORTHGET /parcels/CL-7"`, code: String.raw`fn main() {
    let stream = "CL-4821@NORTHGET /parcels/CL-7";
    for (who, length) in [("proxy", 13), ("server", 7)] {
        let (body, rest) = stream.split_at(length);
        println!("{who:6} body {body:?}, then {rest:?}");
    }
}` }] },

{ id: 'length-and-chunks', bin: 'http07_05_length_and_chunks', title: 'Never both', type: 'code', kind: 'step', difficulty: 7,
body: String.raw`~Transfer-Encoding~ is the other way to say where a body ends, and with ~chunked~ the body carries its own sizes. A request that has it **and** a ~Content-Length~ gives two endings. RFC 9112 lets the chunks override the length, notes that such a message ought to be handled as an error, and allows a server to reject it, which yours will do.

The value of ~Transfer-Encoding~ is a list of codings, over one line or several, with names in any letter case. Three rules matter here:

- If ~chunked~ is not the **last** coding, the length cannot be known. The server must answer 400 and close.
- A sender must not apply ~chunked~ twice. You answer 400.
- For a coding the server does not understand, it should answer 501.

Compare whole names. A search for the text ~chunked~ inside the value also accepts ~xchunked~, which another program on the way may read as something unknown.

One more rule belongs to the version. An HTTP/1.0 message with ~Transfer-Encoding~ must be treated as faulty framing, even with a length, and the connection closed afterwards. The function here sees only the headers, so its caller has to check that.

> Remember: exactly one rule may decide where a body ends.`,
task: ['Noor wants a single function that decides how a request body is framed', 'Without `Transfer-Encoding`, use `content_length` to return `None` or `Exact`', 'Refuse `Transfer-Encoding` together with `Content-Length`, or without `chunked` as its last coding, with 400', 'Answer 400 for `chunked` twice and 501 for any other coding before `chunked`'],
starter: String.raw`struct Headers { lines: Vec<(String, String)> }

impl Headers {
    fn add(&mut self, name: &str, value: &str) {
        self.lines.push((name.to_string(), value.to_string()));
    }

    fn all<'a>(&'a self, name: &'a str) -> impl Iterator<Item = &'a str> {
        let same = move |line: &&(String, String)| line.0.eq_ignore_ascii_case(name);
        self.lines.iter().filter(same).map(|line| line.1.as_str())
    }
}

#[derive(Debug, PartialEq)]
enum BodyLength { None, Exact(u64), Chunked }

fn content_length(headers: &Headers) -> Result<Option<u64>, u16> {
    let mut found = None;
    for element in headers.all("Content-Length").flat_map(|value| value.split(',')) {
        let digits = element.trim_matches([' ', '\t']);
        let number: u64 = digits.parse().map_err(|_| 400u16)?;
        if !digits.starts_with(|c: char| c.is_ascii_digit()) || found.is_some_and(|n| n != number) {
            return Err(400);
        }
        found = Some(number);
    }
    Ok(found)
}

fn body_length(headers: &Headers) -> Result<BodyLength, u16> {
    if headers.all("Transfer-Encoding").any(|value| value.contains("chunked")) {
        return Ok(BodyLength::Chunked);
    }
    Ok(content_length(headers)?.map_or(BodyLength::None, BodyLength::Exact))
}

fn main() {
    let mut headers = Headers { lines: Vec::new() };
    headers.add("Transfer-Encoding", "chunked");
    println!("{:?}", body_length(&headers));
}
`,
tests: String.raw`fn decide(lines: &[(&str, &str)]) -> Result<BodyLength, u16> {
    let mut headers = Headers { lines: Vec::new() };
    for (name, value) in lines {
        headers.add(name, value);
    }
    body_length(&headers)
}

const TE: &str = "Transfer-Encoding";

#[test]
fn uses_the_length_when_there_are_no_chunks() {
    assert_eq!(decide(&[]), Ok(BodyLength::None));
    assert_eq!(decide(&[("Content-Length", "13")]), Ok(BodyLength::Exact(13)));
    assert_eq!(decide(&[("Content-Length", "13"), ("Content-Length", "7")]), Err(400));
}

#[test]
fn accepts_chunked_in_any_case() {
    assert_eq!(decide(&[(TE, "Chunked")]), Ok(BodyLength::Chunked));
}

#[test]
fn refuses_chunks_with_a_length() {
    assert_eq!(decide(&[("Content-Length", "13"), (TE, "chunked")]), Err(400));
}

#[test]
fn chunked_must_be_the_last_coding() {
    assert_eq!(decide(&[(TE, "xchunked")]), Err(400));
    assert_eq!(decide(&[(TE, "chunked, gzip")]), Err(400));
    assert_eq!(decide(&[(TE, "chunked"), (TE, "identity")]), Err(400));
    assert_eq!(decide(&[(TE, "")]), Err(400));
}

#[test]
fn refuses_chunked_twice() {
    assert_eq!(decide(&[(TE, "chunked, chunked")]), Err(400));
    assert_eq!(decide(&[(TE, "chunked"), (TE, "chunked")]), Err(400));
}

#[test]
fn does_not_know_other_codings() {
    assert_eq!(decide(&[(TE, "gzip, chunked")]), Err(501));
}`,
solution: String.raw`struct Headers { lines: Vec<(String, String)> }

impl Headers {
    fn add(&mut self, name: &str, value: &str) {
        self.lines.push((name.to_string(), value.to_string()));
    }

    fn all<'a>(&'a self, name: &'a str) -> impl Iterator<Item = &'a str> {
        let same = move |line: &&(String, String)| line.0.eq_ignore_ascii_case(name);
        self.lines.iter().filter(same).map(|line| line.1.as_str())
    }
}

#[derive(Debug, PartialEq)]
enum BodyLength { None, Exact(u64), Chunked }

fn content_length(headers: &Headers) -> Result<Option<u64>, u16> {
    let mut found = None;
    for element in headers.all("Content-Length").flat_map(|value| value.split(',')) {
        let digits = element.trim_matches([' ', '\t']);
        let number: u64 = digits.parse().map_err(|_| 400u16)?;
        if !digits.starts_with(|c: char| c.is_ascii_digit()) || found.is_some_and(|n| n != number) {
            return Err(400);
        }
        found = Some(number);
    }
    Ok(found)
}

fn body_length(headers: &Headers) -> Result<BodyLength, u16> {
    if headers.all("Transfer-Encoding").next().is_none() {
        return Ok(content_length(headers)?.map_or(BodyLength::None, BodyLength::Exact));
    }
    if headers.all("Content-Length").next().is_some() {
        return Err(400);
    }
    let codings: Vec<&str> = headers
        .all("Transfer-Encoding")
        .flat_map(|value| value.split(','))
        .map(|coding| coding.trim_matches([' ', '\t']))
        .filter(|coding| !coding.is_empty())
        .collect();
    let chunked = |coding: &&str| coding.eq_ignore_ascii_case("chunked");
    match codings.split_last() {
        Some((last, before)) if chunked(last) => {
            if before.is_empty() {
                Ok(BodyLength::Chunked)
            } else if before.iter().any(chunked) {
                Err(400)
            } else {
                Err(501)
            }
        }
        _ => Err(400),
    }
}

fn main() {
    let mut headers = Headers { lines: Vec::new() };
    headers.add("Transfer-Encoding", "chunked");
    println!("{:?}", body_length(&headers));
}
`,
expected: 'Ok(Chunked)',
hint: 'Gather the codings from all lines into one `Vec`, then use `split_last` to look at the final one and the rest apart.',
wrong: [['if headers.all("Content-Length").next().is_some() {', 'if false {'], ['coding.eq_ignore_ascii_case("chunked")', 'coding.to_ascii_lowercase().ends_with("chunked")'], ['.flat_map(|value| value.split(\',\'))\n        .map', '.take(1)\n        .flat_map(|value| value.split(\',\'))\n        .map']] },

{ id: 'folded-lines', bin: 'http07_06_folded_lines', title: 'A header that goes on', type: 'code', kind: 'step', difficulty: 6,
body: String.raw`Old HTTP let a long header value run on to the next line, if that line began with a space or a tab. This is called **obs-fold**, for obsolete line folding:

~~~text
X-Note: leave at the back door\r\n
 next to the red bin\r\n
~~~

RFC 9112 has deprecated it. A server that gets it in a request must either answer 400 or replace each fold with spaces before it reads the value. Rejecting is simpler and leaves nothing to interpret. The danger lies in a line such as one that holds a space followed by ~Content-Length: 0~: one program joins it to the header above, another sees a new header.

A related case is whitespace before the **first** field line, where there is nothing to continue. The same RFC says to reject such a message, or to drop those lines unread.

Space before the colon is refused for a similar reason: a server must answer 400 to ~Content-Length : 5~. A name in our server is therefore one or more visible ASCII bytes, and nothing else.

Watch out for ~trim~. It is friendly to people and wrong here, because it hides exactly the bytes you need to see.`,
task: ['Pim finds that an indented header is obeyed as if it were a normal one', 'Return `EarlySpace` if the first line starts with a space or tab', 'Return `Folded` if a later line does', 'Return `BadName` if there is no colon, or the name is not all visible ASCII'],
starter: String.raw`#[derive(Debug, PartialEq)]
enum FieldError { EarlySpace, Folded, BadName }

fn parse_fields(lines: &[&str]) -> Result<Vec<(String, String)>, FieldError> {
    let mut fields = Vec::new();
    for line in lines {
        let Some((name, value)) = line.split_once(':') else { continue };
        fields.push((name.trim().to_string(), value.trim().to_string()));
    }
    Ok(fields)
}

fn main() {
    let lines = ["Host: depot.crateline.example", " Content-Length: 0"];
    println!("{:?}", parse_fields(&lines));
}
`,
tests: String.raw`#[test]
fn reads_ordinary_fields() {
    let found = parse_fields(&["Host: depot", "Content-Length:\t13 "]).unwrap();
    assert_eq!(found[0], ("Host".to_string(), "depot".to_string()));
    assert_eq!(found[1], ("Content-Length".to_string(), "13".to_string()));
}

#[test]
fn refuses_space_before_the_first_field() {
    assert_eq!(parse_fields(&[" Host: depot"]), Err(FieldError::EarlySpace));
    assert_eq!(parse_fields(&["\tHost: depot"]), Err(FieldError::EarlySpace));
}

#[test]
fn refuses_a_folded_line() {
    for next in [" next to the red bin", "\tmore", " Content-Length: 0", "   "] {
        assert_eq!(parse_fields(&["X-Note: a", next]), Err(FieldError::Folded), "{next:?}");
    }
}

#[test]
fn refuses_space_around_the_name() {
    for line in ["Content-Length : 5", "Content-Length\t: 5", "Content Length: 5"] {
        assert_eq!(parse_fields(&[line]), Err(FieldError::BadName), "{line:?}");
    }
}

#[test]
fn refuses_a_line_without_a_name_or_colon() {
    assert_eq!(parse_fields(&["no colon here"]), Err(FieldError::BadName));
    assert_eq!(parse_fields(&[": value"]), Err(FieldError::BadName));
}`,
solution: String.raw`#[derive(Debug, PartialEq)]
enum FieldError { EarlySpace, Folded, BadName }

fn parse_fields(lines: &[&str]) -> Result<Vec<(String, String)>, FieldError> {
    let mut fields = Vec::new();
    for line in lines {
        if line.starts_with([' ', '\t']) {
            return Err(if fields.is_empty() { FieldError::EarlySpace } else { FieldError::Folded });
        }
        let (name, value) = line.split_once(':').ok_or(FieldError::BadName)?;
        if name.is_empty() || !name.bytes().all(|byte| byte.is_ascii_graphic()) {
            return Err(FieldError::BadName);
        }
        fields.push((name.to_string(), value.trim_matches([' ', '\t']).to_string()));
    }
    Ok(fields)
}

fn main() {
    let lines = ["Host: depot.crateline.example", " Content-Length: 0"];
    println!("{:?}", parse_fields(&lines));
}
`,
expected: 'Err(Folded)',
hint: 'Look at the start of the line before you split it. Whether `fields` is still empty tells the two cases apart.',
wrong: [["line.starts_with([' ', '\\t'])", "line.starts_with(' ')"], ['!name.bytes().all(|byte| byte.is_ascii_graphic())', "name.contains('\\t')"], ['.ok_or(FieldError::BadName)?', '.unwrap_or(("x", ""))']] },

{ id: 'control-bytes', bin: 'http07_07_control_bytes', title: 'Bytes that do not belong', type: 'code', kind: 'step', difficulty: 6,
body: String.raw`A header value is meant to be text on one line. RFC 9110, in its section on field values, calls CR, LF and NUL **invalid and dangerous**, because programs disagree about them. One may end the line at a lone CR, and another may stop the string at a zero byte. A recipient must reject the message or replace each of them with a space.

The other control bytes, those below 32 and the byte 127, are invalid too, although a recipient may keep them where they can do no harm. Our server has no need for them and refuses all.

What stays allowed is visible ASCII, the space, the tab, and every byte from 128 up. Those high bytes are old territory: treat them as opaque data. The value need not be UTF-8, so check bytes rather than a ~str~.

When you report a bad value, don't print it raw. ~escape_ascii~ on a byte slice writes each unprintable byte as an escape you can read:

~~~rust
fn main() {
    let value = b"ok\r\n\0\x1b\xf6";
    println!("{}", value.escape_ascii());
}
~~~

~~~text
ok\r\n\x00\x1b\xf6
~~~

> Remember: decide which bytes are allowed, and refuse the rest.`,
task: ['Mara gets header values that garble the depot screen', 'Make `check_value` accept tab, space, visible ASCII and all bytes from `0x80` up', 'Return the value itself when it is clean', 'Otherwise return `Err` with the whole value escaped by `escape_ascii`'],
starter: String.raw`fn check_value(value: &[u8]) -> Result<&[u8], String> {
    if value.is_ascii() && !value.contains(&b'\n') {
        Ok(value)
    } else {
        Err(String::from_utf8_lossy(value).into_owned())
    }
}

fn main() {
    println!("{:?}", check_value(b"depot\r\n\0"));
}
`,
tests: String.raw`#[test]
fn accepts_text_tabs_and_high_bytes() {
    for value in [&b"text/plain; q=1"[..], b"a\tb", b"K\xc3\xb6ln", b"\x80\xff", b"~", b""] {
        assert_eq!(check_value(value), Ok(value));
    }
}

#[test]
fn refuses_cr_lf_and_nul() {
    for value in [&b"a\rb"[..], b"a\nb", b"a\0b"] {
        assert!(check_value(value).is_err(), "{value:?}");
    }
}

#[test]
fn refuses_every_other_control_byte() {
    for byte in (0..32u8).chain([127]).filter(|&byte| byte != b'\t') {
        assert!(check_value(&[b'a', byte]).is_err(), "{byte}");
    }
}

#[test]
fn reports_the_value_escaped() {
    assert_eq!(check_value(b"a\r\n\x1b\xf6"), Err(r"a\r\n\x1b\xf6".to_string()));
}`,
solution: String.raw`fn check_value(value: &[u8]) -> Result<&[u8], String> {
    let allowed = |&byte: &u8| byte == b'\t' || (byte >= b' ' && byte != 127);
    if value.iter().all(allowed) {
        Ok(value)
    } else {
        Err(value.escape_ascii().to_string())
    }
}

fn main() {
    println!("{:?}", check_value(b"depot\r\n\0"));
}
`,
expected: String.raw`Err("depot\\r\\n\\x00")`,
hint: 'One test per byte with `all`: it is a tab, or it is at least a space and not 127.',
wrong: [["byte == b'\\t' || (byte >= b' ' && byte != 127)", "byte >= b' ' && byte != 127"], ["byte >= b' ' && byte != 127", "byte >= b' '"], ["byte >= b' ' && byte != 127", "byte >= b' ' && byte < 127"]],
snippets: [
{ compiles: true, stdout: String.raw`ok\r\n\x00\x1b\xf6`, code: String.raw`fn main() {
    let value = b"ok\r\n\0\x1b\xf6";
    println!("{}", value.escape_ascii());
}` }] },

{ id: 'path-traversal', bin: 'http07_08_path_traversal', title: 'Out of the public folder', type: 'code', kind: 'step', difficulty: 7,
body: String.raw`Couriers download labels from a public folder. The server joins the folder and the requested path, and a path with ~..~ in it climbs out, to any file the server may read.

~Path::join~ has a second surprise. An absolute argument **replaces** the base:

~~~rust
use std::path::Path;

fn main() {
    let public = Path::new("public");
    println!("{}", public.join("/secrets.txt").display());
    for part in Path::new("labels/../x").components() {
        println!("{part:?}");
    }
}
~~~

~~~text
/secrets.txt
Normal("labels")
ParentDir
Normal("x")
~~~

Searching the text for ~../~ is fragile. Ask ~components~ instead, and accept only ~Normal~ parts. A root, a ~..~ or a leading ~.~ is then refused without a list of bad strings.

The order matters. A client may write ~%2e%2e%2f~ for ~../~, so decode **first** and check the result. Decode exactly **once**: a second pass turns harmless text such as ~%252e~ into a dot after your check has been satisfied.

This checks the text of a path only. A symbolic link inside the folder can still point outside it.

> Remember: check the value that you are going to use.`,
task: ['Pim reports that the label download hands out other files', 'Decode `path` once, then remove its leading slash, returning `None` if it has none', 'Accept only a non-empty path whose components are all `Normal`', 'Return that path joined to `root`'],
starter: String.raw`use std::path::{Component, Path, PathBuf};

fn decode(text: &str) -> Option<String> {
    let mut bytes = text.bytes();
    let mut out = Vec::new();
    while let Some(byte) = bytes.next() {
        if byte == b'%' {
            let high = (bytes.next()? as char).to_digit(16)?;
            let low = (bytes.next()? as char).to_digit(16)?;
            out.push((high * 16 + low) as u8);
        } else {
            out.push(byte);
        }
    }
    String::from_utf8(out).ok()
}

fn public_file(root: &Path, path: &str) -> Option<PathBuf> {
    Some(root.join(decode(path)?))
}

fn main() {
    println!("{:?}", public_file(Path::new("public"), "/labels/%2e%2e/%2e%2e/secrets.txt"));
    let parts: Vec<Component> = Path::new("labels/CL-4821.txt").components().collect();
    println!("{}", parts.len());
}
`,
tests: String.raw`fn file(path: &str) -> Option<PathBuf> {
    public_file(Path::new("public"), path)
}

#[test]
fn finds_a_label() {
    assert_eq!(file("/labels/CL-4821.txt"), Some(PathBuf::from("public/labels/CL-4821.txt")));
    assert_eq!(file("/labels/CL%2D4821.txt"), Some(PathBuf::from("public/labels/CL-4821.txt")));
}

#[test]
fn refuses_to_climb_out() {
    assert_eq!(file("/labels/../../secrets.txt"), None);
    assert_eq!(file("/.."), None);
}

#[test]
fn refuses_encoded_dots_and_slashes() {
    assert_eq!(file("/labels/%2e%2e/%2e%2e/secrets.txt"), None);
    assert_eq!(file("/%2e%2e%2fsecrets.txt"), None);
}

#[test]
fn refuses_an_absolute_path() {
    assert_eq!(file("//etc/passwd"), None);
    assert_eq!(file("/%2fetc/passwd"), None);
    assert_eq!(file("etc/passwd"), None);
}

#[test]
fn decodes_only_once() {
    assert_eq!(file("/%252e%252e/x"), Some(PathBuf::from("public/%2e%2e/x")));
}

#[test]
fn refuses_no_file_and_bad_escapes() {
    assert_eq!(file("/"), None);
    assert_eq!(file("/%zz"), None);
}`,
solution: String.raw`use std::path::{Component, Path, PathBuf};

fn decode(text: &str) -> Option<String> {
    let mut bytes = text.bytes();
    let mut out = Vec::new();
    while let Some(byte) = bytes.next() {
        if byte == b'%' {
            let high = (bytes.next()? as char).to_digit(16)?;
            let low = (bytes.next()? as char).to_digit(16)?;
            out.push((high * 16 + low) as u8);
        } else {
            out.push(byte);
        }
    }
    String::from_utf8(out).ok()
}

fn public_file(root: &Path, path: &str) -> Option<PathBuf> {
    let decoded = decode(path)?;
    let relative = Path::new(decoded.strip_prefix('/')?);
    let normal = relative.components().all(|part| matches!(part, Component::Normal(_)));
    (normal && !relative.as_os_str().is_empty()).then(|| root.join(relative))
}

fn main() {
    println!("{:?}", public_file(Path::new("public"), "/labels/%2e%2e/%2e%2e/secrets.txt"));
    let parts: Vec<Component> = Path::new("labels/CL-4821.txt").components().collect();
    println!("{}", parts.len());
}
`,
expected: 'None\n2',
hint: 'Decode, `strip_prefix` the slash, make a `Path` and test `components()` with `all` and `matches!`.',
wrong: [['matches!(part, Component::Normal(_))', '!matches!(part, Component::ParentDir)'], ['let decoded = decode(path)?;', 'let decoded = decode(&decode(path)?)?;'], ['(normal && !relative.as_os_str().is_empty())', 'normal']],
snippets: [
{ compiles: true, stdout: '/secrets.txt\nNormal("labels")\nParentDir\nNormal("x")', code: String.raw`use std::path::Path;

fn main() {
    let public = Path::new("public");
    println!("{}", public.join("/secrets.txt").display());
    for part in Path::new("labels/../x").components() {
        println!("{part:?}");
    }
}` }] },

{ id: 'log-injection', bin: 'http07_09_log_injection', title: 'A log line written by a stranger', type: 'code', kind: 'step', difficulty: 6,
body: String.raw`A log is read line by line, by people and by tools. Text from a request can contain a line break, often hidden behind ~%0A~ in a path. Written as it is, it starts a new line that looks exactly like one your server wrote:

~~~rust
fn main() {
    let path = "/x\nscan CL-4821 accepted";
    println!("GET {path}");
    println!("GET {}", path.escape_debug());
}
~~~

~~~text
GET /x
scan CL-4821 accepted
GET /x\nscan CL-4821 accepted
~~~

~escape_debug~ turns control characters into visible escapes and keeps letters such as ~ö~. It also escapes quotes, so a value inside quotes cannot close them early. This matters for terminal control too: the escape byte, 27, starts commands that can recolour or erase what you see.

Two more habits belong in a log function. **Cut** long values, or one request can fill the disk. Cut the text before you escape it, so that no escape is split in half.

And leave secrets out. ~Authorization~ and ~Cookie~ carry what a client uses to prove who it is. Anyone who can read the log could copy it and act as that client.`,
task: ['Pim cannot trust the access log: some lines in it were never written by the server', 'Make `clean` keep at most the first 40 characters, escaped with `escape_debug`', 'Put the path and each header value through `clean`', 'Write `[hidden]` for `Authorization` and `Cookie`, in any letter case'],
starter: String.raw`fn clean(text: &str) -> String {
    text.to_string()
}

fn log_line(path: &str, headers: &[(&str, &str)]) -> String {
    let mut line = format!("path=\"{}\"", clean(path));
    for (name, value) in headers {
        line += &format!(" {name}=\"{}\"", clean(value));
    }
    line
}

fn main() {
    let headers = [("Host", "depot.crateline.example"), ("Cookie", "session=8f2a")];
    println!("{}", log_line("/x\nscan accepted", &headers));
}
`,
tests: String.raw`#[test]
fn keeps_plain_text_as_it_is() {
    let line = log_line("/parcels/CL-4821", &[("User-Agent", "Scanner Köln")]);
    assert_eq!(line, r#"path="/parcels/CL-4821" User-Agent="Scanner Köln""#);
}

#[test]
fn shows_line_breaks_and_terminal_bytes() {
    assert_eq!(clean("a\r\nb\x1b[2J"), r"a\r\nb\u{1b}[2J");
}

#[test]
fn keeps_a_quote_inside_its_quotes() {
    let line = log_line("/", &[("X-A", r#"x" user="admin"#)]);
    assert_eq!(line, r#"path="/" X-A="x\" user=\"admin""#);
}

#[test]
fn cuts_long_values_before_escaping() {
    assert_eq!(clean(&"a".repeat(500)), "a".repeat(40));
    assert_eq!(clean(&"\n".repeat(500)), r"\n".repeat(40));
    assert_eq!(clean(&"ö".repeat(50)), "ö".repeat(40));
}

#[test]
fn hides_secrets() {
    let line = log_line("/", &[("authorization", "Bearer k3y"), ("COOKIE", "s=1")]);
    assert_eq!(line, r#"path="/" authorization="[hidden]" COOKIE="[hidden]""#);
}`,
solution: String.raw`fn clean(text: &str) -> String {
    let short: String = text.chars().take(40).collect();
    short.escape_debug().to_string()
}

fn log_line(path: &str, headers: &[(&str, &str)]) -> String {
    let mut line = format!("path=\"{}\"", clean(path));
    for (name, value) in headers {
        let secret = ["Authorization", "Cookie"].iter().any(|s| name.eq_ignore_ascii_case(s));
        let shown = if secret { "[hidden]".to_string() } else { clean(value) };
        line += &format!(" {name}=\"{shown}\"");
    }
    line
}

fn main() {
    let headers = [("Host", "depot.crateline.example"), ("Cookie", "session=8f2a")];
    println!("{}", log_line("/x\nscan accepted", &headers));
}
`,
expected: String.raw`path="/x\nscan accepted" Host="depot.crateline.example" Cookie="[hidden]"`,
hint: 'Collect `text.chars().take(40)` into a `String` first, then escape that. Decide what to show for a header by its name.',
wrong: [['let short: String = text.chars().take(40).collect();\n    short.escape_debug().to_string()', 'text.escape_debug().take(40).collect()'], ['name.eq_ignore_ascii_case(s)', 'name == s'], ['["Authorization", "Cookie"]', '["Authorization"]']],
snippets: [
{ compiles: true, stdout: String.raw`GET /x
scan CL-4821 accepted
GET /x\nscan CL-4821 accepted`, code: String.raw`fn main() {
    let path = "/x\nscan CL-4821 accepted";
    println!("GET {path}");
    println!("GET {}", path.escape_debug());
}` }] },

{ id: 'host-list', bin: 'http07_10_host_list', title: 'Which hosts are ours', type: 'code', kind: 'step', difficulty: 6,
body: String.raw`Pim's tracking emails contain a link, and it is tempting to build it from the ~Host~ header of the request that asked for the email. The client writes that header. A stranger can request a mail for someone else with their own address in ~Host~, and your company then sends the customer a link to the stranger's site.

So compare the name with a list you wrote yourself, and build links from the **list entry**, never from the request. The name is compared without regard to letter case, and may be followed by a colon and a port.

Compare the whole name. A test such as ~starts_with~ also accepts a longer name that someone else owns:

~~~rust
fn main() {
    let host = "depot.crateline.example.evil.example";
    println!("{}", host.starts_with("depot.crateline.example"));
}
~~~

~~~text
true
~~~

RFC 9112 requires a 400 for a ~Host~ value that is invalid. For a valid name that this server does not serve, RFC 9110 has **421 Misdirected Request**: it says that the request reached a server that will not answer for that address.

Our names are plain domain names, so this function may treat a colon followed by anything but digits as invalid.`,
task: ['Pim needs `our_host` to say which of our names a request is for', 'Split off a port of digits after the last colon, and answer 400 if anything else follows it', 'Return the matching entry of `names`, ignoring ASCII case', 'Answer 421 for every other name'],
starter: String.raw`fn our_host<'a>(host: &str, names: &[&'a str]) -> Result<&'a str, u16> {
    for &known in names {
        if host.starts_with(known) {
            return Ok(known);
        }
    }
    Err(421)
}

fn main() {
    let names = ["depot.crateline.example", "track.crateline.example"];
    match our_host("Track.Crateline.Example:8080", &names) {
        Ok(name) => println!("https://{name}/parcels/CL-4821"),
        Err(status) => println!("{status}"),
    }
}
`,
tests: String.raw`const NAMES: [&str; 2] = ["depot.crateline.example", "track.crateline.example"];

#[test]
fn accepts_our_names() {
    assert_eq!(our_host("depot.crateline.example", &NAMES), Ok(NAMES[0]));
    assert_eq!(our_host("track.crateline.example", &NAMES), Ok(NAMES[1]));
}

#[test]
fn ignores_case_and_port() {
    assert_eq!(our_host("Depot.CRATELINE.example", &NAMES), Ok(NAMES[0]));
    assert_eq!(our_host("depot.crateline.example:8080", &NAMES), Ok(NAMES[0]));
}

#[test]
fn refuses_other_names() {
    for host in ["evil.example", "depot.crateline.example.evil.example", "crateline.example", ""] {
        assert_eq!(our_host(host, &NAMES), Err(421), "{host:?}");
    }
}

#[test]
fn refuses_what_is_not_a_port() {
    for host in ["depot.crateline.example:80@evil.example", "depot.crateline.example:x"] {
        assert_eq!(our_host(host, &NAMES), Err(400), "{host:?}");
    }
}`,
solution: String.raw`fn our_host<'a>(host: &str, names: &[&'a str]) -> Result<&'a str, u16> {
    let name = match host.rsplit_once(':') {
        Some((name, port)) if port.bytes().all(|byte| byte.is_ascii_digit()) => name,
        Some(_) => return Err(400),
        None => host,
    };
    names.iter().copied().find(|known| known.eq_ignore_ascii_case(name)).ok_or(421)
}

fn main() {
    let names = ["depot.crateline.example", "track.crateline.example"];
    match our_host("Track.Crateline.Example:8080", &names) {
        Ok(name) => println!("https://{name}/parcels/CL-4821"),
        Err(status) => println!("{status}"),
    }
}
`,
expected: 'https://track.crateline.example/parcels/CL-4821',
hint: '`rsplit_once` splits at the last colon. Then `find` the entry with `eq_ignore_ascii_case` and turn a missing one into 421 with `ok_or`.',
wrong: [['known.eq_ignore_ascii_case(name)', 'name.starts_with(known)'], ['known.eq_ignore_ascii_case(name)', '*known == name'], ['if port.bytes().all(|byte| byte.is_ascii_digit())', 'if !port.is_empty()']],
snippets: [
{ compiles: true, stdout: 'true', code: String.raw`fn main() {
    let host = "depot.crateline.example.evil.example";
    println!("{}", host.starts_with("depot.crateline.example"));
}` }] },

{ id: 'never-panic', bin: 'http07_11_never_panic', title: 'Input that must not panic', type: 'code', kind: 'step', difficulty: 6,
body: String.raw`A panic is Rust's way of saying that the program has a bug. In a parser, a stranger chooses the input, so a stranger chooses when your bug runs. The panic ends the thread it happens in. Where that thread also accepts connections, the server is gone, and a lost worker means a client who gets no answer.

Slicing is the usual cause. An index past the end panics, and so does one in the middle of a character:

~~~rust
fn main() {
    let value = "byte";
    println!("{}", &value[6..]);
}
~~~

~~~text
thread 'main' panicked at src/main.rs:3:26:
start byte index 6 is out of bounds for string of length 4
~~~

Arithmetic is another. ~9 - 10~ on a ~u64~ panics in a debug build and wraps around to a huge number in a release build, which is worse.

Each has a form that returns an ~Option~: ~get~, ~split_once~, ~strip_prefix~, ~checked_sub~ and ~checked_add~. They put the failure into the type, where ~?~ can handle it.

The task reads a ~Range~ header, with which a client asks for part of a file, such as ~bytes=0-99~. RFC 9110 says that unit names like ~bytes~ are case-insensitive.`,
task: ['A crawler made a worker panic twice through the `Range` header', 'Make `range_length` return the number of bytes asked for, first and last included', 'Return `None` for another unit, a missing part, or an end before the start', 'Never panic, whatever the value'],
starter: String.raw`fn number(text: &str) -> Option<u64> {
    text.bytes().all(|byte| byte.is_ascii_digit()).then(|| text.parse().ok())?
}

fn range_length(value: &str) -> Option<u64> {
    let spec = &value[6..];
    let (first, last) = spec.split_once('-')?;
    let first = number(first)?;
    let last = number(last)?;
    Some(last - first + 1)
}

fn main() {
    println!("{:?}", range_length("bytes=0-99"));
}
`,
tests: String.raw`#[test]
fn counts_the_bytes() {
    assert_eq!(range_length("bytes=0-99"), Some(100));
    assert_eq!(range_length("Bytes=5-5"), Some(1));
}

#[test]
fn survives_short_and_foreign_values() {
    for value in ["", "byte", "bytes", "ööööö", "pages=0-5", "bytes=7", "bytes=-"] {
        assert_eq!(range_length(value), None, "{value:?}");
    }
}

#[test]
fn refuses_an_end_before_the_start() {
    assert_eq!(range_length("bytes=10-9"), None);
    assert_eq!(range_length("bytes=10-2"), None);
}

#[test]
fn survives_the_largest_numbers() {
    assert_eq!(range_length("bytes=0-18446744073709551615"), None);
    assert_eq!(range_length("bytes=1-18446744073709551615"), Some(u64::MAX));
}`,
solution: String.raw`fn number(text: &str) -> Option<u64> {
    text.bytes().all(|byte| byte.is_ascii_digit()).then(|| text.parse().ok())?
}

fn range_length(value: &str) -> Option<u64> {
    let (unit, spec) = value.split_once('=')?;
    if !unit.eq_ignore_ascii_case("bytes") {
        return None;
    }
    let (first, last) = spec.split_once('-')?;
    let first = number(first)?;
    let last = number(last)?;
    last.checked_sub(first)?.checked_add(1)
}

fn main() {
    println!("{:?}", range_length("bytes=0-99"));
}
`,
expected: 'Some(100)',
hint: 'There are two places that can panic: the slice on the first line and the sum on the last. `split_once` and the checked methods replace both.',
wrong: [['last.checked_sub(first)?.checked_add(1)', 'Some(last.checked_sub(first)? + 1)'], ['last.checked_sub(first)?', 'last.saturating_sub(first)'], ['let (unit, spec) = value.split_once(\'=\')?;', 'let (unit, spec) = (&value[..5], &value[6..]);']],
snippets: [
{ compiles: true, panics: 'start byte index 6 is out of bounds for string of length 4', code: String.raw`fn main() {
    let value = "byte";
    println!("{}", &value[6..]);
}` },
{ compiles: true, panics: 'attempt to subtract with overflow', code: String.raw`fn main() {
    let (nine, ten) = (std::hint::black_box(9u64), 10);
    println!("{}", nine - ten);
}` },
{ compiles: true, release: true, stdout: '18446744073709551615', code: String.raw`fn main() {
    let (nine, ten) = (std::hint::black_box(9u64), 10);
    println!("{}", nine - ten);
}` }] },

{ id: 'random-input', bin: 'http07_12_random_input', title: 'Let the computer try', type: 'code', kind: 'step', difficulty: 7,
body: String.raw`Your tests hold the inputs that you thought of. Bugs live in the others. So let the computer make thousands of them: take a valid request, damage it at random, and feed it to the parser.

You can't write down the right answer for a random input, but you can state a **property**, something that must hold for all of them. Two serve a parser well. It never panics. And what it accepts, once printed again, parses to the same value.

~std::panic::catch_unwind~ runs a closure and returns ~Err~ if it panics, so a search can report the input instead of dying with it. The panic message is still printed.

The randomness comes from **xorshift**, a few shifts and exclusive-ors on one number. It is useless for secrets and fine here, because the same seed gives the same inputs, and a failure can be repeated.

Damage works best in small doses. A request made of pure noise is refused at the first byte and never reaches the interesting code. Change, repeat or remove a few bytes of a good one.

For long runs on a whole project, look at ~cargo-fuzz~, a Cargo tool for fuzz testing.`,
task: ['Noor wants the parser tried with inputs nobody wrote by hand', 'In `mutate`, apply one to three edits at random places: overwrite a byte, double a byte, or remove one', 'In `holds`, return `false` if `parse` panics', 'Also return `false` if an accepted value, printed and parsed again, differs'],
starter: String.raw`struct Rng(u64);

impl Rng {
    fn next(&mut self) -> u64 {
        self.0 ^= self.0 << 13;
        self.0 ^= self.0 >> 7;
        self.0 ^= self.0 << 17;
        self.0
    }

    // A number from 0 up to, but not including, n.
    fn below(&mut self, n: usize) -> usize {
        (self.next() % n as u64) as usize
    }
}

type Parse = fn(&[u8]) -> Option<String>; // the path of an accepted request line

fn mutate(rng: &mut Rng, input: &[u8]) -> Vec<u8> {
    input.to_vec()
}

fn holds(parse: Parse, input: &[u8]) -> bool {
    true
}

fn search(parse: Parse, seed: u64) -> Option<Vec<u8>> {
    let mut rng = Rng(seed);
    (0..5000).map(|_| mutate(&mut rng, b"GET /scans? HTTP/1.1")).find(|input| !holds(parse, input))
}

fn parse(line: &[u8]) -> Option<String> {
    let path = line.strip_prefix(b"GET ")?.strip_suffix(b" HTTP/1.1")?;
    let path = std::str::from_utf8(path).ok()?;
    Some(path.strip_suffix('?').unwrap_or(path).to_string())
}

fn main() {
    println!("{}", search(parse, 4821).is_some());
}
`,
tests: String.raw`fn strict(line: &[u8]) -> Option<String> {
    let path = line.strip_prefix(b"GET ")?.strip_suffix(b" HTTP/1.1")?;
    let plain = path.starts_with(b"/") && path.iter().all(|&byte| byte.is_ascii_alphabetic() || byte == b'/');
    plain.then(|| String::from_utf8_lossy(path).into_owned())
}

fn short_panics(line: &[u8]) -> Option<String> {
    let end = line.len() - 20;
    Some(String::from_utf8_lossy(&line[..end]).into_owned()).filter(|_| false)
}

#[test]
fn mutations_change_the_length_both_ways() {
    let mut rng = Rng(7);
    let all: Vec<Vec<u8>> = (0..300).map(|_| mutate(&mut rng, b"GET /scans")).collect();
    assert!(all.iter().any(|input| input.len() > 10));
    assert!(all.iter().any(|input| input.len() < 10));
    assert!(all.iter().any(|input| input.len() == 10 && input != b"GET /scans"));
    assert!(all.iter().all(|input| (7..=13).contains(&input.len())));
}

#[test]
fn mutating_nothing_does_not_panic() {
    assert_eq!(mutate(&mut Rng(1), b""), b"");
}

#[test]
fn a_panic_breaks_the_property() {
    assert!(!holds(short_panics, b"GET"));
}

#[test]
fn a_changed_value_breaks_the_property() {
    assert!(!holds(parse, b"GET /a?? HTTP/1.1"));
    assert!(holds(parse, b"GET /a? HTTP/1.1"));
    assert!(holds(parse, b"nonsense"));
}

#[test]
fn the_search_finds_both_planted_bugs() {
    assert!(search(parse, 4821).is_some());
    assert!(search(short_panics, 4821).is_some());
    assert!(search(strict, 4821).is_none());
}`,
solution: String.raw`struct Rng(u64);

impl Rng {
    fn next(&mut self) -> u64 {
        self.0 ^= self.0 << 13;
        self.0 ^= self.0 >> 7;
        self.0 ^= self.0 << 17;
        self.0
    }

    // A number from 0 up to, but not including, n.
    fn below(&mut self, n: usize) -> usize {
        (self.next() % n as u64) as usize
    }
}

type Parse = fn(&[u8]) -> Option<String>; // the path of an accepted request line

fn mutate(rng: &mut Rng, input: &[u8]) -> Vec<u8> {
    let mut out = input.to_vec();
    for _ in 0..=rng.below(3) {
        if out.is_empty() {
            break;
        }
        let at = rng.below(out.len());
        match rng.below(3) {
            0 => out[at] = rng.next() as u8,
            1 => out.insert(at, out[at]),
            _ => {
                out.remove(at);
            }
        }
    }
    out
}

fn holds(parse: Parse, input: &[u8]) -> bool {
    std::panic::catch_unwind(|| match parse(input) {
        Some(path) => {
            let printed = format!("GET {path} HTTP/1.1");
            parse(printed.as_bytes()) == Some(path)
        }
        None => true,
    })
    .unwrap_or(false)
}

fn search(parse: Parse, seed: u64) -> Option<Vec<u8>> {
    let mut rng = Rng(seed);
    (0..5000).map(|_| mutate(&mut rng, b"GET /scans? HTTP/1.1")).find(|input| !holds(parse, input))
}

fn parse(line: &[u8]) -> Option<String> {
    let path = line.strip_prefix(b"GET ")?.strip_suffix(b" HTTP/1.1")?;
    let path = std::str::from_utf8(path).ok()?;
    Some(path.strip_suffix('?').unwrap_or(path).to_string())
}

fn main() {
    println!("{}", search(parse, 4821).is_some());
}
`,
expected: 'true',
hint: 'Pick a position with `below(out.len())` and a kind with `below(3)`. In `holds`, put the whole check inside the closure for `catch_unwind` and map a panic to `false`.',
wrong: [['1 => out.insert(at, out[at]),', '1 => out[at] ^= 1,'], ['parse(printed.as_bytes()) == Some(path)', 'parse(printed.as_bytes()).is_some()'], ['.unwrap_or(false)', '.unwrap_or(true)']],
snippets: [
{ compiles: true, stdout: 'true', code: String.raw`fn main() {
    let result = std::panic::catch_unwind(|| [1, 2][std::hint::black_box(5)]);
    println!("{}", result.is_err());
}` }] },

  ],
  challenges: [

{ id: 'safe-head', bin: 'http07_13_safe_head', title: 'A head with every limit', type: 'code', kind: 'challenge', difficulty: 8,
body: String.raw`Mara wants the depot server to read request heads that cannot hurt it. Write ~read_head(input, limits)~, which returns the request line and the field lines without their endings.

- A line ends in CR LF or LF, and its ending counts toward ~limits.line~.
- One empty line before the request line is skipped. A second one gives ~NoRequestLine~.
- A longer request line gives ~LongRequestLine~.
- Fields are too large (~TooLarge~) if one line passes ~limits.line~, if there are more than ~limits.count~, or if they pass ~limits.total~ bytes, final empty line included.
- Any other CR gives ~BareCr~.
- A field line starting with space or tab gives ~Folded~.
- End of input before a request line is ~Ok(None)~, and later ~CutOff~. A read error is ~Io~.

~status()~ answers 414, 431 or 400.`,
starter: String.raw`use std::io::{self, BufRead, Read};

struct Limits { line: usize, count: usize, total: usize }

#[derive(Debug, PartialEq)]
enum HeadError { LongRequestLine, TooLarge, BareCr, Folded, NoRequestLine, CutOff, Io(io::ErrorKind) }

impl HeadError {
    fn status(&self) -> u16 {
        todo!()
    }
}

type Head = (Vec<u8>, Vec<Vec<u8>>);

fn read_head(input: &mut impl BufRead, limits: &Limits) -> Result<Option<Head>, HeadError> {
    todo!()
}

fn main() {
    let mut input: &[u8] = b"GET /scans HTTP/1.1\r\nHost: depot.crateline.example\r\n\r\n";
    let limits = Limits { line: 8192, count: 50, total: 16384 };
    match read_head(&mut input, &limits) {
        Ok(Some((first, fields))) => println!("{} bytes, {} fields", first.len(), fields.len()),
        Ok(None) => println!("closed"),
        Err(error) => println!("{}", error.status()),
    }
}
`,
tests: String.raw`use std::io::BufReader;

// Repeats its bytes for ever, but fails the test after 100,000 of them.
struct Flood { start: &'static [u8], line: &'static [u8], sent: usize }

impl Read for Flood {
    fn read(&mut self, buf: &mut [u8]) -> io::Result<usize> {
        assert!(self.sent < 100_000, "the server never stops reading");
        for byte in buf.iter_mut() {
            *byte = match self.sent.checked_sub(self.start.len()) {
                Some(at) => self.line[at % self.line.len()],
                None => self.start[self.sent],
            };
            self.sent += 1;
        }
        Ok(buf.len())
    }
}

const SMALL: Limits = Limits { line: 16, count: 2, total: 24 };

fn head(text: &str) -> Result<Option<Head>, HeadError> {
    read_head(&mut text.as_bytes(), &SMALL)
}

fn flood(start: &'static [u8], line: &'static [u8]) -> Result<Option<Head>, HeadError> {
    let limits = Limits { line: 64, count: 20, total: 512 };
    read_head(&mut BufReader::new(Flood { start, line, sent: 0 }), &limits)
}

#[test]
fn reads_a_head_and_leaves_the_rest() {
    let mut input: &[u8] = b"\r\nPOST /scans\r\na: 1\nb: 2\r\n\r\nbody";
    let (first, fields) = read_head(&mut input, &SMALL).unwrap().unwrap();
    assert_eq!(first, b"POST /scans");
    assert_eq!(fields, [b"a: 1".to_vec(), b"b: 2".to_vec()]);
    assert_eq!(input, b"body");
}

#[test]
fn tells_the_ends_of_input_apart() {
    assert_eq!(head(""), Ok(None));
    assert_eq!(head("\r\n"), Ok(None));
    for text in ["G", "GET /\r\n", "GET /\r\na: 1\r\n", "GET /\r\na: 1"] {
        assert_eq!(head(text), Err(HeadError::CutOff), "{text:?}");
    }
}

#[test]
fn limits_the_request_line() {
    assert!(head("GET /234567890\r\n\r\n").is_ok());
    assert_eq!(head("GET /2345678901\r\n\r\n"), Err(HeadError::LongRequestLine));
    assert_eq!(flood(b"", b"A"), Err(HeadError::LongRequestLine));
}

#[test]
fn limits_each_field_line() {
    assert!(head("GET /\r\na: 34567890123\r\n\r\n").is_ok());
    assert_eq!(head("GET /\r\na: 345678901234\r\n\r\n"), Err(HeadError::TooLarge));
}

#[test]
fn limits_count_and_total() {
    assert_eq!(head("GET /\r\na:1\r\nb:2\r\nc:3\r\n\r\n"), Err(HeadError::TooLarge));
    assert!(head("GET /\r\na: 345678\r\nb: 345678\r\n\r\n").is_ok());
    assert_eq!(head("GET /\r\na: 345678\r\nb: 3456789\r\n\r\n"), Err(HeadError::TooLarge));
    assert_eq!(flood(b"GET /\r\n", b"a: 1\r\n"), Err(HeadError::TooLarge));
    assert_eq!(flood(b"GET /\r\n", b"A"), Err(HeadError::TooLarge));
}

#[test]
fn refuses_bare_cr_and_folds() {
    assert_eq!(head("GET\r/\r\n\r\n"), Err(HeadError::BareCr));
    assert_eq!(head("GET /\r\na:\r1\r\n\r\n"), Err(HeadError::BareCr));
    assert_eq!(head("GET /\r\n a: 1\r\n\r\n"), Err(HeadError::Folded));
    assert_eq!(head("GET /\r\na: 1\r\n\tmore\r\n\r\n"), Err(HeadError::Folded));
}

#[test]
fn skips_only_one_empty_line() {
    assert_eq!(head("\r\n\r\nGET /\r\n\r\n"), Err(HeadError::NoRequestLine));
}

#[test]
fn gives_each_error_its_status() {
    use HeadError::*;
    assert_eq!(LongRequestLine.status(), 414);
    assert_eq!(TooLarge.status(), 431);
    for error in [BareCr, Folded, NoRequestLine, CutOff, Io(io::ErrorKind::TimedOut)] {
        assert_eq!(error.status(), 400);
    }
}

#[test]
fn reports_a_read_error() {
    struct Reset;
    impl Read for Reset {
        fn read(&mut self, _buf: &mut [u8]) -> io::Result<usize> {
            Err(io::ErrorKind::ConnectionReset.into())
        }
    }
    let result = read_head(&mut BufReader::new(Reset), &SMALL);
    assert_eq!(result, Err(HeadError::Io(io::ErrorKind::ConnectionReset)));
}`,
solution: String.raw`use std::io::{self, BufRead, Read};

struct Limits { line: usize, count: usize, total: usize }

#[derive(Debug, PartialEq)]
enum HeadError { LongRequestLine, TooLarge, BareCr, Folded, NoRequestLine, CutOff, Io(io::ErrorKind) }

impl HeadError {
    fn status(&self) -> u16 {
        match self {
            HeadError::LongRequestLine => 414,
            HeadError::TooLarge => 431,
            _ => 400,
        }
    }
}

type Head = (Vec<u8>, Vec<Vec<u8>>);

// The line with its ending, or an empty Vec at the end of the input.
fn read_limited(input: &mut impl BufRead, limit: usize) -> Result<Vec<u8>, HeadError> {
    let mut line = Vec::new();
    let mut limited = input.by_ref().take(limit as u64 + 1);
    limited.read_until(b'\n', &mut line).map_err(|error| HeadError::Io(error.kind()))?;
    Ok(line)
}

fn strip(mut line: Vec<u8>) -> Result<Vec<u8>, HeadError> {
    if line.pop() != Some(b'\n') {
        return Err(HeadError::CutOff);
    }
    if line.last() == Some(&b'\r') {
        line.pop();
    }
    if line.contains(&b'\r') {
        return Err(HeadError::BareCr);
    }
    Ok(line)
}

fn request_line(input: &mut impl BufRead, limit: usize) -> Result<Option<Vec<u8>>, HeadError> {
    let line = read_limited(input, limit)?;
    if line.len() > limit {
        return Err(HeadError::LongRequestLine);
    }
    if line.is_empty() { Ok(None) } else { strip(line).map(Some) }
}

fn read_head(input: &mut impl BufRead, limits: &Limits) -> Result<Option<Head>, HeadError> {
    let Some(mut first) = request_line(input, limits.line)? else { return Ok(None) };
    if first.is_empty() {
        let Some(next) = request_line(input, limits.line)? else { return Ok(None) };
        first = next;
    }
    if first.is_empty() {
        return Err(HeadError::NoRequestLine);
    }
    let mut fields = Vec::new();
    let mut left = limits.total;
    loop {
        let most = left.min(limits.line);
        let line = read_limited(input, most)?;
        if line.len() > most {
            return Err(HeadError::TooLarge);
        }
        left -= line.len();
        let line = strip(line)?;
        if line.is_empty() {
            return Ok(Some((first, fields)));
        }
        if line.starts_with(b" ") || line.starts_with(b"\t") {
            return Err(HeadError::Folded);
        }
        if fields.len() == limits.count {
            return Err(HeadError::TooLarge);
        }
        fields.push(line);
    }
}

fn main() {
    let mut input: &[u8] = b"GET /scans HTTP/1.1\r\nHost: depot.crateline.example\r\n\r\n";
    let limits = Limits { line: 8192, count: 50, total: 16384 };
    match read_head(&mut input, &limits) {
        Ok(Some((first, fields))) => println!("{} bytes, {} fields", first.len(), fields.len()),
        Ok(None) => println!("closed"),
        Err(error) => println!("{}", error.status()),
    }
}
`,
expected: '19 bytes, 1 fields',
hint: 'Write one helper that reads through `take`, and one that removes the ending and looks for a bare CR. For a field line, the limit is the smaller of `limits.line` and what is left of the total.',
wrong: [['let most = left.min(limits.line);', 'let most = limits.line;'], ['left -= line.len();', 'left -= 0;'], ['if line.starts_with(b" ") || line.starts_with(b"\\t") {', 'if line.starts_with(b" ") {']] },

{ id: 'framing', bin: 'http07_14_framing', title: 'Decide the length or refuse', type: 'code', kind: 'challenge', difficulty: 8,
body: String.raw`Noor wants one strict verdict on every request. Write ~framing(version, lines)~ over raw field lines.

| Lines | Result |
| --- | --- |
| a name that is empty or not visible ASCII, or no colon | 400 |
| neither length header | ~Empty~ |
| ~Content-Length~ elements all digits, equal, in ~u64~ | ~Exact~ |
| any other ~Content-Length~ | 400 |
| ~Transfer-Encoding~ with HTTP/1.0 or with ~Content-Length~ | 400 |
| last coding not ~chunked~, or ~chunked~ twice | 400 |
| another coding before ~chunked~ | 501 |
| only ~chunked~ | ~Chunked~ |

Names and codings ignore case. Lines may repeat and hold comma lists. Empty elements are ignored among codings, but not in a length. Trim only spaces and tabs from values.`,
starter: String.raw`#[derive(Debug, Clone, Copy, PartialEq)]
enum Version { Http10, Http11 }

#[derive(Debug, PartialEq)]
enum Framing { Empty, Exact(u64), Chunked }

fn framing(version: Version, lines: &[&str]) -> Result<Framing, u16> {
    todo!()
}

fn main() {
    let lines = ["Host: depot.crateline.example", "Content-Length: 13"];
    println!("{:?}", framing(Version::Http11, &lines));
    println!("{:?}", framing(Version::Http10, &lines));
}
`,
tests: String.raw`const TE: &str = "Transfer-Encoding: chunked";

fn new(lines: &[&str]) -> Result<Framing, u16> {
    framing(Version::Http11, lines)
}

#[test]
fn finds_no_body() {
    assert_eq!(new(&[]), Ok(Framing::Empty));
    assert_eq!(new(&["Host: depot", "X-Content-Length: 5"]), Ok(Framing::Empty));
}

#[test]
fn reads_equal_lengths() {
    assert_eq!(new(&["content-LENGTH: \t13 "]), Ok(Framing::Exact(13)));
    assert_eq!(new(&["Content-Length: 5, 5", "content-length:5"]), Ok(Framing::Exact(5)));
}

#[test]
fn refuses_bad_lengths() {
    for value in ["", "+5", "5,", "5 5", "5,6", "99999999999999999999", "\u{a0}5"] {
        let line = format!("Content-Length: {value}");
        assert_eq!(new(&[&line]), Err(400), "{value:?}");
    }
    assert_eq!(new(&["Content-Length: 5", "Content-Length: 6"]), Err(400));
}

#[test]
fn refuses_bad_lines() {
    for line in ["Content-Length : 5", " Content-Length: 5", "no colon", ": 5", "\tHost: a"] {
        assert_eq!(new(&["Host: depot", line]), Err(400), "{line:?}");
    }
}

#[test]
fn accepts_chunked_alone() {
    assert_eq!(new(&[TE]), Ok(Framing::Chunked));
    assert_eq!(new(&["transfer-encoding: , CHUNKED ,"]), Ok(Framing::Chunked));
}

#[test]
fn refuses_two_endings_and_old_versions() {
    assert_eq!(new(&["Content-Length: 5", TE]), Err(400));
    assert_eq!(new(&[TE, "Content-Length: 5"]), Err(400));
    assert_eq!(framing(Version::Http10, &[TE]), Err(400));
    assert_eq!(framing(Version::Http10, &["Content-Length: 5"]), Ok(Framing::Exact(5)));
}

#[test]
fn checks_the_order_of_codings() {
    assert_eq!(new(&["Transfer-Encoding: xchunked"]), Err(400));
    assert_eq!(new(&[TE, "Transfer-Encoding: gzip"]), Err(400));
    assert_eq!(new(&["Transfer-Encoding:"]), Err(400));
    assert_eq!(new(&[TE, TE]), Err(400));
    assert_eq!(new(&["Transfer-Encoding: gzip", TE]), Err(501));
}`,
solution: String.raw`#[derive(Debug, Clone, Copy, PartialEq)]
enum Version { Http10, Http11 }

#[derive(Debug, PartialEq)]
enum Framing { Empty, Exact(u64), Chunked }

fn framing(version: Version, lines: &[&str]) -> Result<Framing, u16> {
    let mut length = None;
    let mut codings = Vec::new();
    let mut encoded = false;
    for line in lines {
        let (name, value) = line.split_once(':').ok_or(400u16)?;
        if name.is_empty() || !name.bytes().all(|byte| byte.is_ascii_graphic()) {
            return Err(400);
        }
        let elements = value.split(',').map(|element| element.trim_matches([' ', '\t']));
        if name.eq_ignore_ascii_case("Content-Length") {
            for digits in elements {
                if !digits.bytes().all(|byte| byte.is_ascii_digit()) {
                    return Err(400);
                }
                let number: u64 = digits.parse().map_err(|_| 400u16)?;
                if length.replace(number).is_some_and(|earlier| earlier != number) {
                    return Err(400);
                }
            }
        } else if name.eq_ignore_ascii_case("Transfer-Encoding") {
            encoded = true;
            codings.extend(elements.filter(|coding| !coding.is_empty()));
        }
    }
    if !encoded {
        return Ok(length.map_or(Framing::Empty, Framing::Exact));
    }
    if version == Version::Http10 || length.is_some() {
        return Err(400);
    }
    let chunked = |coding: &&str| coding.eq_ignore_ascii_case("chunked");
    match codings.split_last() {
        Some((last, [])) if chunked(last) => Ok(Framing::Chunked),
        Some((last, before)) if chunked(last) && !before.iter().any(chunked) => Err(501),
        _ => Err(400),
    }
}

fn main() {
    let lines = ["Host: depot.crateline.example", "Content-Length: 13"];
    println!("{:?}", framing(Version::Http11, &lines));
    println!("{:?}", framing(Version::Http10, &lines));
}
`,
expected: 'Ok(Exact(13))\nOk(Exact(13))',
hint: 'Read every line first and only collect: the length so far, the codings, and whether the encoding header appeared at all. Decide after the loop.',
wrong: [['version == Version::Http10 || length.is_some()', 'length.is_some()'], ['&& !before.iter().any(chunked) ', ''], ['encoded = true;\n', '']] },

  ],
} satisfies Chapter;
