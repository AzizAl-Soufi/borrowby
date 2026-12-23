import type { Chapter } from '../../src/lib/course/types.ts';

export default {
  id: 'http05',
  title: 'Bodies of unknown length',
  summary: 'Read and write chunked bodies, so that data can be sent while it is produced.',
  lessons: [

{ id: 'unknown-length', bin: 'http05_01_unknown_length', title: 'When nobody knows the length', type: 'quiz', kind: 'step', difficulty: 5,
body: String.raw`Mara wants a nightly export: every parcel of the day as CSV, sent while the database is still producing rows. ~Content-Length~ goes in the head, before the first byte of the body, and at that point nobody knows the number.

You have three choices. You can collect the whole export in memory and count it, but memory then grows with the day, and the client waits without seeing a byte. You can send no length and close the connection to mark the end. HTTP allows that for answers, but a broken connection closes too. Or you can send the body in **chunks**, each with its own length, as RFC 9112 describes:

~~~rust
fn main() {
    let answer = "HTTP/1.1 200 OK\r\nTransfer-Encoding: chunked\r\n\r\n7\r\nCL-4821\r\n6\r\n@NORTH\r\n0\r\n\r\n";
    for line in answer.split_inclusive('\n') {
        println!("{line:?}");
    }
}
~~~

~~~text
"HTTP/1.1 200 OK\r\n"
"Transfer-Encoding: chunked\r\n"
"\r\n"
"7\r\n"
"CL-4821\r\n"
"6\r\n"
"@NORTH\r\n"
"0\r\n"
"\r\n"
~~~

The head says ~Transfer-Encoding: chunked~ instead of a length. Each chunk is its size, CR LF, that many bytes of data, and CR LF again. A chunk of size zero ends the body, followed by an empty line. The content is ~CL-4821@NORTH~, and the sizes and line ends are not part of it.

> Remember: the sender of chunks needs the length of one piece, never of the whole.`,
question: 'An export is sent without any length, and closing the connection marks its end. The network drops after half the rows. What does the client see?',
options: ['An error, because the last row is missing', 'A shorter export that looks complete', 'Nothing, because a partial body is never delivered', 'A request from the server to start again'],
answer: 1,
explain: 'The only end mark is the closed connection, and a failure closes it too. RFC 9112 warns about this and says that a server should use a length or a transfer coding whenever possible.',
why: ['HTTP does not know how many rows you meant to send, so no missing row is noticed.', null, 'The bytes arrive as they are sent, and the client has no rule that would discard them.', 'HTTP has no message with which a server asks for a repeat.'],
more: [{
question: 'The data of one chunk happens to contain the bytes `0\\r\\n\\r\\n`. How does a correct reader treat them?',
options: ['It ends the body there', 'It rejects the message as malformed', 'It takes them as ordinary data', 'It waits for a second zero chunk'],
answer: 2,
explain: 'The size line says how many bytes of data follow. The reader takes that many without looking inside them, and only then expects the next size line.',
why: ['Only a zero in the place of a size line ends the body, and these bytes are inside a chunk.', 'Chunk data may be any bytes at all, so nothing is wrong with the message.', null, 'There is one last chunk, and these bytes are not it.'],
}],
snippets: [
{ compiles: true, stdout: String.raw`"HTTP/1.1 200 OK\r\n"
"Transfer-Encoding: chunked\r\n"
"\r\n"
"7\r\n"
"CL-4821\r\n"
"6\r\n"
"@NORTH\r\n"
"0\r\n"
"\r\n"`, code: String.raw`fn main() {
    let answer = "HTTP/1.1 200 OK\r\nTransfer-Encoding: chunked\r\n\r\n7\r\nCL-4821\r\n6\r\n@NORTH\r\n0\r\n\r\n";
    for line in answer.split_inclusive('\n') {
        println!("{line:?}");
    }
}` }] },

{ id: 'chunk-size', bin: 'http05_02_chunk_size', title: 'Read a chunk size', type: 'code', kind: 'step', difficulty: 5,
body: String.raw`The server must also read chunked requests, and every chunk starts with its size. The size is written in **hexadecimal**: the digits ~0~ to ~9~ and the letters ~a~ to ~f~, in either case. So ~1a~ and ~1A~ both mean 26, and ~10~ means 16.

std converts this with ~u64::from_str_radix~, where the second argument is the base. It accepts more than HTTP does:

~~~rust
fn main() {
    println!("{:?}", u64::from_str_radix("1A", 16));
    println!("{:?}", u64::from_str_radix("+a", 16));
    println!("{}", u64::from_str_radix("10000000000000000", 16).is_err());
}
~~~

~~~text
Ok(26)
Ok(10)
true
~~~

RFC 9112 defines the size as one or more hex digits and nothing else, so ~+a~ is not a size. Accepting it matters when another server sits in front of yours. If the two disagree about which lines are sizes, they disagree about where a request ends. So check the digits first.

The last line shows the other danger. Seventeen digits do not fit in a ~u64~, and std returns an error. RFC 9112 says that a recipient must expect large numbers and prevent overflow. Code that multiplies and adds by hand can wrap around to a small number, and then reads the rest of the data as the next request.`,
task: ['Noor finds that the server accepts `+a` as a chunk size', 'Make `chunk_size` return `None` unless every byte is a hex digit', 'Keep `None` for an empty text and for a number that does not fit'],
starter: String.raw`fn chunk_size(digits: &str) -> Option<u64> {
    u64::from_str_radix(digits, 16).ok()
}

fn main() {
    for text in ["1A", "0", "+a"] {
        println!("{:?}", chunk_size(text));
    }
}
`,
tests: String.raw`#[test]
fn reads_hex_in_either_case() {
    assert_eq!(chunk_size("1a"), Some(26));
    assert_eq!(chunk_size("1A"), Some(26));
    assert_eq!(chunk_size("10"), Some(16));
    assert_eq!(chunk_size("000"), Some(0));
}

#[test]
fn refuses_signs_prefixes_and_spaces() {
    for text in ["+a", "-1", "0x1a", " 5", "5 ", "g", ""] {
        assert_eq!(chunk_size(text), None, "{text:?}");
    }
}

#[test]
fn refuses_a_number_that_does_not_fit() {
    assert_eq!(chunk_size("ffffffffffffffff"), Some(u64::MAX));
    assert_eq!(chunk_size("10000000000000000"), None);
}`,
solution: String.raw`fn chunk_size(digits: &str) -> Option<u64> {
    if !digits.bytes().all(|byte| byte.is_ascii_hexdigit()) {
        return None;
    }
    u64::from_str_radix(digits, 16).ok()
}

fn main() {
    for text in ["1A", "0", "+a"] {
        println!("{:?}", chunk_size(text));
    }
}
`,
expected: 'Some(26)\nSome(0)\nNone',
hint: '`bytes().all(...)` with `is_ascii_hexdigit` checks the whole text before you convert it.',
wrong: [['byte.is_ascii_hexdigit()', 'byte.is_ascii_digit()'], ['byte.is_ascii_hexdigit()', 'byte != b\'-\''], ['u64::from_str_radix(digits, 16).ok()', 'Some(u64::from_str_radix(digits, 16).unwrap_or(u64::MAX))']],
snippets: [
{ compiles: true, stdout: 'Ok(26)\nOk(10)\ntrue', code: String.raw`fn main() {
    println!("{:?}", u64::from_str_radix("1A", 16));
    println!("{:?}", u64::from_str_radix("+a", 16));
    println!("{}", u64::from_str_radix("10000000000000000", 16).is_err());
}` }] },

{ id: 'chunk-extensions', bin: 'http05_03_chunk_extensions', title: 'Skip what follows the size', type: 'code', kind: 'step', difficulty: 6,
body: String.raw`A size line may carry more than a size. After the number, a sender can add **chunk extensions**, such as a signature of that chunk:

~~~text
5;sig=9f2c\r\n
~~~

Each one starts with ~;~, and spaces or tabs may stand before it. Your server knows none of them. RFC 9112 says that a recipient must ignore extensions it does not recognize, so refusing the line is wrong. Cut it at the first ~;~:

~~~rust
fn main() {
    println!("{:?}", "5 ;sig=9f2c".split_once(';'));
    println!("{:?}", "5".split_once(';'));
}
~~~

~~~text
Some(("5 ", "sig=9f2c"))
None
~~~

Ignoring has a cost. A client can send one byte of data in each chunk, with a huge extension in front of it. You would read megabytes and keep almost nothing, so a limit on the body never triggers. RFC 9112 says that a server ought to limit the **total** length of the extensions in a request, and answer with a client error beyond it.

A limit for each line is not enough, because the number of chunks is free. Keep one counter for the whole message, and let the caller pass it in with each line.`,
task: ['Make `size_of` accept a size followed by extensions, and ignore them', 'Allow spaces and tabs between the size and the `;`', 'Add every byte after the digits to `skipped`, and return `ExtensionsTooLong` once the sum is above `MAX_EXTENSIONS`'],
starter: String.raw`const MAX_EXTENSIONS: usize = 64;

#[derive(Debug, PartialEq)]
enum SizeError {
    BadSize,
    ExtensionsTooLong,
}

fn chunk_size(digits: &str) -> Option<u64> {
    if !digits.bytes().all(|byte| byte.is_ascii_hexdigit()) {
        return None;
    }
    u64::from_str_radix(digits, 16).ok()
}

fn size_of(line: &str, skipped: &mut usize) -> Result<u64, SizeError> {
    chunk_size(line).ok_or(SizeError::BadSize)
}

fn main() {
    let mut skipped = 0;
    for line in ["5;sig=9f2c", "1a"] {
        println!("{:?}", size_of(line, &mut skipped));
    }
    println!("skipped {skipped}, limit {MAX_EXTENSIONS}");
    println!("{:?}", SizeError::ExtensionsTooLong);
}
`,
tests: String.raw`fn one(line: &str) -> Result<u64, SizeError> {
    size_of(line, &mut 0)
}

#[test]
fn ignores_extensions() {
    assert_eq!(one("5"), Ok(5));
    assert_eq!(one("5;sig=9f2c"), Ok(5));
    assert_eq!(one("1A;a;b=\"x;y\""), Ok(26));
    assert_eq!(one("5 \t;sig=9f2c"), Ok(5));
}

#[test]
fn still_checks_the_size() {
    for line in [";sig=1", "+5;sig=1", "5 x", "5 ", " 5;a"] {
        assert_eq!(one(line), Err(SizeError::BadSize), "{line:?}");
    }
}

#[test]
fn counts_every_skipped_byte() {
    let mut skipped = 0;
    size_of("5 ;ab", &mut skipped).unwrap();
    size_of("5", &mut skipped).unwrap();
    size_of("5;c", &mut skipped).unwrap();
    assert_eq!(skipped, 6);
}

#[test]
fn limits_the_total_of_all_lines() {
    let line = format!("1;{}", "x".repeat(31));
    let mut skipped = 0;
    assert_eq!(size_of(&line, &mut skipped), Ok(1));
    assert_eq!(size_of(&line, &mut skipped), Ok(1));
    assert_eq!(size_of("1;", &mut skipped), Err(SizeError::ExtensionsTooLong));
}`,
solution: String.raw`const MAX_EXTENSIONS: usize = 64;

#[derive(Debug, PartialEq)]
enum SizeError {
    BadSize,
    ExtensionsTooLong,
}

fn chunk_size(digits: &str) -> Option<u64> {
    if !digits.bytes().all(|byte| byte.is_ascii_hexdigit()) {
        return None;
    }
    u64::from_str_radix(digits, 16).ok()
}

fn size_of(line: &str, skipped: &mut usize) -> Result<u64, SizeError> {
    let digits = match line.split_once(';') {
        Some((before, _extension)) => before.trim_end_matches([' ', '\t']),
        None => line,
    };
    *skipped += line.len() - digits.len();
    if *skipped > MAX_EXTENSIONS {
        return Err(SizeError::ExtensionsTooLong);
    }
    chunk_size(digits).ok_or(SizeError::BadSize)
}

fn main() {
    let mut skipped = 0;
    for line in ["5;sig=9f2c", "1a"] {
        println!("{:?}", size_of(line, &mut skipped));
    }
    println!("skipped {skipped}, limit {MAX_EXTENSIONS}");
    println!("{:?}", SizeError::ExtensionsTooLong);
}
`,
expected: 'Ok(5)\nOk(26)\nskipped 9, limit 64\nExtensionsTooLong',
hint: 'First find the digits: the part before `;` without trailing spaces and tabs, or the whole line. What you skipped is the difference of the two lengths.',
wrong: [['*skipped += line.len() - digits.len();', '*skipped = line.len() - digits.len();'], ['before.trim_end_matches([\' \', \'\\t\'])', 'before'], ['*skipped > MAX_EXTENSIONS', '*skipped >= MAX_EXTENSIONS']],
snippets: [
{ compiles: true, stdout: 'Some(("5 ", "sig=9f2c"))\nNone', code: String.raw`fn main() {
    println!("{:?}", "5 ;sig=9f2c".split_once(';'));
    println!("{:?}", "5".split_once(';'));
}` }] },

{ id: 'one-chunk', bin: 'http05_04_one_chunk', title: 'Read one chunk', type: 'code', kind: 'step', difficulty: 6,
body: String.raw`Now put a size line and its data together. A chunk is read in three moves: the size line, then exactly that many bytes, then CR LF.

The size line is found by its end, and the data is measured by its count. Data may hold CR LF itself, so never search it for a line end.

The CR LF after the data carries no information, which makes it tempting to read one more line and throw it away. Look at what happens when a sender announces 3 bytes and sends 5:

~~~rust
use std::io::BufRead;

fn main() -> std::io::Result<()> {
    let mut input: &[u8] = b"abcde\r\n0\r\n";
    let data = input[..3].to_vec();
    input.consume(3);
    let mut skipped = String::new();
    input.read_line(&mut skipped)?;
    println!("{} {skipped:?}", String::from_utf8_lossy(&data));
    Ok(())
}
~~~

~~~text
abc "de\r\n"
~~~

Two bytes vanished without a word. The sender and the server no longer agree about the body, and the server carries on. Read exactly two bytes and compare them with ~\r\n~. Anything else is ~InvalidData~.

The data itself is read as a body with a length: ~take~ and ~read_to_end~, so that memory follows what arrives, not what was announced. ~by_ref~ lends the reader to ~take~, so that you can go on using it.`,
task: ['Complete `read_chunk`: return the data of one chunk, or `None` for the chunk of size zero', 'Return `UnexpectedEof` if the input ends inside the data or before its CR LF', 'Return `InvalidData` if the data is not followed by CR LF'],
starter: String.raw`use std::io::{self, BufRead, Read};

fn read_line(input: &mut impl BufRead) -> io::Result<String> {
    let mut line = Vec::new();
    input.read_until(b'\n', &mut line)?;
    if line.pop() != Some(b'\n') {
        return Err(io::ErrorKind::UnexpectedEof.into());
    }
    if line.pop() != Some(b'\r') {
        return Err(io::ErrorKind::InvalidData.into());
    }
    Ok(String::from_utf8_lossy(&line).into_owned())
}

fn read_size(input: &mut impl BufRead) -> io::Result<u64> {
    let line = read_line(input)?;
    let digits = match line.split_once(';') {
        Some((before, _)) => before.trim_end_matches([' ', '\t']),
        None => &line,
    };
    if !digits.bytes().all(|byte| byte.is_ascii_hexdigit()) {
        return Err(io::ErrorKind::InvalidData.into());
    }
    u64::from_str_radix(digits, 16).map_err(|_| io::ErrorKind::InvalidData.into())
}

fn read_chunk(input: &mut impl BufRead) -> io::Result<Option<Vec<u8>>> {
    let size = read_size(input)?;
    let mut data = Vec::new();
    input.by_ref().take(size).read_to_end(&mut data)?;
    read_line(input)?;
    Ok(Some(data))
}

fn main() -> io::Result<()> {
    let mut input: &[u8] = b"7\r\nCL-4821\r\n0\r\n\r\n";
    while let Some(data) = read_chunk(&mut input)? {
        println!("{:?}", String::from_utf8_lossy(&data));
    }
    Ok(())
}
`,
tests: String.raw`use std::io::ErrorKind;

fn chunk(mut input: &[u8]) -> Result<Option<Vec<u8>>, ErrorKind> {
    read_chunk(&mut input).map_err(|error| error.kind())
}

#[test]
fn reads_one_chunk_and_no_more() {
    let mut input: &[u8] = b"7;a=b\r\nCL-4821\r\n6\r\n";
    assert_eq!(read_chunk(&mut input).unwrap().unwrap(), b"CL-4821");
    assert_eq!(input, b"6\r\n");
}

#[test]
fn keeps_line_ends_that_are_data() {
    assert_eq!(chunk(b"4\r\na\r\nb\r\n"), Ok(Some(b"a\r\nb".to_vec())));
}

#[test]
fn gives_none_for_the_last_chunk() {
    assert_eq!(chunk(b"0\r\n\r\n"), Ok(None));
}

#[test]
fn refuses_data_longer_than_announced() {
    assert_eq!(chunk(b"3\r\nabcde\r\n"), Err(ErrorKind::InvalidData));
    assert_eq!(chunk(b"3\r\nabc\n\n"), Err(ErrorKind::InvalidData));
}

#[test]
fn reports_an_input_that_ends_early() {
    for input in [&b""[..], b"5\r\nCL", b"5\r\nCL-48", b"5\r\nCL-48\r", b"ffffffffffffffff\r\nCL"] {
        assert_eq!(chunk(input), Err(ErrorKind::UnexpectedEof), "{input:?}");
    }
}`,
solution: String.raw`use std::io::{self, BufRead, Read};

fn read_line(input: &mut impl BufRead) -> io::Result<String> {
    let mut line = Vec::new();
    input.read_until(b'\n', &mut line)?;
    if line.pop() != Some(b'\n') {
        return Err(io::ErrorKind::UnexpectedEof.into());
    }
    if line.pop() != Some(b'\r') {
        return Err(io::ErrorKind::InvalidData.into());
    }
    Ok(String::from_utf8_lossy(&line).into_owned())
}

fn read_size(input: &mut impl BufRead) -> io::Result<u64> {
    let line = read_line(input)?;
    let digits = match line.split_once(';') {
        Some((before, _)) => before.trim_end_matches([' ', '\t']),
        None => &line,
    };
    if !digits.bytes().all(|byte| byte.is_ascii_hexdigit()) {
        return Err(io::ErrorKind::InvalidData.into());
    }
    u64::from_str_radix(digits, 16).map_err(|_| io::ErrorKind::InvalidData.into())
}

fn read_chunk(input: &mut impl BufRead) -> io::Result<Option<Vec<u8>>> {
    let size = read_size(input)?;
    if size == 0 {
        return Ok(None);
    }
    let mut data = Vec::new();
    input.by_ref().take(size).read_to_end(&mut data)?;
    let mut end = [0; 2];
    input.read_exact(&mut end)?;
    if end != *b"\r\n" {
        return Err(io::ErrorKind::InvalidData.into());
    }
    Ok(Some(data))
}

fn main() -> io::Result<()> {
    let mut input: &[u8] = b"7\r\nCL-4821\r\n0\r\n\r\n";
    while let Some(data) = read_chunk(&mut input)? {
        println!("{:?}", String::from_utf8_lossy(&data));
    }
    Ok(())
}
`,
expected: '"CL-4821"',
hint: 'Handle size zero first. After the data, `read_exact` into an array of two bytes. It also reports an input that has ended.',
wrong: [['if end != *b"\\r\\n" {', 'if false {'], ['input.read_exact(&mut end)?;', 'let _ = input.read(&mut end)?;'], ['if size == 0 {', 'if size == u64::MAX {']],
snippets: [
{ compiles: true, stdout: String.raw`abc "de\r\n"`, code: String.raw`use std::io::BufRead;

fn main() -> std::io::Result<()> {
    let mut input: &[u8] = b"abcde\r\n0\r\n";
    let data = input[..3].to_vec();
    input.consume(3);
    let mut skipped = String::new();
    input.read_line(&mut skipped)?;
    println!("{} {skipped:?}", String::from_utf8_lossy(&data));
    Ok(())
}` }] },

{ id: 'last-chunk', bin: 'http05_05_last_chunk', title: 'The end of the chunks', type: 'code', kind: 'step', difficulty: 6,
body: String.raw`The chunk of size zero says that no more data follows. The **message** is not over yet. After that line comes the **trailer section**: zero or more field lines, shaped like headers, and then an empty line. A sender can put there what it only knows at the end, such as a checksum.

~~~text
0\r\n
Checksum: 9f2c\r\n
\r\n
~~~

Usually there are no trailer fields, and the empty line follows the zero line directly. It is only two bytes, and forgetting them is easy, because the body you return is already correct. The damage shows up later, on a connection that stays open:

~~~rust
fn main() {
    let left = "\r\nGET /parcels/CL-4821 HTTP/1.1\r\n";
    println!("{:?}", left.lines().next());
}
~~~

~~~text
Some("")
~~~

The next request now starts with an empty line, and with trailer fields unread it starts with something far worse.

Your server has no use for trailers, so read each line and drop it. Do not add them to the headers. RFC 9110 forbids merging a trailer field into them unless the definition of that field allows it, since the server has already acted on the headers.

An input that ends before the zero chunk, or before the empty line, gives an incomplete message. Return the error, never the part you have.`,
task: ['After a chunked upload, the next request on the connection fails', 'Make `read_body` consume the trailer section, up to and including its empty line', 'Keep every early end an error'],
starter: String.raw`use std::io::{self, BufRead, Read};

fn read_line(input: &mut impl BufRead) -> io::Result<String> {
    let mut line = Vec::new();
    input.read_until(b'\n', &mut line)?;
    if line.pop() != Some(b'\n') {
        return Err(io::ErrorKind::UnexpectedEof.into());
    }
    if line.pop() != Some(b'\r') {
        return Err(io::ErrorKind::InvalidData.into());
    }
    Ok(String::from_utf8_lossy(&line).into_owned())
}

fn read_size(input: &mut impl BufRead) -> io::Result<u64> {
    let line = read_line(input)?;
    let digits = match line.split_once(';') {
        Some((before, _)) => before.trim_end_matches([' ', '\t']),
        None => &line,
    };
    if !digits.bytes().all(|byte| byte.is_ascii_hexdigit()) {
        return Err(io::ErrorKind::InvalidData.into());
    }
    u64::from_str_radix(digits, 16).map_err(|_| io::ErrorKind::InvalidData.into())
}

fn read_chunk(input: &mut impl BufRead) -> io::Result<Option<Vec<u8>>> {
    let size = read_size(input)?;
    if size == 0 {
        return Ok(None);
    }
    let mut data = Vec::new();
    input.by_ref().take(size).read_to_end(&mut data)?;
    let mut end = [0; 2];
    input.read_exact(&mut end)?;
    if end != *b"\r\n" {
        return Err(io::ErrorKind::InvalidData.into());
    }
    Ok(Some(data))
}

fn read_body(input: &mut impl BufRead) -> io::Result<Vec<u8>> {
    let mut body = Vec::new();
    while let Some(data) = read_chunk(input)? {
        body.extend(data);
    }
    Ok(body)
}

fn main() -> io::Result<()> {
    let mut input: &[u8] = b"7\r\nCL-4821\r\n0\r\n\r\nGET / HTTP/1.1\r\n";
    println!("{:?}", String::from_utf8_lossy(&read_body(&mut input)?));
    println!("next: {:?}", read_line(&mut input)?);
    Ok(())
}
`,
tests: String.raw`#[test]
fn joins_the_chunks_and_leaves_the_next_request() {
    let mut input: &[u8] = b"7\r\nCL-4821\r\n6\r\n@NORTH\r\n0\r\n\r\nGET /";
    assert_eq!(read_body(&mut input).unwrap(), b"CL-4821@NORTH");
    assert_eq!(input, b"GET /");
}

#[test]
fn drops_trailer_fields() {
    let mut input: &[u8] = b"2\r\nok\r\n0\r\nChecksum: 9f2c\r\nVan: 3\r\n\r\nGET /";
    assert_eq!(read_body(&mut input).unwrap(), b"ok");
    assert_eq!(input, b"GET /");
}

#[test]
fn needs_the_last_chunk() {
    let mut input: &[u8] = b"2\r\nok\r\n";
    assert_eq!(read_body(&mut input).unwrap_err().kind(), io::ErrorKind::UnexpectedEof);
}

#[test]
fn needs_the_empty_line() {
    for text in [&b"0\r\n"[..], b"0\r\nVan: 3\r\n", b"0\r\n\r"] {
        let mut input = text;
        let error = read_body(&mut input).unwrap_err();
        assert_eq!(error.kind(), io::ErrorKind::UnexpectedEof);
    }
}`,
solution: String.raw`use std::io::{self, BufRead, Read};

fn read_line(input: &mut impl BufRead) -> io::Result<String> {
    let mut line = Vec::new();
    input.read_until(b'\n', &mut line)?;
    if line.pop() != Some(b'\n') {
        return Err(io::ErrorKind::UnexpectedEof.into());
    }
    if line.pop() != Some(b'\r') {
        return Err(io::ErrorKind::InvalidData.into());
    }
    Ok(String::from_utf8_lossy(&line).into_owned())
}

fn read_size(input: &mut impl BufRead) -> io::Result<u64> {
    let line = read_line(input)?;
    let digits = match line.split_once(';') {
        Some((before, _)) => before.trim_end_matches([' ', '\t']),
        None => &line,
    };
    if !digits.bytes().all(|byte| byte.is_ascii_hexdigit()) {
        return Err(io::ErrorKind::InvalidData.into());
    }
    u64::from_str_radix(digits, 16).map_err(|_| io::ErrorKind::InvalidData.into())
}

fn read_chunk(input: &mut impl BufRead) -> io::Result<Option<Vec<u8>>> {
    let size = read_size(input)?;
    if size == 0 {
        return Ok(None);
    }
    let mut data = Vec::new();
    input.by_ref().take(size).read_to_end(&mut data)?;
    let mut end = [0; 2];
    input.read_exact(&mut end)?;
    if end != *b"\r\n" {
        return Err(io::ErrorKind::InvalidData.into());
    }
    Ok(Some(data))
}

fn read_body(input: &mut impl BufRead) -> io::Result<Vec<u8>> {
    let mut body = Vec::new();
    while let Some(data) = read_chunk(input)? {
        body.extend(data);
    }
    while !read_line(input)?.is_empty() {}
    Ok(body)
}

fn main() -> io::Result<()> {
    let mut input: &[u8] = b"7\r\nCL-4821\r\n0\r\n\r\nGET / HTTP/1.1\r\n";
    println!("{:?}", String::from_utf8_lossy(&read_body(&mut input)?));
    println!("next: {:?}", read_line(&mut input)?);
    Ok(())
}
`,
expected: '"CL-4821"\nnext: "GET / HTTP/1.1"',
hint: 'After the loop over chunks, keep calling `read_line` until it returns an empty text. `?` passes an early end on.',
wrong: [['while !read_line(input)?.is_empty() {}', 'read_line(input)?;'], ['while !read_line(input)?.is_empty() {}', 'while input.read_until(b\'\\n\', &mut Vec::new())? > 0 {}'], ['while !read_line(input)?.is_empty() {}', 'while read_line(input).is_ok_and(|line| !line.is_empty()) {}']],
snippets: [
{ compiles: true, stdout: 'Some("")', code: String.raw`fn main() {
    let left = "\r\nGET /parcels/CL-4821 HTTP/1.1\r\n";
    println!("{:?}", left.lines().next());
}` }] },

{ id: 'decode-limit', bin: 'http05_06_decode_limit', title: 'Limit the sum, not the parts', type: 'code', kind: 'step', difficulty: 6,
body: String.raw`With ~Content-Length~ you refused a large body by looking at one number in the head. A chunked body has no such number. It reveals its size one chunk at a time, and it may never stop.

The first idea is to refuse any chunk above the limit. That stops one huge chunk and nothing else. A thousand chunks of 100 bytes all pass a limit of 4096, and together they are far above it. The limit belongs to the **total**.

So keep a running sum, and test it when a size line arrives, **before** you read the data. A body that is too large gets ~413~ without costing you its bytes.

The sum needs care too. The sizes come from the client, and two large ones overflow a ~u64~. A debug build then panics, and a release build wraps around to a small number that passes your test. ~checked_add~ returns ~None~ instead:

~~~rust
fn main() {
    println!("{:?}", 4000_u64.checked_add(96));
    println!("{:?}", 1_u64.checked_add(u64::MAX));
}
~~~

~~~text
Some(4096)
None
~~~

After a ~413~ the rest of the body is still on the connection. A server that will not read it has to close the connection after answering.`,
task: ['Make `read_body` refuse a body with more than `max` data bytes in all, with `413`', 'Refuse it as soon as the size line shows the excess, before reading that data', 'Add the sizes without overflow'],
starter: String.raw`use std::io::{self, BufRead, Read};

fn read_line(input: &mut impl BufRead) -> io::Result<String> {
    let mut line = Vec::new();
    input.read_until(b'\n', &mut line)?;
    if line.pop() != Some(b'\n') {
        return Err(io::ErrorKind::UnexpectedEof.into());
    }
    if line.pop() != Some(b'\r') {
        return Err(io::ErrorKind::InvalidData.into());
    }
    Ok(String::from_utf8_lossy(&line).into_owned())
}

fn read_size(input: &mut impl BufRead) -> io::Result<u64> {
    let line = read_line(input)?;
    let digits = match line.split_once(';') {
        Some((before, _)) => before.trim_end_matches([' ', '\t']),
        None => &line,
    };
    if !digits.bytes().all(|byte| byte.is_ascii_hexdigit()) {
        return Err(io::ErrorKind::InvalidData.into());
    }
    u64::from_str_radix(digits, 16).map_err(|_| io::ErrorKind::InvalidData.into())
}

fn read_body(input: &mut impl BufRead, max: u64) -> Result<Vec<u8>, u16> {
    let mut body = Vec::new();
    loop {
        let size = read_size(input).map_err(|_| 400_u16)?;
        if size == 0 {
            break;
        }
        if size > max {
            return Err(413);
        }
        input.by_ref().take(size).read_to_end(&mut body).map_err(|_| 400_u16)?;
        if !read_line(input).map_err(|_| 400_u16)?.is_empty() {
            return Err(400);
        }
    }
    while !read_line(input).map_err(|_| 400_u16)?.is_empty() {}
    Ok(body)
}

fn main() {
    let mut input: &[u8] = b"5\r\nCL-48\r\n5\r\n21@NO\r\n0\r\n\r\n";
    println!("{:?}", read_body(&mut input, 8).map(|body| body.len()));
}
`,
tests: String.raw`fn read(mut input: &[u8], max: u64) -> Result<Vec<u8>, u16> {
    read_body(&mut input, max)
}

#[test]
fn accepts_a_body_of_exactly_the_limit() {
    assert_eq!(read(b"3\r\nCL-\r\n4\r\n4821\r\n0\r\n\r\n", 7), Ok(b"CL-4821".to_vec()));
}

#[test]
fn adds_up_small_chunks() {
    let body = format!("{}0\r\n\r\n", "3\r\nabc\r\n".repeat(20));
    assert_eq!(read(body.as_bytes(), 8), Err(413));
}

#[test]
fn stops_before_the_data_that_is_too_much() {
    let mut input: &[u8] = b"8\r\nCL-4821@\r\n8\r\nNORTHGET";
    assert_eq!(read_body(&mut input, 10), Err(413));
    assert_eq!(input, b"NORTHGET");
}

#[test]
fn survives_sizes_that_overflow() {
    assert_eq!(read(b"1\r\na\r\nffffffffffffffff\r\n", 100), Err(413));
}

#[test]
fn still_refuses_a_broken_body() {
    assert_eq!(read(b"3\r\nabcde\r\n0\r\n\r\n", 100), Err(400));
    assert_eq!(read(b"3\r\nabc\r\n", 100), Err(400));
}`,
solution: String.raw`use std::io::{self, BufRead, Read};

fn read_line(input: &mut impl BufRead) -> io::Result<String> {
    let mut line = Vec::new();
    input.read_until(b'\n', &mut line)?;
    if line.pop() != Some(b'\n') {
        return Err(io::ErrorKind::UnexpectedEof.into());
    }
    if line.pop() != Some(b'\r') {
        return Err(io::ErrorKind::InvalidData.into());
    }
    Ok(String::from_utf8_lossy(&line).into_owned())
}

fn read_size(input: &mut impl BufRead) -> io::Result<u64> {
    let line = read_line(input)?;
    let digits = match line.split_once(';') {
        Some((before, _)) => before.trim_end_matches([' ', '\t']),
        None => &line,
    };
    if !digits.bytes().all(|byte| byte.is_ascii_hexdigit()) {
        return Err(io::ErrorKind::InvalidData.into());
    }
    u64::from_str_radix(digits, 16).map_err(|_| io::ErrorKind::InvalidData.into())
}

fn read_body(input: &mut impl BufRead, max: u64) -> Result<Vec<u8>, u16> {
    let mut body = Vec::new();
    let mut total: u64 = 0;
    loop {
        let size = read_size(input).map_err(|_| 400_u16)?;
        if size == 0 {
            break;
        }
        total = match total.checked_add(size) {
            Some(sum) if sum <= max => sum,
            _ => return Err(413),
        };
        input.by_ref().take(size).read_to_end(&mut body).map_err(|_| 400_u16)?;
        if !read_line(input).map_err(|_| 400_u16)?.is_empty() {
            return Err(400);
        }
    }
    while !read_line(input).map_err(|_| 400_u16)?.is_empty() {}
    Ok(body)
}

fn main() {
    let mut input: &[u8] = b"5\r\nCL-48\r\n5\r\n21@NO\r\n0\r\n\r\n";
    println!("{:?}", read_body(&mut input, 8).map(|body| body.len()));
}
`,
expected: 'Err(413)',
hint: 'Keep a `total` outside the loop. A `match` on `checked_add` with a guard handles the overflow and the limit in one place.',
wrong: [['Some(sum) if sum <= max => sum,', 'Some(sum) if size <= max => sum,'], ['total.checked_add(size)', 'Some(total.wrapping_add(size))'], ['Some(sum) if sum <= max => sum,', 'Some(sum) if sum < max => sum,']],
snippets: [
{ compiles: true, stdout: 'Some(4096)\nNone', code: String.raw`fn main() {
    println!("{:?}", 4000_u64.checked_add(96));
    println!("{:?}", 1_u64.checked_add(u64::MAX));
}` }] },

{ id: 'chunk-reader', bin: 'http05_07_chunk_reader', title: 'Chunks behind the Read trait', type: 'code', kind: 'step', difficulty: 7,
body: String.raw`Your handlers read a body with a length through ~Read~. A handler should not care how the client framed it, so wrap the chunked input in a type that implements ~Read~ and hands out data only:

~~~rust
struct ChunkedReader<R> {
    input: R,
    left: u64,
    done: bool,
}
~~~

Each call to ~read~ gives at most one buffer of data, and a chunk may be far larger than that. ~left~ remembers how much of the current chunk is still on the connection.

When ~left~ is zero, the next bytes are a size line, so read that first. A size of zero means that the trailer section follows: consume it and set ~done~, so that later calls return zero without touching the input. After that point the bytes belong to the next request.

When data remains, pass ~input~ a shortened slice of ~buf~, never longer than ~left~. Once the last byte of a chunk is out, check its CR LF right away.

One rule decides whether this reader is safe. ~Ok(0)~ tells the caller that the body is **complete**. So return it only after the zero chunk and its empty line. If the input ends anywhere before that, return ~UnexpectedEof~, or ~read_to_end~ will present half an upload as a whole one.`,
task: ['Complete the middle of `read`; the two checks around it are written', 'Read a size line when `left` is zero, and finish the body on size zero', 'Return data only, at most `left` bytes, and check the CR LF at the end of each chunk'],
starter: String.raw`use std::io::{self, BufRead, Read};

fn read_line(input: &mut impl BufRead) -> io::Result<String> {
    let mut line = Vec::new();
    input.read_until(b'\n', &mut line)?;
    if line.pop() != Some(b'\n') {
        return Err(io::ErrorKind::UnexpectedEof.into());
    }
    if line.pop() != Some(b'\r') {
        return Err(io::ErrorKind::InvalidData.into());
    }
    Ok(String::from_utf8_lossy(&line).into_owned())
}

fn read_size(input: &mut impl BufRead) -> io::Result<u64> {
    let line = read_line(input)?;
    let digits = match line.split_once(';') {
        Some((before, _)) => before.trim_end_matches([' ', '\t']),
        None => &line,
    };
    if !digits.bytes().all(|byte| byte.is_ascii_hexdigit()) {
        return Err(io::ErrorKind::InvalidData.into());
    }
    u64::from_str_radix(digits, 16).map_err(|_| io::ErrorKind::InvalidData.into())
}

struct ChunkedReader<R> {
    input: R,
    left: u64,
    done: bool,
}

impl<R: BufRead> Read for ChunkedReader<R> {
    fn read(&mut self, buf: &mut [u8]) -> io::Result<usize> {
        if self.done || buf.is_empty() {
            return Ok(0);
        }
        todo!("size line, data, CR LF");
    }
}

fn main() -> io::Result<()> {
    let input: &[u8] = b"7\r\nCL-4821\r\n6\r\n@NORTH\r\n0\r\n\r\n";
    let mut text = String::new();
    ChunkedReader { input, left: 0, done: false }.read_to_string(&mut text)?;
    println!("{text}");
    Ok(())
}
`,
tests: String.raw`fn reader(input: &[u8]) -> ChunkedReader<&[u8]> {
    ChunkedReader { input, left: 0, done: false }
}

#[test]
fn hands_out_data_in_small_parts() {
    let mut body = reader(b"7;a=b\r\nCL-4821\r\n6\r\n@NORTH\r\n0\r\n\r\n");
    let mut buf = [0; 3];
    let mut found = Vec::new();
    for _ in 0..20 {
        let n = body.read(&mut buf).unwrap();
        found.extend_from_slice(&buf[..n]);
    }
    assert_eq!(found, b"CL-4821@NORTH");
}

#[test]
fn stops_before_the_next_request() {
    let mut body = reader(b"2\r\nok\r\n0\r\nVan: 3\r\n\r\nGET /");
    let mut found = Vec::new();
    body.read_to_end(&mut found).unwrap();
    assert_eq!(body.read(&mut [0; 8]).unwrap(), 0);
    assert_eq!(found, b"ok");
    assert_eq!(body.input, b"GET /");
}

#[test]
fn never_calls_a_cut_body_complete() {
    for input in [&b"5\r\nCL"[..], b"2\r\nok\r\n", b"2\r\nok\r\n0\r\n", b""] {
        let error = reader(input).read_to_end(&mut Vec::new()).unwrap_err();
        assert_eq!(error.kind(), io::ErrorKind::UnexpectedEof, "{input:?}");
    }
}

#[test]
fn checks_the_end_of_each_chunk() {
    let error = reader(b"2\r\nokay\r\n0\r\n\r\n").read_to_end(&mut Vec::new()).unwrap_err();
    assert_eq!(error.kind(), io::ErrorKind::InvalidData);
}

#[test]
fn an_empty_buffer_reads_nothing() {
    let mut body = reader(b"2\r\nok\r\n0\r\n\r\n");
    assert_eq!(body.read(&mut []).unwrap(), 0);
    assert_eq!(body.input.len(), 12);
}`,
solution: String.raw`use std::io::{self, BufRead, Read};

fn read_line(input: &mut impl BufRead) -> io::Result<String> {
    let mut line = Vec::new();
    input.read_until(b'\n', &mut line)?;
    if line.pop() != Some(b'\n') {
        return Err(io::ErrorKind::UnexpectedEof.into());
    }
    if line.pop() != Some(b'\r') {
        return Err(io::ErrorKind::InvalidData.into());
    }
    Ok(String::from_utf8_lossy(&line).into_owned())
}

fn read_size(input: &mut impl BufRead) -> io::Result<u64> {
    let line = read_line(input)?;
    let digits = match line.split_once(';') {
        Some((before, _)) => before.trim_end_matches([' ', '\t']),
        None => &line,
    };
    if !digits.bytes().all(|byte| byte.is_ascii_hexdigit()) {
        return Err(io::ErrorKind::InvalidData.into());
    }
    u64::from_str_radix(digits, 16).map_err(|_| io::ErrorKind::InvalidData.into())
}

struct ChunkedReader<R> {
    input: R,
    left: u64,
    done: bool,
}

impl<R: BufRead> Read for ChunkedReader<R> {
    fn read(&mut self, buf: &mut [u8]) -> io::Result<usize> {
        if self.done || buf.is_empty() {
            return Ok(0);
        }
        if self.left == 0 {
            self.left = read_size(&mut self.input)?;
            if self.left == 0 {
                while !read_line(&mut self.input)?.is_empty() {}
                self.done = true;
                return Ok(0);
            }
        }
        let most = self.left.min(buf.len() as u64) as usize;
        let n = self.input.read(&mut buf[..most])?;
        if n == 0 {
            return Err(io::ErrorKind::UnexpectedEof.into());
        }
        self.left -= n as u64;
        if self.left == 0 && !read_line(&mut self.input)?.is_empty() {
            return Err(io::ErrorKind::InvalidData.into());
        }
        Ok(n)
    }
}

fn main() -> io::Result<()> {
    let input: &[u8] = b"7\r\nCL-4821\r\n6\r\n@NORTH\r\n0\r\n\r\n";
    let mut text = String::new();
    ChunkedReader { input, left: 0, done: false }.read_to_string(&mut text)?;
    println!("{text}");
    Ok(())
}
`,
expected: 'CL-4821@NORTH',
hint: 'Three parts: refill `left` if it is zero, read at most `left` bytes and subtract the count, then expect an empty line when `left` reaches zero.',
wrong: [['return Err(io::ErrorKind::UnexpectedEof.into());', 'return Ok(0);'], ['self.done = true;', ''], ['while !read_line(&mut self.input)?.is_empty() {}', '']],
snippets: [
{ compiles: true, code: String.raw`struct ChunkedReader<R> {
    input: R,
    left: u64,
    done: bool,
}

fn main() {
    let body = ChunkedReader { input: (), left: 0, done: false };
    println!("{:?} {} {}", body.input, body.left, body.done);
}` }] },

{ id: 'write-chunk', bin: 'http05_08_write_chunk', title: 'Write a chunk', type: 'code', kind: 'step', difficulty: 5,
body: String.raw`Now the other direction: the export. To send a piece of data as a chunk, you write its length in hexadecimal, CR LF, the data, and CR LF.

In a format string, ~{:x}~ writes a number in hexadecimal:

~~~rust
fn main() {
    let row = "CL-4821,NORTH\n";
    println!("{:?}", format!("{:x}\r\n{row}\r\n", row.len()));
}
~~~

~~~text
"e\r\nCL-4821,NORTH\n\r\n"
~~~

The row has 14 bytes, so its size line says ~e~. A plain ~{}~ would write ~14~, which the reader takes as 20. It then swallows six bytes of framing and data that follows, and the error surfaces far from its cause. With fewer than 10 bytes both forms look the same, so a test with tiny data misses the bug.

There is one length you must not write: **zero**. A chunk of size zero is the end mark. An export that writes an empty chunk, perhaps for a depot with no parcels yet, ends its own body there. The client takes the message as complete, and reads the rows that follow as the start of the next answer. So writing no data must write nothing at all.

Write the data with ~write_all~. It can be any bytes, and ~write~ may accept only part of them.`,
task: ['Pim opens an export and finds it cut after the first empty part', 'Fix `write_chunk` so that empty data writes nothing', 'Write the size in hexadecimal'],
starter: String.raw`use std::io::{self, Write};

fn write_chunk(output: &mut impl Write, data: &[u8]) -> io::Result<()> {
    write!(output, "{}\r\n", data.len())?;
    output.write_all(data)?;
    output.write_all(b"\r\n")
}

fn main() -> io::Result<()> {
    let mut output = Vec::new();
    for row in ["CL-4821,NORTH\n", "", "CL-7,SOUTH\n"] {
        write_chunk(&mut output, row.as_bytes())?;
    }
    println!("{:?}", String::from_utf8_lossy(&output));
    Ok(())
}
`,
tests: String.raw`struct Narrow(Vec<u8>);

impl Write for Narrow {
    fn write(&mut self, buf: &[u8]) -> io::Result<usize> {
        let n = buf.len().min(3);
        self.0.extend_from_slice(&buf[..n]);
        Ok(n)
    }

    fn flush(&mut self) -> io::Result<()> {
        Ok(())
    }
}

fn sent(data: &[u8]) -> Vec<u8> {
    let mut output = Narrow(Vec::new());
    write_chunk(&mut output, data).unwrap();
    output.0
}

#[test]
fn writes_size_data_and_line_ends() {
    assert_eq!(sent(b"CL-4821"), b"7\r\nCL-4821\r\n");
}

#[test]
fn writes_the_size_in_hex() {
    let data = [b'x'; 26];
    assert!(sent(&data).starts_with(b"1a\r\nxxx"));
    assert_eq!(sent(&data).len(), 32);
}

#[test]
fn writes_nothing_for_no_data() {
    assert_eq!(sent(b""), b"");
}`,
solution: String.raw`use std::io::{self, Write};

fn write_chunk(output: &mut impl Write, data: &[u8]) -> io::Result<()> {
    if data.is_empty() {
        return Ok(());
    }
    write!(output, "{:x}\r\n", data.len())?;
    output.write_all(data)?;
    output.write_all(b"\r\n")
}

fn main() -> io::Result<()> {
    let mut output = Vec::new();
    for row in ["CL-4821,NORTH\n", "", "CL-7,SOUTH\n"] {
        write_chunk(&mut output, row.as_bytes())?;
    }
    println!("{:?}", String::from_utf8_lossy(&output));
    Ok(())
}
`,
expected: String.raw`"e\r\nCL-4821,NORTH\n\r\nb\r\nCL-7,SOUTH\n\r\n"`,
hint: 'Return early when `data` is empty. One letter in the format string changes the base.',
wrong: [['"{:x}\\r\\n"', '"{}\\r\\n"'], ['if data.is_empty() {', 'if false {'], ['output.write_all(data)?;', 'output.write(data)?;']],
snippets: [
{ compiles: true, stdout: String.raw`"e\r\nCL-4821,NORTH\n\r\n"`, code: String.raw`fn main() {
    let row = "CL-4821,NORTH\n";
    println!("{:?}", format!("{:x}\r\n{row}\r\n", row.len()));
}` }] },

{ id: 'finish-body', bin: 'http05_09_finish_body', title: 'End the body on purpose', type: 'code', kind: 'step', difficulty: 6,
body: String.raw`A ~ChunkedWriter~ implements ~Write~ and turns each write into one chunk. Something still has to send the zero chunk and the empty line.

~Drop~ looks like the natural place, and it is the wrong one. A value is dropped on **every** way out of a function, also when ~?~ leaves early because the database failed. The last chunk would then mark half an export as complete. ~drop~ cannot return an error either, so a failed final write would go unnoticed.

So ending is a method that you call: ~finish(self)~. Without it, the body has no last chunk. RFC 9112 makes such a message incomplete, and the client can tell. The server then closes the connection.

~finish~ takes ~self~ by value, so the writer is gone afterwards. The compiler rejects a row written after the end, with error ~E0382~ for the use of a moved value:

~~~rust
struct Body;

impl Body {
    fn write(&mut self) {}
    fn finish(self) {}
}

fn main() {
    let mut body = Body;
    body.finish();
    body.write();
}
~~~

In a language without moves you would guard this with a flag and check it at run time. Here the mistake never gets into a build.`,
task: ['`main` does not compile: move the late row before the end of the body', 'Make `finish` write the zero chunk and the empty line, then flush', 'Return the error of either step'],
starter: String.raw`use std::io::{self, Write};

fn write_chunk(output: &mut impl Write, data: &[u8]) -> io::Result<()> {
    if data.is_empty() {
        return Ok(());
    }
    write!(output, "{:x}\r\n", data.len())?;
    output.write_all(data)?;
    output.write_all(b"\r\n")
}

struct ChunkedWriter<W> {
    output: W,
}

impl<W: Write> Write for ChunkedWriter<W> {
    fn write(&mut self, data: &[u8]) -> io::Result<usize> {
        write_chunk(&mut self.output, data)?;
        Ok(data.len())
    }

    fn flush(&mut self) -> io::Result<()> {
        self.output.flush()
    }
}

impl<W: Write> ChunkedWriter<W> {
    fn finish(mut self) -> io::Result<()> {
        let _ = self.output.write_all(b"0\r\n");
        Ok(())
    }
}

fn main() -> io::Result<()> {
    let mut output = Vec::new();
    let mut body = ChunkedWriter { output: &mut output };
    body.write_all(b"CL-4821")?;
    body.finish()?;
    body.write_all(b"CL-7")?;
    println!("{:?}", String::from_utf8_lossy(&output));
    Ok(())
}
`,
starterError: 'E0382',
tests: String.raw`#[derive(Default)]
struct Probe {
    got: Vec<u8>,
    flushed: usize,
    refuse_write: bool,
    refuse_flush: bool,
}

impl Write for Probe {
    fn write(&mut self, buf: &[u8]) -> io::Result<usize> {
        if self.refuse_write {
            return Err(io::ErrorKind::BrokenPipe.into());
        }
        self.got.extend_from_slice(buf);
        Ok(buf.len())
    }

    fn flush(&mut self) -> io::Result<()> {
        if self.refuse_flush {
            return Err(io::ErrorKind::TimedOut.into());
        }
        self.flushed = self.got.len();
        Ok(())
    }
}

fn finish(probe: &mut Probe) -> io::Result<()> {
    ChunkedWriter { output: probe }.finish()
}

#[test]
fn ends_the_body_and_flushes() {
    let mut probe = Probe::default();
    finish(&mut probe).unwrap();
    assert_eq!(probe.got, b"0\r\n\r\n");
    assert_eq!(probe.flushed, 5);
}

#[test]
fn reports_a_failed_write() {
    let mut probe = Probe { refuse_write: true, ..Probe::default() };
    assert_eq!(finish(&mut probe).unwrap_err().kind(), io::ErrorKind::BrokenPipe);
}

#[test]
fn reports_a_failed_flush() {
    let mut probe = Probe { refuse_flush: true, ..Probe::default() };
    assert_eq!(finish(&mut probe).unwrap_err().kind(), io::ErrorKind::TimedOut);
}

#[test]
fn leaves_an_unfinished_body_open() {
    let mut probe = Probe::default();
    ChunkedWriter { output: &mut probe }.write_all(b"ok").unwrap();
    assert_eq!(probe.got, b"2\r\nok\r\n");
}`,
solution: String.raw`use std::io::{self, Write};

fn write_chunk(output: &mut impl Write, data: &[u8]) -> io::Result<()> {
    if data.is_empty() {
        return Ok(());
    }
    write!(output, "{:x}\r\n", data.len())?;
    output.write_all(data)?;
    output.write_all(b"\r\n")
}

struct ChunkedWriter<W> {
    output: W,
}

impl<W: Write> Write for ChunkedWriter<W> {
    fn write(&mut self, data: &[u8]) -> io::Result<usize> {
        write_chunk(&mut self.output, data)?;
        Ok(data.len())
    }

    fn flush(&mut self) -> io::Result<()> {
        self.output.flush()
    }
}

impl<W: Write> ChunkedWriter<W> {
    fn finish(mut self) -> io::Result<()> {
        self.output.write_all(b"0\r\n\r\n")?;
        self.output.flush()
    }
}

fn main() -> io::Result<()> {
    let mut output = Vec::new();
    let mut body = ChunkedWriter { output: &mut output };
    body.write_all(b"CL-4821")?;
    body.write_all(b"CL-7")?;
    body.finish()?;
    println!("{:?}", String::from_utf8_lossy(&output));
    Ok(())
}
`,
expected: String.raw`"7\r\nCL-4821\r\n4\r\nCL-7\r\n0\r\n\r\n"`,
hint: 'The end of the body is five bytes. Use `?` on the write, and let the result of `flush` be the result of the method.',
wrong: [['b"0\\r\\n\\r\\n"', 'b"0\\r\\n"'], ['self.output.write_all(b"0\\r\\n\\r\\n")?;', 'let _ = self.output.write_all(b"0\\r\\n\\r\\n");'], ['self.output.flush()\n    }\n}\n\nfn main', 'Ok(())\n    }\n}\n\nfn main']],
snippets: [
{ compiles: false, errorCode: 'E0382', code: String.raw`struct Body;

impl Body {
    fn write(&mut self) {}
    fn finish(self) {}
}

fn main() {
    let mut body = Body;
    body.finish();
    body.write();
}` }] },

{ id: 'which-framing', bin: 'http05_10_which_framing', title: 'Chunked or not', type: 'code', kind: 'step', difficulty: 5,
body: String.raw`Chunks are not the answer to every question. For each response the server picks how the client will find the end of the body.

~~~rust
#[derive(Debug)]
enum Framing {
    Length(u64),
    Chunked,
    UntilClose,
}
~~~

When the length is known, as for a file on disk, send ~Content-Length~. It costs one header, the client can show progress, and it works with every version.

When the length is unknown, the version of the **request** decides. HTTP/1.0 has no chunked coding. A client that old would save the size lines into its file as if they were data. RFC 9112 says that a server must not send ~Transfer-Encoding~ unless the request indicates HTTP/1.1 or later.

For HTTP/1.0 the only choice left is to close the connection at the end. That has the weakness you know: a cut answer looks complete. RFC 9112 says that a server should prefer a length or a transfer coding whenever possible. Say ~Connection: close~ in the head, so that the client does not wait for the connection to be reused.

Never send ~Content-Length~ and ~Transfer-Encoding~ together. RFC 9112 forbids it, because two readers could believe different ones.`,
task: ['A depot terminal that speaks HTTP/1.0 shows numbers between the rows of its export', 'Make `framing` choose chunks only for an unknown length and HTTP/1.1', 'Make `header` return the field that announces each framing: `Content-Length`, `Transfer-Encoding: chunked` or `Connection: close`'],
starter: String.raw`#[derive(Debug, Clone, Copy, PartialEq, PartialOrd)]
enum Version {
    Http10,
    Http11,
}

#[derive(Debug, Clone, Copy, PartialEq)]
enum Framing {
    Length(u64),
    Chunked,
    UntilClose,
}

fn framing(version: Version, length: Option<u64>) -> Framing {
    match length {
        Some(length) => Framing::Length(length),
        None => Framing::Chunked,
    }
}

fn header(framing: Framing) -> (&'static str, String) {
    todo!()
}

fn main() {
    for (version, length) in [(Version::Http11, Some(13)), (Version::Http11, None), (Version::Http10, None)] {
        let chosen = framing(version, length);
        let (name, value) = header(chosen);
        println!("{chosen:?} {name}: {value}");
    }
    println!("{:?}", Framing::UntilClose);
}
`,
tests: String.raw`#[test]
fn a_known_length_works_for_both_versions() {
    for version in [Version::Http10, Version::Http11] {
        assert_eq!(framing(version, Some(13)), Framing::Length(13));
        assert_eq!(framing(version, Some(0)), Framing::Length(0));
    }
}

#[test]
fn chunks_only_for_the_newer_version() {
    assert_eq!(framing(Version::Http11, None), Framing::Chunked);
    assert_eq!(framing(Version::Http10, None), Framing::UntilClose);
}

#[test]
fn announces_the_framing() {
    assert_eq!(header(Framing::Length(13)), ("Content-Length", "13".to_string()));
    assert_eq!(header(Framing::Chunked), ("Transfer-Encoding", "chunked".to_string()));
    assert_eq!(header(Framing::UntilClose), ("Connection", "close".to_string()));
}`,
solution: String.raw`#[derive(Debug, Clone, Copy, PartialEq, PartialOrd)]
enum Version {
    Http10,
    Http11,
}

#[derive(Debug, Clone, Copy, PartialEq)]
enum Framing {
    Length(u64),
    Chunked,
    UntilClose,
}

fn framing(version: Version, length: Option<u64>) -> Framing {
    match length {
        Some(length) => Framing::Length(length),
        None if version >= Version::Http11 => Framing::Chunked,
        None => Framing::UntilClose,
    }
}

fn header(framing: Framing) -> (&'static str, String) {
    match framing {
        Framing::Length(length) => ("Content-Length", length.to_string()),
        Framing::Chunked => ("Transfer-Encoding", "chunked".to_string()),
        Framing::UntilClose => ("Connection", "close".to_string()),
    }
}

fn main() {
    for (version, length) in [(Version::Http11, Some(13)), (Version::Http11, None), (Version::Http10, None)] {
        let chosen = framing(version, length);
        let (name, value) = header(chosen);
        println!("{chosen:?} {name}: {value}");
    }
    println!("{:?}", Framing::UntilClose);
}
`,
expected: 'Length(13) Content-Length: 13\nChunked Transfer-Encoding: chunked\nUntilClose Connection: close\nUntilClose',
hint: 'Add a guard to one `None` arm. `Version` derives `PartialOrd`, so it can be compared with `>=`.',
wrong: [['None if version >= Version::Http11 => Framing::Chunked,', 'None if version >= Version::Http10 => Framing::Chunked,'], ['Some(length) => Framing::Length(length),', 'Some(length) if version >= Version::Http11 => Framing::Length(length),\n        Some(_) => Framing::UntilClose,'], ['("Connection", "close".to_string())', '("Content-Length", "0".to_string())']],
snippets: [
{ compiles: true, code: String.raw`#[derive(Debug)]
enum Framing {
    Length(u64),
    Chunked,
    UntilClose,
}

fn main() {
    println!("{:?} {:?} {:?}", Framing::Length(1), Framing::Chunked, Framing::UntilClose);
}` }] },

{ id: 'both-headers', bin: 'http05_11_both_headers', title: 'Two answers about one length', type: 'quiz', kind: 'step', difficulty: 5,
body: String.raw`Before reading a request body, the server has to decide from the head how that body is framed. RFC 9112 gives the rules, and they are strict because a wrong guess leaves bytes on the connection that are then read as another request.

~Transfer-Encoding~ lists the codings that were applied, in order. ~gzip, chunked~ means compressed first and chunked last. The reader can only find the end if **chunked is the final coding**. A request where it is not has no length that can be trusted, and the server must answer ~400~ and close the connection.

A coding that the server does not understand should get ~501~. Your server understands ~chunked~ and nothing else, so ~gzip, chunked~ is refused that way. Coding names ignore letter case.

A request may also carry ~Content-Length~ **and** ~Transfer-Encoding~. A sender must not do that. The transfer coding overrides the length, and the server may reject the request or read it by the coding alone. In both cases it must close the connection after responding.

An HTTP/1.0 message with ~Transfer-Encoding~ counts as faulty framing too, and the connection is closed after it.

> Remember: when the two ends could disagree about a length, the connection does not live on.`,
question: 'A request has `Content-Length: 5` and `Transfer-Encoding: chunked`. Which handling does RFC 9112 allow?',
options: ['Read 5 bytes, since a number is more precise', 'Read the chunks, then wait for the next request', 'Read the chunks, answer, then close the connection', 'Read whichever of the two gives the shorter body'],
answer: 2,
explain: 'The transfer coding overrides the length. The server may also refuse with an error, but in either case it must close the connection after responding.',
why: ['The transfer coding takes priority over the length, not the other way round.', 'Reading by chunks is allowed, but keeping the connection open afterwards is not.', null, 'No rule compares the two lengths, and picking by size would let the sender choose.'],
more: [{
question: 'What does the server do with a request that says `Transfer-Encoding: chunked, gzip`?',
options: ['Answers `400` and closes the connection', 'Reads until the client closes the connection', 'Decodes the chunks and ignores `gzip`', 'Treats the request as one without a body'],
answer: 0,
explain: 'Chunked is not the final coding, so the end of the body cannot be found reliably. RFC 9112 requires `400` and then closing.',
why: [null, 'Only a response may end with the connection. A client that closes could not receive an answer for certain.', 'The chunks were applied first, so they are hidden inside the compressed bytes.', 'The head says that a body follows, and its bytes would be read as the next request.'],
}],
snippets: [] },

{ id: 'buffer-chunks', bin: 'http05_12_buffer_chunks', title: 'Chunks of a useful size', type: 'code', kind: 'step', difficulty: 6,
body: String.raw`The export writes one row at a time, and each write becomes a chunk. A 10-byte row then costs 5 more bytes of framing, and several small writes to the socket.

You know the cure from writing responses: ~BufWriter~. Put it **around** the ~ChunkedWriter~. Rows collect in the buffer, and when it is full they reach the chunked writer in one large write, so they leave as one chunk.

The wrapping hides ~finish~, because a ~BufWriter~ has no such method. ~into_inner~ flushes the buffer and gives the inner writer back:

~~~rust
use std::io::{BufWriter, Write};

fn main() -> std::io::Result<()> {
    let mut buffered = BufWriter::with_capacity(64, Vec::new());
    buffered.write_all(b"CL-4821")?;
    println!("{}", buffered.get_ref().len());
    let inner = buffered.into_inner()?;
    println!("{}", inner.len());
    Ok(())
}
~~~

~~~text
0
7
~~~

The flush can fail, so ~into_inner~ returns a ~Result~. Its error type, ~IntoInnerError~, holds the ~BufWriter~ itself, so the unsent bytes are not lost. ~?~ turns it into an ~io::Error~.

It also takes the ~BufWriter~ by value. The order is then fixed by ownership: flush the rows, take the writer out, finish it. No row can slip in behind the last chunk.`,
task: ['Idris sees one tiny chunk for every row of an export', 'Make `send` collect rows in a buffer of 64 bytes before they become chunks', 'End the body with `finish`, and return every write error'],
starter: String.raw`use std::io::{self, BufWriter, Write};

fn write_chunk(output: &mut impl Write, data: &[u8]) -> io::Result<()> {
    if data.is_empty() {
        return Ok(());
    }
    write!(output, "{:x}\r\n", data.len())?;
    output.write_all(data)?;
    output.write_all(b"\r\n")
}

struct ChunkedWriter<W> {
    output: W,
}

impl<W: Write> Write for ChunkedWriter<W> {
    fn write(&mut self, data: &[u8]) -> io::Result<usize> {
        write_chunk(&mut self.output, data)?;
        Ok(data.len())
    }

    fn flush(&mut self) -> io::Result<()> {
        self.output.flush()
    }
}

impl<W: Write> ChunkedWriter<W> {
    fn finish(mut self) -> io::Result<()> {
        self.output.write_all(b"0\r\n\r\n")?;
        self.output.flush()
    }
}

fn send(output: &mut impl Write, rows: &[&str]) -> io::Result<()> {
    let mut body = ChunkedWriter { output };
    for row in rows {
        body.write_all(row.as_bytes())?;
    }
    body.finish()
}

fn main() -> io::Result<()> {
    let mut output = Vec::new();
    send(&mut output, &["CL-4821,N\n"; 3])?;
    println!("{:?}", String::from_utf8_lossy(&output));
    Ok(())
}
`,
tests: String.raw`#[test]
fn sends_few_large_chunks() {
    let mut output = Vec::new();
    send(&mut output, &["CL-4821,N\n"; 20]).unwrap();
    let sixty = "CL-4821,N\n".repeat(6);
    let rest = "CL-4821,N\n".repeat(2);
    let expected = format!("{}14\r\n{rest}\r\n0\r\n\r\n", format!("3c\r\n{sixty}\r\n").repeat(3));
    assert_eq!(String::from_utf8(output).unwrap(), expected);
}

#[test]
fn ends_an_empty_export() {
    let mut output = Vec::new();
    send(&mut output, &[]).unwrap();
    assert_eq!(output, b"0\r\n\r\n");
}

#[test]
fn reports_a_write_error() {
    let mut room = [0; 8];
    let error = send(&mut &mut room[..], &["CL-4821,N\n"]).unwrap_err();
    assert_eq!(error.kind(), io::ErrorKind::WriteZero);
}`,
solution: String.raw`use std::io::{self, BufWriter, Write};

fn write_chunk(output: &mut impl Write, data: &[u8]) -> io::Result<()> {
    if data.is_empty() {
        return Ok(());
    }
    write!(output, "{:x}\r\n", data.len())?;
    output.write_all(data)?;
    output.write_all(b"\r\n")
}

struct ChunkedWriter<W> {
    output: W,
}

impl<W: Write> Write for ChunkedWriter<W> {
    fn write(&mut self, data: &[u8]) -> io::Result<usize> {
        write_chunk(&mut self.output, data)?;
        Ok(data.len())
    }

    fn flush(&mut self) -> io::Result<()> {
        self.output.flush()
    }
}

impl<W: Write> ChunkedWriter<W> {
    fn finish(mut self) -> io::Result<()> {
        self.output.write_all(b"0\r\n\r\n")?;
        self.output.flush()
    }
}

fn send(output: &mut impl Write, rows: &[&str]) -> io::Result<()> {
    let mut body = BufWriter::with_capacity(64, ChunkedWriter { output });
    for row in rows {
        body.write_all(row.as_bytes())?;
    }
    body.into_inner()?.finish()
}

fn main() -> io::Result<()> {
    let mut output = Vec::new();
    send(&mut output, &["CL-4821,N\n"; 3])?;
    println!("{:?}", String::from_utf8_lossy(&output));
    Ok(())
}
`,
expected: String.raw`"1e\r\nCL-4821,N\nCL-4821,N\nCL-4821,N\n\r\n0\r\n\r\n"`,
hint: 'Build the `BufWriter` around the `ChunkedWriter`. At the end, take the inner writer back with `into_inner` and call `finish` on it.',
wrong: [['body.into_inner()?.finish()', 'body.flush()'], ['with_capacity(64,', 'with_capacity(8,'], ['body.into_inner()?.finish()', 'Ok(())']],
snippets: [
{ compiles: true, stdout: '0\n7', code: String.raw`use std::io::{BufWriter, Write};

fn main() -> std::io::Result<()> {
    let mut buffered = BufWriter::with_capacity(64, Vec::new());
    buffered.write_all(b"CL-4821")?;
    println!("{}", buffered.get_ref().len());
    let inner = buffered.into_inner()?;
    println!("{}", inner.len());
    Ok(())
}` }] },

  ],
  challenges: [

{ id: 'chunk-decoder', bin: 'http05_13_chunk_decoder', title: 'Decode without waiting', type: 'code', kind: 'challenge', difficulty: 8,
body: String.raw`Noor's next server gets bytes handed to it in arbitrary pieces, and cannot call ~read~ itself. Write a decoder that is **fed**: ~push(bytes)~ returns how many bytes it used, ~body~ collects the data, and ~done()~ tells whether the message is complete. The way the input is cut must not change the result.

- A size is hex digits, optionally followed by extensions, which you ignore. Anything else is ~BadSize~.
- Every line, and all data, ends in CR LF, or you return ~BadLineEnd~.
- More than ~limit~ bytes of data, known at the size line, is ~TooLarge~. So is a line longer than ~MAX_LINE~ bytes without its CR LF.
- Trailer lines are dropped.
- Once done, use no further bytes.

You may add fields. After an error, the decoder is not used again.`,
starter: String.raw`const MAX_LINE: usize = 64;

#[derive(Debug, Clone, Copy, PartialEq)]
enum DecodeError {
    BadSize,
    BadLineEnd,
    TooLarge,
}

struct Decoder {
    body: Vec<u8>,
    limit: usize,
}

impl Decoder {
    fn new(limit: usize) -> Decoder {
        Decoder { body: Vec::new(), limit }
    }

    fn done(&self) -> bool {
        todo!()
    }

    fn push(&mut self, bytes: &[u8]) -> Result<usize, DecodeError> {
        todo!()
    }
}

fn main() {
    let mut decoder = Decoder::new(100);
    for piece in [&b"7\r\nCL-"[..], b"4821\r\n0\r\n\r\nGET"] {
        match decoder.push(piece) {
            Ok(used) => println!("used {used} of {}", piece.len()),
            Err(error) => println!("{error:?}, line limit {MAX_LINE}"),
        }
    }
    println!("{} {}", decoder.done(), String::from_utf8_lossy(&decoder.body));
}
`,
tests: String.raw`// Feeds the parts in order and gives the count of used bytes, the body and whether it is done.
fn feed(parts: &[&[u8]], limit: usize) -> Result<(usize, Vec<u8>, bool), DecodeError> {
    let mut decoder = Decoder::new(limit);
    let mut used = 0;
    for part in parts {
        let n = decoder.push(part)?;
        assert!(n == part.len() || decoder.done(), "bytes were left over before the end");
        used += n;
    }
    let done = decoder.done();
    Ok((used, decoder.body, done))
}

// Every way to cut the input in two, and byte by byte, must agree with the whole.
fn every_cut(input: &[u8], limit: usize) -> Result<(usize, Vec<u8>, bool), DecodeError> {
    let whole = feed(&[input], limit);
    for at in 0..=input.len() {
        assert_eq!(feed(&[&input[..at], &input[at..]], limit), whole, "cut at {at}");
    }
    let bytes: Vec<&[u8]> = input.chunks(1).collect();
    assert_eq!(feed(&bytes, limit), whole, "byte by byte");
    whole
}

const MESSAGE: &[u8] = b"7\r\nCL-4821\r\n6;a=b\r\n@NORTH\r\n0\r\nVan: 3\r\n\r\n";

#[test]
fn decodes_however_the_input_is_cut() {
    assert_eq!(every_cut(MESSAGE, 100), Ok((MESSAGE.len(), b"CL-4821@NORTH".to_vec(), true)));
}

#[test]
fn leaves_the_next_request_alone() {
    let input = [MESSAGE, b"GET / HTTP/1.1\r\n\r\n"].concat();
    let found = every_cut(&input, 100).unwrap();
    assert_eq!((found.0, found.2), (MESSAGE.len(), true));
}

#[test]
fn is_not_done_before_the_last_empty_line() {
    for end in [0, 2, 8, MESSAGE.len() - 2, MESSAGE.len() - 1] {
        let found = every_cut(&MESSAGE[..end], 100).unwrap();
        assert!(!found.2, "done after {end} bytes");
    }
}

#[test]
fn refuses_a_bad_size() {
    for input in [&b"+5\r\n"[..], b"\r\n", b"5 \r\n", b"g\r\n", b";a\r\n", b"10000000000000000\r\n"] {
        assert_eq!(every_cut(input, 100), Err(DecodeError::BadSize), "{input:?}");
    }
    assert_eq!(every_cut(b"5 ;a\r\n", 100), Ok((6, Vec::new(), false)));
}

#[test]
fn refuses_wrong_line_ends() {
    for input in [&b"5\nabcde"[..], b"3\r\nabcde\r\n", b"3\r\nabc\n", b"0\r\n\n"] {
        assert_eq!(every_cut(input, 100), Err(DecodeError::BadLineEnd), "{input:?}");
    }
}

#[test]
fn limits_the_total_at_the_size_line() {
    assert_eq!(every_cut(b"4\r\nCL-4\r\n4\r\n", 7), Err(DecodeError::TooLarge));
    assert_eq!(every_cut(b"ffffffffffffffff\r\n", 7), Err(DecodeError::TooLarge));
    assert!(every_cut(b"4\r\nCL-4\r\n3\r\n821\r\n0\r\n\r\n", 7).unwrap().2);
}

#[test]
fn limits_the_length_of_a_line() {
    let fits = format!("1;{}\r\n", "x".repeat(62));
    assert!(every_cut(fits.as_bytes(), 7).is_ok());
    let long = format!("1;{}", "x".repeat(200));
    assert_eq!(every_cut(long.as_bytes(), 7), Err(DecodeError::TooLarge));
}`,
solution: String.raw`const MAX_LINE: usize = 64;

#[derive(Debug, Clone, Copy, PartialEq)]
enum DecodeError {
    BadSize,
    BadLineEnd,
    TooLarge,
}

#[derive(Clone, Copy)]
enum State {
    Size,
    Data(usize),
    DataEnd,
    Trailer,
    Done,
}

struct Decoder {
    body: Vec<u8>,
    limit: usize,
    line: Vec<u8>,
    state: State,
}

impl Decoder {
    fn new(limit: usize) -> Decoder {
        Decoder { body: Vec::new(), limit, line: Vec::new(), state: State::Size }
    }

    fn done(&self) -> bool {
        matches!(self.state, State::Done)
    }

    fn push(&mut self, bytes: &[u8]) -> Result<usize, DecodeError> {
        let mut used = 0;
        while used < bytes.len() && !self.done() {
            if let State::Data(left) = self.state {
                let n = left.min(bytes.len() - used);
                self.body.extend_from_slice(&bytes[used..used + n]);
                used += n;
                self.state = if n == left { State::DataEnd } else { State::Data(left - n) };
                continue;
            }
            let byte = bytes[used];
            used += 1;
            if byte != b'\n' {
                self.line.push(byte);
                // One byte more than the limit is room for the CR.
                if self.line.len() > MAX_LINE + 1 {
                    return Err(DecodeError::TooLarge);
                }
                continue;
            }
            if self.line.pop() != Some(b'\r') {
                return Err(DecodeError::BadLineEnd);
            }
            let line = std::mem::take(&mut self.line);
            self.state = self.after(&line)?;
        }
        Ok(used)
    }

    // The state that follows a finished line.
    fn after(&self, line: &[u8]) -> Result<State, DecodeError> {
        match self.state {
            State::Size => {
                let line = String::from_utf8_lossy(line);
                let digits = match line.split_once(';') {
                    Some((before, _)) => before.trim_end_matches([' ', '\t']),
                    None => &line,
                };
                if !digits.bytes().all(|byte| byte.is_ascii_hexdigit()) {
                    return Err(DecodeError::BadSize);
                }
                let size = usize::from_str_radix(digits, 16).map_err(|_| DecodeError::BadSize)?;
                if size > self.limit - self.body.len() {
                    return Err(DecodeError::TooLarge);
                }
                Ok(if size == 0 { State::Trailer } else { State::Data(size) })
            }
            State::DataEnd if line.is_empty() => Ok(State::Size),
            State::DataEnd => Err(DecodeError::BadLineEnd),
            State::Trailer if line.is_empty() => Ok(State::Done),
            state => Ok(state),
        }
    }
}

fn main() {
    let mut decoder = Decoder::new(100);
    for piece in [&b"7\r\nCL-"[..], b"4821\r\n0\r\n\r\nGET"] {
        match decoder.push(piece) {
            Ok(used) => println!("used {used} of {}", piece.len()),
            Err(error) => println!("{error:?}, line limit {MAX_LINE}"),
        }
    }
    println!("{} {}", decoder.done(), String::from_utf8_lossy(&decoder.body));
}
`,
expected: 'used 6 of 6\nused 11 of 14\ntrue CL-4821',
hint: 'Keep a state between calls: size line, data left, line after data, trailer, done. Collect a line byte by byte in a field, and copy data in one slice.',
wrong: [['let mut used = 0;', 'let mut used = 0;\n        self.line.clear();'], ['size > self.limit - self.body.len()', 'size > self.limit'], ['while used < bytes.len() && !self.done() {', 'while used < bytes.len() {']] },

{ id: 'export', bin: 'http05_14_export', title: 'Stream the nightly export', type: 'code', kind: 'challenge', difficulty: 8,
body: String.raw`Mara's export is due. Write ~export(output, version, rows)~, which sends a ~200~ answer with ~Content-Type: text/csv~ while the rows are produced.

- HTTP/1.1 gets ~Transfer-Encoding: chunked~, and HTTP/1.0 gets ~Connection: close~ and a plain body.
- The body is the line ~code,city,grams~, then one such line per parcel, each ending in a line feed. No field holds a comma.
- Gather lines in a buffer of 1024 bytes, so that a chunk holds many.
- A row that is an ~Err~ ends the export with ~ExportError::Row~. A chunked body must then stay without its last chunk.
- Write errors become ~ExportError::Io~.`,
starter: String.raw`use std::io::{self, BufWriter, Write};

#[derive(Debug, Clone, Copy, PartialEq)]
enum Version {
    Http10,
    Http11,
}

struct Parcel {
    code: String,
    city: String,
    grams: u32,
}

#[derive(Debug)]
enum ExportError<E> {
    Row(E),
    Io(io::Error),
}

impl<E> From<io::Error> for ExportError<E> {
    fn from(error: io::Error) -> Self {
        ExportError::Io(error)
    }
}

fn write_chunk(output: &mut impl Write, data: &[u8]) -> io::Result<()> {
    if data.is_empty() {
        return Ok(());
    }
    write!(output, "{:x}\r\n", data.len())?;
    output.write_all(data)?;
    output.write_all(b"\r\n")
}

struct ChunkedWriter<W> {
    output: W,
}

impl<W: Write> Write for ChunkedWriter<W> {
    fn write(&mut self, data: &[u8]) -> io::Result<usize> {
        write_chunk(&mut self.output, data)?;
        Ok(data.len())
    }

    fn flush(&mut self) -> io::Result<()> {
        self.output.flush()
    }
}

impl<W: Write> ChunkedWriter<W> {
    fn finish(mut self) -> io::Result<()> {
        self.output.write_all(b"0\r\n\r\n")?;
        self.output.flush()
    }
}

fn export<E>(output: &mut impl Write, version: Version, rows: impl IntoIterator<Item = Result<Parcel, E>>) -> Result<(), ExportError<E>> {
    todo!()
}

fn main() {
    for version in [Version::Http11, Version::Http10] {
        let parcel = Parcel { code: "CL-4821".to_string(), city: "Oslo".to_string(), grams: 900 };
        let mut output = Vec::new();
        match export(&mut output, version, [Ok(parcel), Err("database gone")]) {
            Ok(()) => println!("sent"),
            Err(ExportError::Row(error)) => println!("row: {error}"),
            Err(ExportError::Io(error)) => println!("io: {error}"),
        }
        println!("{:?}", String::from_utf8_lossy(&output));
    }
}
`,
tests: String.raw`fn parcel(number: u32) -> Result<Parcel, String> {
    Ok(Parcel { code: format!("CL-{number}"), city: "Oslo".to_string(), grams: 900 })
}

fn run(version: Version, rows: Vec<Result<Parcel, String>>) -> (Result<(), ExportError<String>>, String, String) {
    let mut output = Vec::new();
    let result = export(&mut output, version, rows);
    let text = String::from_utf8(output).unwrap();
    let (head, body) = text.split_once("\r\n\r\n").expect("no end of the head");
    (result, head.to_string(), body.to_string())
}

// The data, the number of chunks, and whether the last chunk is there.
fn decode(mut body: &str) -> (String, usize, bool) {
    let (mut data, mut chunks) = (String::new(), 0);
    loop {
        if body == "0\r\n\r\n" {
            return (data, chunks, true);
        }
        let Some((size, rest)) = body.split_once("\r\n") else {
            assert!(body.is_empty(), "stray bytes {body:?}");
            return (data, chunks, false);
        };
        let size = usize::from_str_radix(size, 16).expect("bad chunk size");
        assert!(size > 0, "a zero chunk in the middle");
        data.push_str(&rest[..size]);
        chunks += 1;
        body = rest[size..].strip_prefix("\r\n").expect("chunk without CR LF");
    }
}

#[test]
fn sends_chunks_to_a_newer_client() {
    let (result, head, body) = run(Version::Http11, vec![parcel(1), parcel(2)]);
    assert!(result.is_ok());
    assert!(head.starts_with("HTTP/1.1 200 OK\r\n"), "{head}");
    assert!(head.contains("Content-Type: text/csv") && head.contains("Transfer-Encoding: chunked"), "{head}");
    assert!(!head.contains("Content-Length"), "{head}");
    let (data, _, ended) = decode(&body);
    assert_eq!(data, "code,city,grams\nCL-1,Oslo,900\nCL-2,Oslo,900\n");
    assert!(ended);
}

#[test]
fn sends_plain_text_to_an_older_client() {
    let (result, head, body) = run(Version::Http10, vec![parcel(1)]);
    assert!(result.is_ok());
    assert!(head.contains("Connection: close") && !head.contains("Transfer-Encoding"), "{head}");
    assert_eq!(body, "code,city,grams\nCL-1,Oslo,900\n");
}

#[test]
fn gathers_rows_into_large_chunks() {
    let (_, _, body) = run(Version::Http11, (0..500).map(parcel).collect());
    let (data, chunks, ended) = decode(&body);
    assert_eq!(data.lines().count(), 501);
    assert!(chunks > 4 && chunks < 20, "{chunks} chunks");
    assert!(ended);
}

#[test]
fn leaves_a_failed_export_incomplete() {
    let mut rows: Vec<_> = (0..200).map(parcel).collect();
    rows.push(Err("database gone".to_string()));
    rows.push(parcel(999));
    let (result, _, body) = run(Version::Http11, rows);
    assert!(matches!(result, Err(ExportError::Row(e)) if e == "database gone"));
    let (data, _, ended) = decode(&body);
    assert!(!ended, "the body claims to be complete");
    assert!(data.contains("CL-0,Oslo") && !data.contains("CL-999"));
}

#[test]
fn sends_rows_before_the_last_one_exists() {
    let mut output = Vec::new();
    let mut made = 0;
    let rows = std::iter::from_fn(|| {
        made += 1;
        (made <= 300).then(|| if made < 300 { parcel(made) } else { panic!("stop") })
    });
    let stopped = std::panic::catch_unwind(std::panic::AssertUnwindSafe(|| export(&mut output, Version::Http11, rows)));
    assert!(stopped.is_err());
    assert!(output.len() > 2000, "only {} bytes were sent", output.len());
}

#[test]
fn reports_an_error_of_an_older_client_export() {
    let (result, _, _) = run(Version::Http10, vec![Err("database gone".to_string())]);
    assert!(matches!(result, Err(ExportError::Row(_))));
}

#[test]
fn reports_a_write_error() {
    for version in [Version::Http10, Version::Http11] {
        let mut room = [0; 90];
        let result = export(&mut &mut room[..], version, (0..3).map(parcel));
        assert!(matches!(result, Err(ExportError::Io(_))));
    }
}`,
solution: String.raw`use std::io::{self, BufWriter, Write};

#[derive(Debug, Clone, Copy, PartialEq)]
enum Version {
    Http10,
    Http11,
}

struct Parcel {
    code: String,
    city: String,
    grams: u32,
}

#[derive(Debug)]
enum ExportError<E> {
    Row(E),
    Io(io::Error),
}

impl<E> From<io::Error> for ExportError<E> {
    fn from(error: io::Error) -> Self {
        ExportError::Io(error)
    }
}

fn write_chunk(output: &mut impl Write, data: &[u8]) -> io::Result<()> {
    if data.is_empty() {
        return Ok(());
    }
    write!(output, "{:x}\r\n", data.len())?;
    output.write_all(data)?;
    output.write_all(b"\r\n")
}

struct ChunkedWriter<W> {
    output: W,
}

impl<W: Write> Write for ChunkedWriter<W> {
    fn write(&mut self, data: &[u8]) -> io::Result<usize> {
        write_chunk(&mut self.output, data)?;
        Ok(data.len())
    }

    fn flush(&mut self) -> io::Result<()> {
        self.output.flush()
    }
}

impl<W: Write> ChunkedWriter<W> {
    fn finish(mut self) -> io::Result<()> {
        self.output.write_all(b"0\r\n\r\n")?;
        self.output.flush()
    }
}

fn write_rows<E>(body: &mut impl Write, rows: impl IntoIterator<Item = Result<Parcel, E>>) -> Result<(), ExportError<E>> {
    writeln!(body, "code,city,grams")?;
    for row in rows {
        let parcel = row.map_err(ExportError::Row)?;
        writeln!(body, "{},{},{}", parcel.code, parcel.city, parcel.grams)?;
    }
    Ok(())
}

fn export<E>(output: &mut impl Write, version: Version, rows: impl IntoIterator<Item = Result<Parcel, E>>) -> Result<(), ExportError<E>> {
    let chunked = version == Version::Http11;
    let framing = if chunked { "Transfer-Encoding: chunked" } else { "Connection: close" };
    write!(output, "HTTP/1.1 200 OK\r\nContent-Type: text/csv\r\n{framing}\r\n\r\n")?;
    if chunked {
        let mut body = BufWriter::with_capacity(1024, ChunkedWriter { output });
        write_rows(&mut body, rows)?;
        body.into_inner().map_err(io::IntoInnerError::into_error)?.finish()?;
    } else {
        let mut body = BufWriter::with_capacity(1024, output);
        write_rows(&mut body, rows)?;
        body.flush()?;
    }
    Ok(())
}

fn main() {
    for version in [Version::Http11, Version::Http10] {
        let parcel = Parcel { code: "CL-4821".to_string(), city: "Oslo".to_string(), grams: 900 };
        let mut output = Vec::new();
        match export(&mut output, version, [Ok(parcel), Err("database gone")]) {
            Ok(()) => println!("sent"),
            Err(ExportError::Row(error)) => println!("row: {error}"),
            Err(ExportError::Io(error)) => println!("io: {error}"),
        }
        println!("{:?}", String::from_utf8_lossy(&output));
    }
}
`,
hint: 'Put the writing of lines in its own function that takes any writer. For chunks, call `finish` only after that function has succeeded.',
wrong: [['write_rows(&mut body, rows)?;\n        body.into_inner().map_err(io::IntoInnerError::into_error)?.finish()?;', 'let result = write_rows(&mut body, rows);\n        body.into_inner().map_err(io::IntoInnerError::into_error)?.finish()?;\n        result?;'], ['body.into_inner().map_err(io::IntoInnerError::into_error)?.finish()?;', 'body.flush()?;'], ['let chunked = version == Version::Http11;', 'let chunked = version != Version::Http10 || true;']] },

  ],
} satisfies Chapter;
