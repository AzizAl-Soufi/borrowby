import type { Chapter } from '../../src/lib/course/types.ts';

export default {
  id: 'http04',
  title: 'Answers',
  summary: 'Build answers that are always well formed, and send them without needless copies.',
  lessons: [

{ id: 'status-line', bin: 'http04_01_status_line', title: 'A status with a reason', type: 'code', kind: 'step', difficulty: 4,
body: String.raw`Every answer starts with a **status line**. It holds the version, a three-digit status code and a short reason phrase, with one space between them:

~~~text
HTTP/1.1 404 Not Found\r\n
~~~

RFC 9110 says that valid codes run from 100 to 599. The first digit is the **class**: 1 for interim answers, 2 for success, 3 for redirection, 4 for a mistake of the client and 5 for a failure of the server. A plain ~u16~ allows 7 and 60000 too. A small type that checks the number once, in ~new~, saves every later function from asking again.

The reason phrase is there for people who read the traffic. RFC 9112 says that a client should ignore it, and it may be empty. The space before it may not go. A server must send that space even when nothing follows:

~~~rust
fn main() {
    let phrase = "";
    println!("{:?}", format!("HTTP/1.1 {} {phrase}\r\n", 299));
}
~~~

~~~text
"HTTP/1.1 299 \r\n"
~~~

A parser that expects two spaces would reject the line without the second one. Nobody can repair the scanners if theirs does, so send the line the way the grammar writes it.`,
task: ['Noor needs status lines that the old scanners accept', 'Make `new` return `None` for any number outside 100 to 599', 'Make `class` return the first digit', 'Keep the space before an empty reason phrase'],
starter: String.raw`#[derive(Debug, Clone, Copy, PartialEq)]
struct Status(u16);

impl Status {
    fn new(code: u16) -> Option<Status> {
        Some(Status(code))
    }

    fn reason(self) -> &'static str {
        match self.0 {
            200 => "OK",
            201 => "Created",
            404 => "Not Found",
            409 => "Conflict",
            _ => "",
        }
    }

    fn class(self) -> u16 {
        todo!("the first digit")
    }

    fn line(self) -> String {
        let line = format!("HTTP/1.1 {} {}", self.0, self.reason());
        format!("{}\r\n", line.trim_end())
    }
}

fn main() {
    for code in [200, 299, 700] {
        match Status::new(code) {
            Some(status) => println!("class {} {:?}", status.class(), status.line()),
            None => println!("{code} is not a status code"),
        }
    }
}
`,
tests: String.raw`#[test]
fn accepts_the_whole_range() {
    assert_eq!(Status::new(100), Some(Status(100)));
    assert_eq!(Status::new(599), Some(Status(599)));
}

#[test]
fn refuses_other_numbers() {
    for code in [0, 99, 600, 999, u16::MAX] {
        assert_eq!(Status::new(code), None, "{code}");
    }
}

#[test]
fn knows_the_class() {
    assert_eq!(Status(100).class(), 1);
    assert_eq!(Status(204).class(), 2);
    assert_eq!(Status(471).class(), 4);
    assert_eq!(Status(599).class(), 5);
}

#[test]
fn writes_the_reason() {
    assert_eq!(Status(404).line(), "HTTP/1.1 404 Not Found\r\n");
}

#[test]
fn keeps_the_space_without_a_reason() {
    assert_eq!(Status(299).line(), "HTTP/1.1 299 \r\n");
}`,
solution: String.raw`#[derive(Debug, Clone, Copy, PartialEq)]
struct Status(u16);

impl Status {
    fn new(code: u16) -> Option<Status> {
        (100..=599).contains(&code).then_some(Status(code))
    }

    fn reason(self) -> &'static str {
        match self.0 {
            200 => "OK",
            201 => "Created",
            404 => "Not Found",
            409 => "Conflict",
            _ => "",
        }
    }

    fn class(self) -> u16 {
        self.0 / 100
    }

    fn line(self) -> String {
        format!("HTTP/1.1 {} {}\r\n", self.0, self.reason())
    }
}

fn main() {
    for code in [200, 299, 700] {
        match Status::new(code) {
            Some(status) => println!("class {} {:?}", status.class(), status.line()),
            None => println!("{code} is not a status code"),
        }
    }
}
`,
expected: String.raw`class 2 "HTTP/1.1 200 OK\r\n"
class 2 "HTTP/1.1 299 \r\n"
700 is not a status code`,
hint: 'A range such as `100..=599` has a `contains` method. Integer division drops the last two digits. The format string already has both spaces.',
wrong: [['(100..=599)', '(100..599)'], ['self.0 / 100', 'self.0 % 100'], ['format!("HTTP/1.1 {} {}\\r\\n", self.0, self.reason())', 'format!("{}\\r\\n", format!("HTTP/1.1 {} {}", self.0, self.reason()).trim_end())']],
snippets: [
{ compiles: true, stdout: String.raw`"HTTP/1.1 299 \r\n"`, code: String.raw`fn main() {
    let phrase = "";
    println!("{:?}", format!("HTTP/1.1 {} {phrase}\r\n", 299));
}` } ] },

{ id: 'choose-status', bin: 'http04_02_choose_status', title: 'Who made the mistake', type: 'quiz', kind: 'step', difficulty: 4,
body: String.raw`The status code is the part of an answer that programs act on, so choosing it is a design decision. Start with one question: who has to change something?

A code from **400 to 499** says that the client seems to have erred. Sending the same request again is unlikely to help. A code from **500 to 599** says that the server knows it failed or cannot do the job, although the request may be fine.

| Code | Name | RFC 9110 uses it when |
| --- | --- | --- |
| 201 | Created | the request made one or more new resources |
| 404 | Not Found | the server has nothing for this target, or will not say |
| 409 | Conflict | the request clashes with the current state of the target |
| 503 | Service Unavailable | the server cannot help for now, by overload or maintenance |

A 201 answer can name what was made in a ~Location~ header. A 503 may add ~Retry-After~ to say how long to wait.

Codes can be added after a client has shipped. RFC 9110 therefore says that a client must understand the class of any code. It treats a code that it does not know like the ~x00~ code of that class, so the first digit still carries the message.`,
question: 'Idris takes the parcel database down for ten minutes of maintenance, and a scanner posts a correct scan. Which status fits?',
options: ['404 Not Found', '409 Conflict', '503 Service Unavailable', '400 Bad Request'],
answer: 2,
explain: 'The request is fine and the server cannot handle it for now. A 503 says exactly that, and tells the sender that the same scan may work later.',
why: ['The target `/scans` exists. Only the data behind it is out of reach.', 'A conflict is about the state of the parcel, which the server cannot even look at.', null, 'This would blame the scanner, which sent a correct request. It might drop the scan for good.'],
more: [{
question: 'A newer version of the server answers `471`, and an old client has never heard of that code. What should the client do?',
options: ['Treat the answer as a success, because it has a body', 'Treat the answer like `400 Bad Request`', 'Treat the answer like `500 Internal Server Error`', 'Close the connection as if the answer were broken'],
answer: 1,
explain: 'The first digit gives the class, and an unknown code counts as the `x00` code of that class. So 471 is handled as 400.',
why: ['A body says nothing about success. Error answers usually carry one too.', null, 'That is the advice for numbers outside 100 to 599, and 471 lies inside.', 'An unknown code inside the range is valid, so the answer is not broken.'],
}],
snippets: [
 ] },

{ id: 'response', bin: 'http04_03_response', title: 'An answer as a type', type: 'code', kind: 'step', difficulty: 5,
body: String.raw`Your first server built its answer with one ~format!~ string. Each new status or header would mean another string, and each string is another chance to forget a CRLF. A type puts the layout in one place:

~~~rust
struct Response {
    status: u16,
    headers: Vec<(String, String)>,
    body: Vec<u8>,
}
~~~

The body is bytes, so it can hold a label image as well as text. The headers are a ~Vec~ of pairs, which keeps their order and allows a name to appear twice.

Notice what is missing: there is no length field. ~write_to~ computes ~Content-Length~ from the body at the moment it writes. A number that the caller types can drift away from the bytes:

~~~rust
fn main() {
    let body = "at KÖLN";
    let typed_by_hand = 7;
    println!("{typed_by_hand} {}", body.len());
}
~~~

~~~text
7 8
~~~

With a length that is too small, the last byte is left on the connection, and the client reads it as the start of the next answer. With a length that is too large, the client waits for bytes that never come. So a ~Content-Length~ that the caller put into ~headers~ is skipped as well. Field names ignore case, which ~eq_ignore_ascii_case~ handles.

~write_to~ takes any ~Write~, so a test can collect the answer in a ~Vec~.`,
task: ['Write `write_to`: status line, header lines, `Content-Length`, empty line, body', 'Compute the length from the body', 'Leave out any `Content-Length` in `headers`, in any letter case', 'Return write errors to the caller'],
starter: String.raw`use std::io::{self, Write};

struct Response {
    status: u16,
    headers: Vec<(String, String)>,
    body: Vec<u8>,
}

impl Response {
    fn new(status: u16) -> Response {
        Response { status, headers: Vec::new(), body: Vec::new() }
    }


    fn write_to(&self, output: &mut impl Write) -> io::Result<()> {
        todo!("status line, headers, length, empty line, body")
    }
}

fn reason(status: u16) -> &'static str {
    match status {
        200 => "OK",
        404 => "Not Found",
        _ => "",
    }
}

fn main() -> io::Result<()> {
    let mut response = Response::new(200);
    response.headers.push(("Content-Type".to_string(), "text/plain".to_string()));
    response.body = b"at NORTH".to_vec();

    let mut output = Vec::new();
    response.write_to(&mut output)?;
    println!("{:?}", String::from_utf8_lossy(&output));
    Ok(())
}
`,
tests: String.raw`fn text(response: &Response) -> String {
    let mut output = Vec::new();
    response.write_to(&mut output).unwrap();
    String::from_utf8(output).unwrap()
}

fn answer(status: u16, headers: &[(&str, &str)], body: &[u8]) -> Response {
    let mut response = Response::new(status);
    response.headers = headers.iter().map(|(n, v)| (n.to_string(), v.to_string())).collect();
    response.body = body.to_vec();
    response
}

#[test]
fn writes_every_part_in_order() {
    let response = answer(200, &[("Content-Type", "text/plain"), ("Server", "depot")], b"ok");
    let wanted = "HTTP/1.1 200 OK\r\nContent-Type: text/plain\r\nServer: depot\r\nContent-Length: 2\r\n\r\nok";
    assert_eq!(text(&response), wanted);
}

#[test]
fn announces_an_empty_body() {
    assert_eq!(text(&answer(404, &[], b"")), "HTTP/1.1 404 Not Found\r\nContent-Length: 0\r\n\r\n");
}

#[test]
fn counts_bytes() {
    assert!(text(&answer(200, &[], "Köln".as_bytes())).contains("Content-Length: 5\r\n"));
}

#[test]
fn ignores_a_length_from_the_caller() {
    let response = answer(200, &[("content-LENGTH", "99")], b"ok");
    assert_eq!(text(&response), "HTTP/1.1 200 OK\r\nContent-Length: 2\r\n\r\nok");
}

struct Narrow(Vec<u8>);

impl Write for Narrow {
    fn write(&mut self, buf: &[u8]) -> io::Result<usize> {
        let n = buf.len().min(5);
        self.0.extend_from_slice(&buf[..n]);
        Ok(n)
    }

    fn flush(&mut self) -> io::Result<()> {
        Ok(())
    }
}

#[test]
fn sends_everything_to_a_slow_connection() {
    let mut output = Narrow(Vec::new());
    answer(200, &[], b"CL-4821@NORTH").write_to(&mut output).unwrap();
    assert!(output.0.ends_with(b"Content-Length: 13\r\n\r\nCL-4821@NORTH"));
}

#[test]
fn reports_a_failed_write() {
    let mut space = [0u8; 4];
    let mut output = &mut space[..];
    assert!(answer(200, &[], b"ok").write_to(&mut output).is_err());
}`,
solution: String.raw`use std::io::{self, Write};

struct Response {
    status: u16,
    headers: Vec<(String, String)>,
    body: Vec<u8>,
}

impl Response {
    fn new(status: u16) -> Response {
        Response { status, headers: Vec::new(), body: Vec::new() }
    }


    fn write_to(&self, output: &mut impl Write) -> io::Result<()> {
        write!(output, "HTTP/1.1 {} {}\r\n", self.status, reason(self.status))?;
        for (name, value) in &self.headers {
            if !name.eq_ignore_ascii_case("content-length") {
                write!(output, "{name}: {value}\r\n")?;
            }
        }
        write!(output, "Content-Length: {}\r\n\r\n", self.body.len())?;
        output.write_all(&self.body)
    }
}

fn reason(status: u16) -> &'static str {
    match status {
        200 => "OK",
        404 => "Not Found",
        _ => "",
    }
}

fn main() -> io::Result<()> {
    let mut response = Response::new(200);
    response.headers.push(("Content-Type".to_string(), "text/plain".to_string()));
    response.body = b"at NORTH".to_vec();

    let mut output = Vec::new();
    response.write_to(&mut output)?;
    println!("{:?}", String::from_utf8_lossy(&output));
    Ok(())
}
`,
expected: String.raw`"HTTP/1.1 200 OK\r\nContent-Type: text/plain\r\nContent-Length: 8\r\n\r\nat NORTH"`,
hint: 'The `write!` macro works on any `Write` and returns a result, so end each call with `?`. The body is already bytes, so send it with `write_all`.',
wrong: [['!name.eq_ignore_ascii_case("content-length")', 'name != "Content-Length"'], ['output.write_all(&self.body)', 'output.write(&self.body).map(|_| ())'], ['write!(output, "{name}: {value}\\r\\n")?;', 'write!(output, "{name}: {value}\\n")?;']],
snippets: [
{ compiles: true, code: String.raw`struct Response {
    status: u16,
    headers: Vec<(String, String)>,
    body: Vec<u8>,
}

fn main() {
    let response = Response { status: 200, headers: Vec::new(), body: Vec::new() };
    println!("{} {} {}", response.status, response.headers.len(), response.body.len());
}` },
{ compiles: true, stdout: '7 8', code: String.raw`fn main() {
    let body = "at KÖLN";
    let typed_by_hand = 7;
    println!("{typed_by_hand} {}", body.len());
}` } ] },

{ id: 'build-response', bin: 'http04_04_build_response', title: 'Build it in one expression', type: 'code', kind: 'step', difficulty: 5,
body: String.raw`Filling a ~Response~ field by field takes a ~mut~ variable and several lines. Methods that take ~self~ by value let you write it as one expression:

~~~text
Response::new(404).header("Content-Type", "text/plain").body("gone")
~~~

Each method receives the whole value, changes it and hands it back. Nothing is copied deeply, because the ~Vec~ fields only move along. This style is called a **builder**.

The catch is that the old variable is gone after the call. Using it again does not compile:

~~~rust
struct Label {
    text: String,
}

impl Label {
    fn add(mut self, more: &str) -> Label {
        self.text.push_str(more);
        self
    }
}

fn main() {
    let label = Label { text: String::from("CL-4821") };
    label.add("@NORTH");
    println!("{}", label.text);
}
~~~

~~~text
error[E0382]: borrow of moved value: ${'`'}label${'`'}
~~~

The changed label was the return value of ~add~, and the program dropped it. Keep it by chaining the calls, or by writing ~let label = label.add("@NORTH");~.

A type that is ~Copy~ is worse, because the old value stays usable and the change is lost without an error. The ~#[must_use]~ attribute on a method makes the compiler warn when a caller ignores the result. It costs one line, so it is worth adding to builder methods.`,
task: ['Pim gets a compile error from the function for unknown parcels', 'Fix `not_found` and keep the three builder methods as they are', 'Answer 404 with `Content-Type: text/plain; charset=utf-8`', 'Make the body `no parcel` followed by a space and the code'],
starter: String.raw`struct Response {
    status: u16,
    headers: Vec<(String, String)>,
    body: Vec<u8>,
}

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

fn not_found(code: &str) -> Response {
    let response = Response::new(404);
    response.header("Content-Type", "text/plain; charset=utf-8");
    response.body(format!("no parcel {code}"));
    response
}

fn main() {
    let response = not_found("CL-9999");
    println!("{} {:?}", response.status, response.headers);
    println!("{}", String::from_utf8_lossy(&response.body));
}
`,
starterError: 'E0382',
tests: String.raw`#[test]
fn has_the_status() {
    assert_eq!(not_found("CL-1").status, 404);
}

#[test]
fn has_the_content_type() {
    let wanted = vec![("Content-Type".to_string(), "text/plain; charset=utf-8".to_string())];
    assert_eq!(not_found("CL-1").headers, wanted);
}

#[test]
fn names_the_parcel() {
    assert_eq!(not_found("CL-9999").body, b"no parcel CL-9999");
    assert_eq!(not_found("CL-7").body, b"no parcel CL-7");
}`,
solution: String.raw`struct Response {
    status: u16,
    headers: Vec<(String, String)>,
    body: Vec<u8>,
}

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

fn not_found(code: &str) -> Response {
    Response::new(404)
        .header("Content-Type", "text/plain; charset=utf-8")
        .body(format!("no parcel {code}"))
}

fn main() {
    let response = not_found("CL-9999");
    println!("{} {:?}", response.status, response.headers);
    println!("{}", String::from_utf8_lossy(&response.body));
}
`,
expected: String.raw`404 [("Content-Type", "text/plain; charset=utf-8")]
no parcel CL-9999`,
hint: 'Each call returns the response. Chain the calls so that the result of one is the receiver of the next, and let the chain be the last expression.',
wrong: [['.header("Content-Type", "text/plain; charset=utf-8")\n', ''], ['.body(format!("no parcel {code}"))', '.body("no parcel")'], ['Response::new(404)', 'Response::new(200)']],
snippets: [
{ compiles: false, errorCode: 'E0382', code: String.raw`struct Label {
    text: String,
}

impl Label {
    fn add(mut self, more: &str) -> Label {
        self.text.push_str(more);
        self
    }
}

fn main() {
    let label = Label { text: String::from("CL-4821") };
    label.add("@NORTH");
    println!("{}", label.text);
}` },
{ compiles: true, stdout: '100 1', warning: 'unused return value', code: String.raw`struct Retries(u32);

impl Retries {
    #[must_use]
    fn more(mut self) -> Retries {
        self.0 += 1;
        self
    }
}

#[derive(Clone, Copy)]
struct Weight(u32);

impl Weight {
    #[must_use]
    fn add(mut self, grams: u32) -> Weight {
        self.0 += grams;
        self
    }
}

fn main() {
    let weight = Weight(100);
    weight.add(50);
    println!("{} {}", weight.0, Retries(0).more().0);
}` },
{ compiles: true, code: String.raw`struct Response {
    status: u16,
    headers: Vec<(String, String)>,
    body: Vec<u8>,
}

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

fn main() {
    let response = Response::new(404).header("Content-Type", "text/plain").body("gone");
    println!("{} {} {}", response.status, response.headers.len(), response.body.len());
}` } ] },

{ id: 'header-injection', bin: 'http04_05_header_injection', title: 'A line break in a header', type: 'code', kind: 'step', difficulty: 6,
body: String.raw`Pim's tracking page takes a code from a search form, percent-decodes it and redirects to ~/parcels/{code}~. The server writes the ~Location~ header from text that a stranger typed. A decoded ~%0D%0A~ is a CRLF:

~~~rust
fn main() {
    let code = "CL-4821\r\nSet-Cookie: depot=pim";
    let answer = format!("HTTP/1.1 303 See Other\r\nLocation: /parcels/{code}\r\n\r\n");
    for line in answer.split_inclusive('\n') {
        println!("{line:?}");
    }
}
~~~

~~~text
"HTTP/1.1 303 See Other\r\n"
"Location: /parcels/CL-4821\r\n"
"Set-Cookie: depot=pim\r\n"
"\r\n"
~~~

The stranger has added a header of their own. With two CRLF in a row they end the header section early and can write a whole second answer. This attack is called **response splitting**, and RFC 9112 describes it.

RFC 9110 calls field values with CR, LF or NUL invalid and dangerous. A field name must be a token. The safest place for the check is the one method that adds headers, so no handler can forget it. ~header~ now returns a ~Result~.

Refusing is better than deleting the bad bytes. A code with a line break in it is not a tracking code, and the handler can answer with an error.`,
task: ['Make `header` return `BadName` for a name that is not a token', 'Return `BadValue` for a value that holds CR, LF or NUL, alone or together', 'Accept every other value, including spaces, tabs and colons'],
starter: String.raw`use std::io::{self, Write};

struct Response {
    status: u16,
    headers: Vec<(String, String)>,
    body: Vec<u8>,
}

#[derive(Debug, PartialEq)]
enum HeaderError {
    BadName,
    BadValue,
}

fn is_token(name: &str) -> bool {
    !name.is_empty() && name.bytes().all(|b| b.is_ascii_alphanumeric() || b"!#$%&'*+-.^_|~".contains(&b) || b == 96)
}

impl Response {
    fn new(status: u16) -> Response {
        Response { status, headers: Vec::new(), body: Vec::new() }
    }


    fn header(mut self, name: &str, value: &str) -> Result<Response, HeaderError> {
        self.headers.push((name.to_string(), value.to_string()));
        Ok(self)
    }

    fn write_to(&self, output: &mut impl Write) -> io::Result<()> {
        write!(output, "HTTP/1.1 {} {}\r\n", self.status, reason(self.status))?;
        for (name, value) in &self.headers {
            write!(output, "{name}: {value}\r\n")?;
        }
        write!(output, "Content-Length: {}\r\n\r\n", self.body.len())?;
        output.write_all(&self.body)
    }
}

fn reason(status: u16) -> &'static str {
    match status {
        303 => "See Other",
        _ => "",
    }
}

fn redirect(code: &str) -> Result<Response, HeaderError> {
    Response::new(303).header("Location", &format!("/parcels/{code}"))
}

fn main() -> io::Result<()> {
    for code in ["CL-4821", "CL-4821\r\nSet-Cookie: depot=pim"] {
        match redirect(code) {
            Ok(response) => {
                let mut output = Vec::new();
                response.write_to(&mut output)?;
                println!("{:?}", String::from_utf8_lossy(&output));
            }
            Err(error) => println!("refused: {error:?}"),
        }
    }
    Ok(())
}
`,
tests: String.raw`fn add(name: &str, value: &str) -> Result<usize, HeaderError> {
    Response::new(200).header(name, value).map(|response| response.headers.len())
}

#[test]
fn accepts_ordinary_headers() {
    assert_eq!(add("Location", "/parcels/CL-4821"), Ok(1));
    assert_eq!(add("X-Note", "left at: door\t3 in Köln"), Ok(1));
    assert_eq!(add("X-Empty", ""), Ok(1));
}

#[test]
fn refuses_a_crlf() {
    assert_eq!(redirect("CL-1\r\nSet-Cookie: a=b").err(), Some(HeaderError::BadValue));
}

#[test]
fn refuses_each_byte_alone() {
    for value in ["a\rb", "a\nb", "a\0b", "end\n"] {
        assert_eq!(add("X-Note", value), Err(HeaderError::BadValue), "{value:?}");
    }
}

#[test]
fn refuses_a_bad_name() {
    for name in ["", "Set Cookie", "Host:", "X\r\nY"] {
        assert_eq!(add(name, "ok"), Err(HeaderError::BadName), "{name:?}");
    }
}`,
solution: String.raw`use std::io::{self, Write};

struct Response {
    status: u16,
    headers: Vec<(String, String)>,
    body: Vec<u8>,
}

#[derive(Debug, PartialEq)]
enum HeaderError {
    BadName,
    BadValue,
}

fn is_token(name: &str) -> bool {
    !name.is_empty() && name.bytes().all(|b| b.is_ascii_alphanumeric() || b"!#$%&'*+-.^_|~".contains(&b) || b == 96)
}

impl Response {
    fn new(status: u16) -> Response {
        Response { status, headers: Vec::new(), body: Vec::new() }
    }


    fn header(mut self, name: &str, value: &str) -> Result<Response, HeaderError> {
        if !is_token(name) {
            return Err(HeaderError::BadName);
        }
        if value.contains(['\r', '\n', '\0']) {
            return Err(HeaderError::BadValue);
        }
        self.headers.push((name.to_string(), value.to_string()));
        Ok(self)
    }

    fn write_to(&self, output: &mut impl Write) -> io::Result<()> {
        write!(output, "HTTP/1.1 {} {}\r\n", self.status, reason(self.status))?;
        for (name, value) in &self.headers {
            write!(output, "{name}: {value}\r\n")?;
        }
        write!(output, "Content-Length: {}\r\n\r\n", self.body.len())?;
        output.write_all(&self.body)
    }
}

fn reason(status: u16) -> &'static str {
    match status {
        303 => "See Other",
        _ => "",
    }
}

fn redirect(code: &str) -> Result<Response, HeaderError> {
    Response::new(303).header("Location", &format!("/parcels/{code}"))
}

fn main() -> io::Result<()> {
    for code in ["CL-4821", "CL-4821\r\nSet-Cookie: depot=pim"] {
        match redirect(code) {
            Ok(response) => {
                let mut output = Vec::new();
                response.write_to(&mut output)?;
                println!("{:?}", String::from_utf8_lossy(&output));
            }
            Err(error) => println!("refused: {error:?}"),
        }
    }
    Ok(())
}
`,
expected: String.raw`"HTTP/1.1 303 See Other\r\nLocation: /parcels/CL-4821\r\nContent-Length: 0\r\n\r\n"
refused: BadValue`,
hint: '`is_token` is already there for the name. For the value, `contains` accepts an array of characters and matches any one of them.',
wrong: [['value.contains([\'\\r\', \'\\n\', \'\\0\'])', 'value.contains("\\r\\n")'], ['value.contains([\'\\r\', \'\\n\', \'\\0\'])', 'value.contains([\'\\r\', \'\\n\'])'], ['if !is_token(name) {', 'if name.is_empty() {']],
snippets: [
{ compiles: true, stdout: String.raw`"HTTP/1.1 303 See Other\r\n"
"Location: /parcels/CL-4821\r\n"
"Set-Cookie: depot=pim\r\n"
"\r\n"`, code: String.raw`fn main() {
    let code = "CL-4821\r\nSet-Cookie: depot=pim";
    let answer = format!("HTTP/1.1 303 See Other\r\nLocation: /parcels/{code}\r\n\r\n");
    for line in answer.split_inclusive('\n') {
        println!("{line:?}");
    }
}` } ] },

{ id: 'buf-writer', bin: 'http04_06_buf_writer', title: 'Fewer, larger writes', type: 'code', kind: 'step', difficulty: 5,
body: String.raw`~write_to~ is easy to read, and it calls the writer many times: for the pieces of the status line, for each header and for the body. On a ~TcpStream~ each call goes to the operating system, which costs far more than copying a few bytes, and may send small packets.

~BufWriter~ wraps a writer and collects small writes in memory. It hands them on when its buffer is full or when you call ~flush~. A writer that counts its calls shows the difference for one short answer:

~~~text
more than 5 calls: true
with a buffer: 1
same bytes: true
~~~

The flush is not optional. A ~BufWriter~ that is dropped tries to write what it still holds, but its documentation says that errors during the drop are ignored:

~~~rust
fn send() -> io::Result<()> {
    let mut output = BufWriter::new(Gone);
    output.write_all(b"HTTP/1.1 200 OK\r\n\r\n")?;
    Ok(())
}
~~~

Here ~Gone~ is a writer whose every ~write~ fails, like a connection that the scanner has left. ~send~ returns ~Ok~, although not one byte went out. A server that believes this might log a delivered answer that nobody received. Call ~flush~ yourself and return its error.

> Remember: wrap, write, then flush with ~?~.`,
task: ['Mara sees a burst of tiny packets for each answer', 'Make `send` pass a short answer to `output` in one call', 'Return every error, including one that appears only when the buffer is written'],
starter: String.raw`use std::io::{self, Write};

struct Response {
    status: u16,
    headers: Vec<(String, String)>,
    body: Vec<u8>,
}

impl Response {
    fn write_to(&self, output: &mut impl Write) -> io::Result<()> {
        write!(output, "HTTP/1.1 {} {}\r\n", self.status, reason(self.status))?;
        for (name, value) in &self.headers {
            write!(output, "{name}: {value}\r\n")?;
        }
        write!(output, "Content-Length: {}\r\n\r\n", self.body.len())?;
        output.write_all(&self.body)
    }
}

fn reason(status: u16) -> &'static str {
    match status {
        200 => "OK",
        _ => "",
    }
}

// Counts how often the answer is handed to the connection.
#[derive(Default)]
struct Counter {
    calls: u32,
    bytes: Vec<u8>,
}

impl Write for Counter {
    fn write(&mut self, buf: &[u8]) -> io::Result<usize> {
        self.calls += 1;
        self.bytes.extend_from_slice(buf);
        Ok(buf.len())
    }

    fn flush(&mut self) -> io::Result<()> {
        Ok(())
    }
}

fn send(response: &Response, output: &mut impl Write) -> io::Result<()> {
    response.write_to(output)
}

fn main() -> io::Result<()> {
    let headers = vec![("Server".to_string(), "depot".to_string())];
    let response = Response { status: 200, headers, body: b"ok".to_vec() };
    let mut output = Counter::default();
    send(&response, &mut output)?;
    println!("{} bytes in {} call", output.bytes.len(), output.calls);
    Ok(())
}
`,
tests: String.raw`fn answer() -> Response {
    let headers = vec![("Server".to_string(), "depot".to_string())];
    Response { status: 200, headers, body: b"CL-4821 NORTH".to_vec() }
}

struct Gone;

impl Write for Gone {
    fn write(&mut self, _buf: &[u8]) -> io::Result<usize> {
        Err(io::ErrorKind::BrokenPipe.into())
    }

    fn flush(&mut self) -> io::Result<()> {
        Ok(())
    }
}

#[test]
fn writes_once() {
    let mut output = Counter::default();
    send(&answer(), &mut output).unwrap();
    assert_eq!(output.calls, 1);
}

#[test]
fn sends_the_whole_answer() {
    let mut output = Counter::default();
    send(&answer(), &mut output).unwrap();
    let wanted = "HTTP/1.1 200 OK\r\nServer: depot\r\nContent-Length: 13\r\n\r\nCL-4821 NORTH";
    assert_eq!(output.bytes, wanted.as_bytes());
}

#[test]
fn reports_a_lost_connection() {
    let error = send(&answer(), &mut Gone).unwrap_err();
    assert_eq!(error.kind(), io::ErrorKind::BrokenPipe);
}`,
solution: String.raw`use std::io::{self, BufWriter, Write};

struct Response {
    status: u16,
    headers: Vec<(String, String)>,
    body: Vec<u8>,
}

impl Response {
    fn write_to(&self, output: &mut impl Write) -> io::Result<()> {
        write!(output, "HTTP/1.1 {} {}\r\n", self.status, reason(self.status))?;
        for (name, value) in &self.headers {
            write!(output, "{name}: {value}\r\n")?;
        }
        write!(output, "Content-Length: {}\r\n\r\n", self.body.len())?;
        output.write_all(&self.body)
    }
}

fn reason(status: u16) -> &'static str {
    match status {
        200 => "OK",
        _ => "",
    }
}

// Counts how often the answer is handed to the connection.
#[derive(Default)]
struct Counter {
    calls: u32,
    bytes: Vec<u8>,
}

impl Write for Counter {
    fn write(&mut self, buf: &[u8]) -> io::Result<usize> {
        self.calls += 1;
        self.bytes.extend_from_slice(buf);
        Ok(buf.len())
    }

    fn flush(&mut self) -> io::Result<()> {
        Ok(())
    }
}

fn send(response: &Response, output: &mut impl Write) -> io::Result<()> {
    let mut buffered = BufWriter::new(output);
    response.write_to(&mut buffered)?;
    buffered.flush()
}

fn main() -> io::Result<()> {
    let headers = vec![("Server".to_string(), "depot".to_string())];
    let response = Response { status: 200, headers, body: b"ok".to_vec() };
    let mut output = Counter::default();
    send(&response, &mut output)?;
    println!("{} bytes in {} call", output.bytes.len(), output.calls);
    Ok(())
}
`,
expected: String.raw`55 bytes in 1 call`,
hint: 'Make a `BufWriter` around `output`, write into it, and let the result of `flush` be the result of `send`.',
wrong: [['buffered.flush()\n', 'Ok(())\n'], ['buffered.flush()\n', 'let _ = buffered.flush();\n    Ok(())\n'], ['BufWriter::new(output)', 'BufWriter::with_capacity(8, output)']],
snippets: [
{ compiles: true, stdout: String.raw`more than 5 calls: true
with a buffer: 1
same bytes: true`, code: String.raw`use std::io::{self, BufWriter, Write};

struct Response {
    status: u16,
    headers: Vec<(String, String)>,
    body: Vec<u8>,
}

impl Response {
    fn write_to(&self, output: &mut impl Write) -> io::Result<()> {
        write!(output, "HTTP/1.1 {} {}\r\n", self.status, reason(self.status))?;
        for (name, value) in &self.headers {
            write!(output, "{name}: {value}\r\n")?;
        }
        write!(output, "Content-Length: {}\r\n\r\n", self.body.len())?;
        output.write_all(&self.body)
    }
}

fn reason(status: u16) -> &'static str {
    match status {
        200 => "OK",
        _ => "",
    }
}

// Counts how often the answer is handed to the connection.
#[derive(Default)]
struct Counter {
    calls: u32,
    bytes: Vec<u8>,
}

impl Write for Counter {
    fn write(&mut self, buf: &[u8]) -> io::Result<usize> {
        self.calls += 1;
        self.bytes.extend_from_slice(buf);
        Ok(buf.len())
    }

    fn flush(&mut self) -> io::Result<()> {
        Ok(())
    }
}

fn main() -> io::Result<()> {
    let headers = vec![("Server".to_string(), "depot".to_string())];
    let response = Response { status: 200, headers, body: b"ok".to_vec() };

    let mut plain = Counter::default();
    response.write_to(&mut plain)?;

    let mut counter = Counter::default();
    let mut buffered = BufWriter::new(&mut counter);
    response.write_to(&mut buffered)?;
    buffered.flush()?;
    drop(buffered);

    println!("more than 5 calls: {}", plain.calls > 5);
    println!("with a buffer: {}", counter.calls);
    println!("same bytes: {}", plain.bytes == counter.bytes);
    Ok(())
}` },
{ compiles: true, stdout: 'reported success: true', code: String.raw`use std::io::{self, BufWriter, Write};

struct Gone;

impl Write for Gone {
    fn write(&mut self, _buf: &[u8]) -> io::Result<usize> {
        Err(io::ErrorKind::BrokenPipe.into())
    }

    fn flush(&mut self) -> io::Result<()> {
        Ok(())
    }
}

fn send() -> io::Result<()> {
    let mut output = BufWriter::new(Gone);
    output.write_all(b"HTTP/1.1 200 OK\r\n\r\n")?;
    Ok(())
}

fn main() {
    println!("reported success: {}", send().is_ok());
}` } ] },

{ id: 'shared-body', bin: 'http04_07_shared_body', title: 'Bodies without copies', type: 'code', kind: 'step', difficulty: 5,
body: String.raw`Every tracking page asks for the Crateline logo. With ~body: Vec<u8>~, each answer needs a vector of its own, so the server copies the same 40,000 bytes thousands of times, only to read them once and drop them.

Bodies come from three kinds of places, and an enum can name them:

- ~Static~ borrows bytes that are built into the program, such as a fixed error text. The ~'static~ lifetime says that they live as long as the program.
- ~Shared~ holds an ~Arc<[u8]>~, for bytes loaded once and used by many answers.
- ~Owned~ holds a ~Vec<u8>~ made for this one answer.

Cloning an ~Arc~ copies a pointer and raises a counter. The bytes stay where they are:

~~~rust
use std::sync::Arc;

fn main() {
    let logo: Arc<[u8]> = Arc::from(vec![7; 40_000]);
    let copy = logo.to_vec();
    let shared = Arc::clone(&logo);
    println!("{}", copy.as_ptr() == logo.as_ptr());
    println!("{}", shared.as_ptr() == logo.as_ptr());
    println!("{}", Arc::strong_count(&logo));
}
~~~

~~~text
false
true
2
~~~

~Arc~ rather than ~Rc~ matters here, because a server may hand its answers to several threads, and only ~Arc~ counts safely across them. Whatever the variant, the code that writes the answer only needs a slice, so one method, ~bytes~, is enough.`,
task: ['Pim asks why the server copies the logo for every visitor', 'Write `Body::bytes`, which lends the bytes of any variant', 'Make `logo_answer` share the logo instead of copying it'],
starter: String.raw`use std::sync::Arc;

enum Body {
    Static(&'static [u8]),
    Shared(Arc<[u8]>),
    Owned(Vec<u8>),
}

impl Body {
    fn bytes(&self) -> &[u8] {
        todo!("borrow the bytes of each variant")
    }
}

struct Response {
    status: u16,
    body: Body,
}

fn logo_answer(logo: &Arc<[u8]>) -> Response {
    Response { status: 200, body: Body::Owned(logo.to_vec()) }
}

fn main() {
    let logo: Arc<[u8]> = Arc::from(&b"<svg>van</svg>"[..]);
    let answers = [
        logo_answer(&logo),
        Response { status: 404, body: Body::Static(b"no such parcel") },
        Response { status: 200, body: Body::Owned(b"CL-4821 NORTH".to_vec()) },
    ];
    for answer in &answers {
        println!("{} {} bytes", answer.status, answer.body.bytes().len());
    }
}
`,
tests: String.raw`#[test]
fn lends_every_kind_of_body() {
    assert_eq!(Body::Static(b"gone").bytes(), b"gone");
    assert_eq!(Body::Owned(vec![1, 2]).bytes(), [1, 2]);
    assert_eq!(Body::Shared(Arc::from(&b"logo"[..])).bytes(), b"logo");
}

#[test]
fn answers_with_the_logo() {
    let logo: Arc<[u8]> = Arc::from(&b"logo"[..]);
    let answer = logo_answer(&logo);
    assert_eq!(answer.status, 200);
    assert_eq!(answer.body.bytes(), b"logo");
}

#[test]
fn does_not_copy_the_logo() {
    let logo: Arc<[u8]> = Arc::from(&b"logo"[..]);
    let first = logo_answer(&logo);
    let second = logo_answer(&logo);
    assert_eq!(first.body.bytes().as_ptr(), logo.as_ptr());
    assert_eq!(second.body.bytes().as_ptr(), logo.as_ptr());
    assert_eq!(Arc::strong_count(&logo), 3);
}`,
solution: String.raw`use std::sync::Arc;

enum Body {
    Static(&'static [u8]),
    Shared(Arc<[u8]>),
    Owned(Vec<u8>),
}

impl Body {
    fn bytes(&self) -> &[u8] {
        match self {
            Body::Static(bytes) => bytes,
            Body::Shared(bytes) => bytes,
            Body::Owned(bytes) => bytes,
        }
    }
}

struct Response {
    status: u16,
    body: Body,
}

fn logo_answer(logo: &Arc<[u8]>) -> Response {
    Response { status: 200, body: Body::Shared(Arc::clone(logo)) }
}

fn main() {
    let logo: Arc<[u8]> = Arc::from(&b"<svg>van</svg>"[..]);
    let answers = [
        logo_answer(&logo),
        Response { status: 404, body: Body::Static(b"no such parcel") },
        Response { status: 200, body: Body::Owned(b"CL-4821 NORTH".to_vec()) },
    ];
    for answer in &answers {
        println!("{} {} bytes", answer.status, answer.body.bytes().len());
    }
}
`,
expected: String.raw`200 14 bytes
404 14 bytes
200 13 bytes`,
hint: 'Match on `self` and give back the slice in each arm. For the logo, clone the `Arc` itself, not what it points to.',
wrong: [['Body::Shared(Arc::clone(logo))', 'Body::Owned(logo.to_vec())'], ['Body::Shared(Arc::clone(logo))', 'Body::Shared(Arc::from(&logo[..]))'], ['Body::Owned(bytes) => bytes,', 'Body::Owned(_) => &[],']],
tip: 'A `Cow<\'static, [u8]>` from `std::borrow` covers the borrowed and the owned case with one type, if you prefer it to two variants.',
snippets: [
{ compiles: true, stdout: String.raw`false
true
2`, code: String.raw`use std::sync::Arc;

fn main() {
    let logo: Arc<[u8]> = Arc::from(vec![7; 40_000]);
    let copy = logo.to_vec();
    let shared = Arc::clone(&logo);
    println!("{}", copy.as_ptr() == logo.as_ptr());
    println!("{}", shared.as_ptr() == logo.as_ptr());
    println!("{}", Arc::strong_count(&logo));
}` } ] },

{ id: 'head-request', bin: 'http04_08_head_request', title: 'Headers without the body', type: 'code', kind: 'step', difficulty: 5,
body: String.raw`A client that wants to know whether something exists, or how large it is, can send ~HEAD~ instead of ~GET~. RFC 9110 says that the server must not send content in the answer. It should send the same header fields that the ~GET~ would have got.

That includes ~Content-Length~. In an answer to ~HEAD~ it does not announce bytes that follow. It tells how long the body of the ~GET~ would have been. RFC 9110 lets a server leave it out, but the server must not send any other number:

~~~text
"HTTP/1.1 200 OK\r\nContent-Length: 8\r\n\r\n"
~~~

The client knows that it asked with ~HEAD~, so it stops at the empty line. RFC 9112 says that such an answer always ends there, whatever the header fields claim. A server that sends the body anyway leaves eight bytes on the connection, and the client reads them as the start of the next answer.

The simplest way to get this right is to build the ~Response~ exactly as for ~GET~ and to decide only at the moment of writing. That is why ~write_to~ is now split in two. ~write_head~ writes everything up to the empty line, and ~write_to~ adds the body. Handlers do not need to know which of the two methods the client used.`,
task: ['A tracking monitor reads a length of 0 from every `HEAD` answer', 'Fix `respond` so that `HEAD` gets the same head as `GET`', 'Send no body for `HEAD`'],
starter: String.raw`use std::io::{self, Write};

#[derive(PartialEq)]
enum Method {
    Get,
    Head,
}

struct Response {
    status: u16,
    headers: Vec<(String, String)>,
    body: Vec<u8>,
}

impl Response {
    fn write_head(&self, output: &mut impl Write) -> io::Result<()> {
        write!(output, "HTTP/1.1 {} {}\r\n", self.status, reason(self.status))?;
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

fn reason(status: u16) -> &'static str {
    match status {
        200 => "OK",
        _ => "",
    }
}

fn respond(method: &Method, mut response: Response, output: &mut impl Write) -> io::Result<()> {
    if *method == Method::Head {
        response.body.clear();
    }
    response.write_to(output)
}

fn main() -> io::Result<()> {
    for method in [Method::Get, Method::Head] {
        let response = Response { status: 200, headers: Vec::new(), body: b"at NORTH".to_vec() };
        let mut output = Vec::new();
        respond(&method, response, &mut output)?;
        println!("{:?}", String::from_utf8_lossy(&output));
    }
    Ok(())
}
`,
tests: String.raw`fn sent(method: Method, status: u16, body: &str) -> String {
    let headers = vec![("Content-Type".to_string(), "text/plain".to_string())];
    let response = Response { status, headers, body: body.as_bytes().to_vec() };
    let mut output = Vec::new();
    respond(&method, response, &mut output).unwrap();
    String::from_utf8(output).unwrap()
}

#[test]
fn get_has_the_body() {
    let wanted = "HTTP/1.1 200 OK\r\nContent-Type: text/plain\r\nContent-Length: 8\r\n\r\nat NORTH";
    assert_eq!(sent(Method::Get, 200, "at NORTH"), wanted);
}

#[test]
fn head_has_the_same_head() {
    let wanted = "HTTP/1.1 200 OK\r\nContent-Type: text/plain\r\nContent-Length: 8\r\n\r\n";
    assert_eq!(sent(Method::Head, 200, "at NORTH"), wanted);
}

#[test]
fn head_of_an_empty_body() {
    assert!(sent(Method::Head, 200, "").ends_with("Content-Length: 0\r\n\r\n"));
}`,
solution: String.raw`use std::io::{self, Write};

#[derive(PartialEq)]
enum Method {
    Get,
    Head,
}

struct Response {
    status: u16,
    headers: Vec<(String, String)>,
    body: Vec<u8>,
}

impl Response {
    fn write_head(&self, output: &mut impl Write) -> io::Result<()> {
        write!(output, "HTTP/1.1 {} {}\r\n", self.status, reason(self.status))?;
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

fn reason(status: u16) -> &'static str {
    match status {
        200 => "OK",
        _ => "",
    }
}

fn respond(method: &Method, response: Response, output: &mut impl Write) -> io::Result<()> {
    match method {
        Method::Head => response.write_head(output),
        Method::Get => response.write_to(output),
    }
}

fn main() -> io::Result<()> {
    for method in [Method::Get, Method::Head] {
        let response = Response { status: 200, headers: Vec::new(), body: b"at NORTH".to_vec() };
        let mut output = Vec::new();
        respond(&method, response, &mut output)?;
        println!("{:?}", String::from_utf8_lossy(&output));
    }
    Ok(())
}
`,
expected: String.raw`"HTTP/1.1 200 OK\r\nContent-Length: 8\r\n\r\nat NORTH"
"HTTP/1.1 200 OK\r\nContent-Length: 8\r\n\r\n"`,
hint: 'Clearing the body changes the computed length. Leave the response as it is and choose which method writes it.',
wrong: [['Method::Head => response.write_head(output),', 'Method::Head => response.write_to(output),'], ['Method::Head => response.write_head(output),', 'Method::Head => Response { body: Vec::new(), ..response }.write_head(output),']],
snippets: [
{ compiles: true, stdout: String.raw`"HTTP/1.1 200 OK\r\nContent-Length: 8\r\n\r\n"`, code: String.raw`fn main() {
    let get = "HTTP/1.1 200 OK\r\nContent-Length: 8\r\n\r\nat NORTH";
    let head = &get[..get.len() - 8];
    println!("{head:?}");
}` } ] },

{ id: 'no-content', bin: 'http04_09_no_content', title: 'Answers that have no body', type: 'code', kind: 'step', difficulty: 5,
body: String.raw`When a scanner reports that a parcel was delivered, there may be nothing to say back beyond "done". **204 No Content** does that. It belongs to a group of answers that never have a body: every ~1xx~ code, ~204~ and ~304 Not Modified~. The last one tells a client that the copy it already holds is still good.

RFC 9112 says that these answers end at the first empty line after the header fields. The client does not look at any length to find the end. Body bytes sent after such a head are therefore read as the beginning of the next answer.

The rules for ~Content-Length~ in RFC 9110 differ a little:

| Status | Body | ~Content-Length~ |
| --- | --- | --- |
| ~1xx~, ~204~ | never | must not be sent |
| ~304~ | never | only the length that a ~200~ answer would have had |

For ~304~ the field is optional. ~write_to~ cannot know the length of the ~200~ answer, so leaving it out is the safe choice.

A range and single values fit in one pattern:

~~~rust
fn main() {
    for status in [100, 204, 304, 200] {
        println!("{status} {}", matches!(status, 100..=199 | 204 | 304));
    }
}
~~~

~~~text
100 true
204 true
304 true
200 false
~~~

The check belongs in ~write_to~, because that is the one place every answer passes. A handler that sets a body on a ~204~ by mistake then cannot break the connection. An empty body on a ~200~ is different, and still needs ~Content-Length: 0~.`,
task: ['Noor finds that scanners get confused after a `204`', 'Make `write_to` send neither `Content-Length` nor body for `1xx`, `204` and `304`', 'Keep both for every other status, even when the body is empty'],
starter: String.raw`use std::io::{self, Write};

struct Response {
    status: u16,
    headers: Vec<(String, String)>,
    body: Vec<u8>,
}

impl Response {
    fn write_to(&self, output: &mut impl Write) -> io::Result<()> {
        write!(output, "HTTP/1.1 {} {}\r\n", self.status, reason(self.status))?;
        for (name, value) in &self.headers {
            write!(output, "{name}: {value}\r\n")?;
        }
        write!(output, "Content-Length: {}\r\n\r\n", self.body.len())?;
        output.write_all(&self.body)
    }
}

fn reason(status: u16) -> &'static str {
    match status {
        100 => "Continue",
        200 => "OK",
        204 => "No Content",
        304 => "Not Modified",
        _ => "",
    }
}

fn main() -> io::Result<()> {
    for status in [200, 204] {
        let response = Response { status, headers: Vec::new(), body: b"saved".to_vec() };
        let mut output = Vec::new();
        response.write_to(&mut output)?;
        println!("{:?}", String::from_utf8_lossy(&output));
    }
    Ok(())
}
`,
tests: String.raw`fn text(response: &Response) -> String {
    let mut output = Vec::new();
    response.write_to(&mut output).unwrap();
    String::from_utf8(output).unwrap()
}

fn answer(status: u16, body: &str) -> String {
    let headers = vec![("Server".to_string(), "depot".to_string())];
    text(&Response { status, headers, body: body.as_bytes().to_vec() })
}

#[test]
fn no_content_has_only_a_head() {
    assert_eq!(answer(204, "saved"), "HTTP/1.1 204 No Content\r\nServer: depot\r\n\r\n");
}

#[test]
fn not_modified_has_only_a_head() {
    assert_eq!(answer(304, "page"), "HTTP/1.1 304 Not Modified\r\nServer: depot\r\n\r\n");
}

#[test]
fn interim_answers_have_only_a_head() {
    assert_eq!(answer(100, ""), "HTTP/1.1 100 Continue\r\nServer: depot\r\n\r\n");
    assert_eq!(answer(199, "x"), "HTTP/1.1 199 \r\nServer: depot\r\n\r\n");
}

#[test]
fn other_answers_keep_their_body() {
    assert_eq!(answer(200, "ok"), "HTTP/1.1 200 OK\r\nServer: depot\r\nContent-Length: 2\r\n\r\nok");
}

#[test]
fn an_empty_body_is_still_announced() {
    assert!(answer(200, "").ends_with("Content-Length: 0\r\n\r\n"));
}`,
solution: String.raw`use std::io::{self, Write};

struct Response {
    status: u16,
    headers: Vec<(String, String)>,
    body: Vec<u8>,
}

impl Response {
    fn write_to(&self, output: &mut impl Write) -> io::Result<()> {
        write!(output, "HTTP/1.1 {} {}\r\n", self.status, reason(self.status))?;
        for (name, value) in &self.headers {
            write!(output, "{name}: {value}\r\n")?;
        }
        if matches!(self.status, 100..=199 | 204 | 304) {
            return write!(output, "\r\n");
        }
        write!(output, "Content-Length: {}\r\n\r\n", self.body.len())?;
        output.write_all(&self.body)
    }
}

fn reason(status: u16) -> &'static str {
    match status {
        100 => "Continue",
        200 => "OK",
        204 => "No Content",
        304 => "Not Modified",
        _ => "",
    }
}

fn main() -> io::Result<()> {
    for status in [200, 204] {
        let response = Response { status, headers: Vec::new(), body: b"saved".to_vec() };
        let mut output = Vec::new();
        response.write_to(&mut output)?;
        println!("{:?}", String::from_utf8_lossy(&output));
    }
    Ok(())
}
`,
expected: String.raw`"HTTP/1.1 200 OK\r\nContent-Length: 5\r\n\r\nsaved"
"HTTP/1.1 204 No Content\r\n\r\n"`,
hint: 'After the header lines, ask about the status. In the special cases only the empty line is left to write.',
wrong: [['100..=199 | 204 | 304', '204'], ['matches!(self.status, 100..=199 | 204 | 304)', 'self.body.is_empty()'], ['return write!(output, "\\r\\n");', 'return write!(output, "Content-Length: 0\\r\\n\\r\\n");']],
snippets: [
{ compiles: true, stdout: String.raw`100 true
204 true
304 true
200 false`, code: String.raw`fn main() {
    for status in [100, 204, 304, 200] {
        println!("{status} {}", matches!(status, 100..=199 | 204 | 304));
    }
}` } ] },

{ id: 'http-date', bin: 'http04_10_http_date', title: 'The date in one format', type: 'code', kind: 'step', difficulty: 6,
body: String.raw`RFC 9110 says that a server with a clock must send a ~Date~ field in every ~2xx~, ~3xx~ and ~4xx~ answer. It records when the answer was made. New timestamps must use one format:

~~~text
Date: Sun, 06 Nov 1994 08:49:37 GMT
~~~

Each part has a fixed width. The day name and month name are English, with three letters. Day, hour, minute and second have two digits, and the zone is always ~GMT~. Local time would make the same moment look different on two servers.

The standard library gives the seconds since 1 January 1970, but no calendar:

~~~rust
use std::time::{SystemTime, UNIX_EPOCH};

fn main() {
    let since = SystemTime::now().duration_since(UNIX_EPOCH).unwrap();
    println!("{}", since.as_secs() > 1_700_000_000);
}
~~~

A day has 86,400 seconds, so division gives whole days, and the remainder gives the time of day. That first day was a Thursday. The function ~civil_from_days~ in the starter turns the day count into year, month and day, including leap years. You do not need to study it.

In a format string, ~{:02}~ pads a number with a zero to two digits:

~~~rust
fn main() {
    println!("{:02}:{:02}", 8, 5);
}
~~~

~~~text
08:05
~~~

Later examples in this course leave ~Date~ out to stay short. A server that you put online should send it.

Your function takes the seconds as an argument, so tests can ask about any moment.`,
task: ['Write `http_date`, which formats seconds since 1970 as shown above', 'Use `civil_from_days` for the date, where month 1 is January', 'Keep the weekday right for every date'],
starter: String.raw`// Turns a count of days since 1 January 1970 into (year, month, day).
fn civil_from_days(days: u64) -> (u64, u64, u64) {
    // Count from 1 March of year 0, so that the leap day comes last in its year.
    let days = days + 719_468;
    let era = days / 146_097; // whole cycles of 400 years
    let day = days % 146_097;
    let year = (day - day / 1460 + day / 36_524 - day / 146_096) / 365;
    let day = day - (365 * year + year / 4 - year / 100); // day of that year
    let march = (5 * day + 2) / 153; // 0 is March
    let month = if march < 10 { march + 3 } else { march - 9 };
    let year = era * 400 + year + u64::from(month <= 2);
    (year, month, day - (153 * march + 2) / 5 + 1)
}

fn http_date(seconds: u64) -> String {
    todo!("weekday, date, time")
}

fn main() {
    println!("{:?}", civil_from_days(0));
    println!("{}", http_date(784_111_777));
}
`,
tests: String.raw`#[test]
fn matches_the_example() {
    assert_eq!(http_date(784_111_777), "Sun, 06 Nov 1994 08:49:37 GMT");
}

#[test]
fn starts_on_a_thursday() {
    assert_eq!(http_date(0), "Thu, 01 Jan 1970 00:00:00 GMT");
}

#[test]
fn knows_leap_days() {
    assert_eq!(http_date(951_782_400), "Tue, 29 Feb 2000 00:00:00 GMT");
    assert_eq!(http_date(1_709_164_800), "Thu, 29 Feb 2024 00:00:00 GMT");
    assert_eq!(civil_from_days(47_541), (2100, 3, 1));
}

#[test]
fn ends_a_year() {
    assert_eq!(http_date(946_684_799), "Fri, 31 Dec 1999 23:59:59 GMT");
    assert_eq!(http_date(946_684_800), "Sat, 01 Jan 2000 00:00:00 GMT");
}

#[test]
fn names_every_day_of_a_week() {
    let names: Vec<String> = (0..7).map(|day| http_date(day * 86_400)[..3].to_string()).collect();
    assert_eq!(names, ["Thu", "Fri", "Sat", "Sun", "Mon", "Tue", "Wed"]);
}`,
solution: String.raw`// Turns a count of days since 1 January 1970 into (year, month, day).
fn civil_from_days(days: u64) -> (u64, u64, u64) {
    // Count from 1 March of year 0, so that the leap day comes last in its year.
    let days = days + 719_468;
    let era = days / 146_097; // whole cycles of 400 years
    let day = days % 146_097;
    let year = (day - day / 1460 + day / 36_524 - day / 146_096) / 365;
    let day = day - (365 * year + year / 4 - year / 100); // day of that year
    let march = (5 * day + 2) / 153; // 0 is March
    let month = if march < 10 { march + 3 } else { march - 9 };
    let year = era * 400 + year + u64::from(month <= 2);
    (year, month, day - (153 * march + 2) / 5 + 1)
}

fn http_date(seconds: u64) -> String {
    const WEEKDAYS: [&str; 7] = ["Thu", "Fri", "Sat", "Sun", "Mon", "Tue", "Wed"];
    const MONTHS: [&str; 12] = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    let days = seconds / 86_400;
    let time = seconds % 86_400;
    let (year, month, day) = civil_from_days(days);
    let weekday = WEEKDAYS[(days % 7) as usize];
    let month = MONTHS[(month - 1) as usize];
    let (hour, minute, second) = (time / 3600, time / 60 % 60, time % 60);
    format!("{weekday}, {day:02} {month} {year} {hour:02}:{minute:02}:{second:02} GMT")
}

fn main() {
    println!("{:?}", civil_from_days(0));
    println!("{}", http_date(784_111_777));
}
`,
expected: String.raw`(1970, 1, 1)
Sun, 06 Nov 1994 08:49:37 GMT`,
hint: 'Keep the weekday names in an array that starts with `Thu`, and index it with the day count modulo 7. Month 1 sits at index 0.',
wrong: [['{day:02}', '{day}'], ['WEEKDAYS[(days % 7) as usize]', 'WEEKDAYS[((days + 4) % 7) as usize]'], ['time / 60 % 60', 'time / 60']],
snippets: [
{ compiles: true, stdout: 'true', code: String.raw`use std::time::{SystemTime, UNIX_EPOCH};

fn main() {
    let since = SystemTime::now().duration_since(UNIX_EPOCH).unwrap();
    println!("{}", since.as_secs() > 1_700_000_000);
}` },
{ compiles: true, stdout: '08:05', code: String.raw`fn main() {
    println!("{:02}:{:02}", 8, 5);
}` } ] },

{ id: 'stream-file', bin: 'http04_11_stream_file', title: 'Send a file in pieces', type: 'code', kind: 'step', difficulty: 6,
body: String.raw`Mara wants to download the depot's scan log, which grows to hundreds of megabytes. Reading all of it into a ~Vec~ before writing would cost that much memory for every download.

You do not need the whole body to announce its length. A file knows its size, which ~metadata()?.len()~ reports. So write the head with that number first, then move the bytes across with ~io::copy~. It moves the bytes a piece at a time until the reader is done, so memory stays flat.

A log file can change while you send it. Two things can then go wrong. If it has grown, a plain copy sends more than you announced, and the extra bytes look like the next answer. ~take~ stops that. If it has shrunk, the copy ends early and reports no error. Only the returned count shows it:

~~~rust
use std::io::{self, Read};

fn main() -> io::Result<()> {
    for file in ["CL-4821 and more", "CL-4"] {
        let mut output = Vec::new();
        let copied = io::copy(&mut file.as_bytes().take(7), &mut output)?;
        println!("{copied} {:?}", String::from_utf8_lossy(&output));
    }
    Ok(())
}
~~~

~~~text
7 "CL-4821"
4 "CL-4"
~~~

After the head has gone out, you cannot change the status to an error. Return an ~Err~, and the caller closes the connection. The client then sees fewer bytes than announced and knows that the download is incomplete.`,
task: ['Make `send_file` copy the file in pieces instead of collecting it first', 'Send at most `length` bytes of the file', 'Return `UnexpectedEof` when the file ends before `length`'],
starter: String.raw`use std::io::{self, Read, Write};

fn send_file(output: &mut impl Write, length: u64, file: &mut impl Read) -> io::Result<()> {
    let mut all = Vec::new();
    file.read_to_end(&mut all)?;
    write!(output, "HTTP/1.1 200 OK\r\nContent-Length: {length}\r\n\r\n")?;
    output.write_all(&all)
}

fn main() -> io::Result<()> {
    let mut file: &[u8] = b"CL-4821@NORTH";
    let mut output = Vec::new();
    send_file(&mut output, 13, &mut file)?;
    println!("{:?}", String::from_utf8_lossy(&output));
    Ok(())
}
`,
tests: String.raw`#[derive(Default)]
struct Meter {
    bytes: Vec<u8>,
    largest: usize,
}

impl Write for Meter {
    fn write(&mut self, buf: &[u8]) -> io::Result<usize> {
        self.largest = self.largest.max(buf.len());
        self.bytes.extend_from_slice(buf);
        Ok(buf.len())
    }

    fn flush(&mut self) -> io::Result<()> {
        Ok(())
    }
}

fn send(length: u64, mut file: &[u8]) -> (io::Result<()>, Meter) {
    let mut output = Meter::default();
    let result = send_file(&mut output, length, &mut file);
    (result, output)
}

#[test]
fn sends_head_and_file() {
    let (result, output) = send(5, b"NORTH");
    result.unwrap();
    assert_eq!(output.bytes, b"HTTP/1.1 200 OK\r\nContent-Length: 5\r\n\r\nNORTH");
}

#[test]
fn stops_at_the_announced_length() {
    let (result, output) = send(5, b"NORTH and more");
    result.unwrap();
    assert!(output.bytes.ends_with(b"\r\n\r\nNORTH"));
}

#[test]
fn reports_a_short_file() {
    let (result, _) = send(9, b"NORTH");
    assert_eq!(result.unwrap_err().kind(), io::ErrorKind::UnexpectedEof);
}

#[test]
fn sends_a_large_file_in_pieces() {
    let file = vec![b'x'; 1_000_000];
    let (result, output) = send(1_000_000, &file);
    result.unwrap();
    assert!(output.bytes.ends_with(&file));
    assert!(output.largest <= 65_536, "one write of {} bytes", output.largest);
}

#[test]
fn sends_an_empty_file() {
    let (result, output) = send(0, b"");
    result.unwrap();
    assert!(output.bytes.ends_with(b"Content-Length: 0\r\n\r\n"));
}`,
solution: String.raw`use std::io::{self, Read, Write};

fn send_file(output: &mut impl Write, length: u64, file: &mut impl Read) -> io::Result<()> {
    write!(output, "HTTP/1.1 200 OK\r\nContent-Length: {length}\r\n\r\n")?;
    let copied = io::copy(&mut file.take(length), output)?;
    if copied < length {
        return Err(io::ErrorKind::UnexpectedEof.into());
    }
    Ok(())
}

fn main() -> io::Result<()> {
    let mut file: &[u8] = b"CL-4821@NORTH";
    let mut output = Vec::new();
    send_file(&mut output, 13, &mut file)?;
    println!("{:?}", String::from_utf8_lossy(&output));
    Ok(())
}
`,
expected: String.raw`"HTTP/1.1 200 OK\r\nContent-Length: 13\r\n\r\nCL-4821@NORTH"`,
hint: 'Write the head first. Then `io::copy` from `file.take(length)` and compare the number it returns with `length`.',
wrong: [['&mut file.take(length)', 'file'], ['if copied < length {', 'if copied > length {']],
snippets: [
{ compiles: true, stdout: String.raw`7 "CL-4821"
4 "CL-4"`, code: String.raw`use std::io::{self, Read};

fn main() -> io::Result<()> {
    for file in ["CL-4821 and more", "CL-4"] {
        let mut output = Vec::new();
        let copied = io::copy(&mut file.as_bytes().take(7), &mut output)?;
        println!("{copied} {:?}", String::from_utf8_lossy(&output));
    }
    Ok(())
}` } ] },

{ id: 'error-answer', bin: 'http04_12_error_answer', title: 'From an error to an answer', type: 'code', kind: 'step', difficulty: 6,
body: String.raw`A handler can fail in several ways, and every failure still needs an answer. Writing the status by hand at each failing line repeats the same choices all over the server. Instead, let the handler return ~Result<Response, AppError>~ and leave it early with ~?~:

~~~rust
fn hub_of(code: &str) -> Result<&'static str, String> {
    if code == "CL-4821" { Ok("NORTH") } else { Err(format!("no row for {code}")) }
}

fn label(code: &str) -> Result<String, String> {
    let hub = hub_of(code)?;
    Ok(format!("{code}@{hub}"))
}

fn main() {
    println!("{:?}", label("CL-4821"));
    println!("{:?}", label("CL-7"));
}
~~~

~~~text
Ok("CL-4821@NORTH")
Err("no row for CL-7")
~~~

A single ~impl From<AppError> for Response~ then turns any error into an answer, and one function around the handler applies it.

This is also the place to decide what a stranger may see. A database message can hold table names, file paths or a whole query, which helps an attacker and means nothing to a courier. Write such details to the **log**, where your team can read them. Send the client a general text with the ~500~ status. A mistake of the client is different: telling it what was wrong helps it to fix the request.

Here the log is a ~Vec<String>~ that the caller passes in, so a test can look inside it.`,
task: ['A support ticket shows a SQL query on a public tracking page', 'Give `BadCode` 400, `UnknownParcel` 404 and `Database` 500', 'Keep the database message out of the body', 'Push the message of a database error to `log`, and nothing for the other errors'],
starter: String.raw`#[derive(Debug)]
enum AppError {
    BadCode,
    UnknownParcel,
    Database(String),
}

struct Response {
    status: u16,
    body: Vec<u8>,
}

impl Response {
    fn new(status: u16, text: &str) -> Response {
        Response { status, body: text.as_bytes().to_vec() }
    }
}

// Stands in for the parcel database.
fn hub_of(code: &str) -> Result<&'static str, AppError> {
    match code {
        "CL-4821" => Ok("NORTH"),
        "CL-0000" => Err(AppError::Database("SELECT hub FROM parcels: disk full".to_string())),
        _ => Err(AppError::UnknownParcel),
    }
}

fn lookup(path: &str) -> Result<Response, AppError> {
    let code = path.strip_prefix("/parcels/").ok_or(AppError::BadCode)?;
    let hub = hub_of(code)?;
    Ok(Response::new(200, hub))
}

impl From<AppError> for Response {
    fn from(error: AppError) -> Response {
        Response::new(500, &format!("{error:?}"))
    }
}

fn handle(path: &str, log: &mut Vec<String>) -> Response {
    lookup(path).unwrap_or_else(Response::from)
}

fn main() {
    let mut log = Vec::new();
    for path in ["/parcels/CL-4821", "/parcels/CL-0000"] {
        let response = handle(path, &mut log);
        println!("{} {}", response.status, String::from_utf8_lossy(&response.body));
    }
    println!("log: {log:?}");
}
`,
tests: String.raw`fn ask(path: &str) -> (u16, String, Vec<String>) {
    let mut log = Vec::new();
    let response = handle(path, &mut log);
    (response.status, String::from_utf8(response.body).unwrap(), log)
}

#[test]
fn answers_a_known_parcel() {
    assert_eq!(ask("/parcels/CL-4821"), (200, "NORTH".to_string(), Vec::new()));
}

#[test]
fn blames_the_client_for_its_mistakes() {
    let (status, _, log) = ask("/vans/3");
    assert_eq!((status, log.len()), (400, 0));
    let (status, _, log) = ask("/parcels/CL-9999");
    assert_eq!((status, log.len()), (404, 0));
}

#[test]
fn hides_the_database_message() {
    let (status, body, _) = ask("/parcels/CL-0000");
    assert_eq!(status, 500);
    assert!(!body.contains("SELECT") && !body.contains("disk"), "{body}");
}

#[test]
fn logs_the_database_message() {
    let (_, _, log) = ask("/parcels/CL-0000");
    assert_eq!(log.len(), 1);
    assert!(log[0].contains("SELECT hub FROM parcels: disk full"), "{log:?}");
}`,
solution: String.raw`#[derive(Debug)]
enum AppError {
    BadCode,
    UnknownParcel,
    Database(String),
}

struct Response {
    status: u16,
    body: Vec<u8>,
}

impl Response {
    fn new(status: u16, text: &str) -> Response {
        Response { status, body: text.as_bytes().to_vec() }
    }
}

// Stands in for the parcel database.
fn hub_of(code: &str) -> Result<&'static str, AppError> {
    match code {
        "CL-4821" => Ok("NORTH"),
        "CL-0000" => Err(AppError::Database("SELECT hub FROM parcels: disk full".to_string())),
        _ => Err(AppError::UnknownParcel),
    }
}

fn lookup(path: &str) -> Result<Response, AppError> {
    let code = path.strip_prefix("/parcels/").ok_or(AppError::BadCode)?;
    let hub = hub_of(code)?;
    Ok(Response::new(200, hub))
}

impl From<AppError> for Response {
    fn from(error: AppError) -> Response {
        match error {
            AppError::BadCode => Response::new(400, "bad tracking path"),
            AppError::UnknownParcel => Response::new(404, "no such parcel"),
            AppError::Database(_) => Response::new(500, "something went wrong on our side"),
        }
    }
}

fn handle(path: &str, log: &mut Vec<String>) -> Response {
    lookup(path).unwrap_or_else(|error| {
        if let AppError::Database(detail) = &error {
            log.push(detail.clone());
        }
        Response::from(error)
    })
}

fn main() {
    let mut log = Vec::new();
    for path in ["/parcels/CL-4821", "/parcels/CL-0000"] {
        let response = handle(path, &mut log);
        println!("{} {}", response.status, String::from_utf8_lossy(&response.body));
    }
    println!("log: {log:?}");
}
`,
expected: String.raw`200 NORTH
500 something went wrong on our side
log: ["SELECT hub FROM parcels: disk full"]`,
hint: 'Match on the error in `from`. In `handle`, a closure given to `unwrap_or_else` can look at the error by reference before it converts it.',
wrong: [['log.push(detail.clone());', 'let _ = detail;'], ['AppError::UnknownParcel => Response::new(404, "no such parcel"),', 'AppError::UnknownParcel => Response::new(400, "no such parcel"),'], ['AppError::Database(_) => Response::new(500, "something went wrong on our side"),', 'AppError::Database(detail) => Response::new(500, &detail),']],
snippets: [
{ compiles: true, stdout: String.raw`Ok("CL-4821@NORTH")
Err("no row for CL-7")`, code: String.raw`fn hub_of(code: &str) -> Result<&'static str, String> {
    if code == "CL-4821" { Ok("NORTH") } else { Err(format!("no row for {code}")) }
}

fn label(code: &str) -> Result<String, String> {
    let hub = hub_of(code)?;
    Ok(format!("{code}@{hub}"))
}

fn main() {
    println!("{:?}", label("CL-4821"));
    println!("{:?}", label("CL-7"));
}` } ] },

  ],
  challenges: [

{ id: 'router', bin: 'http04_13_router', title: 'Route, or say why not', type: 'code', kind: 'challenge', difficulty: 7,
body: String.raw`Noor wants the server to tell a wrong path from a wrong method. Your function is ~route(routes, method, path)~. Each route is a pair of method and exact path, and a trailing slash makes a different path. Return the index of the chosen route, or the answer to send.

1. The first route with this method and path wins.
2. For ~HEAD~ without such a route, use the first ~GET~ route of the path.
3. A path that no route has gives ~404~.
4. Otherwise give ~405~ with one ~Allow~ header. It lists each method of this path once, in table order, separated by a comma and a space. If the path has ~GET~ and no ~HEAD~ route, put ~HEAD~ directly after ~GET~.

The request parser has already answered unknown methods with ~501~. RFC 9110 requires ~Allow~ in a ~405~ answer.`,
starter: String.raw`#[derive(Debug, Clone, Copy, PartialEq)]
enum Method {
    Get,
    Head,
    Post,
    Put,
    Delete,
}

impl Method {
    fn name(self) -> &'static str {
        match self {
            Method::Get => "GET",
            Method::Head => "HEAD",
            Method::Post => "POST",
            Method::Put => "PUT",
            Method::Delete => "DELETE",
        }
    }
}

struct Response {
    status: u16,
    headers: Vec<(String, String)>,
}

impl Response {
    fn new(status: u16) -> Response {
        Response { status, headers: Vec::new() }
    }

    fn header(mut self, name: &str, value: &str) -> Response {
        self.headers.push((name.to_string(), value.to_string()));
        self
    }
}

fn route(routes: &[(Method, &str)], method: Method, path: &str) -> Result<usize, Response> {
    todo!()
}

fn main() {
    let routes = [(Method::Get, "/parcels/CL-4821"), (Method::Post, "/scans"), (Method::Put, "/vans/3"), (Method::Delete, "/vans/3")];
    for (method, path) in [(Method::Head, "/parcels/CL-4821"), (Method::Get, "/vans/3")] {
        match route(&routes, method, path) {
            Ok(index) => println!("route {index}"),
            Err(response) => println!("{} {:?}", response.status, response.headers),
        }
    }
}
`,
tests: String.raw`const ROUTES: &[(Method, &str)] = &[
    (Method::Get, "/parcels/CL-4821"),
    (Method::Post, "/scans"),
    (Method::Get, "/vans/3"),
    (Method::Delete, "/vans/3"),
    (Method::Delete, "/vans/3"),
    (Method::Get, "/logo"),
    (Method::Head, "/logo"),
    (Method::Put, "/notes"),
    (Method::Get, "/notes"),
    (Method::Post, "/notes"),
];

fn found(method: Method, path: &str) -> Option<usize> {
    route(ROUTES, method, path).ok()
}

fn refused(method: Method, path: &str) -> (u16, Vec<(String, String)>) {
    let response = route(ROUTES, method, path).expect_err("no route expected");
    (response.status, response.headers)
}

fn allow(value: &str) -> (u16, Vec<(String, String)>) {
    (405, vec![("Allow".to_string(), value.to_string())])
}

#[test]
fn matches_method_and_path() {
    assert_eq!(found(Method::Post, "/scans"), Some(1));
    assert_eq!(found(Method::Delete, "/vans/3"), Some(3));
    assert_eq!(found(Method::Post, "/notes"), Some(9));
}

#[test]
fn does_not_know_other_paths() {
    for path in ["/vans", "/vans/3/", "/SCANS", "/"] {
        assert_eq!(refused(Method::Get, path), (404, Vec::new()), "{path}");
    }
}

#[test]
fn head_falls_back_to_get() {
    assert_eq!(found(Method::Head, "/parcels/CL-4821"), Some(0));
    assert_eq!(found(Method::Head, "/vans/3"), Some(2));
}

#[test]
fn its_own_head_route_wins() {
    assert_eq!(found(Method::Head, "/logo"), Some(6));
}

#[test]
fn lists_each_method_once() {
    assert_eq!(refused(Method::Put, "/vans/3"), allow("GET, HEAD, DELETE"));
}

#[test]
fn does_not_add_head_twice() {
    assert_eq!(refused(Method::Post, "/logo"), allow("GET, HEAD"));
}

#[test]
fn puts_head_after_get() {
    assert_eq!(refused(Method::Delete, "/notes"), allow("PUT, GET, HEAD, POST"));
}

#[test]
fn head_needs_a_get_to_fall_back_on() {
    assert_eq!(refused(Method::Head, "/scans"), allow("POST"));
}`,
solution: String.raw`#[derive(Debug, Clone, Copy, PartialEq)]
enum Method {
    Get,
    Head,
    Post,
    Put,
    Delete,
}

impl Method {
    fn name(self) -> &'static str {
        match self {
            Method::Get => "GET",
            Method::Head => "HEAD",
            Method::Post => "POST",
            Method::Put => "PUT",
            Method::Delete => "DELETE",
        }
    }
}

struct Response {
    status: u16,
    headers: Vec<(String, String)>,
}

impl Response {
    fn new(status: u16) -> Response {
        Response { status, headers: Vec::new() }
    }

    fn header(mut self, name: &str, value: &str) -> Response {
        self.headers.push((name.to_string(), value.to_string()));
        self
    }
}

fn route(routes: &[(Method, &str)], method: Method, path: &str) -> Result<usize, Response> {
    let find = |wanted: Method| routes.iter().position(|&(m, p)| m == wanted && p == path);
    if let Some(index) = find(method) {
        return Ok(index);
    }
    if method == Method::Head && let Some(index) = find(Method::Get) {
        return Ok(index);
    }
    let mut allowed = Vec::new();
    for &(m, p) in routes {
        if p == path && !allowed.contains(&m) {
            allowed.push(m);
        }
    }
    if allowed.is_empty() {
        return Err(Response::new(404));
    }
    if !allowed.contains(&Method::Head)
        && let Some(at) = allowed.iter().position(|&m| m == Method::Get)
    {
        allowed.insert(at + 1, Method::Head);
    }
    let names: Vec<&str> = allowed.iter().map(|m| m.name()).collect();
    Err(Response::new(405).header("Allow", &names.join(", ")))
}

fn main() {
    let routes = [(Method::Get, "/parcels/CL-4821"), (Method::Post, "/scans"), (Method::Put, "/vans/3"), (Method::Delete, "/vans/3")];
    for (method, path) in [(Method::Head, "/parcels/CL-4821"), (Method::Get, "/vans/3")] {
        match route(&routes, method, path) {
            Ok(index) => println!("route {index}"),
            Err(response) => println!("{} {:?}", response.status, response.headers),
        }
    }
}
`,
expected: String.raw`route 0
405 [("Allow", "PUT, DELETE")]`,
hint: 'Try the exact match first, then the `HEAD` fallback. Only after both fail, collect the methods of the path. An empty collection tells you which status to send.',
wrong: [['if p == path && !allowed.contains(&m) {', 'if p == path {'], ['allowed.insert(at + 1, Method::Head);', 'let _ = at;\n        allowed.push(Method::Head);'], ['if method == Method::Head && let Some(index) = find(Method::Get) {', 'if false && let Some(index) = find(Method::Get) {']],
snippets: [
 ] },

{ id: 'accept', bin: 'http04_14_accept', title: 'Send what the client accepts', type: 'code', kind: 'challenge', difficulty: 8,
body: String.raw`Pim's tracking data comes as a page or as JSON, and the ~Accept~ header says what a client prefers. Return the index of the best offer:

~choose(accept: Option<&str>, offers: &[&str]) -> Option<usize>~

- No header gives the first offer.
- Commas separate members: a range (~type/subtype~, ~type/*~ or ~*/*~), then parameters after ~;~. Trim spaces and tabs. Ignore case.
- Only ~q~ matters: ~0~ or ~1~, optionally a dot and up to three digits, at most 1. The default is 1, and the first ~q~ counts.
- Skip a whole member with a bad ~q~ or range: no slash, a second slash, an empty side, a space inside, or ~*/json~.
- Each offer takes the ~q~ of its most specific matching range, the first among equals.
- Unmatched offers and ~q=0~ are out. The highest ~q~ wins, ties go to the earlier offer.

These are RFC 9110 rules, simplified.`,
starter: String.raw`fn choose(accept: Option<&str>, offers: &[&str]) -> Option<usize> {
    todo!()
}

fn main() {
    let offers = ["text/html", "application/json"];
    println!("{:?}", choose(Some("application/json, text/html;q=0.8"), &offers));
    println!("{:?}", choose(Some("image/png"), &offers));
}
`,
tests: String.raw`const OFFERS: [&str; 3] = ["text/html", "application/json", "text/plain"];

fn pick(accept: &str) -> Option<usize> {
    choose(Some(accept), &OFFERS)
}

#[test]
fn takes_the_first_offer_without_a_header() {
    assert_eq!(choose(None, &OFFERS), Some(0));
    assert_eq!(choose(None, &[]), None);
    assert_eq!(pick(""), None);
}

#[test]
fn prefers_the_higher_quality() {
    assert_eq!(pick("text/html;q=0.8, application/json"), Some(1));
    assert_eq!(pick("text/html;q=0.001, text/plain;q=0.002"), Some(2));
    assert_eq!(pick("image/png"), None);
}

#[test]
fn understands_wildcards() {
    assert_eq!(pick("*/*"), Some(0));
    assert_eq!(pick("application/*"), Some(1));
}

#[test]
fn lets_the_specific_range_win() {
    assert_eq!(pick("text/*;q=0.9, text/html;q=0.1, */*;q=0.5"), Some(2));
    assert_eq!(pick("text/html;q=0.2, text/html;q=1, application/json;q=0.5"), Some(1));
}

#[test]
fn leaves_out_quality_zero() {
    assert_eq!(pick("*/*, text/html;q=0"), Some(1));
    assert_eq!(pick("*/*;q=0.000"), None);
}

#[test]
fn breaks_ties_by_offer_order() {
    assert_eq!(pick("text/plain, application/json"), Some(1));
}

#[test]
fn ignores_case_spaces_and_other_parameters() {
    assert_eq!(pick(" TEXT/Plain ;\tcharset=utf-8 ; Q=1. , text/html;q=0.5"), Some(2));
    assert_eq!(pick("application/json;q=0.5;q=1, text/plain;q=0.7"), Some(2));
}

#[test]
fn skips_a_bad_quality() {
    for bad in ["1.5", "1.001", "0.1234", ".5", "2", "+1", "0.+5", "x", ""] {
        let accept = format!("text/html;q={bad}, text/plain;q=0.1");
        assert_eq!(pick(&accept), Some(2), "{bad:?}");
    }
}

#[test]
fn skips_a_bad_range() {
    for bad in ["text", "/html", "text/", "*/html", "text /html", "text/html/x"] {
        let accept = format!("{bad}, application/json;q=0.1");
        assert_eq!(pick(&accept), Some(1), "{bad:?}");
    }
}`,
solution: String.raw`// A quality value in thousandths, so that no floating point is needed.
fn quality(text: &str) -> Option<u16> {
    let (whole, fraction) = text.split_once('.').unwrap_or((text, ""));
    if fraction.len() > 3 || !fraction.bytes().all(|b| b.is_ascii_digit()) {
        return None;
    }
    let thousandths: u16 = format!("{fraction:0<3}").parse().ok()?;
    match whole {
        "0" => Some(thousandths),
        "1" if thousandths == 0 => Some(1000),
        _ => None,
    }
}

fn member(text: &str) -> Option<(&str, &str, u16)> {
    let trim = [' ', '\t'];
    let mut parts = text.split(';').map(|part| part.trim_matches(trim));
    let (kind, sub) = parts.next()?.split_once('/')?;
    let bad = |side: &str| side.is_empty() || side.contains([' ', '\t', '/']);
    if bad(kind) || bad(sub) || (kind == "*" && sub != "*") {
        return None;
    }
    let weight = parts
        .filter_map(|part| part.split_once('='))
        .find(|(name, _)| name.trim_end_matches(trim).eq_ignore_ascii_case("q"));
    let q = match weight {
        Some((_, value)) => quality(value.trim_start_matches(trim))?,
        None => 1000,
    };
    Some((kind, sub, q))
}

fn choose(accept: Option<&str>, offers: &[&str]) -> Option<usize> {
    let Some(accept) = accept else {
        return (!offers.is_empty()).then_some(0);
    };
    let ranges: Vec<_> = accept.split(',').filter_map(member).collect();
    let mut best: Option<(usize, u16)> = None;
    for (index, offer) in offers.iter().enumerate() {
        let Some((kind, sub)) = offer.split_once('/') else { continue };
        let mut found: Option<(u8, u16)> = None;
        for &(range_kind, range_sub, q) in &ranges {
            let rank = if range_kind == "*" {
                0
            } else if !range_kind.eq_ignore_ascii_case(kind) {
                continue;
            } else if range_sub == "*" {
                1
            } else if range_sub.eq_ignore_ascii_case(sub) {
                2
            } else {
                continue;
            };
            if found.is_none_or(|(old, _)| rank > old) {
                found = Some((rank, q));
            }
        }
        if let Some((_, q)) = found
            && q > 0
            && best.is_none_or(|(_, old)| q > old)
        {
            best = Some((index, q));
        }
    }
    best.map(|(index, _)| index)
}

fn main() {
    let offers = ["text/html", "application/json"];
    println!("{:?}", choose(Some("application/json, text/html;q=0.8"), &offers));
    println!("{:?}", choose(Some("image/png"), &offers));
}
`,
expected: String.raw`Some(1)
None`,
hint: 'Parse every member into type, subtype and a quality in thousandths. Then, for each offer, rank the matching ranges: exact above `type/*` above `*/*`.',
wrong: [['rank > old', 'rank >= old'], ['&& q > 0\n', '&& true\n'], ['best.is_none_or(|(_, old)| q > old)', 'best.is_none_or(|(_, old)| q >= old)']],
snippets: [
 ] },

  ],
} satisfies Chapter;
