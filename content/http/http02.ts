import type { Chapter } from '../../src/lib/course/types.ts';

export default {
  id: 'http02',
  title: 'A request as a Rust type',
  summary: 'Turn the request line and headers into types, with an error for each bad input.',
  lessons: [

{ id: 'request-line', bin: 'http02_01_request_line', title: "Split the request line", type: 'code', kind: 'step', difficulty: 4,
body: String.raw`Your server can now collect the lines of a request, but to the program they are still bytes. Noor wants it to know that a scanner asked to read a parcel, so the first line has to come apart.

RFC 9112, in its Request Line section, gives the shape: a method, one space, a target, one space and a version. There are exactly three parts, with exactly one space between neighbours.

The same section says that a server **may** be lenient and split on any run of whitespace. It also warns what that costs. A request often passes through a proxy before it reaches you. If the proxy and your server cut one line at different places, an attacker can write a line that the proxy approves and your server reads as something else. So this server is strict.

~split~ on a byte slice helps with that, because it does not merge neighbouring separators:

~~~rust
let line: &[u8] = b"GET  /scans HTTP/1.1";
for part in line.split(|&byte| byte == b' ') {
    println!("{:?}", String::from_utf8_lossy(part));
}
~~~

~~~text
"GET"
""
"/scans"
"HTTP/1.1"
~~~

Two spaces leave an empty piece between them. That empty piece is your evidence that the line is wrong.

The function works on ~&[u8]~ and returns slices of the input, so nothing is copied and nothing has to be valid UTF-8 yet.`,
task: ["Make `split_request_line` accept only three non-empty parts with a single space between neighbours", "Return `None` for every other line, including one with a space at the start or the end", "Treat only the space as a separator, so a tab does not split anything"],
starter: String.raw`fn split_request_line(line: &[u8]) -> Option<[&[u8]; 3]> {
    let mut parts = line
        .split(|byte| byte.is_ascii_whitespace())
        .filter(|part| !part.is_empty());
    Some([parts.next()?, parts.next()?, parts.next()?])
}

fn main() {
    match split_request_line(b"GET /parcels/CL-4821 HTTP/1.1") {
        Some([method, target, version]) => {
            for part in [method, target, version] {
                println!("{}", String::from_utf8_lossy(part));
            }
        }
        None => println!("bad request line"),
    }
}
`,
tests: String.raw`fn refused(line: &str) {
    assert_eq!(split_request_line(line.as_bytes()), None, "{line:?}");
}

#[test]
fn splits_a_good_line() {
    let parts = split_request_line(b"POST /scans HTTP/1.1").unwrap();
    assert_eq!(parts, [&b"POST"[..], b"/scans", b"HTTP/1.1"]);
}

#[test]
fn refuses_extra_spaces() {
    refused("GET  /scans HTTP/1.1");
    refused(" GET /scans HTTP/1.1");
    refused("GET /scans HTTP/1.1 ");
}

#[test]
fn refuses_the_wrong_number_of_parts() {
    refused("");
    refused("GET /scans");
    refused("GET /parcels/CL 4821 HTTP/1.1");
}

#[test]
fn does_not_split_at_a_tab() {
    refused("GET\t/scans\tHTTP/1.1");
}

#[test]
fn refuses_an_empty_part() {
    refused("GET  HTTP/1.1");
}`,
solution: String.raw`fn split_request_line(line: &[u8]) -> Option<[&[u8]; 3]> {
    let mut parts = line.split(|&byte| byte == b' ');
    let method = parts.next()?;
    let target = parts.next()?;
    let version = parts.next()?;
    if parts.next().is_some() || method.is_empty() || target.is_empty() || version.is_empty() {
        return None;
    }
    Some([method, target, version])
}

fn main() {
    match split_request_line(b"GET /parcels/CL-4821 HTTP/1.1") {
        Some([method, target, version]) => {
            for part in [method, target, version] {
                println!("{}", String::from_utf8_lossy(part));
            }
        }
        None => println!("bad request line"),
    }
}
`,
expected: String.raw`GET
/parcels/CL-4821
HTTP/1.1`,
hint: "Split at the space only and keep the empty pieces. Take three, then make sure that no fourth piece follows and that none of the three is empty.",
wrong: [["line.split(|&byte| byte == b' ')", "line.splitn(3, |&byte| byte == b' ')"], ["parts.next().is_some() || ", ""], [" || method.is_empty() || target.is_empty() || version.is_empty()", ""]],
snippets: [
{ compiles: true, stdout: String.raw`"GET"
""
"/scans"
"HTTP/1.1"`, code: String.raw`fn main() {
    let line: &[u8] = b"GET  /scans HTTP/1.1";
    for part in line.split(|&byte| byte == b' ') {
        println!("{:?}", String::from_utf8_lossy(part));
    }
}` }] },

{ id: 'tokens', bin: 'http02_02_tokens', title: "Letters a name may use", type: 'code', kind: 'step', difficulty: 4,
body: String.raw`Mara's test tool once sent a header called ~Scan Time~, with a space in it, and the old server accepted it. Your parser should know which names are allowed before it trusts one.

Method names and header names are both **tokens**. RFC 9110 lists the bytes a token may contain and calls each of them a ~tchar~: the ASCII letters and digits, plus these fifteen marks.

~~~text
! # $ % & ' * + - . ^ _ ${'`'} | ~
~~~

A token has at least one of them. Everything else is out: spaces, control bytes, bytes above 127, and the delimiters such as ~:~, ~/~, ~(~ and the double quote. Delimiters are kept free because they mark where a name ends. A name that could hold a colon would make ~Host: depot~ impossible to cut apart.

In Rust, ~matches!~ tests a byte against a list of patterns, and ~|~ separates the alternatives. A byte literal looks like ~b'+'~.

One detail needs care. ~all~ asks whether every item passes, and for no items the answer is yes:

~~~rust
let name: &[u8] = b"";
println!("{}", name.iter().all(|byte| byte.is_ascii_alphanumeric()));
~~~

~~~text
true
~~~

So an empty name slips through unless you check for it separately.`,
task: ["Make `is_token` return `true` only for a non-empty run of `tchar` bytes", "Allow ASCII letters, digits and the fifteen marks listed above"],
starter: String.raw`fn is_token(bytes: &[u8]) -> bool {
    bytes.iter().all(|byte| byte.is_ascii_graphic())
}

fn main() {
    for name in ["GET", "Content-Length", "Host:"] {
        println!("{name} {}", is_token(name.as_bytes()));
    }
}
`,
tests: String.raw`#[test]
fn accepts_common_names() {
    for name in ["GET", "Host", "Content-Length", "X-Scan-2"] {
        assert!(is_token(name.as_bytes()), "{name}");
    }
}

#[test]
fn accepts_all_the_marks() {
    assert!(is_token(b"!#$%&'*+-.^_${'`'}|~"));
}

#[test]
fn refuses_the_delimiters() {
    for &byte in b"\"(),/:;<=>?@[\\]{}" {
        assert!(!is_token(&[b'a', byte]), "{}", byte as char);
    }
}

#[test]
fn refuses_spaces_controls_and_high_bytes() {
    for byte in [b' ', b'\t', b'\r', 0, 127, 200] {
        assert!(!is_token(&[b'a', byte]), "{byte}");
    }
}

#[test]
fn refuses_an_empty_name() {
    assert!(!is_token(b""));
}`,
solution: String.raw`fn is_token(bytes: &[u8]) -> bool {
    !bytes.is_empty()
        && bytes.iter().all(|&byte| {
            byte.is_ascii_alphanumeric()
                || matches!(byte, b'!' | b'#' | b'$' | b'%' | b'&' | b'\'' | b'*' | b'+')
                || matches!(byte, b'-' | b'.' | b'^' | b'_' | b'${'`'}' | b'|' | b'~')
        })
}

fn main() {
    for name in ["GET", "Content-Length", "Host:"] {
        println!("{name} {}", is_token(name.as_bytes()));
    }
}
`,
expected: String.raw`GET true
Content-Length true
Host: false`,
hint: "Combine `is_ascii_alphanumeric` with a `matches!` on the marks, and check `is_empty` first. The single quote is written `b'\\''`.",
wrong: [["!bytes.is_empty()\n        && ", ""], ["bytes.iter().all(", "bytes.iter().any("], ["byte.is_ascii_alphanumeric()", "byte.is_ascii_graphic()"]],
snippets: [
{ compiles: true, stdout: String.raw`true`, code: String.raw`fn main() {
    let name: &[u8] = b"";
    println!("{}", name.iter().all(|byte| byte.is_ascii_alphanumeric()));
}` }] },

{ id: 'method', bin: 'http02_03_method', title: "A type for the method", type: 'code', kind: 'step', difficulty: 5,
body: String.raw`The first part of the request line says what the client wants done. You could keep it as a ~String~ and compare text wherever it matters. The compiler then has no idea which texts make sense:

~~~rust
let method = "DELETE";
if method == "DELTE" {
    println!("removing");
} else {
    println!("nothing happened");
}
~~~

~~~text
nothing happened
~~~

The typo compiles and the branch never runs. With an enum, a misspelled variant does not compile:

~~~text
error[E0599]: no variant, associated function, or constant named ${'`'}Delte${'`'} found for enum ${'`'}Method${'`'} in the current scope
~~~

A ~match~ on the enum also forces you to handle each variant, so adding one later shows you every place to update.

Clients can send methods that your server has never heard of, and they are still valid HTTP. An ~Other(String)~ variant keeps the name, so the server can log it and choose an answer. Only a token qualifies. Anything else is not a method at all.

RFC 9110 says that method names are **case-sensitive**. ~get~ is not ~GET~, it is some other method that happens to look similar. Upper-casing the input would make your server act on a request that a proxy in front of it treated as unknown.`,
task: ["Complete `Method::parse` for the five known names, spelled exactly", "Put any other token into `Method::Other`", "Return `None` for bytes that are not a token"],
starter: String.raw`#[derive(Debug, PartialEq)]
enum Method {
    Get,
    Head,
    Post,
    Put,
    Delete,
    Other(String),
}

fn is_token(bytes: &[u8]) -> bool {
    !bytes.is_empty()
        && bytes.iter().all(|&byte| {
            byte.is_ascii_alphanumeric()
                || matches!(byte, b'!' | b'#' | b'$' | b'%' | b'&' | b'\'' | b'*' | b'+')
                || matches!(byte, b'-' | b'.' | b'^' | b'_' | b'${'`'}' | b'|' | b'~')
        })
}

impl Method {
    fn parse(bytes: &[u8]) -> Option<Method> {
        let name = String::from_utf8_lossy(bytes).to_ascii_uppercase();
        Some(match name.as_str() {
            "GET" => Method::Get,
            _ => Method::Other(name),
        })
    }

    fn name(&self) -> &str {
        match self {
            Method::Get => "GET",
            Method::Head => "HEAD",
            Method::Post => "POST",
            Method::Put => "PUT",
            Method::Delete => "DELETE",
            Method::Other(name) => name,
        }
    }
}

fn main() {
    for bytes in [&b"GET"[..], b"get", b"PATCH", b"G T"] {
        match Method::parse(bytes) {
            Some(method) => println!("{method:?} is sent as {}", method.name()),
            None => println!("not a method"),
        }
    }
}
`,
tests: String.raw`#[test]
fn knows_the_five_methods() {
    let known = [Method::Get, Method::Head, Method::Post, Method::Put, Method::Delete];
    for method in known {
        assert_eq!(Method::parse(method.name().as_bytes()), Some(method));
    }
}

#[test]
fn keeps_an_unknown_method() {
    assert_eq!(Method::parse(b"PATCH"), Some(Method::Other("PATCH".to_string())));
}

#[test]
fn is_case_sensitive() {
    assert_eq!(Method::parse(b"get"), Some(Method::Other("get".to_string())));
    assert_eq!(Method::parse(b"Post"), Some(Method::Other("Post".to_string())));
}

#[test]
fn refuses_what_is_not_a_token() {
    for bytes in [&b""[..], b"G T", b"GET:", b"G\xff"] {
        assert_eq!(Method::parse(bytes), None, "{bytes:?}");
    }
}`,
solution: String.raw`#[derive(Debug, PartialEq)]
enum Method {
    Get,
    Head,
    Post,
    Put,
    Delete,
    Other(String),
}

fn is_token(bytes: &[u8]) -> bool {
    !bytes.is_empty()
        && bytes.iter().all(|&byte| {
            byte.is_ascii_alphanumeric()
                || matches!(byte, b'!' | b'#' | b'$' | b'%' | b'&' | b'\'' | b'*' | b'+')
                || matches!(byte, b'-' | b'.' | b'^' | b'_' | b'${'`'}' | b'|' | b'~')
        })
}

impl Method {
    fn parse(bytes: &[u8]) -> Option<Method> {
        Some(match bytes {
            b"GET" => Method::Get,
            b"HEAD" => Method::Head,
            b"POST" => Method::Post,
            b"PUT" => Method::Put,
            b"DELETE" => Method::Delete,
            _ if is_token(bytes) => Method::Other(String::from_utf8(bytes.to_vec()).ok()?),
            _ => return None,
        })
    }

    fn name(&self) -> &str {
        match self {
            Method::Get => "GET",
            Method::Head => "HEAD",
            Method::Post => "POST",
            Method::Put => "PUT",
            Method::Delete => "DELETE",
            Method::Other(name) => name,
        }
    }
}

fn main() {
    for bytes in [&b"GET"[..], b"get", b"PATCH", b"G T"] {
        match Method::parse(bytes) {
            Some(method) => println!("{method:?} is sent as {}", method.name()),
            None => println!("not a method"),
        }
    }
}
`,
expected: String.raw`Get is sent as GET
Other("get") is sent as get
Other("PATCH") is sent as PATCH
not a method`,
hint: "You can match the byte slice against literals such as `b\"GET\"`. A guard arm with `is_token` comes after the known names.",
wrong: [["Some(match bytes {", "Some(match bytes.to_ascii_uppercase().as_slice() {"], ["_ if is_token(bytes) =>", "_ if is_token(bytes) || !bytes.is_empty() =>"], ["b\"HEAD\" => Method::Head,", "b\"HEAD\" => Method::Get,"]],
snippets: [
{ compiles: true, stdout: String.raw`nothing happened`, code: String.raw`fn main() {
    let method = "DELETE";
    if method == "DELTE" {
        println!("removing");
    } else {
        println!("nothing happened");
    }
}` },
{ compiles: false, errorCode: "E0599", code: String.raw`#[derive(PartialEq)]
enum Method {
    Delete,
}

fn main() {
    let method = Method::Delete;
    if method == Method::Delte {
        println!("removing");
    }
}` }] },

{ id: 'safe-methods', bin: 'http02_04_safe_methods', title: "Which requests can be sent twice", type: 'quiz', kind: 'step', difficulty: 4,
body: String.raw`A courier's scanner loses signal right after sending a request. No answer arrives. Did the server get it? The scanner cannot tell, so Noor asks which requests it may simply send again.

RFC 9110 answers with two properties of methods.

A method is **safe** when the client asks for nothing to change. ~GET~ and ~HEAD~ are safe, and so are ~OPTIONS~ and ~TRACE~. A server may still write a log line, because the client did not ask for that.

A method is **idempotent** when several identical requests are meant to have the same effect as one. All safe methods are, and so are ~PUT~ and ~DELETE~. ~POST~ is neither.

~~~rust
use std::collections::HashSet;

fn main() {
    let mut delivered = HashSet::new();
    let mut scans = Vec::new();
    for _ in 0..2 {
        delivered.insert("CL-4821");
        scans.push("CL-4821@NORTH");
    }
    println!("{} delivered, {} scans", delivered.len(), scans.len());
}
~~~

~~~text
1 delivered, 2 scans
~~~

Putting a value into a set twice changes nothing the second time. Appending to a list records it twice.

A client may retry an idempotent request on its own after a lost connection. It should not do that with ~POST~, unless it knows that repeating this particular request is harmless, or that the first one was never applied.

These are promises about what a method **means**. Your handlers have to keep them, because nothing checks the code for you.`,
question: "The signal drops before any answer arrives. Which request may the scanner resend without knowing anything more about the server?",
options: ["`POST /scans`, which adds a scan to the history", "`PUT /parcels/CL-4821/hub`, which sets the current hub", "`POST /parcels`, which registers a new parcel", "None, because a lost answer forbids any retry"],
answer: 1,
explain: "`PUT` is idempotent. Setting the hub to the same value twice leaves the server as one request would, whether or not the first one arrived.",
why: ["A second `POST` may record the same scan again.", null, "A second `POST` may register the parcel twice.", "Idempotent methods exist so that a client can retry after exactly this kind of failure."],
more: [{
question: "A `DELETE` succeeds, its answer is lost, and the retry is answered with \"not found\". What does that say about `DELETE`?",
options: ["It is not idempotent, because the two answers differ", "It is safe, because the retry changed nothing", "It is still idempotent, because the effect is the same", "It should have been sent as a `GET` instead"],
answer: 2,
explain: "Idempotence is about the intended effect on the server. The record is gone after one request and after two, even if the second answer differs.",
why: ["RFC 9110 says that the response to a retry might differ.", "Safe means that no change is asked for, and removing a record is a change.", null, "`GET` is safe, so it must not be used to remove anything."],
}],
snippets: [
{ compiles: true, stdout: String.raw`1 delivered, 2 scans`, code: String.raw`use std::collections::HashSet;

fn main() {
    let mut delivered = HashSet::new();
    let mut scans = Vec::new();
    for _ in 0..2 {
        delivered.insert("CL-4821");
        scans.push("CL-4821@NORTH");
    }
    println!("{} delivered, {} scans", delivered.len(), scans.len());
}` }] },

{ id: 'target', bin: 'http02_05_target', title: "Path and query", type: 'code', kind: 'step', difficulty: 5,
body: String.raw`Pim's tracking page asks for ~/parcels/CL-4821?full=1~. The part before the question mark is the **path**, which names a thing. The part after it is the **query**, which adds details to the request.

This shape is called the **origin form** in RFC 9112, and it is what a client sends straight to a server. It starts with ~/~. A part after ~#~, the fragment, stays in the browser and is never sent. Spaces, control bytes and bytes above 127 cannot appear either, since a URI writes them in an encoded form. The same RFC says a server must also accept a full URL as the target, the form meant for proxies. This course handles only the origin form, which is what the scanners send.

The query begins at the **first** question mark. Later ones are ordinary characters inside it. ~split_once~ does exactly that:

~~~rust
println!("{:?}", "/search?q=why?".split_once('?'));
println!("{:?}", "/search?".split_once('?'));
println!("{:?}", "/search".split_once('?'));
~~~

~~~text
Some(("/search", "q=why?"))
Some(("/search", ""))
None
~~~

Compare the last two lines. A target that ends in ~?~ has an **empty** query, and a target without the mark has **no** query. ~Option<String>~ keeps them apart, as ~Some("")~ and ~None~. They are different URIs, so a server should not blur them.

Both parts stay percent-encoded here. Decoding comes next.`,
task: ["Make `Target::parse` return `None` unless the bytes start with `/`", "Also refuse `#` and anything that is not a visible ASCII character", "Split at the first `?`, and keep an empty query different from a missing one"],
starter: String.raw`#[derive(Debug, PartialEq)]
struct Target {
    path: String,
    query: Option<String>,
}

impl Target {
    fn parse(bytes: &[u8]) -> Option<Target> {
        let text = std::str::from_utf8(bytes).ok()?;
        let mut parts = text.split('?');
        let path = parts.next()?.to_string();
        let query = parts.next().filter(|q| !q.is_empty()).map(str::to_string);
        Some(Target { path, query })
    }
}

fn main() {
    println!("{:?}", Target::parse(b"/parcels/CL-4821?full=1"));
}
`,
tests: String.raw`fn target(path: &str, query: Option<&str>) -> Option<Target> {
    Some(Target { path: path.to_string(), query: query.map(str::to_string) })
}

#[test]
fn takes_a_path_alone() {
    assert_eq!(Target::parse(b"/scans"), target("/scans", None));
    assert_eq!(Target::parse(b"/"), target("/", None));
}

#[test]
fn splits_at_the_first_question_mark() {
    assert_eq!(Target::parse(b"/search?q=why?"), target("/search", Some("q=why?")));
}

#[test]
fn keeps_an_empty_query() {
    assert_eq!(Target::parse(b"/search?"), target("/search", Some("")));
}

#[test]
fn leaves_the_encoding_alone() {
    assert_eq!(Target::parse(b"/a%2Fb"), target("/a%2Fb", None));
}

#[test]
fn needs_a_leading_slash() {
    for bytes in [&b""[..], b"scans", b"*", b"?full=1"] {
        assert_eq!(Target::parse(bytes), None, "{bytes:?}");
    }
}

#[test]
fn refuses_bytes_that_cannot_be_there() {
    for bytes in [&b"/a#top"[..], b"/a b", b"/a\tb", b"/caf\xc3\xa9"] {
        assert_eq!(Target::parse(bytes), None, "{bytes:?}");
    }
}`,
solution: String.raw`#[derive(Debug, PartialEq)]
struct Target {
    path: String,
    query: Option<String>,
}

impl Target {
    fn parse(bytes: &[u8]) -> Option<Target> {
        let visible = bytes.iter().all(|&byte| byte.is_ascii_graphic() && byte != b'#');
        if !bytes.starts_with(b"/") || !visible {
            return None;
        }
        let text = std::str::from_utf8(bytes).ok()?;
        let (path, query) = match text.split_once('?') {
            Some((path, query)) => (path, Some(query.to_string())),
            None => (text, None),
        };
        Some(Target { path: path.to_string(), query })
    }
}

fn main() {
    println!("{:?}", Target::parse(b"/parcels/CL-4821?full=1"));
}
`,
expected: String.raw`Some(Target { path: "/parcels/CL-4821", query: Some("full=1") })`,
hint: "Check the first byte and every byte before you convert to text. Then `match` on `split_once`, which gives `None` when there is no mark at all.",
wrong: [["text.split_once('?')", "text.rsplit_once('?')"], ["Some(query.to_string())", "Some(query.to_string()).filter(|q| !q.is_empty())"], ["!bytes.starts_with(b\"/\") || ", ""]],
snippets: [
{ compiles: true, stdout: String.raw`Some(("/search", "q=why?"))
Some(("/search", ""))
None`, code: String.raw`fn main() {
    println!("{:?}", "/search?q=why?".split_once('?'));
    println!("{:?}", "/search?".split_once('?'));
    println!("{:?}", "/search".split_once('?'));
}` }] },

{ id: 'percent', bin: 'http02_06_percent', title: "Decode percent signs", type: 'code', kind: 'step', difficulty: 6,
body: String.raw`A hub label such as ~NORTH 2~ cannot travel in a target as it is, because a space would end the target. URIs write such a byte as ~%~ followed by two hexadecimal digits, so the space becomes ~%20~. A letter such as ~é~ takes two bytes in UTF-8 and therefore two of these groups, ~%C3%A9~.

Decoding goes in two stages. First turn each group back into one **byte**. Then check that all the bytes together are UTF-8, with ~String::from_utf8~. You cannot check group by group, since one character may span several.

The input comes from strangers, so two shortcuts are traps. The first is the number parser in std, which accepts a sign:

~~~rust
println!("{:?}", u8::from_str_radix("+5", 16));
println!("{:?}", '+'.to_digit(16));
println!("{:?}", 'd'.to_digit(16));
~~~

~~~text
Ok(5)
None
Some(13)
~~~

~to_digit~ on a single ~char~ takes digits only.

The second is slicing a ~str~ by position. A ~%~ near a multi-byte character makes the range end inside it, and the program panics:

~~~rust
let text = String::from("%4é");
println!("{}", &text[1..3]);
~~~

One bad request would then kill the thread that serves it. Work on ~as_bytes()~ and use ~get~, which returns ~None~ past the end.`,
task: ["Fix `decode` so that `%` must be followed by two hexadecimal digits, in either case", "Return `None` for a bad or cut-off group and for bytes that are not UTF-8", "Never panic, whatever the text is"],
starter: String.raw`fn decode(text: &str) -> Option<String> {
    let mut out = Vec::new();
    let mut at = 0;
    while at < text.len() {
        let byte = text.as_bytes()[at];
        if byte == b'%' {
            out.push(u8::from_str_radix(&text[at + 1..at + 3], 16).ok()?);
            at += 3;
        } else {
            out.push(byte);
            at += 1;
        }
    }
    String::from_utf8(out).ok()
}

fn main() {
    for text in ["CL%2D4821", "100%", "%FF"] {
        println!("{:?}", decode(text));
    }
}
`,
tests: String.raw`fn gives(text: &str, expected: &str) {
    assert_eq!(decode(text).as_deref(), Some(expected), "{text}");
}

fn refused(text: &str) {
    assert_eq!(decode(text), None, "{text}");
}

#[test]
fn leaves_plain_text_alone() {
    gives("", "");
    gives("/parcels/CL-4821+x", "/parcels/CL-4821+x");
}

#[test]
fn decodes_groups_in_either_case() {
    gives("NORTH%202", "NORTH 2");
    gives("%c3%A9t%C3%a9", "été");
    gives("100%25", "100%");
}

#[test]
fn refuses_a_cut_off_group() {
    refused("%");
    refused("a%4");
}

#[test]
fn refuses_what_is_not_hexadecimal() {
    refused("%+5");
    refused("%G1");
    refused("%4é");
}

#[test]
fn refuses_bytes_that_are_not_utf8() {
    refused("Bad%FF");
    refused("%C3");
}`,
solution: String.raw`fn hex(byte: Option<&u8>) -> Option<u8> {
    let digit = (*byte? as char).to_digit(16)?;
    Some(digit as u8)
}

fn decode(text: &str) -> Option<String> {
    let bytes = text.as_bytes();
    let mut out = Vec::new();
    let mut at = 0;
    while at < bytes.len() {
        if bytes[at] == b'%' {
            let high = hex(bytes.get(at + 1))?;
            let low = hex(bytes.get(at + 2))?;
            out.push(high * 16 + low);
            at += 3;
        } else {
            out.push(bytes[at]);
            at += 1;
        }
    }
    String::from_utf8(out).ok()
}

fn main() {
    for text in ["CL%2D4821", "100%", "%FF"] {
        println!("{:?}", decode(text));
    }
}
`,
expected: String.raw`Some("CL-4821")
None
None`,
hint: "Take the two bytes with `bytes.get`, turn each into a number with `to_digit(16)` on its `char`, and combine them as `high * 16 + low`.",
wrong: [["String::from_utf8(out).ok()", "Some(String::from_utf8_lossy(&out).into_owned())"], ["let high = hex(bytes.get(at + 1))?;\n            let low = hex(bytes.get(at + 2))?;\n            out.push(high * 16 + low);", "let group = std::str::from_utf8(bytes.get(at + 1..at + 3)?).ok()?;\n            out.push(u8::from_str_radix(group, 16).ok()?);"], ["let high = hex(bytes.get(at + 1))?;", "let Some(high) = hex(bytes.get(at + 1)) else {\n                out.push(b'%');\n                at += 1;\n                continue;\n            };"]],
snippets: [
{ compiles: true, stdout: String.raw`Ok(5)
None
Some(13)`, code: String.raw`fn main() {
    println!("{:?}", u8::from_str_radix("+5", 16));
    println!("{:?}", '+'.to_digit(16));
    println!("{:?}", 'd'.to_digit(16));
}` },
{ compiles: true, panics: "is not a char boundary", code: String.raw`fn main() {
    let text = String::from("%4é");
    println!("{}", &text[1..3]);
}` }] },

{ id: 'split-first', bin: 'http02_07_split_first', title: "Split before you decode", type: 'quiz', kind: 'step', difficulty: 5,
body: String.raw`You can now split a target and decode it. The order of those two steps decides what the request means.

The characters ~/~ and ~?~ give a target its structure. When one of them belongs to a **name** instead, the client writes it encoded, as ~%2F~ or ~%3F~. A depot shelf labelled ~A/7~ appears in a path as ~A%2F7~.

So find the structure first, while the encoded characters still look different from the separators. Split the target at the first ~?~. Split the path at each ~/~ into **segments**. Decode each segment on its own, last of all.

~~~rust
fn main() {
    for segment in "/parcels/A%2F7".split('/') {
        println!("{:?}", segment.replace("%2F", "/"));
    }
}
~~~

~~~text
""
"parcels"
"A/7"
~~~

The first segment is empty because the path starts with a slash. The third holds a slash as part of its text, and it is still one segment. The example uses ~replace~ only to stay short.

Decoding the whole target first destroys the difference for good. No later code can know which slash the client typed as a separator. It also lets a request mean one thing to a proxy that checks the encoded path and another to your server, which is how some access rules get bypassed.

> Remember: split, then decode, and decode only once.`,
question: "The server should see the shelf `A/7` as one segment. What does this program print?",
code: String.raw`let path = "/parcels/A%2F7";
let decoded = path.replace("%2F", "/");
println!("{} {}", path.split('/').count(), decoded.split('/').count());`,
options: ["`3 3`", "`4 4`", "`3 4`", "`4 3`"],
answer: 2,
explain: "The encoded path has an empty segment, `parcels` and `A%2F7`. Decoding first creates one more slash, so the shelf falls apart into `A` and `7`.",
why: ["The second count comes after decoding, which adds a separator.", "The encoded path has only two slashes, so splitting it gives three pieces.", null, "Decoding adds a slash, so the second count cannot be the smaller one."],
more: [{
question: "Here the decoding happens before the query is split off. What is printed?",
code: String.raw`let target = "/notes/why%3F?page=2";
let decoded = target.replace("%3F", "?");
println!("{:?}", decoded.split_once('?'));`,
options: ["`Some((\"/notes/why?\", \"page=2\"))`", "`Some((\"/notes/why\", \"?page=2\"))`", "`Some((\"/notes/why%3F\", \"page=2\"))`", "`None`"],
answer: 1,
explain: "After decoding there are two question marks, and `split_once` cuts at the first. The path loses its last character and the query gains one.",
why: ["That is the answer you want, and it needs splitting before decoding.", null, "The `%3F` was replaced before the split.", "The text holds question marks, so the split succeeds."],
}],
snippets: [
{ compiles: true, stdout: String.raw`""
"parcels"
"A/7"`, code: String.raw`fn main() {
    for segment in "/parcels/A%2F7".split('/') {
        println!("{:?}", segment.replace("%2F", "/"));
    }
}` },
{ compiles: true, stdout: String.raw`3 4`, code: String.raw`fn main() {
    let path = "/parcels/A%2F7";
    let decoded = path.replace("%2F", "/");
    println!("{} {}", path.split('/').count(), decoded.split('/').count());
}` },
{ compiles: true, stdout: String.raw`Some(("/notes/why", "?page=2"))`, code: String.raw`fn main() {
    let target = "/notes/why%3F?page=2";
    let decoded = target.replace("%3F", "?");
    println!("{:?}", decoded.split_once('?'));
}` }] },

{ id: 'version', bin: 'http02_08_version', title: "Which HTTP version", type: 'code', kind: 'step', difficulty: 5,
body: String.raw`The last part of the request line tells you what the client understands. Idris needs old billing terminals that speak HTTP/1.0 to keep working, so the server has to tell versions apart.

RFC 9112 fixes the form: the letters ~HTTP~ in capitals, a slash, one digit, a dot and one digit. Anything else is a malformed line, answered with status **400** (Bad Request).

A well-formed version can still be one you cannot serve. The first digit is the **major** version, and it changes when the message syntax changes. Your server reads major version 1 only, so any other major gets **505** (HTTP Version Not Supported).

The second digit is the **minor** version. RFC 9110 says that a recipient should treat a higher minor version of a major it implements as the highest one it knows. So ~HTTP/1.2~ is handled as HTTP/1.1, because minor versions stay compatible.

A slice pattern checks a fixed shape and binds its parts in one go:

~~~rust
let bytes: &[u8] = b"1.1";
if let [major, b'.', minor] = bytes {
    println!("{} and {}", *major as char, *minor as char);
}
~~~

~~~text
1 and 1
~~~

The pattern matches only a slice of exactly three bytes with a dot in the middle. A range such as ~b'0'..=b'9'~ can stand in a pattern too.

The function returns ~Result<Version, u16>~, where the error is the status code to send.`,
task: ["Make `parse_version` return `Err(400)` for anything that is not `HTTP/` digit `.` digit", "Map `1.0` to `Http10`, and every other `1.x` to `Http11`", "Return `Err(505)` for another major version"],
starter: String.raw`#[derive(Debug, Clone, Copy, PartialEq, PartialOrd)]
enum Version {
    Http10,
    Http11,
}

fn parse_version(bytes: &[u8]) -> Result<Version, u16> {
    match bytes {
        b"HTTP/1.0" => Ok(Version::Http10),
        b"HTTP/1.1" => Ok(Version::Http11),
        _ => Err(400),
    }
}

fn main() {
    for text in ["HTTP/1.1", "HTTP/1.0", "HTTP/2.0", "http/1.1"] {
        println!("{:?}", parse_version(text.as_bytes()));
    }
}
`,
tests: String.raw`fn parse(text: &str) -> Result<Version, u16> {
    parse_version(text.as_bytes())
}

#[test]
fn knows_both_versions() {
    assert_eq!(parse("HTTP/1.0"), Ok(Version::Http10));
    assert_eq!(parse("HTTP/1.1"), Ok(Version::Http11));
}

#[test]
fn treats_a_higher_minor_as_the_highest_known() {
    assert_eq!(parse("HTTP/1.2"), Ok(Version::Http11));
    assert_eq!(parse("HTTP/1.9"), Ok(Version::Http11));
}

#[test]
fn refuses_other_major_versions() {
    for text in ["HTTP/2.0", "HTTP/0.9", "HTTP/3.0"] {
        assert_eq!(parse(text), Err(505), "{text}");
    }
}

#[test]
fn refuses_a_malformed_version() {
    for text in ["", "HTTP/1", "HTTP/1.10", "HTTP/x.1", "HTTP/1.x", "HTTP/2", "HTTPS/1.1"] {
        assert_eq!(parse(text), Err(400), "{text}");
    }
}

#[test]
fn is_case_sensitive() {
    assert_eq!(parse("http/1.1"), Err(400));
}`,
solution: String.raw`#[derive(Debug, Clone, Copy, PartialEq, PartialOrd)]
enum Version {
    Http10,
    Http11,
}

fn parse_version(bytes: &[u8]) -> Result<Version, u16> {
    match bytes.strip_prefix(b"HTTP/") {
        Some([b'1', b'.', b'0']) => Ok(Version::Http10),
        Some([b'1', b'.', b'1'..=b'9']) => Ok(Version::Http11),
        Some([b'0'..=b'9', b'.', b'0'..=b'9']) => Err(505),
        _ => Err(400),
    }
}

fn main() {
    for text in ["HTTP/1.1", "HTTP/1.0", "HTTP/2.0", "http/1.1"] {
        println!("{:?}", parse_version(text.as_bytes()));
    }
}
`,
expected: String.raw`Ok(Http11)
Ok(Http10)
Err(505)
Err(400)`,
hint: "Remove the prefix with `strip_prefix`, then match the three bytes that are left. Put the specific patterns before the general ones.",
wrong: [["b'1'..=b'9']) => Ok(Version::Http11),", "b'1']) => Ok(Version::Http11),"], ["match bytes.strip_prefix(b\"HTTP/\") {", "match bytes.get(5..).filter(|_| bytes[..5].eq_ignore_ascii_case(b\"HTTP/\")) {"], ["Some([b'0'..=b'9', b'.', b'0'..=b'9']) => Err(505),", "Some([_, b'.', _]) => Err(505),"]],
snippets: [
{ compiles: true, stdout: String.raw`1 and 1`, code: String.raw`fn main() {
    let bytes: &[u8] = b"1.1";
    if let [major, b'.', minor] = bytes {
        println!("{} and {}", *major as char, *minor as char);
    }
}` }] },

{ id: 'header-line', bin: 'http02_09_header_line', title: "Take a header line apart", type: 'code', kind: 'step', difficulty: 6,
body: String.raw`After the request line come the header lines. Each is a **field name**, a colon and a **value**, such as ~Host: depot.crateline.example~.

RFC 9112 allows spaces and tabs around the value, and they are not part of it. It allows **none** between the name and the colon. Its Field Line Parsing section says that a server must reject such a request with 400. It explains that differences in how programs handled such a space have led to security holes, for example in how requests are routed.

The same rule gives you a simple method. Cut at the first colon and require the left side to be a token. A space is not a token byte, so a space before the colon fails, and so does a line that starts with a space.

Only the **first** colon separates. Values such as a time or a host with a port contain more of them.

For the value, remove exactly spaces and tabs. ~trim~ removes more, including characters that belong to the value:

~~~rust
let value = " \t10:30 \u{a0}";
println!("{:?}", value.trim_matches([' ', '\t']));
println!("{:?}", value.trim());
~~~

~~~text
"10:30 \u{a0}"
"10:30"
~~~

The character ~\u{a0}~ is a non-breaking space. ~trim~ counts it as whitespace, but HTTP does not. Our server also refuses a value that is not UTF-8, so that it can store headers as ~String~.`,
task: ["Fix `parse_field` so that the name must be a token that ends right at the first colon", "Remove spaces and tabs, and nothing else, from both ends of the value", "Return `Err(400)` for a line without a colon, a bad name or a value that is not UTF-8"],
starter: String.raw`fn is_token(bytes: &[u8]) -> bool {
    !bytes.is_empty()
        && bytes.iter().all(|&byte| {
            byte.is_ascii_alphanumeric()
                || matches!(byte, b'!' | b'#' | b'$' | b'%' | b'&' | b'\'' | b'*' | b'+')
                || matches!(byte, b'-' | b'.' | b'^' | b'_' | b'${'`'}' | b'|' | b'~')
        })
}

fn parse_field(line: &[u8]) -> Result<(String, String), u16> {
    let text = String::from_utf8_lossy(line);
    let (name, value) = text.split_once(':').ok_or(400u16)?;
    Ok((name.trim().to_string(), value.trim().to_string()))
}

fn main() {
    println!("{:?}", parse_field(b"Host: depot.crateline.example"));
    println!("{:?}", parse_field(b"Host : depot.crateline.example"));
}
`,
tests: String.raw`fn field(name: &str, value: &str) -> Result<(String, String), u16> {
    Ok((name.to_string(), value.to_string()))
}

#[test]
fn splits_name_and_value() {
    assert_eq!(parse_field(b"Host: depot"), field("Host", "depot"));
    assert_eq!(parse_field(b"Host:depot"), field("Host", "depot"));
}

#[test]
fn trims_spaces_and_tabs_around_the_value() {
    assert_eq!(parse_field(b"X-Note: \t two words \t "), field("X-Note", "two words"));
    assert_eq!(parse_field(b"X-Note:"), field("X-Note", ""));
}

#[test]
fn keeps_other_characters_in_the_value() {
    assert_eq!(parse_field("X-Note: a\u{a0}".as_bytes()), field("X-Note", "a\u{a0}"));
}

#[test]
fn cuts_at_the_first_colon() {
    assert_eq!(parse_field(b"Host: depot:8080"), field("Host", "depot:8080"));
}

#[test]
fn refuses_whitespace_around_the_name() {
    for line in [&b"Host : depot"[..], b"Host\t: depot", b" Host: depot"] {
        assert_eq!(parse_field(line), Err(400), "{line:?}");
    }
}

#[test]
fn refuses_other_bad_lines() {
    for line in [&b"Host depot"[..], b": depot", b"Scan Time: 10", b"X-Note: \xff"] {
        assert_eq!(parse_field(line), Err(400), "{line:?}");
    }
}`,
solution: String.raw`fn is_token(bytes: &[u8]) -> bool {
    !bytes.is_empty()
        && bytes.iter().all(|&byte| {
            byte.is_ascii_alphanumeric()
                || matches!(byte, b'!' | b'#' | b'$' | b'%' | b'&' | b'\'' | b'*' | b'+')
                || matches!(byte, b'-' | b'.' | b'^' | b'_' | b'${'`'}' | b'|' | b'~')
        })
}

fn parse_field(line: &[u8]) -> Result<(String, String), u16> {
    let colon = line.iter().position(|&byte| byte == b':').ok_or(400u16)?;
    let (name, rest) = line.split_at(colon);
    if !is_token(name) {
        return Err(400);
    }
    let name = String::from_utf8_lossy(name).into_owned();
    let value = std::str::from_utf8(&rest[1..]).map_err(|_| 400u16)?;
    Ok((name, value.trim_matches([' ', '\t']).to_string()))
}

fn main() {
    println!("{:?}", parse_field(b"Host: depot.crateline.example"));
    println!("{:?}", parse_field(b"Host : depot.crateline.example"));
}
`,
expected: String.raw`Ok(("Host", "depot.crateline.example"))
Err(400)`,
hint: "`position` finds the first colon and `split_at` cuts there, leaving the colon at the start of the second half. Check the name with `is_token` before you touch the value.",
wrong: [["if !is_token(name) {", "if !is_token(name.trim_ascii()) {"], ["position(|&byte| byte == b':')", "rposition(|&byte| byte == b':')"], ["value.trim_matches([' ', '\\t'])", "value.trim()"]],
snippets: [
{ compiles: true, stdout: String.raw`"10:30 \u{a0}"
"10:30"`, code: String.raw`fn main() {
    let value = " \t10:30 \u{a0}";
    println!("{:?}", value.trim_matches([' ', '\t']));
    println!("{:?}", value.trim());
}` }] },

{ id: 'headers', bin: 'http02_10_headers', title: "Look up a header", type: 'code', kind: 'step', difficulty: 5,
body: String.raw`Where should the parsed header lines go? A ~HashMap~ looks like the obvious home for names and values. It gets two things wrong:

~~~rust
use std::collections::HashMap;

fn main() {
    let mut headers = HashMap::new();
    headers.insert("X-Scan", "first");
    headers.insert("X-Scan", "second");
    println!("{} {:?}", headers.len(), headers.get("x-scan"));
}
~~~

~~~text
1 None
~~~

The second ~insert~ replaced the first, although a message may carry the same name on several lines, and their order matters. The lookup also failed, because a map compares keys byte for byte. RFC 9110 says that field names are **case-insensitive**, so one client may send ~Host~ and another ~host~.

A ~Vec<(String, String)>~ keeps every line in the order it arrived. A lookup walks the list, which is fast for the handful of headers that a request has.

For the comparison, ~eq_ignore_ascii_case~ treats ~A~ to ~Z~ like ~a~ to ~z~ and compares in place. Calling ~to_lowercase~ on both sides would give the same result here, but it builds two new strings for every line it looks at.

~find~ returns the first item that passes, and ~map~ picks the value out of the pair. The result borrows from the headers, so nothing is cloned. Names are stored as they arrived, which keeps a log true to what the client sent.`,
task: ["Pim cannot find the `host` header of requests that spell it `HOST`", "Make `add` keep every line, in order", "Make `get` return the first match, ignoring ASCII case"],
starter: String.raw`#[derive(Default)]
struct Headers {
    lines: Vec<(String, String)>,
}

impl Headers {
    fn add(&mut self, name: &str, value: &str) {
        self.lines.retain(|(key, _)| key != name);
        self.lines.push((name.to_string(), value.to_string()));
    }

    fn get(&self, name: &str) -> Option<&str> {
        let found = self.lines.iter().find(|(key, _)| key == name);
        found.map(|(_, value)| value.as_str())
    }
}

fn main() {
    let mut headers = Headers::default();
    headers.add("Host", "depot.crateline.example");
    println!("{:?}", headers.get("host"));
}
`,
tests: String.raw`#[test]
fn finds_a_name_in_any_case() {
    let mut headers = Headers::default();
    headers.add("HOST", "depot");
    for name in ["Host", "host", "HOST"] {
        assert_eq!(headers.get(name), Some("depot"), "{name}");
    }
}

#[test]
fn keeps_every_line_and_the_spelling() {
    let mut headers = Headers::default();
    headers.add("X-Scan", "first");
    headers.add("X-Scan", "second");
    assert_eq!(headers.lines.len(), 2);
    assert_eq!(headers.lines[0].0, "X-Scan");
}

#[test]
fn returns_the_first_match() {
    let mut headers = Headers::default();
    headers.add("X-Scan", "first");
    headers.add("x-scan", "second");
    assert_eq!(headers.get("X-SCAN"), Some("first"));
}

#[test]
fn says_when_a_header_is_missing() {
    let mut headers = Headers::default();
    headers.add("Hostname", "depot");
    assert_eq!(headers.get("Host"), None);
}`,
solution: String.raw`#[derive(Default)]
struct Headers {
    lines: Vec<(String, String)>,
}

impl Headers {
    fn add(&mut self, name: &str, value: &str) {
        self.lines.push((name.to_string(), value.to_string()));
    }

    fn get(&self, name: &str) -> Option<&str> {
        self.lines
            .iter()
            .find(|(key, _)| key.eq_ignore_ascii_case(name))
            .map(|(_, value)| value.as_str())
    }
}

fn main() {
    let mut headers = Headers::default();
    headers.add("Host", "depot.crateline.example");
    println!("{:?}", headers.get("host"));
}
`,
expected: String.raw`Some("depot.crateline.example")`,
hint: "Drop the line that removes entries. In `get`, compare with `eq_ignore_ascii_case` inside `find`.",
wrong: [["key.eq_ignore_ascii_case(name)", "key == name"], [".iter()\n            .find", ".iter()\n            .rev()\n            .find"], ["self.lines.push(", "self.lines.retain(|(key, _)| key != name);\n        self.lines.push("]],
snippets: [
{ compiles: true, stdout: String.raw`1 None`, code: String.raw`use std::collections::HashMap;

fn main() {
    let mut headers = HashMap::new();
    headers.insert("X-Scan", "first");
    headers.insert("X-Scan", "second");
    println!("{} {:?}", headers.len(), headers.get("x-scan"));
}` }] },

{ id: 'repeated', bin: 'http02_11_repeated', title: "The same header twice", type: 'code', kind: 'step', difficulty: 5,
body: String.raw`Some headers hold a list, and a client may send that list on several lines:

~~~text
Accept: text/plain
Accept: application/json
~~~

RFC 9110, under Field Order, says that a recipient may join such lines into one value, in the order received, with a comma between them. It recommends a comma and a space. The two lines above mean the same as ~text/plain, application/json~. This works only for fields that are defined as lists. A second ~Host~ line is not a longer list, it is a broken request.

One well-known field breaks the pattern. A server often sends ~Set-Cookie~ once per cookie, and its value can hold commas of its own, in a date for instance:

~~~rust
let cookies = ["a=1; Expires=Wed, 09 Jun 2027 10:00:00 GMT", "b=2"];
let joined = cookies.join(", ");
println!("{}", joined.split(", ").count());
~~~

~~~text
3
~~~

Two cookies went in, and splitting finds three pieces. The boundary is lost, so those lines must stay apart.

~get~ shows only the first line, which silently ignores the rest. You need a way to see all of them. A method can return ~impl Iterator<Item = &str>~, so callers loop over the values without a new ~Vec~. The closure passed to ~filter~ must be ~move~, because it keeps ~name~ after the method has returned. The lifetime ~'a~ says that both the headers and the name outlive the iterator.`,
task: ["Make `all` yield the value of every line with that name, in order, ignoring case", "Make `combined` join those values with a comma and a space", "Return `None` from `combined` when there is no such line, and for `Set-Cookie`"],
starter: String.raw`#[derive(Default)]
struct Headers {
    lines: Vec<(String, String)>,
}

impl Headers {
    fn add(&mut self, name: &str, value: &str) {
        self.lines.push((name.to_string(), value.to_string()));
    }

    fn get(&self, name: &str) -> Option<&str> {
        self.lines
            .iter()
            .find(|(key, _)| key.eq_ignore_ascii_case(name))
            .map(|(_, value)| value.as_str())
    }

    fn all<'a>(&'a self, name: &'a str) -> impl Iterator<Item = &'a str> {
        self.get(name).into_iter()
    }

    fn combined(&self, name: &str) -> Option<String> {
        self.get(name).map(str::to_string)
    }
}

fn main() {
    let mut headers = Headers::default();
    headers.add("Accept", "text/plain");
    headers.add("accept", "application/json");
    for value in headers.all("Accept") {
        println!("{value}");
    }
    println!("{:?}", headers.combined("Accept"));
}
`,
tests: String.raw`fn sample() -> Headers {
    let mut headers = Headers::default();
    headers.add("Accept", "text/plain");
    headers.add("Host", "depot");
    headers.add("ACCEPT", "application/json");
    headers.add("Set-Cookie", "a=1");
    headers
}

#[test]
fn yields_every_value_in_order() {
    let headers = sample();
    let values: Vec<&str> = headers.all("accept").collect();
    assert_eq!(values, ["text/plain", "application/json"]);
}

#[test]
fn joins_with_comma_and_space() {
    let joined = sample().combined("Accept");
    assert_eq!(joined.as_deref(), Some("text/plain, application/json"));
}

#[test]
fn keeps_a_single_value_as_it_is() {
    assert_eq!(sample().combined("host").as_deref(), Some("depot"));
    assert_eq!(sample().get("host"), Some("depot"));
}

#[test]
fn says_when_a_header_is_missing() {
    assert_eq!(sample().combined("Range"), None);
    assert_eq!(sample().all("Range").count(), 0);
}

#[test]
fn never_combines_set_cookie() {
    assert_eq!(sample().combined("set-cookie"), None);
}`,
solution: String.raw`#[derive(Default)]
struct Headers {
    lines: Vec<(String, String)>,
}

impl Headers {
    fn add(&mut self, name: &str, value: &str) {
        self.lines.push((name.to_string(), value.to_string()));
    }

    fn get(&self, name: &str) -> Option<&str> {
        self.lines
            .iter()
            .find(|(key, _)| key.eq_ignore_ascii_case(name))
            .map(|(_, value)| value.as_str())
    }

    fn all<'a>(&'a self, name: &'a str) -> impl Iterator<Item = &'a str> {
        self.lines
            .iter()
            .filter(move |(key, _)| key.eq_ignore_ascii_case(name))
            .map(|(_, value)| value.as_str())
    }

    fn combined(&self, name: &str) -> Option<String> {
        if name.eq_ignore_ascii_case("Set-Cookie") {
            return None;
        }
        let values: Vec<&str> = self.all(name).collect();
        (!values.is_empty()).then(|| values.join(", "))
    }
}

fn main() {
    let mut headers = Headers::default();
    headers.add("Accept", "text/plain");
    headers.add("accept", "application/json");
    for value in headers.all("Accept") {
        println!("{value}");
    }
    println!("{:?}", headers.combined("Accept"));
    println!("{:?}", headers.get("Host"));
}
`,
expected: String.raw`text/plain
application/json
Some("text/plain, application/json")
None`,
hint: "`all` is `get` with `filter` in place of `find`. For `combined`, collect into a `Vec<&str>` and use `join`.",
wrong: [["values.join(\", \")", "values.join(\",\")"], ["name.eq_ignore_ascii_case(\"Set-Cookie\")", "name == \"Set-Cookie\""], ["(!values.is_empty()).then(|| values.join(\", \"))", "Some(values.join(\", \"))"]],
snippets: [
{ compiles: true, stdout: String.raw`3`, code: String.raw`fn main() {
    let cookies = ["a=1; Expires=Wed, 09 Jun 2027 10:00:00 GMT", "b=2"];
    let joined = cookies.join(", ");
    println!("{}", joined.split(", ").count());
}` }] },

{ id: 'host', bin: 'http02_12_host', title: "One Host, no more and no less", type: 'code', kind: 'step', difficulty: 5,
body: String.raw`One server can answer for several names, for instance ~depot.crateline.example~ and a tracking site, on the same address and port. The request line holds only a path, so the client names the site in the ~Host~ header.

That makes ~Host~ too important to guess. RFC 9112 is direct about it in its Request Target section. A server must answer 400 to an HTTP/1.1 request that lacks ~Host~, and to any request with more than one ~Host~ line.

Why refuse two, when you could pick one? Think of a proxy that checks the first value and a server behind it that uses the last:

~~~rust
let hosts = ["depot.crateline.example", "evil.example"];
let proxy = hosts.first();
let server = hosts.last();
println!("{proxy:?}\n{server:?}");
~~~

~~~text
Some("depot.crateline.example")
Some("evil.example")
~~~

The proxy lets the request through for one site and the server serves another. Refusing the request leaves nothing to disagree about.

HTTP/1.0 came before this rule, so an old terminal may leave ~Host~ out. Two lines are still an error there.

The same section also requires 400 for a ~Host~ value that is not valid. Checking the value is a job of its own, and this task checks only how many lines there are.

~count~ on the iterator from ~all~ gives the number you need, and a ~match~ with a guard can express the whole rule.`,
task: ["Mara wants bad `Host` headers answered with 400", "Allow exactly one `Host` line in any version", "Allow none only for HTTP/1.0", "Return `Err(400)` in every other case"],
starter: String.raw`#[derive(PartialEq)]
enum Version {
    Http10,
    Http11,
}

#[derive(Default)]
struct Headers {
    lines: Vec<(String, String)>,
}

impl Headers {
    fn add(&mut self, name: &str, value: &str) {
        self.lines.push((name.to_string(), value.to_string()));
    }

    fn all<'a>(&'a self, name: &'a str) -> impl Iterator<Item = &'a str> {
        self.lines
            .iter()
            .filter(move |(key, _)| key.eq_ignore_ascii_case(name))
            .map(|(_, value)| value.as_str())
    }
}

fn check_host(version: &Version, headers: &Headers) -> Result<(), u16> {
    if *version == Version::Http11 && headers.all("Host").next().is_none() {
        return Err(400);
    }
    Ok(())
}

fn main() {
    let mut headers = Headers::default();
    for version in [Version::Http11, Version::Http10] {
        println!("{:?}", check_host(&version, &headers));
    }
    headers.add("Host", "depot.crateline.example");
    println!("{:?}", check_host(&Version::Http11, &headers));
}
`,
tests: String.raw`fn check(version: Version, names: &[&str]) -> Result<(), u16> {
    let mut headers = Headers::default();
    for name in names {
        headers.add(name, "depot");
    }
    check_host(&version, &headers)
}

#[test]
fn accepts_one_host() {
    assert_eq!(check(Version::Http11, &["Accept", "host"]), Ok(()));
    assert_eq!(check(Version::Http10, &["Host"]), Ok(()));
}

#[test]
fn needs_a_host_in_http_11() {
    assert_eq!(check(Version::Http11, &["Accept"]), Err(400));
}

#[test]
fn lets_http_10_leave_it_out() {
    assert_eq!(check(Version::Http10, &[]), Ok(()));
}

#[test]
fn refuses_two_hosts() {
    assert_eq!(check(Version::Http11, &["Host", "HOST"]), Err(400));
    assert_eq!(check(Version::Http10, &["Host", "Host"]), Err(400));
}`,
solution: String.raw`#[derive(PartialEq)]
enum Version {
    Http10,
    Http11,
}

#[derive(Default)]
struct Headers {
    lines: Vec<(String, String)>,
}

impl Headers {
    fn add(&mut self, name: &str, value: &str) {
        self.lines.push((name.to_string(), value.to_string()));
    }

    fn all<'a>(&'a self, name: &'a str) -> impl Iterator<Item = &'a str> {
        self.lines
            .iter()
            .filter(move |(key, _)| key.eq_ignore_ascii_case(name))
            .map(|(_, value)| value.as_str())
    }
}

fn check_host(version: &Version, headers: &Headers) -> Result<(), u16> {
    match headers.all("Host").count() {
        1 => Ok(()),
        0 if *version == Version::Http10 => Ok(()),
        _ => Err(400),
    }
}

fn main() {
    let mut headers = Headers::default();
    for version in [Version::Http11, Version::Http10] {
        println!("{:?}", check_host(&version, &headers));
    }
    headers.add("Host", "depot.crateline.example");
    println!("{:?}", check_host(&Version::Http11, &headers));
}
`,
expected: String.raw`Err(400)
Ok(())
Ok(())`,
hint: "Count the `Host` lines first. One arm is always fine, one is fine only with a guard on the version, and the rest are errors.",
wrong: [["1 => Ok(()),\n        0 if", "1.. => Ok(()),\n        0 if"], ["0 if *version == Version::Http10 => Ok(()),", "0 => Ok(()),"], ["1 => Ok(()),\n        0 if *version == Version::Http10 => Ok(()),", "_ if *version == Version::Http10 => Ok(()),\n        1 => Ok(()),"]],
snippets: [
{ compiles: true, stdout: String.raw`Some("depot.crateline.example")
Some("evil.example")`, code: String.raw`fn main() {
    let hosts = ["depot.crateline.example", "evil.example"];
    let proxy = hosts.first();
    let server = hosts.last();
    println!("{proxy:?}\n{server:?}");
}` }] },

{ id: 'parse-error', bin: 'http02_13_parse_error', title: "An error for each bad request", type: 'code', kind: 'step', difficulty: 6,
body: String.raw`Noor reads the server log after a bad night and finds hundreds of lines that say only "bad input". The client deserves a better answer too. RFC 9110 and RFC 9112 give different problems different status codes.

| Problem | Status |
| --- | --- |
| The line or a part of it is malformed | 400 Bad Request |
| A method that the server does not have | 501 Not Implemented |
| A target longer than the server will read | 414 URI Too Long |
| A major version that it does not speak | 505 HTTP Version Not Supported |

An enum names these cases, and ~status()~ turns a case into its number in one place. ~Display~ gives the text for the log.

The ~?~ operator leaves the function early on an error. It also converts the error through ~From~, so a foreign error type can become yours:

~~~rust
fn text(bytes: &[u8]) -> Result<&str, Bad> {
    Ok(std::str::from_utf8(bytes)?)
}
~~~

This compiles once ~Bad~ implements ~From<Utf8Error>~. For an ~Option~ there is no error to convert, so ~ok_or(...)~ supplies one before the ~?~.

The limit on the target exists because HTTP itself sets none, and without one a client could make you store text for as long as it keeps sending. RFC 9112 recommends supporting request lines of at least 8000 bytes, so ~MAX_TARGET~ is 8000. The limit protects parsing here. Limiting how much is read from the socket comes in a later chapter.`,
task: ["Complete `status`, and make `Display` write the status, a space and the reason phrase from the table", "Make a `Utf8Error` become `BadRequest`", "In `request_line`, check in this order: three parts, a token for the method, one of the five known methods, the target length, a target of visible ASCII that starts with `/`, the version"],
starter: String.raw`use std::fmt;
use std::str::Utf8Error;

#[derive(Debug, PartialEq)]
enum Method { Get, Head, Post, Put, Delete }

#[derive(Debug, PartialEq)]
enum Version { Http10, Http11 }

#[derive(Debug, PartialEq)]
enum ParseError { BadRequest, NotImplemented, UriTooLong, VersionNotSupported }

impl ParseError {
    fn status(&self) -> u16 {
        todo!()
    }
}

impl fmt::Display for ParseError {
    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
        todo!()
    }
}

impl From<Utf8Error> for ParseError {
    fn from(_: Utf8Error) -> Self {
        todo!()
    }
}

const MAX_TARGET: usize = 8000;

fn split_request_line(line: &[u8]) -> Option<[&[u8]; 3]> {
    let mut parts = line.split(|&byte| byte == b' ');
    let method = parts.next()?;
    let target = parts.next()?;
    let version = parts.next()?;
    if parts.next().is_some() || method.is_empty() || target.is_empty() || version.is_empty() {
        return None;
    }
    Some([method, target, version])
}

fn is_token(bytes: &[u8]) -> bool {
    !bytes.is_empty()
        && bytes.iter().all(|&byte| {
            byte.is_ascii_alphanumeric()
                || matches!(byte, b'!' | b'#' | b'$' | b'%' | b'&' | b'\'' | b'*' | b'+')
                || matches!(byte, b'-' | b'.' | b'^' | b'_' | b'${'`'}' | b'|' | b'~')
        })
}

fn version(bytes: &[u8]) -> Result<Version, ParseError> {
    match bytes.strip_prefix(b"HTTP/") {
        Some([b'1', b'.', b'0']) => Ok(Version::Http10),
        Some([b'1', b'.', b'1'..=b'9']) => Ok(Version::Http11),
        Some([b'0'..=b'9', b'.', b'0'..=b'9']) => Err(ParseError::VersionNotSupported),
        _ => Err(ParseError::BadRequest),
    }
}

fn request_line(line: &[u8]) -> Result<(Method, &str, Version), ParseError> {
    todo!()
}

fn main() {
    match request_line(b"BREW /coffee HTTP/1.1") {
        Ok((method, path, version)) => println!("{method:?} {path} {version:?}"),
        Err(error) => println!("{error}"),
    }
}
`,
tests: String.raw`fn fails(line: &str) -> ParseError {
    request_line(line.as_bytes()).unwrap_err()
}

#[test]
fn reads_a_good_line() {
    let parts = request_line(b"PUT /a HTTP/1.0");
    assert_eq!(parts, Ok((Method::Put, "/a", Version::Http10)));
    for name in ["GET", "HEAD", "POST", "DELETE"] {
        assert!(request_line(format!("{name} / HTTP/1.1").as_bytes()).is_ok());
    }
}

#[test]
fn calls_a_malformed_line_bad() {
    for line in ["GET /a", "G(T /a HTTP/1.1", "GET a HTTP/1.1", "GET /\u{e9} HTTP/1.1", "GET /a HTTP/x"] {
        assert_eq!(fails(line), ParseError::BadRequest, "{line}");
    }
}

#[test]
fn does_not_have_every_method() {
    assert_eq!(fails("BREW /a HTTP/1.1"), ParseError::NotImplemented);
    assert_eq!(fails("get /a HTTP/1.1"), ParseError::NotImplemented);
}

#[test]
fn limits_the_target() {
    let longest = format!("GET /{} HTTP/1.1", "a".repeat(MAX_TARGET - 1));
    assert!(request_line(longest.as_bytes()).is_ok());
    let longer = format!("GET /{} HTTP/1.1", "a".repeat(MAX_TARGET));
    assert_eq!(fails(&longer), ParseError::UriTooLong);
}

#[test]
fn converts_a_utf8_error() {
    let bytes = vec![0xff];
    let error = std::str::from_utf8(&bytes).unwrap_err();
    assert_eq!(ParseError::from(error), ParseError::BadRequest);
}

#[test]
fn has_a_status_and_a_text_for_each_case() {
    use ParseError::*;
    let cases = [
        (BadRequest, 400, "400 Bad Request"),
        (NotImplemented, 501, "501 Not Implemented"),
        (UriTooLong, 414, "414 URI Too Long"),
        (VersionNotSupported, 505, "505 HTTP Version Not Supported"),
    ];
    for (error, status, text) in cases {
        assert_eq!(error.status(), status);
        assert_eq!(error.to_string(), text);
    }
}`,
solution: String.raw`use std::fmt;
use std::str::Utf8Error;

#[derive(Debug, PartialEq)]
enum Method { Get, Head, Post, Put, Delete }

#[derive(Debug, PartialEq)]
enum Version { Http10, Http11 }

#[derive(Debug, PartialEq)]
enum ParseError { BadRequest, NotImplemented, UriTooLong, VersionNotSupported }

impl ParseError {
    fn status(&self) -> u16 {
        match self {
            ParseError::BadRequest => 400,
            ParseError::NotImplemented => 501,
            ParseError::UriTooLong => 414,
            ParseError::VersionNotSupported => 505,
        }
    }
}

impl fmt::Display for ParseError {
    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
        let reason = match self {
            ParseError::BadRequest => "Bad Request",
            ParseError::NotImplemented => "Not Implemented",
            ParseError::UriTooLong => "URI Too Long",
            ParseError::VersionNotSupported => "HTTP Version Not Supported",
        };
        write!(f, "{} {reason}", self.status())
    }
}

impl From<Utf8Error> for ParseError {
    fn from(_: Utf8Error) -> Self {
        ParseError::BadRequest
    }
}

const MAX_TARGET: usize = 8000;

fn split_request_line(line: &[u8]) -> Option<[&[u8]; 3]> {
    let mut parts = line.split(|&byte| byte == b' ');
    let method = parts.next()?;
    let target = parts.next()?;
    let version = parts.next()?;
    if parts.next().is_some() || method.is_empty() || target.is_empty() || version.is_empty() {
        return None;
    }
    Some([method, target, version])
}

fn is_token(bytes: &[u8]) -> bool {
    !bytes.is_empty()
        && bytes.iter().all(|&byte| {
            byte.is_ascii_alphanumeric()
                || matches!(byte, b'!' | b'#' | b'$' | b'%' | b'&' | b'\'' | b'*' | b'+')
                || matches!(byte, b'-' | b'.' | b'^' | b'_' | b'${'`'}' | b'|' | b'~')
        })
}

fn version(bytes: &[u8]) -> Result<Version, ParseError> {
    match bytes.strip_prefix(b"HTTP/") {
        Some([b'1', b'.', b'0']) => Ok(Version::Http10),
        Some([b'1', b'.', b'1'..=b'9']) => Ok(Version::Http11),
        Some([b'0'..=b'9', b'.', b'0'..=b'9']) => Err(ParseError::VersionNotSupported),
        _ => Err(ParseError::BadRequest),
    }
}

fn request_line(line: &[u8]) -> Result<(Method, &str, Version), ParseError> {
    let [method, target, last] = split_request_line(line).ok_or(ParseError::BadRequest)?;
    if !is_token(method) {
        return Err(ParseError::BadRequest);
    }
    let method = match method {
        b"GET" => Method::Get,
        b"HEAD" => Method::Head,
        b"POST" => Method::Post,
        b"PUT" => Method::Put,
        b"DELETE" => Method::Delete,
        _ => return Err(ParseError::NotImplemented),
    };
    if target.len() > MAX_TARGET {
        return Err(ParseError::UriTooLong);
    }
    if !target.starts_with(b"/") || !target.iter().all(u8::is_ascii_graphic) {
        return Err(ParseError::BadRequest);
    }
    let path = std::str::from_utf8(target)?;
    Ok((method, path, version(last)?))
}

fn main() {
    match request_line(b"BREW /coffee HTTP/1.1") {
        Ok((method, path, version)) => println!("{method:?} {path} {version:?}"),
        Err(error) => println!("{error}"),
    }
}
`,
expected: String.raw`501 Not Implemented`,
hint: "Each check is an `if` that returns, or an `ok_or` followed by `?`. `write!(f, ...)` inside `fmt` can call `self.status()`.",
wrong: [["if target.len() > MAX_TARGET {", "if target.len() >= MAX_TARGET {"], ["_ => return Err(ParseError::NotImplemented),", "_ => return Err(ParseError::BadRequest),"], ["if !is_token(method) {", "if method.is_empty() {"]],
snippets: [
{ compiles: true, stdout: String.raw`Ok("/scans")
Err(Bad)`, code: String.raw`#[derive(Debug)]
struct Bad;

impl From<std::str::Utf8Error> for Bad {
    fn from(_: std::str::Utf8Error) -> Self {
        Bad
    }
}

fn text(bytes: &[u8]) -> Result<&str, Bad> {
    Ok(std::str::from_utf8(bytes)?)
}

fn main() {
    println!("{:?}", text(b"/scans"));
    println!("{:?}", text(&[0xff]));
}` }] },
  ],
  challenges: [

{ id: 'request-parse', bin: 'http02_14_request_parse', title: "Parse a whole request", type: 'code', kind: 'challenge', difficulty: 7,
body: String.raw`Turn the lines that ~read_head~ returns, without their endings, into a ~Request~. The function to write is ~Request::parse(lines)~. It checks the request line first, from left to right, then the header lines.

- No lines, or a request line that is not three non-empty parts with single spaces: ~BadRequest~.
- The method must be a token (~BadRequest~). The five known names are case-sensitive. Another token of at most 6 bytes becomes ~Other~, a longer one gives ~NotImplemented~.
- A target over 8000 bytes: ~UriTooLong~. It must start with ~/~, be visible ASCII and hold no ~#~ (~BadRequest~). Split at the first ~?~.
- Version: as before, with ~VersionNotSupported~ for another major and ~BadRequest~ for a malformed one. ~1.2~ to ~1.9~ count as ~Http11~.
- Header lines: a token, a colon at once, and a UTF-8 value trimmed of spaces and tabs (~BadRequest~).
- More than one ~Host~, or none in HTTP/1.1: ~BadRequest~.`,
starter: String.raw`#[derive(Debug, PartialEq)]
enum Method { Get, Head, Post, Put, Delete, Other(String) }
#[derive(Debug, PartialEq)]
struct Target { path: String, query: Option<String> }
#[derive(Debug, PartialEq)]
enum Version { Http10, Http11 }
#[derive(Debug, PartialEq)]
struct Headers { lines: Vec<(String, String)> }
#[derive(Debug, PartialEq)]
struct Request { method: Method, target: Target, version: Version, headers: Headers }
#[derive(Debug, PartialEq)]
enum ParseError { BadRequest, NotImplemented, UriTooLong, VersionNotSupported }

impl ParseError {
    fn status(&self) -> u16 {
        match self {
            ParseError::BadRequest => 400,
            ParseError::NotImplemented => 501,
            ParseError::UriTooLong => 414,
            ParseError::VersionNotSupported => 505,
        }
    }
}

impl Headers {
    fn add(&mut self, name: &str, value: &str) {
        self.lines.push((name.to_string(), value.to_string()));
    }

    fn all<'a>(&'a self, name: &'a str) -> impl Iterator<Item = &'a str> {
        let same = move |line: &&(String, String)| line.0.eq_ignore_ascii_case(name);
        self.lines.iter().filter(same).map(|line| line.1.as_str())
    }
}

fn is_token(bytes: &[u8]) -> bool {
    !bytes.is_empty()
        && bytes.iter().all(|&byte| {
            byte.is_ascii_alphanumeric()
                || matches!(byte, b'!' | b'#' | b'$' | b'%' | b'&' | b'\'' | b'*' | b'+')
                || matches!(byte, b'-' | b'.' | b'^' | b'_' | b'${'`'}' | b'|' | b'~')
        })
}

impl Request {
    fn parse(lines: &[Vec<u8>]) -> Result<Request, ParseError> {
        todo!()
    }
}

fn main() {
    let lines = [b"GET /scans HTTP/1.1".to_vec(), b"Host: depot.crateline.example".to_vec()];
    match Request::parse(&lines) {
        Ok(request) => {
            println!("{:?} {}", request.method, request.target.path);
            println!("{:?}", request.headers.all("host").next());
        }
        Err(error) => println!("{}", error.status()),
    }
}
`,
tests: String.raw`fn parse(lines: &[&str]) -> Result<Request, ParseError> {
    let lines: Vec<Vec<u8>> = lines.iter().map(|line| line.as_bytes().to_vec()).collect();
    Request::parse(&lines)
}

fn status(lines: &[&str]) -> u16 {
    parse(lines).unwrap_err().status()
}

#[test]
fn builds_a_whole_request() {
    let lines = ["POST /scans?dry=1?x HTTP/1.1", "Host: depot", "X-Note: \t a: b \t", "x-note:c"];
    let request = parse(&lines).unwrap();
    assert_eq!(request.method, Method::Post);
    assert_eq!(request.target, Target { path: "/scans".into(), query: Some("dry=1?x".into()) });
    assert_eq!(request.version, Version::Http11);
    let notes: Vec<&str> = request.headers.all("X-NOTE").collect();
    assert_eq!(notes, ["a: b", "c"]);
}

#[test]
fn knows_its_methods() {
    let methods = [
        ("GET", Method::Get),
        ("HEAD", Method::Head),
        ("PUT", Method::Put),
        ("DELETE", Method::Delete),
        ("PATCH", Method::Other("PATCH".into())),
        ("get", Method::Other("get".into())),
    ];
    for (name, method) in methods {
        let line = format!("{name} / HTTP/1.0");
        assert_eq!(parse(&[&line]).unwrap().method, method);
    }
    assert_eq!(status(&["OPTIONS / HTTP/1.0"]), 501);
}

#[test]
fn refuses_a_malformed_request_line() {
    assert_eq!(status(&[]), 400);
    for line in ["", "GET /", "GET  / HTTP/1.0", "G:T / HTTP/1.0", "GET x HTTP/1.0", "GET /#a HTTP/1.0", "GET /\t HTTP/1.0"] {
        assert_eq!(status(&[line]), 400, "{line:?}");
    }
}

#[test]
fn limits_the_target() {
    let longest = format!("GET /{} HTTP/1.0", "a".repeat(7999));
    assert!(parse(&[&longest]).is_ok());
    let longer = format!("GET /{} HTTP/1.0", "a".repeat(8000));
    assert_eq!(status(&[&longer]), 414);
}

#[test]
fn checks_the_version() {
    assert_eq!(parse(&["GET / HTTP/1.5", "Host: a"]).unwrap().version, Version::Http11);
    assert_eq!(status(&["GET / HTTP/2.0"]), 505);
    assert_eq!(status(&["GET / http/1.1"]), 400);
    assert_eq!(status(&["GET / HTTP/1.11"]), 400);
}

#[test]
fn refuses_bad_header_lines() {
    for line in ["Host : a", " X: a", "no colon", ": a"] {
        assert_eq!(status(&["GET / HTTP/1.0", line]), 400, "{line:?}");
    }
    let lines = [b"GET / HTTP/1.0".to_vec(), b"X: \xff".to_vec()];
    assert_eq!(Request::parse(&lines), Err(ParseError::BadRequest));
}

#[test]
fn counts_the_hosts() {
    assert_eq!(status(&["GET / HTTP/1.1"]), 400);
    assert_eq!(status(&["GET / HTTP/1.0", "Host: a", "host: a"]), 400);
    assert!(parse(&["GET / HTTP/1.0"]).is_ok());
}`,
solution: String.raw`#[derive(Debug, PartialEq)]
enum Method { Get, Head, Post, Put, Delete, Other(String) }
#[derive(Debug, PartialEq)]
struct Target { path: String, query: Option<String> }
#[derive(Debug, PartialEq)]
enum Version { Http10, Http11 }
#[derive(Debug, PartialEq)]
struct Headers { lines: Vec<(String, String)> }
#[derive(Debug, PartialEq)]
struct Request { method: Method, target: Target, version: Version, headers: Headers }
#[derive(Debug, PartialEq)]
enum ParseError { BadRequest, NotImplemented, UriTooLong, VersionNotSupported }

impl ParseError {
    fn status(&self) -> u16 {
        match self {
            ParseError::BadRequest => 400,
            ParseError::NotImplemented => 501,
            ParseError::UriTooLong => 414,
            ParseError::VersionNotSupported => 505,
        }
    }
}

impl Headers {
    fn add(&mut self, name: &str, value: &str) {
        self.lines.push((name.to_string(), value.to_string()));
    }

    fn all<'a>(&'a self, name: &'a str) -> impl Iterator<Item = &'a str> {
        let same = move |line: &&(String, String)| line.0.eq_ignore_ascii_case(name);
        self.lines.iter().filter(same).map(|line| line.1.as_str())
    }
}

fn is_token(bytes: &[u8]) -> bool {
    !bytes.is_empty()
        && bytes.iter().all(|&byte| {
            byte.is_ascii_alphanumeric()
                || matches!(byte, b'!' | b'#' | b'$' | b'%' | b'&' | b'\'' | b'*' | b'+')
                || matches!(byte, b'-' | b'.' | b'^' | b'_' | b'${'`'}' | b'|' | b'~')
        })
}

impl Request {
    fn parse(lines: &[Vec<u8>]) -> Result<Request, ParseError> {
        use ParseError::BadRequest;
        let (first, fields) = lines.split_first().ok_or(BadRequest)?;
        let parts: Vec<&[u8]> = first.split(|&byte| byte == b' ').collect();
        let [method, target, version] = parts[..] else { return Err(BadRequest) };
        let method = method_of(method)?;
        let target = target_of(target)?;
        let version = match version.strip_prefix(b"HTTP/") {
            Some([b'1', b'.', b'0']) => Version::Http10,
            Some([b'1', b'.', b'1'..=b'9']) => Version::Http11,
            Some([b'0'..=b'9', b'.', b'0'..=b'9']) => return Err(ParseError::VersionNotSupported),
            _ => return Err(BadRequest),
        };
        let mut headers = Headers { lines: Vec::new() };
        for line in fields {
            let colon = line.iter().position(|&byte| byte == b':').ok_or(BadRequest)?;
            let name = text(&line[..colon])?;
            if !is_token(name.as_bytes()) {
                return Err(BadRequest);
            }
            headers.add(name, text(&line[colon + 1..])?.trim_matches([' ', '\t']));
        }
        match headers.all("Host").count() {
            1 => {}
            0 if version == Version::Http10 => {}
            _ => return Err(BadRequest),
        }
        Ok(Request { method, target, version, headers })
    }
}

fn text(bytes: &[u8]) -> Result<&str, ParseError> {
    std::str::from_utf8(bytes).map_err(|_| ParseError::BadRequest)
}

fn method_of(bytes: &[u8]) -> Result<Method, ParseError> {
    if !is_token(bytes) {
        return Err(ParseError::BadRequest);
    }
    Ok(match bytes {
        b"GET" => Method::Get,
        b"HEAD" => Method::Head,
        b"POST" => Method::Post,
        b"PUT" => Method::Put,
        b"DELETE" => Method::Delete,
        _ if bytes.len() <= 6 => Method::Other(text(bytes)?.to_string()),
        _ => return Err(ParseError::NotImplemented),
    })
}

fn target_of(bytes: &[u8]) -> Result<Target, ParseError> {
    if bytes.len() > 8000 {
        return Err(ParseError::UriTooLong);
    }
    let visible = bytes.iter().all(|&byte| byte.is_ascii_graphic() && byte != b'#');
    if !bytes.starts_with(b"/") || !visible {
        return Err(ParseError::BadRequest);
    }
    let all = text(bytes)?;
    let (path, query) = match all.split_once('?') {
        Some((path, query)) => (path, Some(query.to_string())),
        None => (all, None),
    };
    Ok(Target { path: path.to_string(), query })
}

fn main() {
    let lines = [b"GET /scans HTTP/1.1".to_vec(), b"Host: depot.crateline.example".to_vec()];
    match Request::parse(&lines) {
        Ok(request) => {
            println!("{:?} {}", request.method, request.target.path);
            println!("{:?}", request.headers.all("host").next());
        }
        Err(error) => println!("{}", error.status()),
    }
}
`,
expected: String.raw`Get /scans
Some("depot.crateline.example")`,
hint: "Write one small function per part, each returning a `Result`, so that `?` keeps `parse` short. `split_first` separates the request line from the header lines.",
wrong: [["_ if bytes.len() <= 6 =>", "_ if bytes.len() <= 16 =>"], ["if bytes.len() > 8000 {", "if bytes.len() >= 8000 {"], ["0 if version == Version::Http10 => {}", "0 => {}"]],
snippets: [
{ compiles: true, stdout: String.raw`14 bytes, then 1 lines`, code: String.raw`fn main() {
    let lines = [b"GET / HTTP/1.1".to_vec(), b"Host: depot".to_vec()];
    if let Some((first, rest)) = lines.split_first() {
        println!("{} bytes, then {} lines", first.len(), rest.len());
    }
}` }] },

{ id: 'routes', bin: 'http02_15_routes', title: "Match a route", type: 'code', kind: 'challenge', difficulty: 7,
body: String.raw`Noor wants paths such as ~/parcels/CL-4821/scans/3~ matched against patterns such as ~/parcels/{code}/scans/{number}~. The function is ~match_route(pattern, path)~, and the path is still percent-encoded and has no query.

- Both are split at ~/~ and need the same number of segments, so a trailing slash makes a difference.
- Each path segment is decoded on its own. A bad escape anywhere gives ~None~.
- A pattern segment ~{name}~ takes any non-empty segment.
- Any other pattern segment must equal the decoded path segment.
- On success, return the name and value pairs in pattern order.

~~~text
/parcels/{code}  /parcels/A%2F7  gives  code = A/7
/scans           /scans/         gives  None
~~~

The ~decode~ function is given.`,
starter: String.raw`fn decode(text: &str) -> Option<String> {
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

fn match_route(pattern: &str, path: &str) -> Option<Vec<(String, String)>> {
    todo!()
}

fn main() {
    let found = match_route("/parcels/{code}", "/parcels/CL%2D4821");
    println!("{found:?}");
}
`,
tests: String.raw`fn found(pattern: &str, path: &str) -> Option<Vec<(String, String)>> {
    match_route(pattern, path)
}

fn pairs(list: &[(&str, &str)]) -> Option<Vec<(String, String)>> {
    Some(list.iter().map(|&(name, value)| (name.to_string(), value.to_string())).collect())
}

#[test]
fn matches_fixed_paths() {
    assert_eq!(found("/scans", "/scans"), pairs(&[]));
    assert_eq!(found("/", "/"), pairs(&[]));
    assert_eq!(found("/scans", "/parcels"), None);
}

#[test]
fn captures_in_order() {
    let result = found("/parcels/{code}/scans/{number}", "/parcels/CL-4821/scans/3");
    assert_eq!(result, pairs(&[("code", "CL-4821"), ("number", "3")]));
}

#[test]
fn needs_the_same_number_of_segments() {
    assert_eq!(found("/parcels/{code}", "/parcels"), None);
    assert_eq!(found("/parcels/{code}", "/parcels/a/b"), None);
    assert_eq!(found("/scans", "/scans/"), None);
    assert_eq!(found("/scans/", "/scans"), None);
}

#[test]
fn keeps_an_encoded_slash_in_one_segment() {
    assert_eq!(found("/shelves/{label}", "/shelves/A%2F7"), pairs(&[("label", "A/7")]));
    assert_eq!(found("/shelves/A/7", "/shelves/A%2F7"), None);
}

#[test]
fn decodes_fixed_segments_too() {
    assert_eq!(found("/scans", "/sc%61ns"), pairs(&[]));
}

#[test]
fn refuses_an_empty_value() {
    assert_eq!(found("/parcels/{code}", "/parcels/"), None);
}

#[test]
fn refuses_a_bad_escape() {
    assert_eq!(found("/parcels/{code}", "/parcels/%4"), None);
    assert_eq!(found("/parcels/{code}", "/parcels/%FF"), None);
}`,
solution: String.raw`fn decode(text: &str) -> Option<String> {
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

fn match_route(pattern: &str, path: &str) -> Option<Vec<(String, String)>> {
    let wanted: Vec<&str> = pattern.split('/').collect();
    let given: Vec<&str> = path.split('/').collect();
    if wanted.len() != given.len() {
        return None;
    }
    let mut found = Vec::new();
    for (want, segment) in wanted.into_iter().zip(given) {
        let value = decode(segment)?;
        match want.strip_prefix('{').and_then(|rest| rest.strip_suffix('}')) {
            Some(name) if !value.is_empty() => found.push((name.to_string(), value)),
            None if want == value => {}
            _ => return None,
        }
    }
    Some(found)
}

fn main() {
    let found = match_route("/parcels/{code}", "/parcels/CL%2D4821");
    println!("{found:?}");
}
`,
expected: String.raw`Some([("code", "CL-4821")])`,
hint: "Collect both splits into vectors and compare their lengths first. `strip_prefix` and `strip_suffix` tell you whether a pattern segment is a placeholder.",
wrong: [["if wanted.len() != given.len() {", "if wanted.len() > given.len() {"], ["let given: Vec<&str> = path.split('/').collect();", "let whole = decode(path)?;\n    let given: Vec<&str> = whole.split('/').collect();"], ["Some(name) if !value.is_empty() =>", "Some(name) =>"]],
snippets: [
{ compiles: true, stdout: String.raw`Some("code")
["", "scans", ""]`, code: String.raw`fn main() {
    let part = "{code}";
    let name = part.strip_prefix('{').and_then(|rest| rest.strip_suffix('}'));
    println!("{name:?}");
    println!("{:?}", "/scans/".split('/').collect::<Vec<_>>());
}` }] },
  ],
} satisfies Chapter;
