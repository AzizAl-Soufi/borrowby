import type { Chapter } from '../../src/lib/course/types.ts';

export default {
  id: 'http01',
  title: 'Bytes on a connection',
  summary: 'Accept a connection, read lines that arrive in pieces and send a first answer.',
  lessons: [

{ id: 'accept', bin: 'http01_01_accept', title: 'Accept a connection', type: 'code', kind: 'step', difficulty: 4,
body: String.raw`Crateline's handheld scanners talk to an old server, and nobody can change their firmware. Noor asks you to write the server that replaces it. Before it can understand a scanner, it has to let one connect.

A server asks the operating system for an **address**, made of an IP address and a port, and waits there. In Rust, ~TcpListener::bind~ does that. ~127.0.0.1~ means this computer only. Port ~0~ asks the system to pick a free port, so that two tests never fight over one, and ~local_addr~ tells you which port you got.

~accept~ waits until a client connects. It returns a ~TcpStream~ for that one client and the client's address. The listener stays free for the next one.

~~~rust
use std::io::{Read, Write};
use std::net::{TcpListener, TcpStream};

fn main() -> std::io::Result<()> {
    let listener = TcpListener::bind("127.0.0.1:0")?;
    let mut scanner = TcpStream::connect(listener.local_addr()?)?;
    let (mut server, peer) = listener.accept()?;
    println!("{}", peer == scanner.local_addr()?);

    let mut bytes = [0; 4];
    scanner.write_all(b"ping")?;
    server.read_exact(&mut bytes)?;
    println!("server got {}", String::from_utf8_lossy(&bytes));
    server.write_all(b"pong")?;
    scanner.read_exact(&mut bytes)?;
    println!("scanner got {}", String::from_utf8_lossy(&bytes));
    Ok(())
}
~~~

~~~text
true
server got ping
scanner got pong
~~~

A ~TcpStream~ is a pipe of bytes that runs both ways. It implements ~Read~ and ~Write~, the traits that files use too. Dropping it closes the connection, as with a ~File~.

> Remember: the listener accepts, and the stream carries the bytes.`,
task: ['Noor wants to see everything a scanner sends before the server answers anything', 'Make `receive` accept one connection from `listener`', 'Return all the text the client sent until it closed the connection'],
starter: String.raw`use std::io::{self, Read, Write};
use std::net::{TcpListener, TcpStream};
use std::thread;

fn receive(listener: &TcpListener) -> io::Result<String> {
    let text = String::new();
    // Accept one connection and read until the client closes it.
    Ok(text)
}

fn main() -> io::Result<()> {
    let listener = TcpListener::bind("127.0.0.1:0")?;
    let address = listener.local_addr()?;
    thread::scope(|scope| {
        scope.spawn(move || -> io::Result<()> {
            let mut scanner = TcpStream::connect(address)?;
            scanner.write_all(b"GET /parcels/CL-4821 HTTP/1.1\r\n\r\n")
        });
        println!("{:?}", receive(&listener)?);
        Ok(())
    })
}
`,
tests: String.raw`use std::io::Write;
use std::net::{TcpListener, TcpStream};
use std::thread;

fn exchange(parts: &[&[u8]]) -> String {
    let listener = TcpListener::bind("127.0.0.1:0").unwrap();
    let address = listener.local_addr().unwrap();
    thread::scope(|scope| {
        scope.spawn(move || {
            let mut scanner = TcpStream::connect(address).unwrap();
            for part in parts {
                let _ = scanner.write_all(part);
            }
        });
        receive(&listener).unwrap()
    })
}

#[test]
fn returns_what_the_client_sent() {
    assert_eq!(exchange(&[b"GET /parcels/CL-4821"]), "GET /parcels/CL-4821");
}

#[test]
fn keeps_reading_after_the_first_line() {
    let text = exchange(&[b"GET /parcels/CL-4821 HTTP/1.1\r\n", b"Host: depot.crateline.example\r\n\r\n"]);
    assert_eq!(text, "GET /parcels/CL-4821 HTTP/1.1\r\nHost: depot.crateline.example\r\n\r\n");
}

#[test]
fn keeps_reading_a_long_message() {
    let long = "CL-4821 ".repeat(2000);
    assert_eq!(exchange(&[long.as_bytes()]), long);
}

#[test]
fn returns_nothing_for_a_silent_client() {
    assert_eq!(exchange(&[]), "");
}`,
solution: String.raw`use std::io::{self, Read, Write};
use std::net::{TcpListener, TcpStream};
use std::thread;

fn receive(listener: &TcpListener) -> io::Result<String> {
    let (mut stream, _peer) = listener.accept()?;
    let mut text = String::new();
    stream.read_to_string(&mut text)?;
    Ok(text)
}

fn main() -> io::Result<()> {
    let listener = TcpListener::bind("127.0.0.1:0")?;
    let address = listener.local_addr()?;
    thread::scope(|scope| {
        scope.spawn(move || -> io::Result<()> {
            let mut scanner = TcpStream::connect(address)?;
            scanner.write_all(b"GET /parcels/CL-4821 HTTP/1.1\r\n\r\n")
        });
        println!("{:?}", receive(&listener)?);
        Ok(())
    })
}
`,
expected: String.raw`"GET /parcels/CL-4821 HTTP/1.1\r\n\r\n"`,
hint: '`accept` returns a pair. The stream in it must be `mut`, and `read_to_string` from the `Read` trait appends to a `String` until the other side closes.',
wrong: [['stream.read_to_string(&mut text)?;', 'let mut buffer = [0; 1024];\n    let n = stream.read(&mut buffer)?;\n    text.push_str(&String::from_utf8_lossy(&buffer[..n]));'], ['stream.read_to_string(&mut text)?;', 'io::BufRead::read_line(&mut io::BufReader::new(&mut stream), &mut text)?;'], ['stream.read_to_string(&mut text)?;', 'text = stream.peer_addr()?.to_string();']],
snippets: [
{ compiles: true, stdout: 'true\nserver got ping\nscanner got pong', code: String.raw`use std::io::{Read, Write};
use std::net::{TcpListener, TcpStream};

fn main() -> std::io::Result<()> {
    let listener = TcpListener::bind("127.0.0.1:0")?;
    let mut scanner = TcpStream::connect(listener.local_addr()?)?;
    let (mut server, peer) = listener.accept()?;
    println!("{}", peer == scanner.local_addr()?);

    let mut bytes = [0; 4];
    scanner.write_all(b"ping")?;
    server.read_exact(&mut bytes)?;
    println!("server got {}", String::from_utf8_lossy(&bytes));
    server.write_all(b"pong")?;
    scanner.read_exact(&mut bytes)?;
    println!("scanner got {}", String::from_utf8_lossy(&bytes));
    Ok(())
}` }] },

{ id: 'request-bytes', bin: 'http01_02_request_bytes', title: 'What a scanner sends', type: 'quiz', kind: 'step', difficulty: 4,
body: String.raw`Noor captured what a scanner sends when a courier looks up a parcel. It is plain text with a fixed shape, which RFC 9112 describes for HTTP/1.1.

~~~rust
fn main() {
    let request = "GET /parcels/CL-4821 HTTP/1.1\r\nHost: depot.crateline.example\r\n\r\n";
    for line in request.split_inclusive('\n') {
        println!("{line:?}");
    }
}
~~~

~~~text
"GET /parcels/CL-4821 HTTP/1.1\r\n"
"Host: depot.crateline.example\r\n"
"\r\n"
~~~

The first line is the **request line**: a method, a target and a version, with one space between them. Here the method ~GET~ asks for something.

Then come the **header lines**, each a name, a colon and a value. ~Host~ names the server the client wants. An **empty line** ends this header section. A message may carry a body after it, but lookups like this one have none, and bodies come later.

Every line ends in two bytes: carriage return (~\r~, byte 13) and line feed (~\n~, byte 10). Together they are called **CRLF**. Your editor hides them, so printing with ~{:?}~ is how you see them.

Be careful when you type a request into Rust source. A string that you break over two lines in the editor gets only the line feed at the break. That is why the example writes ~\r\n~ out in one literal.

> Remember: request line, header lines, one empty line, and CRLF after each.`,
question: 'The server has received the request line and the `Host` line, each with its line end. What must still arrive to end the header section?',
options: ['`\\r\\n`, an empty line', '`\\r\\n\\r\\n`, two empty lines', 'A byte with the value zero', 'Nothing, because `Host` is the last header'],
answer: 0,
explain: 'The `Host` line already ends in `\\r\\n`. One more `\\r\\n` makes an empty line, so the four bytes `\\r\\n\\r\\n` appear in a row at the end.',
why: [null, 'The line end of `Host` is already there, so one empty line is enough. A second one would be extra bytes after the request.', 'HTTP does not end text with a zero byte, as C strings do.', 'The server cannot know which header is the last one until it sees the empty line.'],
more: [{
question: 'A test types the request line as a raw string. What does `line` end with?',
code: String.raw`let line = r"GET / HTTP/1.1\r\n";
println!("{} {}", line.len(), line.ends_with("\r\n"));`,
options: ['The two bytes carriage return and line feed', 'The four characters backslash, `r`, backslash, `n`', 'A single line feed', 'Nothing, because a raw string drops escapes'],
answer: 1,
explain: 'A raw string takes every character as written, so `\\r\\n` stays four bytes. The program prints `18 false`, and a server would still be waiting for the line to end.',
why: ['That is what the ordinary literal without the `r` contains.', null, 'No part of a raw string is turned into a line feed.', 'The characters are kept exactly as typed, and none of them is removed.'],
}],
snippets: [
{ compiles: true, stdout: String.raw`"GET /parcels/CL-4821 HTTP/1.1\r\n"
"Host: depot.crateline.example\r\n"
"\r\n"`, code: String.raw`fn main() {
    let request = "GET /parcels/CL-4821 HTTP/1.1\r\nHost: depot.crateline.example\r\n\r\n";
    for line in request.split_inclusive('\n') {
        println!("{line:?}");
    }
}` },
{ compiles: true, stdout: '18 false', code: String.raw`fn main() {
    let line = r"GET / HTTP/1.1\r\n";
    println!("{} {}", line.len(), line.ends_with("\r\n"));
}` },
{ compiles: true, stdout: String.raw`"GET /\nHost"`, code: String.raw`fn main() {
    let typed = "GET /
Host";
    println!("{typed:?}");
}` }] },

{ id: 'read-count', bin: 'http01_03_read_count', title: 'Use only the bytes you got', type: 'code', kind: 'step', difficulty: 4,
body: String.raw`~read_to_string~ collects everything for you. A server needs finer control, and the basic tool for that is ~Read::read~. You give it a buffer of bytes. It copies some bytes into the **front** of that buffer and returns how many.

The count can be smaller than the buffer, even when more data is on its way. Every byte after the count is whatever was there before. ~read~ does not clear it.

A byte slice, ~&[u8]~, implements ~Read~ as well, which makes it a handy stand-in for a connection in tests:

~~~rust
use std::io::Read;

fn main() -> std::io::Result<()> {
    let mut buffer = [b'.'; 10];
    for mut input in [&b"CL-4821"[..], &b"CL-7"[..]] {
        let n = input.read(&mut buffer)?;
        println!("{n} {:?}", String::from_utf8_lossy(&buffer));
    }
    Ok(())
}
~~~

~~~text
7 "CL-4821..."
4 "CL-7821..."
~~~

Look at the second line. The buffer now reads ~CL-7821~, a tracking code that nobody sent. It is the new scan followed by the tail of the old one. Nothing failed and nothing warned you.

C has the same trap with ~recv~. In Rust you cannot read past the end of the buffer, but stale bytes inside it are still valid memory. The fix is to keep the count and take ~&buffer[..n]~.

> Remember: after ~read~, only the first ~n~ bytes are yours.`,
task: ['Mara sees tracking codes in the depot log that no label carries', 'Make `next_scan` return only the bytes that this one `read` delivered', 'Keep the buffer that the caller passes in, and call `read` once'],
starter: String.raw`use std::io::{self, Read};

fn next_scan(input: &mut impl Read, buffer: &mut [u8]) -> io::Result<Vec<u8>> {
    input.read(buffer)?;
    Ok(buffer.to_vec())
}

fn main() -> io::Result<()> {
    let mut buffer = [0; 16];
    for mut input in [&b"CL-4821@NORTH"[..], &b"CL-7@SOUTH"[..]] {
        let scan = next_scan(&mut input, &mut buffer)?;
        println!("{:?}", String::from_utf8_lossy(&scan));
    }
    Ok(())
}
`,
tests: String.raw`#[test]
fn returns_just_the_scan() {
    let mut buffer = [0; 64];
    let mut input: &[u8] = b"CL-4821@NORTH";
    assert_eq!(next_scan(&mut input, &mut buffer).unwrap(), b"CL-4821@NORTH");
}

#[test]
fn leaves_the_previous_scan_behind() {
    let mut buffer = [0; 64];
    let mut first: &[u8] = b"CL-4821@NORTH";
    next_scan(&mut first, &mut buffer).unwrap();
    let mut second: &[u8] = b"CL-7@SOUTH";
    assert_eq!(next_scan(&mut second, &mut buffer).unwrap(), b"CL-7@SOUTH");
}

#[test]
fn returns_nothing_when_nothing_arrives() {
    let mut buffer = [b'x'; 8];
    let mut input: &[u8] = b"";
    assert_eq!(next_scan(&mut input, &mut buffer).unwrap(), b"");
}

#[test]
fn takes_no_more_than_the_buffer_holds() {
    let mut buffer = [0; 4];
    let mut input: &[u8] = b"CL-4821";
    assert_eq!(next_scan(&mut input, &mut buffer).unwrap(), b"CL-4");
    assert_eq!(input, b"821");
}`,
solution: String.raw`use std::io::{self, Read};

fn next_scan(input: &mut impl Read, buffer: &mut [u8]) -> io::Result<Vec<u8>> {
    let n = input.read(buffer)?;
    Ok(buffer[..n].to_vec())
}

fn main() -> io::Result<()> {
    let mut buffer = [0; 16];
    for mut input in [&b"CL-4821@NORTH"[..], &b"CL-7@SOUTH"[..]] {
        let scan = next_scan(&mut input, &mut buffer)?;
        println!("{:?}", String::from_utf8_lossy(&scan));
    }
    Ok(())
}
`,
expected: '"CL-4821@NORTH"\n"CL-7@SOUTH"',
hint: '`read` returns `io::Result<usize>`. Keep that number and slice the buffer with it before you copy.',
wrong: [['Ok(buffer[..n].to_vec())', 'let _ = n;\n    Ok(buffer.to_vec())'], ['Ok(buffer[..n].to_vec())', 'let _ = n;\n    Ok(buffer.iter().copied().filter(|&byte| byte != 0).collect())'], ['let n = input.read(buffer)?;', 'buffer.fill(0);\n    input.read(buffer)?;\n    let n = buffer.len();']],
snippets: [
{ compiles: true, stdout: '7 "CL-4821..."\n4 "CL-7821..."', code: String.raw`use std::io::Read;

fn main() -> std::io::Result<()> {
    let mut buffer = [b'.'; 10];
    for mut input in [&b"CL-4821"[..], &b"CL-7"[..]] {
        let n = input.read(&mut buffer)?;
        println!("{n} {:?}", String::from_utf8_lossy(&buffer));
    }
    Ok(())
}` }] },

{ id: 'pieces', bin: 'http01_04_pieces', title: 'A slow network you can test', type: 'code', kind: 'step', difficulty: 5,
body: String.raw`TCP carries a **stream** of bytes. It has no idea where one message of yours ends and the next begins. A single ~read~ may return half a request line, or a whole request and the start of another. Loopback on your laptop often delivers everything at once, so code that assumes this passes there and fails on a courier's weak signal.

A test cannot order the network to split a message. You can write a reader that does. ~Read~ is a trait, so any type with a ~read~ method can stand in for a connection, much like an ~io.Reader~ in Go.

~Pieces~ holds the chunks that "arrive", in order. Each call follows these rules:

- It gives bytes from the front piece only, at most ~buf.len()~ of them.
- What did not fit stays at the front for the next call.
- With no pieces left, it returns ~Ok(0)~.

The pieces sit in a ~VecDeque~, a queue that is cheap to take from and put back at the front:

~~~rust
use std::collections::VecDeque;

fn main() {
    let mut vans = VecDeque::from(["north", "south"]);
    let first = vans.pop_front();
    vans.push_front("east");
    println!("{first:?} {vans:?}");
}
~~~

~~~text
Some("north") ["east", "south"]
~~~

Two more tools help. ~copy_from_slice~ copies between slices of **equal** length and panics otherwise. ~Vec::drain~ removes a range, such as ~..n~, and moves the rest forward.

> Remember: a reader you control turns bad timing into an ordinary test.`,
task: ['Implement `read` for `Pieces`', 'Copy from the front piece only, never more than `buf` holds, and return the count', 'Keep the bytes that did not fit, ahead of the later pieces', 'Return `Ok(0)` when no pieces are left'],
starter: String.raw`use std::collections::VecDeque;
use std::io::{self, Read};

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
        todo!("hand out the front piece")
    }
}

fn main() -> io::Result<()> {
    let mut input = Pieces::new(&["GET /par", "cels"]);
    let mut buf = [0; 64];
    let n = input.read(&mut buf)?;
    println!("{:?}", String::from_utf8_lossy(&buf[..n]));
    Ok(())
}
`,
tests: String.raw`use std::io::Read;

fn next(input: &mut Pieces, size: usize) -> Vec<u8> {
    let mut buf = vec![0; size];
    let n = input.read(&mut buf).unwrap();
    buf[..n].to_vec()
}

#[test]
fn gives_one_piece_at_a_time() {
    let mut input = Pieces::new(&["GET /par", "cels"]);
    assert_eq!(next(&mut input, 64), b"GET /par");
    assert_eq!(next(&mut input, 64), b"cels");
}

#[test]
fn keeps_what_did_not_fit() {
    let mut input = Pieces::new(&["CL-4821", "@NORTH"]);
    assert_eq!(next(&mut input, 3), b"CL-");
    assert_eq!(next(&mut input, 3), b"482");
    assert_eq!(next(&mut input, 3), b"1");
    assert_eq!(next(&mut input, 64), b"@NORTH");
}

#[test]
fn handles_a_piece_that_fits_exactly() {
    let mut input = Pieces::new(&["GET ", "/"]);
    assert_eq!(next(&mut input, 4), b"GET ");
    assert_eq!(next(&mut input, 4), b"/");
}

#[test]
fn returns_zero_when_empty() {
    let mut input = Pieces::new(&["x"]);
    assert_eq!(next(&mut input, 8), b"x");
    assert_eq!(next(&mut input, 8), b"");
    assert_eq!(next(&mut input, 8), b"");
}`,
solution: String.raw`use std::collections::VecDeque;
use std::io::{self, Read};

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
        let Some(mut piece) = self.parts.pop_front() else {
            return Ok(0);
        };
        let n = piece.len().min(buf.len());
        buf[..n].copy_from_slice(&piece[..n]);
        piece.drain(..n);
        if !piece.is_empty() {
            self.parts.push_front(piece);
        }
        Ok(n)
    }
}

fn main() -> io::Result<()> {
    let mut input = Pieces::new(&["GET /par", "cels"]);
    let mut buf = [0; 64];
    let n = input.read(&mut buf)?;
    println!("{:?}", String::from_utf8_lossy(&buf[..n]));
    Ok(())
}
`,
expected: '"GET /par"',
hint: 'Pop the front piece. The count is the smaller of its length and `buf.len()`. After copying, drain those bytes and put the piece back if anything remains.',
wrong: [['self.parts.push_front(piece);', 'self.parts.push_back(piece);'], ['if !piece.is_empty() {', 'if false {'], ['let n = piece.len().min(buf.len());', 'let n = piece.len();']],
snippets: [
{ compiles: true, stdout: 'Some("north") ["east", "south"]', code: String.raw`use std::collections::VecDeque;

fn main() {
    let mut vans = VecDeque::from(["north", "south"]);
    let first = vans.pop_front();
    vans.push_front("east");
    println!("{first:?} {vans:?}");
}` },
{ compiles: true, panics: 'does not match destination slice length', code: String.raw`fn main() {
    let mut buf = [0; 4];
    buf.copy_from_slice(std::hint::black_box(b"ab"));
    println!("{buf:?}");
}` }] },

{ id: 'end-of-input', bin: 'http01_05_end_of_input', title: 'When a read returns zero', type: 'code', kind: 'step', difficulty: 5,
body: String.raw`How does a reader say that nothing more is coming? Rust has no special end-of-file error for this. ~read~ returns ~Ok(0)~.

~~~rust
use std::io::Read;

fn main() -> std::io::Result<()> {
    let mut input: &[u8] = b"ok";
    let mut buffer = [0; 8];
    for _ in 0..3 {
        println!("{}", input.read(&mut buffer)?);
    }
    Ok(())
}
~~~

~~~text
2
0
0
~~~

On a ~TcpStream~, a read waits while the client is connected but has sent nothing new. It returns zero once the client has shut the connection down in the normal way. A zero-length buffer also gets zero, so always pass one with room.

So zero is a signal to **leave the loop**. A loop that treats it as "nothing yet, try again" gets zero again at once, for ever, and keeps a CPU core busy.

A short count is no such signal. It only says how much was ready.

One error needs care too. ~ErrorKind::Interrupted~ means that the call was cut short before it read anything. The documentation of ~Read~ says to try again. Other errors go to the caller.

~read_to_end~ already runs such a loop. You write it once by hand, because later your server must stop in the middle of a stream.

> Remember: zero ends the loop, ~Interrupted~ repeats it, and other errors leave it.`,
task: ['Scans longer than one piece arrive cut off', 'Make `read_all` collect bytes until a read returns zero', 'Try again after `ErrorKind::Interrupted`, and return every other error', 'Keep the 16-byte buffer'],
starter: String.raw`use std::collections::VecDeque;
use std::io::{self, Read};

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

fn read_all(input: &mut impl Read) -> io::Result<Vec<u8>> {
    let mut all = Vec::new();
    let mut buffer = [0; 16];
    loop {
        let n = input.read(&mut buffer)?;
        all.extend_from_slice(&buffer[..n]);
        if n < buffer.len() {
            return Ok(all);
        }
    }
}

fn main() -> io::Result<()> {
    let mut input = Pieces::new(&["GET /par", "cels"]);
    println!("{:?}", String::from_utf8_lossy(&read_all(&mut input)?));
    Ok(())
}
`,
tests: String.raw`use std::io::{self, ErrorKind, Read};

// Fails the test instead of letting a loop run for ever.
struct Strict {
    input: Pieces,
    failure: Option<ErrorKind>,
    calls: u32,
}

impl Read for Strict {
    fn read(&mut self, buf: &mut [u8]) -> io::Result<usize> {
        self.calls += 1;
        assert!(self.calls < 100, "read_all kept reading after the end");
        if let Some(kind) = self.failure {
            if kind != ErrorKind::Interrupted || self.calls == 2 {
                return Err(kind.into());
            }
        }
        self.input.read(buf)
    }
}

fn strict(parts: &[&str], failure: Option<ErrorKind>) -> Strict {
    Strict { input: Pieces::new(parts), failure, calls: 0 }
}

#[test]
fn joins_short_pieces() {
    let mut input = strict(&["GET /par", "cels/CL-48", "21"], None);
    assert_eq!(read_all(&mut input).unwrap(), b"GET /parcels/CL-4821");
}

#[test]
fn reads_more_than_one_buffer() {
    let long = "CL-4821@NORTH ".repeat(5);
    let mut input = strict(&[&long], None);
    assert_eq!(read_all(&mut input).unwrap(), long.as_bytes());
}

#[test]
fn gives_nothing_for_no_input() {
    assert_eq!(read_all(&mut strict(&[], None)).unwrap(), b"");
}

#[test]
fn tries_again_when_interrupted() {
    let mut input = strict(&["CL-", "4821"], Some(ErrorKind::Interrupted));
    assert_eq!(read_all(&mut input).unwrap(), b"CL-4821");
}

#[test]
fn passes_other_errors_on() {
    let mut input = strict(&["CL-"], Some(ErrorKind::ConnectionReset));
    assert_eq!(read_all(&mut input).unwrap_err().kind(), ErrorKind::ConnectionReset);
}`,
solution: String.raw`use std::collections::VecDeque;
use std::io::{self, Read};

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

fn read_all(input: &mut impl Read) -> io::Result<Vec<u8>> {
    let mut all = Vec::new();
    let mut buffer = [0; 16];
    loop {
        match input.read(&mut buffer) {
            Ok(0) => return Ok(all),
            Ok(n) => all.extend_from_slice(&buffer[..n]),
            Err(error) if error.kind() == io::ErrorKind::Interrupted => {}
            Err(error) => return Err(error),
        }
    }
}

fn main() -> io::Result<()> {
    let mut input = Pieces::new(&["GET /par", "cels"]);
    println!("{:?}", String::from_utf8_lossy(&read_all(&mut input)?));
    Ok(())
}
`,
expected: '"GET /parcels"',
hint: 'Match on the result of `read` instead of using `?`. One arm for `Ok(0)`, one for `Ok(n)`, one with a guard for `Interrupted`, and one for the rest.',
wrong: [['Ok(0) => return Ok(all),', ''], ['Err(error) if error.kind() == io::ErrorKind::Interrupted => {}', ''], ['Err(error) => return Err(error),', 'Err(_) => return Ok(all),']],
snippets: [
{ compiles: true, stdout: '2\n0\n0', code: String.raw`use std::io::Read;

fn main() -> std::io::Result<()> {
    let mut input: &[u8] = b"ok";
    let mut buffer = [0; 8];
    for _ in 0..3 {
        println!("{}", input.read(&mut buffer)?);
    }
    Ok(())
}` },
{ compiles: true, stdout: '0', code: String.raw`use std::io::Read;

fn main() -> std::io::Result<()> {
    let mut input: &[u8] = b"ok";
    println!("{}", input.read(&mut [])?);
    Ok(())
}` }] },

{ id: 'who-waits', bin: 'http01_06_who_waits', title: 'Why the scanner waits for ever', type: 'quiz', kind: 'step', difficulty: 5,
body: String.raw`Your first server reads with ~read_to_end~ and then answers. The tests pass, because each test client closes its connection after writing. Noor tries it with a scanner, and the screen shows a spinner that never stops.

The scanner does not close. It sends its request, keeps the connection open and waits for the answer on that same stream. HTTP/1.1 connections stay open by default, as RFC 9112 describes, and you cannot change the firmware anyway.

This program plays both sides. A read timeout lets the server give up, so that you can watch what happens:

~~~rust
use std::io::{Read, Write};
use std::net::{TcpListener, TcpStream};
use std::time::Duration;

fn main() -> std::io::Result<()> {
    let listener = TcpListener::bind("127.0.0.1:0")?;
    let mut scanner = TcpStream::connect(listener.local_addr()?)?;
    let (mut server, _) = listener.accept()?;
    server.set_read_timeout(Some(Duration::from_millis(200)))?;
    scanner.write_all(b"GET /parcels/CL-4821 HTTP/1.1\r\n\r\n")?;

    let mut request = Vec::new();
    let result = server.read_to_end(&mut request);
    println!("{} bytes, failed: {}", request.len(), result.is_err());
    Ok(())
}
~~~

~~~text
33 bytes, failed: true
~~~

All the bytes arrived, yet ~read_to_end~ did not return them as a finished result. It was still waiting for a zero.

The end of a request is therefore something you find **inside** the bytes. The shape of the message tells you where it stops, so the server must look at what it has after each read.

> Remember: the end of a request and the end of a connection are different things.`,
question: 'The server calls `read_to_end` without a timeout. The scanner sends a full request and waits for the answer. What happens?',
options: ['`read_to_end` returns the request once the bytes stop coming', 'Both sides wait for each other', '`read_to_end` returns an error at once', 'The scanner closes the connection after its last byte'],
answer: 1,
explain: '`read_to_end` returns when a read gives zero, which needs the scanner to close. The scanner closes nothing until it has an answer, and the server answers only after `read_to_end` returns.',
why: ['A pause says nothing about the end. The next bytes could still be on their way.', null, 'A stream without new bytes is not an error. Without a timeout the read simply waits.', 'The scanner keeps the connection open, because the answer has to come back on it.'],
more: [{
question: 'For a `GET` request without a body, how can the server tell that the request is complete?',
options: ['A `read` returned fewer bytes than the buffer holds', 'The first `read` has returned', 'The bytes hold the empty line that ends the header section', 'No bytes have arrived for one second'],
answer: 2,
explain: 'RFC 9112 ends the header section with an empty line. A request that announces no body ends right there.',
why: ['A short count only says how much was ready at that moment.', 'One read may deliver just part of the request line.', null, 'A slow connection can pause in the middle of a line, and every scan would cost an extra second.'],
}],
snippets: [
{ compiles: true, stdout: '33 bytes, failed: true', code: String.raw`use std::io::{Read, Write};
use std::net::{TcpListener, TcpStream};
use std::time::Duration;

fn main() -> std::io::Result<()> {
    let listener = TcpListener::bind("127.0.0.1:0")?;
    let mut scanner = TcpStream::connect(listener.local_addr()?)?;
    let (mut server, _) = listener.accept()?;
    server.set_read_timeout(Some(Duration::from_millis(200)))?;
    scanner.write_all(b"GET /parcels/CL-4821 HTTP/1.1\r\n\r\n")?;

    let mut request = Vec::new();
    let result = server.read_to_end(&mut request);
    println!("{} bytes, failed: {}", request.len(), result.is_err());
    Ok(())
}` }] },

{ id: 'find-line', bin: 'http01_07_find_line', title: 'Find the end of a line', type: 'code', kind: 'step', difficulty: 5,
body: String.raw`Noor needs the server to answer the scanners, and it can't answer before it knows where the request ends. A request head is made of lines, so start with one line. In HTTP each line ends with the two bytes ~\r\n~, called CR and LF.

A single read may stop anywhere. So you collect what arrives in a ~Vec<u8>~ until the two bytes are in it. This function finds them:

~~~rust
fn find_crlf(bytes: &[u8]) -> Option<usize> {
    bytes.windows(2).position(|pair| pair == b"\r\n")
}
~~~

~windows(2)~ yields every pair of neighbouring bytes, and ~position~ gives the index of the first pair that matches. That index is where the CR sits, so it is also the length of the line.

The trap is in what you search. The CR can be the last byte of one read, and the LF the first byte of the next. Neither piece holds the pair:

~~~rust
println!("{:?}", find_crlf(b"HTTP/1.1\r"));
println!("{:?}", find_crlf(b"\nHost: depot"));
~~~

~~~text
None
None
~~~

A search of each new piece works on your computer, where a short request often arrives whole. It then fails on a slow mobile network, and the failure is hard to repeat. Search the collected bytes instead. The ~Pieces~ reader lets a test split the line exactly between CR and LF.

To stay short, the code from here on passes ~Interrupted~ to the caller with ~?~. A reader from std will soon handle it for you.

> Remember: a border between two reads means nothing, so search what you have collected.`,
task: ['Noor reports that some scans fail on a weak signal, when CR and LF arrive in separate reads', 'Fix `read_line` so that it returns the first line without its `\\r\\n`, however the bytes are split', 'Keep the `UnexpectedEof` error for input that ends before the line does'],
starter: String.raw`use std::collections::VecDeque;
use std::io::{self, Read};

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

fn find_crlf(bytes: &[u8]) -> Option<usize> {
    bytes.windows(2).position(|pair| pair == b"\r\n")
}

fn read_line(input: &mut impl Read) -> io::Result<Vec<u8>> {
    let mut collected = Vec::new();
    let mut chunk = [0; 64];
    loop {
        let n = input.read(&mut chunk)?;
        if n == 0 {
            return Err(io::ErrorKind::UnexpectedEof.into());
        }
        if let Some(at) = find_crlf(&chunk[..n]) {
            collected.extend_from_slice(&chunk[..at]);
            return Ok(collected);
        }
        collected.extend_from_slice(&chunk[..n]);
    }
}

fn main() {
    let mut input = Pieces::new(&["GET /parcels/CL-4821 HTTP/1.1\r", "\nHost: depot.crateline.example\r\n"]);
    match read_line(&mut input) {
        Ok(line) => println!("{}", String::from_utf8_lossy(&line)),
        Err(error) => println!("no line: {error}"),
    }
}
`,
tests: String.raw`fn line(parts: &[&str]) -> Vec<u8> {
    read_line(&mut Pieces::new(parts)).unwrap()
}

#[test]
fn reads_a_line_that_arrives_whole() {
    assert_eq!(line(&["POST /scans HTTP/1.1\r\nHost: depot\r\n"]), b"POST /scans HTTP/1.1");
}

#[test]
fn joins_a_line_from_several_reads() {
    assert_eq!(line(&["GET /par", "cels/CL-48", "21 HTTP/1.1\r\n"]), b"GET /parcels/CL-4821 HTTP/1.1");
}

#[test]
fn finds_an_end_split_between_two_reads() {
    assert_eq!(line(&["GET / HTTP/1.1\r", "\nHost: depot\r\n"]), b"GET / HTTP/1.1");
}

#[test]
fn reads_a_line_longer_than_the_chunk() {
    let long = "a".repeat(150);
    let text = format!("{long}\r\n");
    assert_eq!(line(&[text.as_str()]), long.as_bytes());
}

#[test]
fn reports_input_that_ends_too_early() {
    let error = read_line(&mut Pieces::new(&["GET /parcels/CL-48"])).unwrap_err();
    assert_eq!(error.kind(), io::ErrorKind::UnexpectedEof);
}`,
solution: String.raw`use std::collections::VecDeque;
use std::io::{self, Read};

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

fn find_crlf(bytes: &[u8]) -> Option<usize> {
    bytes.windows(2).position(|pair| pair == b"\r\n")
}

fn read_line(input: &mut impl Read) -> io::Result<Vec<u8>> {
    let mut collected = Vec::new();
    let mut chunk = [0; 64];
    loop {
        let n = input.read(&mut chunk)?;
        if n == 0 {
            return Err(io::ErrorKind::UnexpectedEof.into());
        }
        collected.extend_from_slice(&chunk[..n]);
        if let Some(at) = find_crlf(&collected) {
            collected.truncate(at);
            return Ok(collected);
        }
    }
}

fn main() {
    let mut input = Pieces::new(&["GET /parcels/CL-4821 HTTP/1.1\r", "\nHost: depot.crateline.example\r\n"]);
    match read_line(&mut input) {
        Ok(line) => println!("{}", String::from_utf8_lossy(&line)),
        Err(error) => println!("no line: {error}"),
    }
}
`,
expected: 'GET /parcels/CL-4821 HTTP/1.1',
hint: 'Add the new bytes to `collected` first, then call `find_crlf` on all of it. `truncate` cuts off the end and whatever follows.',
wrong: [['find_crlf(&collected)', 'find_crlf(&chunk[..n])'], ['collected.truncate(at);', 'collected.truncate(at + 2);']],
snippets: [
{ compiles: true, stdout: 'None\nNone', code: String.raw`fn find_crlf(bytes: &[u8]) -> Option<usize> {
    bytes.windows(2).position(|pair| pair == b"\r\n")
}

fn main() {
    println!("{:?}", find_crlf(b"HTTP/1.1\r"));
    println!("{:?}", find_crlf(b"\nHost: depot"));
}` }] },

{ id: 'leftover', bin: 'http01_08_leftover', title: 'Keep the bytes after the line', type: 'code', kind: 'step', difficulty: 6,
body: String.raw`A read can bring the end of one line and the start of the next. It may even bring the whole request head at once. The function that returns the first line then holds bytes that belong to later calls.

If those bytes live in a local variable, they are gone when the function returns. The stream will not send them again, because a read takes bytes out of the connection. So the buffer must live as long as the reader does, in a struct:

~~~rust
struct LineReader<R> {
    input: R,
    buffer: Vec<u8>,
}
~~~

~R~ is any reader: a ~TcpStream~ in the server, or ~Pieces~ in a test.

Each call to ~next_line~ first looks in ~buffer~, because a whole line may be waiting there. Only when there is none does it read more. A read at that moment could wait for bytes that never come.

After you copy the line out, remove it and its CR LF, and nothing else. ~Vec::drain~ removes a range and moves the rest to the front:

~~~rust
let mut buffer = b"GET /a\r\nHost".to_vec();
let line = buffer[..6].to_vec();
buffer.drain(..8);
println!("{} then {}", line.len(), String::from_utf8_lossy(&buffer));
~~~

~~~text
6 then Host
~~~

The range ends at 8 because the line has 6 bytes and its ending has 2. In C you would move the remaining bytes with ~memmove~ and track the length yourself.`,
task: ['Mara sees that only the request line of each scan is read, and the `Host` line disappears', 'Change what `next_line` does with `buffer`, so that each call returns the next line'],
starter: String.raw`use std::collections::VecDeque;
use std::io::{self, Read};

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

struct LineReader<R> {
    input: R,
    buffer: Vec<u8>,
}

impl<R: Read> LineReader<R> {
    fn new(input: R) -> Self {
        LineReader { input, buffer: Vec::new() }
    }

    fn next_line(&mut self) -> io::Result<Option<Vec<u8>>> {
        let mut chunk = [0; 64];
        loop {
            if let Some(at) = self.buffer.windows(2).position(|pair| pair == b"\r\n") {
                let line = self.buffer[..at].to_vec();
                self.buffer.clear();
                return Ok(Some(line));
            }
            let n = self.input.read(&mut chunk)?;
            if n == 0 {
                return Ok(None);
            }
            self.buffer.extend_from_slice(&chunk[..n]);
        }
    }
}

fn main() -> io::Result<()> {
    let input = Pieces::new(&["GET /parcels/CL-4821 HTTP/1.1\r\nHost: depot.crateline.example\r\n"]);
    let mut lines = LineReader::new(input);
    while let Some(line) = lines.next_line()? {
        println!("{}", String::from_utf8_lossy(&line));
    }
    Ok(())
}
`,
tests: String.raw`fn all(parts: &[&str]) -> Vec<String> {
    let mut lines = LineReader::new(Pieces::new(parts));
    let mut found = Vec::new();
    while let Some(line) = lines.next_line().unwrap() {
        found.push(String::from_utf8_lossy(&line).into_owned());
        assert!(found.len() < 10, "the same bytes come back again and again");
    }
    found
}

#[test]
fn keeps_the_second_line_of_one_read() {
    assert_eq!(all(&["GET / HTTP/1.1\r\nHost: depot\r\n\r\n"]), ["GET / HTTP/1.1", "Host: depot", ""]);
}

#[test]
fn keeps_the_start_of_a_line() {
    assert_eq!(all(&["GET / HTTP/1.1\r\nHo", "st: depot\r\n"]), ["GET / HTTP/1.1", "Host: depot"]);
}

#[test]
fn handles_an_end_split_between_reads() {
    assert_eq!(all(&["GET /\r", "\nHost: depot\r", "\n"]), ["GET /", "Host: depot"]);
}`,
solution: String.raw`use std::collections::VecDeque;
use std::io::{self, Read};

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

struct LineReader<R> {
    input: R,
    buffer: Vec<u8>,
}

impl<R: Read> LineReader<R> {
    fn new(input: R) -> Self {
        LineReader { input, buffer: Vec::new() }
    }

    fn next_line(&mut self) -> io::Result<Option<Vec<u8>>> {
        let mut chunk = [0; 64];
        loop {
            if let Some(at) = self.buffer.windows(2).position(|pair| pair == b"\r\n") {
                let line = self.buffer[..at].to_vec();
                self.buffer.drain(..at + 2);
                return Ok(Some(line));
            }
            let n = self.input.read(&mut chunk)?;
            if n == 0 {
                return Ok(None);
            }
            self.buffer.extend_from_slice(&chunk[..n]);
        }
    }
}

fn main() -> io::Result<()> {
    let input = Pieces::new(&["GET /parcels/CL-4821 HTTP/1.1\r\nHost: depot.crateline.example\r\n"]);
    let mut lines = LineReader::new(input);
    while let Some(line) = lines.next_line()? {
        println!("{}", String::from_utf8_lossy(&line));
    }
    Ok(())
}
`,
expected: 'GET /parcels/CL-4821 HTTP/1.1\nHost: depot.crateline.example',
hint: 'Replace `clear` with a `drain` of a range. The range covers the line and the two bytes that end it.',
wrong: [['drain(..at + 2)', 'drain(..at)'], ['drain(..at + 2)', 'drain(..at + 1)']],
snippets: [
{ compiles: true, stdout: '6 then Host', code: String.raw`fn main() {
    let mut buffer = b"GET /a\r\nHost".to_vec();
    let line = buffer[..6].to_vec();
    buffer.drain(..8);
    println!("{} then {}", line.len(), String::from_utf8_lossy(&buffer));
}` }] },

{ id: 'early-end', bin: 'http01_09_early_end', title: 'A line that never finished', type: 'code', kind: 'step', difficulty: 6,
body: String.raw`A read that returns zero tells you that the other side has finished sending. What that means depends on what is in your buffer.

An empty buffer is the normal case. The scanner sent its requests, each line was complete, and then it closed the connection. ~next_line~ answers ~Ok(None)~, like an iterator that has run out.

A buffer with bytes in it is different. A line started and never got its CR LF. Perhaps a courier walked out of signal in the middle of a request. Returning ~Ok(None)~ hides that. Returning the bytes as a line is worse, because a cut line can look valid:

~~~rust
let cut: &[u8] = b"GET /parcels/CL-48";
let path = cut.split(|&byte| byte == b' ').nth(1).unwrap();
println!("{}", String::from_utf8_lossy(path));
~~~

~~~text
/parcels/CL-48
~~~

The scanner asked for ~CL-4821~, and this server would look up ~CL-48~, which may be another customer's parcel. With a scan instead of a lookup, you would record a wrong event.

RFC 9112 builds a request from lines that end in CR LF, closed by an empty line. It calls a request that stops before its end incomplete, and lets the server answer it with an error before closing. So your reader must report it. ~io::ErrorKind::UnexpectedEof~ is the kind that std has for input that ends too soon, and ~.into()~ turns a kind into an ~io::Error~.`,
task: ['Pim finds that a cut-off request leaves no trace in the log', 'Make `next_line` return `Ok(None)` at the end only when `buffer` is empty', 'Return an error of kind `UnexpectedEof` when the input ends inside a line'],
starter: String.raw`use std::collections::VecDeque;
use std::io::{self, Read};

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

struct LineReader<R> {
    input: R,
    buffer: Vec<u8>,
}

impl<R: Read> LineReader<R> {
    fn new(input: R) -> Self {
        LineReader { input, buffer: Vec::new() }
    }

    fn next_line(&mut self) -> io::Result<Option<Vec<u8>>> {
        let mut chunk = [0; 64];
        loop {
            if let Some(at) = self.buffer.windows(2).position(|pair| pair == b"\r\n") {
                let line = self.buffer[..at].to_vec();
                self.buffer.drain(..at + 2);
                return Ok(Some(line));
            }
            let n = self.input.read(&mut chunk)?;
            if n == 0 {
                return Ok(None);
            }
            self.buffer.extend_from_slice(&chunk[..n]);
        }
    }
}

fn main() {
    let mut lines = LineReader::new(Pieces::new(&["GET /parcels/CL-48"]));
    match lines.next_line() {
        Ok(Some(line)) => println!("line: {}", String::from_utf8_lossy(&line)),
        Ok(None) => println!("closed"),
        Err(error) => println!("cut off: {:?}", error.kind()),
    }
}
`,
tests: String.raw`fn reader(parts: &[&str]) -> LineReader<Pieces> {
    LineReader::new(Pieces::new(parts))
}

#[test]
fn an_empty_input_is_a_normal_end() {
    assert!(reader(&[]).next_line().unwrap().is_none());
}

#[test]
fn the_end_after_a_full_line_is_normal() {
    let mut lines = reader(&["GET / HTTP/1.1\r\n"]);
    assert_eq!(lines.next_line().unwrap().unwrap(), b"GET / HTTP/1.1");
    assert!(lines.next_line().unwrap().is_none());
}

#[test]
fn a_cut_line_is_an_error() {
    let error = reader(&["GET /parcels/", "CL-48"]).next_line().unwrap_err();
    assert_eq!(error.kind(), io::ErrorKind::UnexpectedEof);
}

#[test]
fn a_cr_without_its_lf_is_still_cut() {
    let mut lines = reader(&["GET / HTTP/1.1\r\nHost: depot\r"]);
    assert!(lines.next_line().unwrap().is_some());
    let error = lines.next_line().unwrap_err();
    assert_eq!(error.kind(), io::ErrorKind::UnexpectedEof);
}`,
solution: String.raw`use std::collections::VecDeque;
use std::io::{self, Read};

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

struct LineReader<R> {
    input: R,
    buffer: Vec<u8>,
}

impl<R: Read> LineReader<R> {
    fn new(input: R) -> Self {
        LineReader { input, buffer: Vec::new() }
    }

    fn next_line(&mut self) -> io::Result<Option<Vec<u8>>> {
        let mut chunk = [0; 64];
        loop {
            if let Some(at) = self.buffer.windows(2).position(|pair| pair == b"\r\n") {
                let line = self.buffer[..at].to_vec();
                self.buffer.drain(..at + 2);
                return Ok(Some(line));
            }
            let n = self.input.read(&mut chunk)?;
            if n == 0 {
                if self.buffer.is_empty() {
                    return Ok(None);
                }
                return Err(io::ErrorKind::UnexpectedEof.into());
            }
            self.buffer.extend_from_slice(&chunk[..n]);
        }
    }
}

fn main() {
    let mut lines = LineReader::new(Pieces::new(&["GET /parcels/CL-48"]));
    match lines.next_line() {
        Ok(Some(line)) => println!("line: {}", String::from_utf8_lossy(&line)),
        Ok(None) => println!("closed"),
        Err(error) => println!("cut off: {:?}", error.kind()),
    }
}
`,
expected: 'cut off: UnexpectedEof',
hint: 'Inside the branch for zero bytes, ask `self.buffer.is_empty()` before you decide what to return.',
wrong: [['return Err(io::ErrorKind::UnexpectedEof.into());', 'return Ok(Some(std::mem::take(&mut self.buffer)));'], ['self.buffer.is_empty()', '!self.buffer.contains(&b\'\\r\')'], ['io::ErrorKind::UnexpectedEof.into()', 'io::ErrorKind::InvalidData.into()']],
snippets: [
{ compiles: true, stdout: '/parcels/CL-48', code: String.raw`fn main() {
    let cut: &[u8] = b"GET /parcels/CL-48";
    let path = cut.split(|&byte| byte == b' ').nth(1).unwrap();
    println!("{}", String::from_utf8_lossy(path));
}` }] },

{ id: 'buf-reader', bin: 'http01_10_buf_reader', title: 'Let BufReader keep the bytes', type: 'code', kind: 'step', difficulty: 6,
body: String.raw`You have built a buffered line reader, and std ships one. ~BufReader~ wraps any reader and keeps what it read ahead. The ~BufRead~ trait then offers ~read_until~, which appends bytes to your ~Vec~ up to and including a delimiter.

The buffer belongs to the ~BufReader~ and is dropped with it. So a new one on every call loses whatever it had read ahead:

~~~rust
let mut input: &[u8] = b"first\r\nsecond\r\n";
for _ in 0..2 {
    let mut reader = BufReader::new(&mut input);
    let mut line = Vec::new();
    let n = reader.read_until(b'\n', &mut line).unwrap();
    println!("read {n} bytes");
}
~~~

~~~text
read 7 bytes
read 0 bytes
~~~

The second line went into the first buffer and vanished with it. Create the ~BufReader~ once, and pass it on as ~&mut impl BufRead~.

~read_until~ has another catch. At the end of the input it returns ~Ok~ with whatever is left, with or without the delimiter. Check that the line ends in ~\n~ yourself. Then remove the CR before it. RFC 9112 also lets a server accept LF alone, and this version does.

~BufRead~ has ~read_line~ too, but it fills a ~String~ and fails on bytes that are not UTF-8. RFC 9112 says to parse HTTP as bytes, so stay with ~read_until~.`,
task: ['Noor sees lines vanish since `next_line` moved to `BufReader`', 'Change `next_line` to take a `&mut impl BufRead` and create no reader of its own', 'Keep the error for a line without an end'],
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

fn next_line(input: &mut impl Read) -> io::Result<Option<Vec<u8>>> {
    let mut reader = BufReader::new(input);
    let mut line = Vec::new();
    if reader.read_until(b'\n', &mut line)? == 0 {
        return Ok(None);
    }
    if line.pop() != Some(b'\n') {
        return Err(io::ErrorKind::UnexpectedEof.into());
    }
    if line.last() == Some(&b'\r') {
        line.pop();
    }
    Ok(Some(line))
}

fn main() -> io::Result<()> {
    let mut input = BufReader::new(Pieces::new(&["GET / HTTP/1.1\r\nHost: depot.crateline.example\r\n"]));
    while let Some(line) = next_line(&mut input)? {
        println!("{}", String::from_utf8_lossy(&line));
    }
    Ok(())
}
`,
tests: String.raw`fn reader(parts: &[&str]) -> BufReader<Pieces> {
    BufReader::new(Pieces::new(parts))
}

#[test]
fn keeps_what_was_read_ahead() {
    let mut input = reader(&["GET / HTTP/1.1\r\nHost: depot\r\n"]);
    assert_eq!(next_line(&mut input).unwrap().unwrap(), b"GET / HTTP/1.1");
    assert_eq!(next_line(&mut input).unwrap().unwrap(), b"Host: depot");
    assert!(next_line(&mut input).unwrap().is_none());
}

#[test]
fn joins_a_split_line() {
    let mut input = reader(&["GET /par", "cels/CL-4821\r", "\n"]);
    assert_eq!(next_line(&mut input).unwrap().unwrap(), b"GET /parcels/CL-4821");
}

#[test]
fn refuses_a_cut_line() {
    let error = next_line(&mut reader(&["GET /parcels/CL-48"])).unwrap_err();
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

fn next_line(input: &mut impl BufRead) -> io::Result<Option<Vec<u8>>> {
    let mut line = Vec::new();
    if input.read_until(b'\n', &mut line)? == 0 {
        return Ok(None);
    }
    if line.pop() != Some(b'\n') {
        return Err(io::ErrorKind::UnexpectedEof.into());
    }
    if line.last() == Some(&b'\r') {
        line.pop();
    }
    Ok(Some(line))
}

fn main() -> io::Result<()> {
    let mut input = BufReader::new(Pieces::new(&["GET / HTTP/1.1\r\nHost: depot.crateline.example\r\n"]));
    while let Some(line) = next_line(&mut input)? {
        println!("{}", String::from_utf8_lossy(&line));
    }
    Ok(())
}
`,
expected: 'GET / HTTP/1.1\nHost: depot.crateline.example',
hint: 'The caller in `main` already owns a `BufReader`. Call `read_until` on `input` itself.',
wrong: [['if line.pop() != Some(b\'\\n\') {', 'if line.pop().is_none() {'], ['line.last() == Some(&b\'\\r\')', 'false'], ['input: &mut impl BufRead) -> io::Result<Option<Vec<u8>>> {\n', 'input: &mut impl BufRead) -> io::Result<Option<Vec<u8>>> {\n    let mut input = BufReader::new(input);\n']],
snippets: [
{ compiles: true, stdout: 'read 7 bytes\nread 0 bytes', code: String.raw`use std::io::{BufRead, BufReader};

fn main() {
    let mut input: &[u8] = b"first\r\nsecond\r\n";
    for _ in 0..2 {
        let mut reader = BufReader::new(&mut input);
        let mut line = Vec::new();
        let n = reader.read_until(b'\n', &mut line).unwrap();
        println!("read {n} bytes");
    }
}` },
{ compiles: true, stdout: 'true', code: String.raw`use std::io::BufRead;

fn main() {
    let mut input: &[u8] = b"caf\xE9\r\n";
    let mut text = String::new();
    println!("{}", input.read_line(&mut text).is_err());
}` }] },

{ id: 'write-all', bin: 'http01_11_write_all', title: 'Send every byte of the answer', type: 'code', kind: 'step', difficulty: 5,
body: String.raw`The server can read a request, and now the scanner wants an answer. Writing has the same catch as reading. ~write~ may accept only the first part of your bytes, and it returns how many it took. A byte slice with room for four shows it:

~~~rust
let mut space = [0u8; 4];
let mut output = &mut space[..];
println!("{}", output.write(b"HTTP/1.1 200 OK").unwrap());
~~~

~~~text
4
~~~

The call succeeded, and most of the message was not sent. If you ignore the number, the scanner gets half an answer and waits for the rest. ~write_all~ calls ~write~ again with what is left until everything is out, or returns an error.

The smallest useful answer looks like this:

~~~text
HTTP/1.1 200 OK\r\n
Content-Length: 2\r\n
\r\n
ok
~~~

The first line gives the version and the status. An empty line ends the headers, as in a request. ~Content-Length~ tells the scanner how many bytes of body follow, so it knows where the answer ends while the connection stays open.

RFC 9110 defines it in bytes, not characters. ~"Köln"~ has four characters and five bytes, because ~ö~ takes two in UTF-8. ~str::len~ returns bytes, which is what you need here. JavaScript's ~length~ counts something else, so take care when you port code.

Answers get their own chapter later, with other statuses and headers.`,
task: ['Mara gets cut-off answers, and loses the last byte whenever the body is `Köln`', 'Fix `answer` so that every byte is written', 'Make `Content-Length` the number of bytes in `body`'],
starter: String.raw`use std::io::{self, Write};

fn answer(output: &mut impl Write, body: &str) -> io::Result<()> {
    let length = body.chars().count();
    let message = format!("HTTP/1.1 200 OK\r\nContent-Length: {length}\r\n\r\n{body}");
    output.write(message.as_bytes())?;
    Ok(())
}

fn main() -> io::Result<()> {
    let mut output = Vec::new();
    answer(&mut output, "Köln")?;
    println!("{:?}", String::from_utf8_lossy(&output));
    Ok(())
}
`,
tests: String.raw`struct Narrow {
    got: Vec<u8>,
}

impl Write for Narrow {
    fn write(&mut self, buf: &[u8]) -> io::Result<usize> {
        let n = buf.len().min(5);
        self.got.extend_from_slice(&buf[..n]);
        Ok(n)
    }

    fn flush(&mut self) -> io::Result<()> {
        Ok(())
    }
}

fn sent(body: &str) -> String {
    let mut output = Narrow { got: Vec::new() };
    answer(&mut output, body).unwrap();
    String::from_utf8(output.got).unwrap()
}

#[test]
fn sends_the_whole_answer() {
    assert_eq!(sent("ok"), "HTTP/1.1 200 OK\r\nContent-Length: 2\r\n\r\nok");
}

#[test]
fn counts_bytes_and_not_characters() {
    assert_eq!(sent("Köln"), "HTTP/1.1 200 OK\r\nContent-Length: 5\r\n\r\nKöln");
}

#[test]
fn sends_an_empty_body() {
    assert_eq!(sent(""), "HTTP/1.1 200 OK\r\nContent-Length: 0\r\n\r\n");
}`,
solution: String.raw`use std::io::{self, Write};

fn answer(output: &mut impl Write, body: &str) -> io::Result<()> {
    let length = body.len();
    let message = format!("HTTP/1.1 200 OK\r\nContent-Length: {length}\r\n\r\n{body}");
    output.write_all(message.as_bytes())
}

fn main() -> io::Result<()> {
    let mut output = Vec::new();
    answer(&mut output, "Köln")?;
    println!("{:?}", String::from_utf8_lossy(&output));
    Ok(())
}
`,
expected: String.raw`"HTTP/1.1 200 OK\r\nContent-Length: 5\r\n\r\nKöln"`,
hint: 'One method on `str` counts bytes and one method on `Write` repeats until all is written.',
wrong: [['body.len()', 'body.chars().count()'], ['output.write_all(message.as_bytes())', 'output.write(message.as_bytes()).map(|_| ())'], [String.raw`\r\n\r\n{body}`, String.raw`\r\n{body}`]],
snippets: [
{ compiles: true, stdout: '4', code: String.raw`use std::io::Write;

fn main() {
    let mut space = [0u8; 4];
    let mut output = &mut space[..];
    println!("{}", output.write(b"HTTP/1.1 200 OK").unwrap());
}` },
{ compiles: true, stdout: '4 5', code: String.raw`fn main() {
    println!("{} {}", "Köln".chars().count(), "Köln".len());
}` }] },

{ id: 'first-exchange', bin: 'http01_12_first_exchange', title: 'Answer the first scan', type: 'code', kind: 'step', difficulty: 6,
body: String.raw`You have every part that a first server needs. ~next_line~ reads one line through a ~BufReader~, and ~answer~ writes a reply. What is left is to connect them on a ~TcpStream~.

A request head is a request line, then header lines, then an empty line. Your server reads all of it before it answers. The scanner keeps the connection open while it waits, so the empty line is your only sign that the head is over. Reading past it would leave both sides waiting.

One stream must serve as reader and writer. std implements ~Read~ and ~Write~ for ~&TcpStream~, not only for ~TcpStream~. So a shared reference is enough for both jobs:

~~~rust
let mut input = BufReader::new(stream);
let mut output = stream;
~~~

Both names refer to the same connection, and the borrow checker accepts that because both references are shared. The operating system handles the bytes in each direction.

Two endings need a decision. A connection that closes before the request line is normal, so send nothing and return ~Ok~. One that closes after the request line but before the empty line was cut off, and that is an error.

For now the body of the answer repeats the request line. It shows the courier's app, and you, what the server understood.`,
task: ['Noor wants the first scanner to get an answer from the new server', 'In `handle`, read lines up to the empty line, then `answer` with the request line as the body', 'Send nothing and return `Ok` if the connection closes before a request line', 'Return an `UnexpectedEof` error if it closes before the empty line'],
starter: String.raw`use std::io::{self, BufRead, BufReader, Read, Write};
use std::net::{TcpListener, TcpStream};

fn next_line(input: &mut impl BufRead) -> io::Result<Option<Vec<u8>>> {
    let mut line = Vec::new();
    if input.read_until(b'\n', &mut line)? == 0 {
        return Ok(None);
    }
    if line.pop() != Some(b'\n') {
        return Err(io::ErrorKind::UnexpectedEof.into());
    }
    if line.last() == Some(&b'\r') {
        line.pop();
    }
    Ok(Some(line))
}

fn answer(output: &mut impl Write, body: &str) -> io::Result<()> {
    let length = body.len();
    let message = format!("HTTP/1.1 200 OK\r\nContent-Length: {length}\r\n\r\n{body}");
    output.write_all(message.as_bytes())
}

fn handle(stream: &TcpStream) -> io::Result<()> {
    todo!()
}

fn main() -> io::Result<()> {
    let listener = TcpListener::bind("127.0.0.1:0")?;
    let address = listener.local_addr()?;
    std::thread::scope(|scope| {
        let scanner = scope.spawn(move || -> io::Result<String> {
            let mut stream = TcpStream::connect(address)?;
            stream.write_all(b"GET /parcels/CL-4821 HTTP/1.1\r\nHost: depot.crateline.example\r\n\r\n")?;
            let mut reply = String::new();
            stream.read_to_string(&mut reply)?;
            Ok(reply)
        });
        let (stream, _) = listener.accept()?;
        handle(&stream)?;
        drop(stream);
        println!("{:?}", scanner.join().unwrap()?);
        Ok(())
    })
}
`,
tests: String.raw`use std::net::Shutdown;
use std::time::Duration;

fn exchange(request: &str, close: bool) -> (io::Result<()>, String) {
    let listener = TcpListener::bind("127.0.0.1:0").unwrap();
    let address = listener.local_addr().unwrap();
    let limit = Some(Duration::from_secs(2));
    std::thread::scope(|scope| {
        let scanner = scope.spawn(move || {
            let mut stream = TcpStream::connect(address).unwrap();
            stream.set_read_timeout(limit).unwrap();
            stream.write_all(request.as_bytes()).unwrap();
            if close {
                stream.shutdown(Shutdown::Write).unwrap();
            }
            let mut reply = String::new();
            let _ = stream.read_to_string(&mut reply);
            reply
        });
        let (stream, _) = listener.accept().unwrap();
        stream.set_read_timeout(limit).unwrap();
        let result = handle(&stream);
        drop(stream);
        (result, scanner.join().unwrap())
    })
}

#[test]
fn answers_while_the_scanner_waits() {
    let (result, reply) = exchange("GET /parcels/CL-4821 HTTP/1.1\r\nHost: depot\r\n\r\n", false);
    result.unwrap();
    assert_eq!(reply, "HTTP/1.1 200 OK\r\nContent-Length: 29\r\n\r\nGET /parcels/CL-4821 HTTP/1.1");
}

#[test]
fn sends_nothing_to_a_silent_connection() {
    let (result, reply) = exchange("", true);
    result.unwrap();
    assert_eq!(reply, "");
}

#[test]
fn refuses_a_head_without_its_empty_line() {
    let (result, reply) = exchange("GET / HTTP/1.1\r\nHost: depot\r\n", true);
    assert_eq!(result.unwrap_err().kind(), io::ErrorKind::UnexpectedEof);
    assert_eq!(reply, "");
}`,
solution: String.raw`use std::io::{self, BufRead, BufReader, Read, Write};
use std::net::{TcpListener, TcpStream};

fn next_line(input: &mut impl BufRead) -> io::Result<Option<Vec<u8>>> {
    let mut line = Vec::new();
    if input.read_until(b'\n', &mut line)? == 0 {
        return Ok(None);
    }
    if line.pop() != Some(b'\n') {
        return Err(io::ErrorKind::UnexpectedEof.into());
    }
    if line.last() == Some(&b'\r') {
        line.pop();
    }
    Ok(Some(line))
}

fn answer(output: &mut impl Write, body: &str) -> io::Result<()> {
    let length = body.len();
    let message = format!("HTTP/1.1 200 OK\r\nContent-Length: {length}\r\n\r\n{body}");
    output.write_all(message.as_bytes())
}

fn handle(stream: &TcpStream) -> io::Result<()> {
    let mut input = BufReader::new(stream);
    let Some(request_line) = next_line(&mut input)? else {
        return Ok(());
    };
    loop {
        match next_line(&mut input)? {
            Some(line) if line.is_empty() => break,
            Some(_) => {}
            None => return Err(io::ErrorKind::UnexpectedEof.into()),
        }
    }
    let mut output = stream;
    answer(&mut output, &String::from_utf8_lossy(&request_line))
}

fn main() -> io::Result<()> {
    let listener = TcpListener::bind("127.0.0.1:0")?;
    let address = listener.local_addr()?;
    std::thread::scope(|scope| {
        let scanner = scope.spawn(move || -> io::Result<String> {
            let mut stream = TcpStream::connect(address)?;
            stream.write_all(b"GET /parcels/CL-4821 HTTP/1.1\r\nHost: depot.crateline.example\r\n\r\n")?;
            let mut reply = String::new();
            stream.read_to_string(&mut reply)?;
            Ok(reply)
        });
        let (stream, _) = listener.accept()?;
        handle(&stream)?;
        drop(stream);
        println!("{:?}", scanner.join().unwrap()?);
        Ok(())
    })
}
`,
expected: String.raw`"HTTP/1.1 200 OK\r\nContent-Length: 29\r\n\r\nGET /parcels/CL-4821 HTTP/1.1"`,
hint: 'Take the first line with `let ... else`. Then loop over `next_line` with a `match` that has three arms: empty line, other line, end of input.',
extra: ['To try it on your own computer, replace `main`: bind `127.0.0.1:7878`, then write `for stream in listener.incoming() { if let Err(error) = handle(&stream?) { println!("{error}"); } }` with `Ok(())` after the loop. Run it, and in a second terminal type `curl -v http://127.0.0.1:7878/parcels/CL-4821`. Stop the server with Ctrl+C.', 'This server has no limit on the length of a line or the number of lines, and one slow client holds up all others. Keep it off the internet. A later chapter adds limits.'],
wrong: [['Some(line) if line.is_empty() => break,', 'Some(line) if !line.is_empty() => break,'], ['None => return Err(io::ErrorKind::UnexpectedEof.into()),', 'None => break,']],
snippets: [
{ compiles: true, code: String.raw`use std::io;
use std::net::{TcpListener, TcpStream};

fn handle(_stream: &TcpStream) -> io::Result<()> {
    Ok(())
}

fn main() -> io::Result<()> {
    let listener = TcpListener::bind("127.0.0.1:7878")?;
    for stream in listener.incoming() {
        if let Err(error) = handle(&stream?) {
            println!("{error}");
        }
    }
    Ok(())
}` }] },

  ],
  challenges: [

{ id: 'request-head', bin: 'http01_13_request_head', title: 'Read a whole request head', type: 'code', kind: 'challenge', difficulty: 7,
body: String.raw`Noor wants one call that returns a whole request head. Write ~read_head(input)~, which returns its lines without their endings, up to the empty line. The empty line is not part of the result.

- A line ends in CR LF, or in LF alone.
- Any other CR in a finished line gives ~BareCr~.
- One empty line before the request line is skipped. A second one ends a head with no lines.
- The input ends before a request line starts, even after the skipped line: ~Ok(None)~.
- The input ends at any later point, or inside a line: ~CutOff~.
- A read error becomes ~Io~.

Two heads can sit in one input. The next call returns the second, and nothing past the empty line is waited for.

These rules follow the Message Parsing section of RFC 9112.`,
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

#[derive(Debug)]
enum HeadError {
    Io(io::Error),
    CutOff,
    BareCr,
}

impl From<io::Error> for HeadError {
    fn from(error: io::Error) -> Self {
        HeadError::Io(error)
    }
}

fn read_head(input: &mut impl BufRead) -> Result<Option<Vec<Vec<u8>>>, HeadError> {
    todo!()
}

fn main() {
    let mut input = BufReader::new(Pieces::new(&["GET / HTTP/1.1\r\nHost: depot.crateline.example\r\n\r\n"]));
    match read_head(&mut input) {
        Ok(Some(lines)) => println!("{} lines", lines.len()),
        Ok(None) => println!("closed"),
        Err(HeadError::Io(error)) => println!("{error}"),
        Err(error) => println!("{error:?}"),
    }
}
`,
tests: String.raw`struct Waiting;

impl Read for Waiting {
    fn read(&mut self, _buf: &mut [u8]) -> io::Result<usize> {
        panic!("this read would wait for ever");
    }
}

fn head(text: &str) -> Result<Option<Vec<Vec<u8>>>, HeadError> {
    read_head(&mut BufReader::new(Pieces::new(&[text])))
}

fn lines(parts: &[&str]) -> Option<Vec<Vec<u8>>> {
    read_head(&mut BufReader::new(Pieces::new(parts))).unwrap()
}

#[test]
fn stops_at_the_empty_line_while_the_scanner_waits() {
    let input = Pieces::new(&["GET / HT", "TP/1.1\r", "\nHost: depot\r\n\r", "\n"]).chain(Waiting);
    let found = read_head(&mut BufReader::new(input)).unwrap().unwrap();
    assert_eq!(found, [&b"GET / HTTP/1.1"[..], b"Host: depot"]);
}

#[test]
fn an_empty_input_gives_none() {
    assert!(matches!(head(""), Ok(None)));
}

#[test]
fn an_early_end_is_cut_off() {
    for text in ["G", "\r", "GET / HTTP/1.1\r\n", "GET / HTTP/1.1\r\nHost: depot\r\n", "\r\nGET"] {
        assert!(matches!(head(text), Err(HeadError::CutOff)), "{text:?}");
    }
}

#[test]
fn skips_one_empty_line_first() {
    for text in ["\r\nGET /\r\n\r\n", "\nGET /\r\n\r\n"] {
        assert_eq!(lines(&[text]).unwrap(), [b"GET /"], "{text:?}");
    }
    assert_eq!(lines(&["\r\n"]), None);
    assert_eq!(lines(&["\r\n\r\n"]), Some(Vec::new()));
}

#[test]
fn accepts_lf_alone() {
    let found = lines(&["GET /\nHost: depot\n\n"]).unwrap();
    assert_eq!(found, [&b"GET /"[..], b"Host: depot"]);
}

#[test]
fn refuses_a_bare_cr() {
    for text in ["GET /\rx\r\n\r\n", "GET /\r\r\n\r\n", "GET /\r\nHost:\rdepot\r\n\r\n"] {
        assert!(matches!(head(text), Err(HeadError::BareCr)), "{text:?}");
    }
}

#[test]
fn leaves_the_second_head_for_the_next_call() {
    let mut input = BufReader::new(Pieces::new(&["GET /a\r\n\r\nGET /b\r\n\r\n"]));
    assert_eq!(read_head(&mut input).unwrap().unwrap(), [b"GET /a"]);
    assert_eq!(read_head(&mut input).unwrap().unwrap(), [b"GET /b"]);
    assert!(read_head(&mut input).unwrap().is_none());
}

#[test]
fn passes_on_a_read_error() {
    struct Reset;
    impl Read for Reset {
        fn read(&mut self, _buf: &mut [u8]) -> io::Result<usize> {
            Err(io::ErrorKind::ConnectionReset.into())
        }
    }
    let result = read_head(&mut BufReader::new(Reset));
    assert!(matches!(result, Err(HeadError::Io(e)) if e.kind() == io::ErrorKind::ConnectionReset));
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

#[derive(Debug)]
enum HeadError {
    Io(io::Error),
    CutOff,
    BareCr,
}

impl From<io::Error> for HeadError {
    fn from(error: io::Error) -> Self {
        HeadError::Io(error)
    }
}

fn read_head(input: &mut impl BufRead) -> Result<Option<Vec<Vec<u8>>>, HeadError> {
    let mut lines = Vec::new();
    let mut skipped = false;
    loop {
        let mut line = Vec::new();
        if input.read_until(b'\n', &mut line)? == 0 {
            return if lines.is_empty() { Ok(None) } else { Err(HeadError::CutOff) };
        }
        if line.pop() != Some(b'\n') {
            return Err(HeadError::CutOff);
        }
        if line.last() == Some(&b'\r') {
            line.pop();
        }
        if line.contains(&b'\r') {
            return Err(HeadError::BareCr);
        }
        if !line.is_empty() {
            lines.push(line);
        } else if lines.is_empty() && !skipped {
            skipped = true;
        } else {
            return Ok(Some(lines));
        }
    }
}

fn main() {
    let mut input = BufReader::new(Pieces::new(&["GET / HTTP/1.1\r\nHost: depot.crateline.example\r\n\r\n"]));
    match read_head(&mut input) {
        Ok(Some(lines)) => println!("{} lines", lines.len()),
        Ok(None) => println!("closed"),
        Err(HeadError::Io(error)) => println!("{error}"),
        Err(error) => println!("{error:?}"),
    }
}
`,
expected: '2 lines',
hint: 'Loop over `read_until`. Settle the end of each line first, then look for a CR in what is left. A flag remembers whether you have skipped a line.',
wrong: [['lines.is_empty() && !skipped', 'lines.is_empty()'], ['if line.contains(&b\'\\r\') {', 'if false {'], ['if lines.is_empty() { Ok(None) } else { Err(HeadError::CutOff) }', 'Ok(None)']] },

{ id: 'recorder', bin: 'http01_14_recorder', title: 'Record a conversation', type: 'code', kind: 'challenge', difficulty: 7,
body: String.raw`Mara wants to see exactly what a faulty scanner and the server said to each other. Write ~Recorder~, which wraps any stream that implements ~Read~ and ~Write~, and implements both itself.

- Each call goes to ~inner~, and its result or error comes back unchanged. This includes ~flush~.
- ~log~ gets only the bytes that were read, or that ~write~ accepted.
- Errors and calls that move zero bytes add nothing.
- Neighbouring bytes of the same ~Side~ join into one ~Entry~.

For example, two reads of ~GE~ and ~T ~, then a write of ~ok~, leave two entries: ~Received~ with ~GET ~, then ~Sent~ with ~ok~.`,
starter: String.raw`use std::io::{self, Cursor, Read, Write};

#[derive(Debug, Clone, Copy, PartialEq)]
enum Side {
    Received,
    Sent,
}

#[derive(Debug, PartialEq)]
struct Entry {
    side: Side,
    bytes: Vec<u8>,
}

struct Recorder<S> {
    inner: S,
    log: Vec<Entry>,
}

impl<S> Recorder<S> {
    fn new(inner: S) -> Self {
        Recorder { inner, log: Vec::new() }
    }
}

impl<S: Read + Write> Read for Recorder<S> {
    fn read(&mut self, buf: &mut [u8]) -> io::Result<usize> {
        todo!()
    }
}

impl<S: Read + Write> Write for Recorder<S> {
    fn write(&mut self, buf: &[u8]) -> io::Result<usize> {
        todo!()
    }

    fn flush(&mut self) -> io::Result<()> {
        todo!()
    }
}

fn main() -> io::Result<()> {
    let mut stream = Recorder::new(Cursor::new(b"GET /".to_vec()));
    let mut request = [0; 16];
    let n = stream.read(&mut request)?;
    stream.write_all(b"ok")?;
    println!("read {n} bytes");
    for entry in &stream.log {
        println!("{:?} {}", entry.side, String::from_utf8_lossy(&entry.bytes));
    }
    Ok(())
}
`,
tests: String.raw`use std::collections::VecDeque;

struct Wire {
    incoming: VecDeque<Vec<u8>>,
    sent: Vec<u8>,
    room: usize,
    broken: bool,
    flushes: u32,
}

impl Read for Wire {
    fn read(&mut self, buf: &mut [u8]) -> io::Result<usize> {
        if self.broken {
            return Err(io::ErrorKind::ConnectionReset.into());
        }
        let Some(part) = self.incoming.pop_front() else { return Ok(0) };
        buf[..part.len()].copy_from_slice(&part);
        Ok(part.len())
    }
}

impl Write for Wire {
    fn write(&mut self, buf: &[u8]) -> io::Result<usize> {
        if self.broken {
            return Err(io::ErrorKind::BrokenPipe.into());
        }
        let n = buf.len().min(self.room);
        self.sent.extend_from_slice(&buf[..n]);
        Ok(n)
    }

    fn flush(&mut self) -> io::Result<()> {
        if self.broken {
            return Err(io::ErrorKind::BrokenPipe.into());
        }
        self.flushes += 1;
        Ok(())
    }
}

fn recorder(parts: &[&str], room: usize) -> Recorder<Wire> {
    let incoming = parts.iter().map(|part| part.as_bytes().to_vec()).collect();
    Recorder::new(Wire { incoming, sent: Vec::new(), room, broken: false, flushes: 0 })
}

fn entry(side: Side, bytes: &str) -> Entry {
    Entry { side, bytes: bytes.as_bytes().to_vec() }
}

#[test]
fn records_only_the_bytes_that_were_read() {
    let mut stream = recorder(&["GET"], 64);
    let mut buf = [b'x'; 16];
    assert_eq!(stream.read(&mut buf).unwrap(), 3);
    assert_eq!(&buf[..3], b"GET");
    assert_eq!(stream.log, [entry(Side::Received, "GET")]);
}

#[test]
fn records_only_the_bytes_that_were_accepted() {
    let mut stream = recorder(&[], 3);
    assert_eq!(stream.write(b"HTTP/1.1").unwrap(), 3);
    assert_eq!(stream.inner.sent, b"HTT");
    assert_eq!(stream.log, [entry(Side::Sent, "HTT")]);
}

#[test]
fn joins_neighbours_of_the_same_side() {
    let mut stream = recorder(&["GE", "T "], 2);
    let mut buf = [0; 16];
    stream.read(&mut buf).unwrap();
    stream.read(&mut buf).unwrap();
    stream.write_all(b"hello").unwrap();
    assert_eq!(stream.log, [entry(Side::Received, "GET "), entry(Side::Sent, "hello")]);
}

#[test]
fn keeps_the_order_of_the_conversation() {
    let mut stream = recorder(&["one", "three"], 64);
    let mut buf = [0; 16];
    stream.read(&mut buf).unwrap();
    stream.write_all(b"two").unwrap();
    stream.read(&mut buf).unwrap();
    let expected = [entry(Side::Received, "one"), entry(Side::Sent, "two"), entry(Side::Received, "three")];
    assert_eq!(stream.log, expected);
}

#[test]
fn adds_nothing_when_no_byte_moves() {
    let mut stream = recorder(&[], 0);
    assert_eq!(stream.read(&mut [0; 8]).unwrap(), 0);
    assert_eq!(stream.write(b"ok").unwrap(), 0);
    assert!(stream.log.is_empty());
}

#[test]
fn passes_errors_on_and_records_nothing() {
    let mut stream = recorder(&["GET"], 64);
    stream.inner.broken = true;
    assert_eq!(stream.read(&mut [0; 8]).unwrap_err().kind(), io::ErrorKind::ConnectionReset);
    assert_eq!(stream.write(b"ok").unwrap_err().kind(), io::ErrorKind::BrokenPipe);
    assert_eq!(stream.flush().unwrap_err().kind(), io::ErrorKind::BrokenPipe);
    assert!(stream.log.is_empty());
}

#[test]
fn flushes_the_stream_inside() {
    let mut stream = recorder(&[], 64);
    stream.flush().unwrap();
    assert_eq!(stream.inner.flushes, 1);
}`,
solution: String.raw`use std::io::{self, Cursor, Read, Write};

#[derive(Debug, Clone, Copy, PartialEq)]
enum Side {
    Received,
    Sent,
}

#[derive(Debug, PartialEq)]
struct Entry {
    side: Side,
    bytes: Vec<u8>,
}

struct Recorder<S> {
    inner: S,
    log: Vec<Entry>,
}

impl<S> Recorder<S> {
    fn new(inner: S) -> Self {
        Recorder { inner, log: Vec::new() }
    }

    fn record(&mut self, side: Side, bytes: &[u8]) {
        if bytes.is_empty() {
            return;
        }
        match self.log.last_mut() {
            Some(last) if last.side == side => last.bytes.extend_from_slice(bytes),
            _ => self.log.push(Entry { side, bytes: bytes.to_vec() }),
        }
    }
}

impl<S: Read + Write> Read for Recorder<S> {
    fn read(&mut self, buf: &mut [u8]) -> io::Result<usize> {
        let n = self.inner.read(buf)?;
        self.record(Side::Received, &buf[..n]);
        Ok(n)
    }
}

impl<S: Read + Write> Write for Recorder<S> {
    fn write(&mut self, buf: &[u8]) -> io::Result<usize> {
        let n = self.inner.write(buf)?;
        self.record(Side::Sent, &buf[..n]);
        Ok(n)
    }

    fn flush(&mut self) -> io::Result<()> {
        self.inner.flush()
    }
}

fn main() -> io::Result<()> {
    let mut stream = Recorder::new(Cursor::new(b"GET /".to_vec()));
    let mut request = [0; 16];
    let n = stream.read(&mut request)?;
    stream.write_all(b"ok")?;
    println!("read {n} bytes");
    for entry in &stream.log {
        println!("{:?} {}", entry.side, String::from_utf8_lossy(&entry.bytes));
    }
    Ok(())
}
`,
expected: 'read 5 bytes\nReceived GET /\nSent ok',
hint: 'Call `inner` first and use `?`, so that an error leaves before you record. One helper method can serve both sides, and `last_mut` shows the entry that may grow.',
wrong: [['self.record(Side::Received, &buf[..n]);', 'self.record(Side::Received, buf);'], ['self.record(Side::Sent, &buf[..n]);', 'self.record(Side::Sent, buf);'], ['if bytes.is_empty() {', 'if false {']] },

  ],
} satisfies Chapter;
