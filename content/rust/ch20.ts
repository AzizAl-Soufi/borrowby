import type { Chapter } from '../../src/lib/course/types.ts';

export default {
id: 'ch20', title: 'Project: concurrent store', summary: 'Parse, expire, shard, persist and serve a key-value store, with a protocol for the network.',
lessons: [

{ id: 'borrowed-commands', bin: 'ch20_01_borrowed_commands', title: 'Commands that borrow', type: 'code', kind: 'step', difficulty: 7,
body: String.raw`Crateline needs a tracking store that many callers use at once: the courier app, support and billing all read and write short values by key. You build it in parts, and each step supplies what it needs from the others.

![The five parts of the store. You start with the parser.](fig:arch-parser)

A server reads lines such as ~SET CL-4821 at NORTH hub~. A simple parser turns each piece into a new ~String~. For a busy server that is several allocations for every request, only to look at text that is already in memory.

The parser is a good place to avoid that, because it only looks. It decides what was asked and hands the pieces on. Whether anything needs to be kept is decided later, by the store.

A **zero-copy** parser returns references into the line. Its command type has a lifetime:

~~~rust
#[derive(Debug)]
enum Request<'a> {
    Echo(&'a str),
}

fn parse(line: &str) -> Option<Request<'_>> {
    line.strip_prefix("ECHO ").map(Request::Echo)
}

fn main() {
    let line = String::from("ECHO hello");
    println!("{:?}", parse(&line)); // Some(Echo("hello"))
}
~~~

~Request<'a>~ cannot outlive the line it came from. The compiler checks this, so the speed costs no safety.`,
task: ['Support first needs the two commands that take only a key', 'Parse `GET key` and `DEL key` into commands that borrow from the line; anything else is `None`', 'A key is not empty and has no spaces'],
starter: String.raw`#[derive(Debug, PartialEq)]
enum Command<'a> {
    Get(&'a str),
    Del(&'a str),
}

fn parse(line: &str) -> Option<Command<'_>> {
    None
}

fn main() {
    println!("{:?}", parse("GET CL-1"));
}
`,
tests: String.raw`#[test]
fn reads_both_commands() {
    assert_eq!(parse("GET CL-1"), Some(Command::Get("CL-1")));
    assert_eq!(parse("DEL CL-1"), Some(Command::Del("CL-1")));
}

#[test]
fn refuses_the_rest() {
    for bad in ["", "GET", "GET ", "GET a b", "PUT a", "get a"] {
        assert_eq!(parse(bad), None, "{bad:?}");
    }
}`,
solution: String.raw`#[derive(Debug, PartialEq)]
enum Command<'a> {
    Get(&'a str),
    Del(&'a str),
}

fn parse(line: &str) -> Option<Command<'_>> {
    let (word, key) = line.split_once(' ')?;
    if key.is_empty() || key.contains(' ') {
        return None;
    }
    match word {
        "GET" => Some(Command::Get(key)),
        "DEL" => Some(Command::Del(key)),
        _ => None,
    }
}

fn main() {
    println!("{:?}", parse("GET CL-1"));
}
`,
hint: 'Cut at the first space, check the key, then match on the command word.',
wrong: [['|| key.contains(\' \')', '']],
snippets: [
{ compiles: true, stdout: 'Some(Echo("hello"))', code: String.raw`#[derive(Debug)]
enum Request<'a> {
    Echo(&'a str),
}

fn parse(line: &str) -> Option<Request<'_>> {
    line.strip_prefix("ECHO ").map(Request::Echo)
}

fn main() {
    let line = String::from("ECHO hello");
    println!("{:?}", parse(&line));
}` }] },

{ id: 'parser', bin: 'ch20_02_full_parser', title: 'Values and named errors', type: 'code', kind: 'step', difficulty: 8,
body: String.raw`The full protocol has four commands:

| Line | Command |
| --- | --- |
| ~GET key~ | read a value |
| ~SET key value~ | store it, the value may contain spaces |
| ~SETEX key seconds value~ | store it for a limited time |
| ~DEL key~ | remove it |

Command words are upper case and a key has no spaces. Anything else is an error that says which kind.

~split_once(' ')~ returns the part before the first space and the rest. Because the value is the rest of the line, it keeps its own spaces:

~~~rust
fn main() {
    let line = "SET note buy more tea";
    let (word, rest) = line.split_once(' ').unwrap();
    let (key, value) = rest.split_once(' ').unwrap();
    println!("{word}|{key}|{value}"); // SET|note|buy more tea
}
~~~

Do not use ~split_whitespace~ for the value. Joining the words again would lose double spaces and need a new ~String~.

~SETEX~ takes one more split, and the number needs ~parse::<u64>()~. Turn its failure into your own error with ~map_err~.

Think about the edges before you write the code. An empty line, a command with no key and a ~GET~ with two words are all things a client will send sooner or later. Each should give a named error, and none should panic. A helper that returns two non-empty parts keeps the arms short.`,
task: ['`parse(line)` returns a `Command` that borrows from `line`', 'An empty line is `Empty`, an unknown word is `Unknown` and a missing part is `Missing`', 'A bad number of seconds is `BadNumber`'],
extra: ['Add `INCR key` and give it a test'],
starter: String.raw`#[derive(Debug, PartialEq)]
enum Command<'a> {
    Get(&'a str),
    Set { key: &'a str, value: &'a str, ttl: Option<u64> },
    Del(&'a str),
}

#[derive(Debug, PartialEq)]
enum ParseError {
    Empty,
    Unknown,
    Missing,
    BadNumber,
}

fn parse(line: &str) -> Result<Command<'_>, ParseError> {
    Err(ParseError::Unknown)
}

fn main() {
    println!("{:?}", parse("SET name Ada Lovelace"));
    println!("{:?}", parse("SETEX code 60 x7"));
}
`,
expected: 'Ok(Set { key: "name", value: "Ada Lovelace", ttl: None })\nOk(Set { key: "code", value: "x7", ttl: Some(60) })',
tests: String.raw`#[test]
fn reads_and_deletes() {
    assert_eq!(parse("GET a"), Ok(Command::Get("a")));
    assert_eq!(parse("DEL a"), Ok(Command::Del("a")));
}

#[test]
fn value_keeps_its_spaces() {
    let line = String::from("SET k two  spaces");
    let Ok(Command::Set { value, .. }) = parse(&line) else { panic!("not a SET") };
    assert_eq!(value, "two  spaces");
    assert!(line.as_bytes().as_ptr_range().contains(&value.as_ptr()));
}

#[test]
fn seconds_are_a_number() {
    assert_eq!(parse("SETEX k 5 v"), Ok(Command::Set { key: "k", value: "v", ttl: Some(5) }));
    assert_eq!(parse("SETEX k soon v"), Err(ParseError::BadNumber));
}

#[test]
fn reports_each_kind_of_error() {
    assert_eq!(parse(""), Err(ParseError::Empty));
    assert_eq!(parse("PING"), Err(ParseError::Unknown));
    assert_eq!(parse("GET"), Err(ParseError::Missing));
    assert_eq!(parse("SET k"), Err(ParseError::Missing));
    assert_eq!(parse("SET k "), Err(ParseError::Missing));
    assert_eq!(parse("GET a b"), Err(ParseError::Unknown));
}`,
solution: String.raw`#[derive(Debug, PartialEq)]
enum Command<'a> {
    Get(&'a str),
    Set { key: &'a str, value: &'a str, ttl: Option<u64> },
    Del(&'a str),
}

#[derive(Debug, PartialEq)]
enum ParseError {
    Empty,
    Unknown,
    Missing,
    BadNumber,
}

/// Splits off the first word. Both parts must be present.
fn two(text: &str) -> Result<(&str, &str), ParseError> {
    match text.split_once(' ') {
        Some((a, b)) if !a.is_empty() && !b.is_empty() => Ok((a, b)),
        _ => Err(ParseError::Missing),
    }
}

fn one(key: &str) -> Result<&str, ParseError> {
    if key.is_empty() {
        Err(ParseError::Missing)
    } else if key.contains(' ') {
        Err(ParseError::Unknown)
    } else {
        Ok(key)
    }
}

fn parse(line: &str) -> Result<Command<'_>, ParseError> {
    if line.is_empty() {
        return Err(ParseError::Empty);
    }
    let (word, rest) = line.split_once(' ').unwrap_or((line, ""));
    match word {
        "GET" => Ok(Command::Get(one(rest)?)),
        "DEL" => Ok(Command::Del(one(rest)?)),
        "SET" => {
            let (key, value) = two(rest)?;
            Ok(Command::Set { key, value, ttl: None })
        }
        "SETEX" => {
            let (key, rest) = two(rest)?;
            let (seconds, value) = two(rest)?;
            let ttl = seconds.parse().map_err(|_| ParseError::BadNumber)?;
            Ok(Command::Set { key, value, ttl: Some(ttl) })
        }
        _ => Err(ParseError::Unknown),
    }
}

fn main() {
    println!("{:?}", parse("SET name Ada Lovelace"));
    println!("{:?}", parse("SETEX code 60 x7"));
}
`,
hint: 'Ask what `SET k ` with a trailing space should give. An empty part is as bad as no part.',
wrong: [['Some((a, b)) if !a.is_empty() && !b.is_empty() => Ok((a, b)),', 'Some((a, b)) => Ok((a, b)),']],
snippets: [
{ compiles: true, stdout: 'SET|note|buy more tea', code: String.raw`fn main() {
    let line = "SET note buy more tea";
    let (word, rest) = line.split_once(' ').unwrap();
    let (key, value) = rest.split_once(' ').unwrap();
    println!("{word}|{key}|{value}");
}` }] },

{ id: 'borrow-limit', bin: 'ch20_03_borrow_limit', title: 'Where borrowing stops', type: 'code', kind: 'step', difficulty: 8,
body: String.raw`A parser that wants keys in lower case may try this:

~~~rust
fn key(line: &str) -> &str {
    let lower = line.to_lowercase();
    &lower
}

fn main() {}
~~~

~~~text
error[E0515]: cannot return reference to local variable ${'`'}lower${'`'}
 --> src/main.rs:3:5
  |
3 |     &lower
  |     ^^^^^^ returns a reference to data owned by the current function
...
~~~

~lower~ is a new string that dies with the function. You have two choices:

- Keep keys exactly as sent: choose this for a store like this one. Redis, for one, treats keys as bytes.
- Return ~Cow<str>~: choose this when the protocol demands a change that few inputs need.

~Cow~ is either ~Borrowed~, a view of the input, or ~Owned~, a new string. The caller reads both the same way, and only the changed case pays for an allocation.

Zero-copy has a limit in any case. Once a command must be kept, such as in the store's map, you copy it with ~to_string~. The gain is that rejected lines and reads cost no allocation.

> Remember: borrow from the input while you read it, and copy only what you keep.`,
task: ['Some old scanners send command words in lower case', 'Write `command_word` so that it returns the word in capitals and allocates only when it has to change something'],
starter: String.raw`use std::borrow::Cow;

fn command_word(word: &str) -> Cow<'_, str> {
    Cow::Owned(word.to_ascii_uppercase())
}

fn main() {
    println!("{}", command_word("get"));
}
`,
tests: String.raw`#[test]
fn raises_lower_case() {
    assert_eq!(command_word("get"), "GET");
    assert_eq!(command_word("Set"), "SET");
}

#[test]
fn borrows_when_nothing_changes() {
    assert!(matches!(command_word("DEL"), Cow::Borrowed("DEL")));
}`,
solution: String.raw`use std::borrow::Cow;

fn command_word(word: &str) -> Cow<'_, str> {
    if word.bytes().any(|b| b.is_ascii_lowercase()) {
        Cow::Owned(word.to_ascii_uppercase())
    } else {
        Cow::Borrowed(word)
    }
}

fn main() {
    println!("{}", command_word("get"));
}
`,
hint: 'First ask whether any byte is in lower case.',
wrong: [['.any(|b| b.is_ascii_lowercase())', '.all(|b| b.is_ascii_lowercase())']],
snippets: [
{ compiles: false, errorCode: 'E0515', code: String.raw`fn key(line: &str) -> &str {
    let lower = line.to_lowercase();
    &lower
}

fn main() {}` }] },

{ id: 'injected-clock', bin: 'ch20_04_injected_clock', title: 'Passing the clock in', type: 'code', kind: 'step', difficulty: 7,
body: String.raw`A tracking link should die after sixty seconds. To test that, you could sleep for sixty seconds. The test suite would then be slow, and on a loaded machine it would still fail now and then.

![The five parts of the store. This part handles expiry.](fig:arch-expiry)

The trouble is that the code reads the time by itself. Let the caller supply it, through a trait:

~~~rust
use std::cell::Cell;
use std::time::Instant;

trait Clock {
    fn now(&self) -> u64;
}

struct SystemClock(Instant);

impl Clock for SystemClock {
    fn now(&self) -> u64 {
        self.0.elapsed().as_secs()
    }
}

struct ManualClock(Cell<u64>);

impl Clock for &ManualClock {
    fn now(&self) -> u64 {
        self.0.get()
    }
}

fn main() {
    let manual = ManualClock(Cell::new(0));
    manual.0.set(90);
    println!("{}", (&manual).now()); // 90
    println!("{}", SystemClock(Instant::now()).now()); // 0
}
~~~

The program uses ~SystemClock~, and tests use ~ManualClock~, which only moves when told to. Handing a dependency in from outside is called **dependency injection**. A generic parameter does it, with no framework, and the call to ~now~ is resolved while compiling.

~Cell~ lets a test change the time while others hold a shared reference. The impl is for ~&ManualClock~, so the test keeps the clock and lends it.

~Instant~ never goes backwards. The wall clock of a computer can be changed, so it is a poor source for measuring how long something has lived.`,
task: ['The courier app shows how long a parcel has waited in a locker', 'Write `waited` so that it uses the clock it is given and returns 0 for a start time in the future'],
starter: String.raw`use std::cell::Cell;

trait Clock {
    fn now(&self) -> u64;
}

struct ManualClock(Cell<u64>);

impl Clock for &ManualClock {
    fn now(&self) -> u64 {
        self.0.get()
    }
}

fn waited(clock: impl Clock, since: u64) -> u64 {
    0
}

fn main() {
    let clock = ManualClock(Cell::new(50));
    println!("{}", waited(&clock, 20));
}
`,
tests: String.raw`#[test]
fn follows_the_clock() {
    let c = ManualClock(Cell::new(100));
    assert_eq!(waited(&c, 40), 60);
    c.0.set(3700);
    assert_eq!(waited(&c, 40), 3660);
}

#[test]
fn a_future_start_is_zero() {
    let c = ManualClock(Cell::new(10));
    assert_eq!(waited(&c, 11), 0);
}`,
solution: String.raw`use std::cell::Cell;

trait Clock {
    fn now(&self) -> u64;
}

struct ManualClock(Cell<u64>);

impl Clock for &ManualClock {
    fn now(&self) -> u64 {
        self.0.get()
    }
}

fn waited(clock: impl Clock, since: u64) -> u64 {
    clock.now().saturating_sub(since)
}

fn main() {
    let clock = ManualClock(Cell::new(50));
    println!("{}", waited(&clock, 20));
}
`,
hint: 'One subtraction method stops at zero.',
wrong: [['saturating_sub', 'wrapping_sub']],
snippets: [
{ compiles: true, stdout: '90\n0', code: String.raw`use std::cell::Cell;
use std::time::Instant;

trait Clock {
    fn now(&self) -> u64;
}

struct SystemClock(Instant);

impl Clock for SystemClock {
    fn now(&self) -> u64 {
        self.0.elapsed().as_secs()
    }
}

struct ManualClock(Cell<u64>);

impl Clock for &ManualClock {
    fn now(&self) -> u64 {
        self.0.get()
    }
}

fn main() {
    let manual = ManualClock(Cell::new(0));
    manual.0.set(90);
    println!("{}", (&manual).now());
    println!("{}", SystemClock(Instant::now()).now());
}` }] },

{ id: 'expiry', bin: 'ch20_05_deadlines', title: 'Storing a deadline', type: 'code', kind: 'step', difficulty: 8,
body: String.raw`Store the moment at which an entry dies, not how long it lives. The deadline is ~now + ttl~, or nothing for entries that stay.

~~~rust
struct Entry {
    value: String,
    expires: Option<u64>,
}

fn alive(e: &Entry, now: u64) -> bool {
    e.expires.map_or(true, |t| now < t)
}

fn main() {
    let e = Entry { value: "x".into(), expires: Some(10) };
    println!("{} {} {}", e.value, alive(&e, 9), alive(&e, 10)); // x true false
}
~~~

An entry set at time 0 with a life of 10 is visible at 9 and gone at 10. Decide such edges on purpose and test them.

The store owns its clock as a generic field, ~Store<C: Clock>~. ~set~ reads the time once to compute the deadline. ~get~ reads it again and hides an entry that has died. A new ~set~ on the same key replaces the value **and** the deadline, so a key can go from short-lived to permanent.

~get~ takes ~&self~ and changes nothing. The dead entry is still in the map, which the next step deals with.

~~~predict
A key is set with a life of 0 seconds. Can ~get~ ever return it?
---
It can never do so. The deadline equals the current time, and an entry is alive only while the time is below it.
~~~`,
task: ['`set(key, value, ttl)` replaces any old entry and its deadline', '`get(key)` returns `None` once `now` reaches the deadline', '`purge` and `len` are given to you in the next step'],
starter: String.raw`use std::cell::Cell;
use std::collections::HashMap;

trait Clock {
    fn now(&self) -> u64;
}

struct ManualClock(Cell<u64>);

impl Clock for &ManualClock {
    fn now(&self) -> u64 {
        self.0.get()
    }
}

struct Entry {
    value: String,
    expires: Option<u64>,
}

struct Store<C: Clock> {
    clock: C,
    map: HashMap<String, Entry>,
}

impl<C: Clock> Store<C> {
    fn new(clock: C) -> Self {
        Store { clock, map: HashMap::new() }
    }

    fn set(&mut self, key: &str, value: &str, ttl: Option<u64>) {
        self.map.insert(key.into(), Entry { value: value.into(), expires: ttl });
    }

    fn get(&self, key: &str) -> Option<&str> {
        self.map.get(key).map(|e| e.value.as_str())
    }
}

fn main() {
    let clock = ManualClock(Cell::new(100));
    let mut store = Store::new(&clock);
    store.set("token", "abc", Some(60));
    println!("{:?}", store.get("token"));
    clock.0.set(160);
    println!("{:?}", store.get("token"));
}
`,
expected: 'Some("abc")\nNone',
tests: String.raw`#[test]
fn expires_at_the_deadline() {
    let c = ManualClock(Cell::new(5));
    let mut s = Store::new(&c);
    s.set("a", "1", Some(10));
    c.0.set(14);
    assert_eq!(s.get("a"), Some("1"));
    c.0.set(15);
    assert_eq!(s.get("a"), None);
}

#[test]
fn a_new_set_replaces_the_deadline() {
    let c = ManualClock(Cell::new(0));
    let mut s = Store::new(&c);
    s.set("a", "1", Some(1));
    s.set("a", "2", None);
    c.0.set(1000);
    assert_eq!(s.get("a"), Some("2"));
}`,
solution: String.raw`use std::cell::Cell;
use std::collections::HashMap;

trait Clock {
    fn now(&self) -> u64;
}

struct ManualClock(Cell<u64>);

impl Clock for &ManualClock {
    fn now(&self) -> u64 {
        self.0.get()
    }
}

struct Entry {
    value: String,
    expires: Option<u64>,
}

struct Store<C: Clock> {
    clock: C,
    map: HashMap<String, Entry>,
}

impl<C: Clock> Store<C> {
    fn new(clock: C) -> Self {
        Store { clock, map: HashMap::new() }
    }

    fn set(&mut self, key: &str, value: &str, ttl: Option<u64>) {
        let expires = ttl.map(|t| self.clock.now() + t);
        self.map.insert(key.into(), Entry { value: value.into(), expires });
    }

    fn get(&self, key: &str) -> Option<&str> {
        let now = self.clock.now();
        self.map
            .get(key)
            .filter(|e| e.expires.map_or(true, |t| now < t))
            .map(|e| e.value.as_str())
    }
}

fn main() {
    let clock = ManualClock(Cell::new(100));
    let mut store = Store::new(&clock);
    store.set("token", "abc", Some(60));
    println!("{:?}", store.get("token"));
    clock.0.set(160);
    println!("{:?}", store.get("token"));
}
`,
hint: 'Turn the life into a deadline when you store it, and filter the found entry when you read it.',
wrong: [['now < t', 'now <= t']],
snippets: [
{ compiles: true, stdout: 'x true false', code: String.raw`struct Entry {
    value: String,
    expires: Option<u64>,
}

fn alive(e: &Entry, now: u64) -> bool {
    e.expires.map_or(true, |t| now < t)
}

fn main() {
    let e = Entry { value: "x".into(), expires: Some(10) };
    println!("{} {} {}", e.value, alive(&e, 9), alive(&e, 10));
}` }] },

{ id: 'purge', bin: 'ch20_06_purge', title: 'Removing dead entries', type: 'code', kind: 'step', difficulty: 8,
body: String.raw`Checking on ~get~ hides an expired entry, but it still uses memory. A ~purge~ method walks the map and keeps the living entries with ~retain~. A server calls it from time to time.

~retain~ borrows the map mutably, and its closure needs the current time. A method call on ~self~ inside that closure fails:

~~~rust
struct Store {
    items: Vec<u64>,
    now: u64,
}

impl Store {
    fn now(&self) -> u64 {
        self.now
    }

    fn purge(&mut self) {
        self.items.retain(|&t| self.now() < t);
    }
}

fn main() {}
~~~

~~~text
error[E0502]: cannot borrow ${'`'}self.items${'`'} as mutable because it is also borrowed as immutable
  --> src/main.rs:12:9
   |
12 |         self.items.retain(|&t| self.now() < t);
   |         ^^^^^^^^^^^------^----^----^^^^^^^^^^^
...
~~~

The closure borrows all of ~self~ to call the method, while ~retain~ holds one field mutably.

- ~let now = self.now();~ before ~retain~: choose this. The time is read once, so all entries are judged by the same moment.
- Access the field ~self.now~ inside the closure: it compiles for a plain field, because two fields are borrowed apart. It does not help with a method.

Anything that depends on time, chance or the network is easier to test when it arrives as a value. The same pattern serves rate limits, cache ages and retry delays.`,
task: ['The store keeps growing with dead tracking links', 'Fix `purge` so that it compiles and removes every entry whose deadline has been reached'],
starterError: 'E0502',
starter: String.raw`struct Store {
    deadlines: Vec<(String, u64)>,
    time: u64,
}

impl Store {
    fn now(&self) -> u64 {
        self.time
    }

    fn purge(&mut self) {
        self.deadlines.retain(|(_, t)| self.now() < *t);
    }
}

fn main() {
    let mut s = Store { deadlines: vec![("a".into(), 1)], time: 5 };
    s.purge();
    println!("{}", s.deadlines.len());
}
`,
tests: String.raw`#[test]
fn keeps_only_the_living() {
    let deadlines = vec![("a".into(), 4), ("b".into(), 5), ("c".into(), 6)];
    let mut s = Store { deadlines, time: 5 };
    s.purge();
    assert_eq!(s.deadlines, [("c".to_string(), 6)]);
}`,
solution: String.raw`struct Store {
    deadlines: Vec<(String, u64)>,
    time: u64,
}

impl Store {
    fn now(&self) -> u64 {
        self.time
    }

    fn purge(&mut self) {
        let now = self.now();
        self.deadlines.retain(|(_, t)| now < *t);
    }
}

fn main() {
    let mut s = Store { deadlines: vec![("a".into(), 1)], time: 5 };
    s.purge();
    println!("{}", s.deadlines.len());
}
`,
hint: 'Read the time into a local before the mutable borrow starts.',
wrong: [['now < *t', 'now <= *t']],
snippets: [
{ compiles: false, errorCode: 'E0502', code: String.raw`struct Store {
    items: Vec<u64>,
    now: u64,
}

impl Store {
    fn now(&self) -> u64 {
        self.now
    }

    fn purge(&mut self) {
        self.items.retain(|&t| self.now() < t);
    }
}

fn main() {}` }] },

{ id: 'shard-choice', bin: 'ch20_07_shard_choice', title: 'Choosing a shard', type: 'code', kind: 'step', difficulty: 7,
body: String.raw`Put the store behind one ~Mutex~ and many threads can use it. They also take turns: a write to ~CL-1~ makes a read of ~LOC-9~ wait, although the two have nothing in common.

![The five parts of the store. This part splits the map.](fig:arch-shards)

**Sharding** divides the map into several smaller maps, each with its own lock. The key decides which one. Two callers wait for each other only when their keys land in the same shard.

![The hash of the key picks one shard, and only that shard is locked.](fig:shards)

To pick a shard, hash the key and take the remainder:

~~~rust
use std::collections::hash_map::DefaultHasher;
use std::hash::{Hash, Hasher};

fn shard_of(key: &str, count: usize) -> usize {
    let mut h = DefaultHasher::new();
    key.hash(&mut h);
    (h.finish() % count as u64) as usize
}

fn main() {
    println!("{}", shard_of("user:1", 8) == shard_of("user:1", 8)); // true
    println!("{}", shard_of("user:1", 8) < 8); // true
}
~~~

The same key always gives the same number within a run. The exact values may change between Rust releases, so never write them to disk.

The number of shards is a trade. More shards mean fewer collisions and a little more memory. A small multiple of the number of threads is a sensible start, and a benchmark under your own load can improve on it.`,
task: ['Before the maps exist, Noor wants to see how a batch of keys would spread', 'Write `spread` so that it returns `count` lists, each key in the list that `shard_of` picks'],
starter: String.raw`use std::collections::hash_map::DefaultHasher;
use std::hash::{Hash, Hasher};

fn shard_of(key: &str, count: usize) -> usize {
    let mut h = DefaultHasher::new();
    key.hash(&mut h);
    (h.finish() % count as u64) as usize
}

fn spread<'a>(keys: &[&'a str], count: usize) -> Vec<Vec<&'a str>> {
    Vec::new()
}

fn main() {
    println!("{:?}", spread(&["CL-1", "CL-2"], 2));
}
`,
tests: String.raw`#[test]
fn every_key_is_in_its_shard() {
    let keys: Vec<String> = (0..40).map(|i| format!("CL-{i}")).collect();
    let refs: Vec<&str> = keys.iter().map(String::as_str).collect();
    let shards = spread(&refs, 4);
    assert_eq!(shards.len(), 4);
    assert_eq!(shards.iter().map(Vec::len).sum::<usize>(), 40);
    for (i, list) in shards.iter().enumerate() {
        assert!(list.iter().all(|k| shard_of(k, 4) == i));
    }
}

#[test]
fn empty_shards_are_still_listed() {
    assert_eq!(spread(&[], 3).len(), 3);
}`,
solution: String.raw`use std::collections::hash_map::DefaultHasher;
use std::hash::{Hash, Hasher};

fn shard_of(key: &str, count: usize) -> usize {
    let mut h = DefaultHasher::new();
    key.hash(&mut h);
    (h.finish() % count as u64) as usize
}

fn spread<'a>(keys: &[&'a str], count: usize) -> Vec<Vec<&'a str>> {
    let mut shards = vec![Vec::new(); count];
    for &key in keys {
        shards[shard_of(key, count)].push(key);
    }
    shards
}

fn main() {
    println!("{:?}", spread(&["CL-1", "CL-2"], 2));
}
`,
hint: 'Make all the empty lists first, then push each key into one.',
wrong: [['shards[shard_of(key, count)]', 'shards[0]']],
snippets: [
{ compiles: true, stdout: 'true\ntrue', code: String.raw`use std::collections::hash_map::DefaultHasher;
use std::hash::{Hash, Hasher};

fn shard_of(key: &str, count: usize) -> usize {
    let mut h = DefaultHasher::new();
    key.hash(&mut h);
    (h.finish() % count as u64) as usize
}

fn main() {
    println!("{}", shard_of("user:1", 8) == shard_of("user:1", 8));
    println!("{}", shard_of("user:1", 8) < 8);
}` }] },

{ id: 'shards', bin: 'ch20_08_sharded_map', title: 'A lock for each shard', type: 'code', kind: 'step', difficulty: 8,
body: String.raw`Every method of the sharded store takes ~&self~, so threads can share it by reference or through an ~Arc~. The locks give the interior mutability.

~get~ returns ~Option<String>~, a copy. Returning a reference looks cheaper and is refused:

~~~rust
use std::collections::HashMap;
use std::sync::Mutex;

struct Shard(Mutex<HashMap<String, String>>);

impl Shard {
    fn get(&self, key: &str) -> Option<&String> {
        self.0.lock().unwrap().get(key)
    }
}

fn main() {}
~~~

~~~text
error[E0515]: cannot return value referencing temporary value
 --> src/main.rs:8:9
  |
8 |         self.0.lock().unwrap().get(key)
  |         ----------------------^^^^^^^^^
...
~~~

A reference would have to keep the shard locked for as long as the caller held it.

- Return ~.cloned()~: choose this for short values. The lock is free again at once.
- Store ~Arc<str>~ values and clone the ~Arc~: choose this for large values, since only a count changes.

~len~ has to visit every shard, one lock at a time. Its answer can be stale by the time it returns, which is normal for a shared structure. Never hold two shard locks together unless you take them in index order, because a fixed order prevents a deadlock.`,
task: ['`set`, `get` and `del` work on the shard of the key, and `del` says whether the key existed', '`len()` counts the entries of all shards'],
extra: ['Replace `Mutex` with `RwLock` and use `read` in `get`'],
starter: String.raw`use std::collections::hash_map::DefaultHasher;
use std::collections::HashMap;
use std::hash::{Hash, Hasher};
use std::sync::Mutex;

struct Sharded {
    shards: Vec<Mutex<HashMap<String, String>>>,
}

impl Sharded {
    fn new(count: usize) -> Self {
        Sharded { shards: (0..count).map(|_| Mutex::new(HashMap::new())).collect() }
    }

    fn shard(&self, key: &str) -> &Mutex<HashMap<String, String>> {
        let mut h = DefaultHasher::new();
        key.hash(&mut h);
        &self.shards[(h.finish() % self.shards.len() as u64) as usize]
    }

    fn set(&self, key: &str, value: &str) {}

    fn get(&self, key: &str) -> Option<String> {
        None
    }

    fn del(&self, key: &str) -> bool {
        false
    }

    fn len(&self) -> usize {
        0
    }
}

fn main() {
    let s = Sharded::new(4);
    s.set("a", "x");
    println!("{:?} {}", s.get("a"), s.len());
    println!("{}", s.del("a"));
}
`,
expected: 'Some("x") 1\ntrue',
tests: String.raw`#[test]
fn set_get_del() {
    let s = Sharded::new(4);
    s.set("k", "1");
    s.set("k", "2");
    assert_eq!(s.get("k").as_deref(), Some("2"));
    assert!(s.del("k"));
    assert!(!s.del("k"));
    assert_eq!(s.get("k"), None);
}

#[test]
fn len_covers_all_shards() {
    let s = Sharded::new(4);
    std::thread::scope(|t| {
        for n in 0..4 {
            let s = &s;
            t.spawn(move || {
                for i in 0..25 {
                    s.set(&format!("key{n}-{i}"), "v");
                }
            });
        }
    });
    assert_eq!(s.len(), 100);
}`,
solution: String.raw`use std::collections::hash_map::DefaultHasher;
use std::collections::HashMap;
use std::hash::{Hash, Hasher};
use std::sync::Mutex;

struct Sharded {
    shards: Vec<Mutex<HashMap<String, String>>>,
}

impl Sharded {
    fn new(count: usize) -> Self {
        Sharded { shards: (0..count).map(|_| Mutex::new(HashMap::new())).collect() }
    }

    fn shard(&self, key: &str) -> &Mutex<HashMap<String, String>> {
        let mut h = DefaultHasher::new();
        key.hash(&mut h);
        &self.shards[(h.finish() % self.shards.len() as u64) as usize]
    }

    fn set(&self, key: &str, value: &str) {
        self.shard(key).lock().unwrap().insert(key.into(), value.into());
    }

    fn get(&self, key: &str) -> Option<String> {
        self.shard(key).lock().unwrap().get(key).cloned()
    }

    fn del(&self, key: &str) -> bool {
        self.shard(key).lock().unwrap().remove(key).is_some()
    }

    fn len(&self) -> usize {
        self.shards.iter().map(|s| s.lock().unwrap().len()).sum()
    }
}

fn main() {
    let s = Sharded::new(4);
    s.set("a", "x");
    println!("{:?} {}", s.get("a"), s.len());
    println!("{}", s.del("a"));
}
`,
hint: 'Each of the first three methods is a lock on one shard followed by a map method.',
wrong: [['self.shards.iter().map(|s| s.lock().unwrap().len()).sum()', 'self.shards[0].lock().unwrap().len()']],
snippets: [
{ compiles: false, errorCode: 'E0515', code: String.raw`use std::collections::HashMap;
use std::sync::Mutex;

struct Shard(Mutex<HashMap<String, String>>);

impl Shard {
    fn get(&self, key: &str) -> Option<&String> {
        self.0.lock().unwrap().get(key)
    }
}

fn main() {}` }] },

{ id: 'shard-update', bin: 'ch20_09_one_lock_update', title: 'Read, change, write', type: 'code', kind: 'step', difficulty: 8,
body: String.raw`Some updates depend on the old value. Counting the scans of a parcel adds one to a number stored as text. The read and the write must happen under **one** lock:

~~~rust
use std::collections::HashMap;
use std::sync::Mutex;

fn main() {
    let shard = Mutex::new(HashMap::from([("hits", 41)]));
    let mut map = shard.lock().unwrap();
    let n = map.entry("hits").or_insert(0);
    *n += 1;
    println!("{n}"); // 42
}
~~~

The guard ~map~ stays alive across the read and the write. Calling ~get~ and then ~set~ would take the lock twice, and another thread could slip in between. Two threads would both read 41 and both write 42. Every test with one thread would still pass.

This is the same rule you met with atomics: each step is safe on its own, and the pair is not. A store should offer such updates as methods, so that no caller has to build them from ~get~ and ~set~.

Sharding does not help when all callers want the same key, since that key lives in one shard. A very popular key needs another remedy, such as a copy held by each reader.

> Remember: one lock per shard, and one lock for one whole update.`,
task: ['Every scan of a parcel bumps a counter, often from several couriers at once', 'Write `incr(key)`: add one, treating a missing key as 0, and return the new number'],
starter: String.raw`use std::collections::HashMap;
use std::sync::Mutex;

struct Shard(Mutex<HashMap<String, String>>);

impl Shard {
    fn get(&self, key: &str) -> Option<String> {
        self.0.lock().unwrap().get(key).cloned()
    }

    fn set(&self, key: &str, value: &str) {
        self.0.lock().unwrap().insert(key.into(), value.into());
    }

    fn incr(&self, key: &str) -> u64 {
        let old = self.get(key).and_then(|v| v.parse::<u64>().ok()).unwrap_or(0);
        std::thread::yield_now();
        self.set(key, &(old + 1).to_string());
        old + 1
    }
}

fn main() {
    let s = Shard(Mutex::new(HashMap::new()));
    println!("{}", s.incr("CL-1"));
}
`,
tests: String.raw`#[test]
fn starts_at_one() {
    let s = Shard(Mutex::new(HashMap::new()));
    assert_eq!(s.incr("a"), 1);
    assert_eq!(s.incr("a"), 2);
    assert_eq!(s.get("a").as_deref(), Some("2"));
}

#[test]
fn no_scan_is_lost() {
    let s = Shard(Mutex::new(HashMap::new()));
    let start = std::sync::Barrier::new(8);
    std::thread::scope(|t| {
        for _ in 0..8 {
            t.spawn(|| {
                start.wait();
                for _ in 0..500 {
                    s.incr("hits");
                }
            });
        }
    });
    assert_eq!(s.get("hits").as_deref(), Some("4000"));
}`,
solution: String.raw`use std::collections::HashMap;
use std::sync::Mutex;

struct Shard(Mutex<HashMap<String, String>>);

impl Shard {
    fn get(&self, key: &str) -> Option<String> {
        self.0.lock().unwrap().get(key).cloned()
    }

    fn set(&self, key: &str, value: &str) {
        self.0.lock().unwrap().insert(key.into(), value.into());
    }

    fn incr(&self, key: &str) -> u64 {
        let mut map = self.0.lock().unwrap();
        let next = map.get(key).and_then(|v| v.parse::<u64>().ok()).unwrap_or(0) + 1;
        map.insert(key.into(), next.to_string());
        next
    }
}

fn main() {
    let s = Shard(Mutex::new(HashMap::new()));
    s.set("CL-1", "0");
    println!("{} {:?}", s.incr("CL-1"), s.get("CL-1"));
}
`,
hint: 'Keep the guard in a variable and do the whole update through it.',
snippets: [
{ compiles: true, stdout: '42', code: String.raw`use std::collections::HashMap;
use std::sync::Mutex;

fn main() {
    let shard = Mutex::new(HashMap::from([("hits", 41)]));
    let mut map = shard.lock().unwrap();
    let n = map.entry("hits").or_insert(0);
    *n += 1;
    println!("{n}");
}` }] },

{ id: 'log-write', bin: 'ch20_10_log_write', title: 'Writing down each change', type: 'code', kind: 'step', difficulty: 7,
tip: "`Drop` cannot report an error. If the last flush matters, offer a `close` method that returns a `Result`, and let `Drop` do its best when nobody called it. Source: Rust API Guidelines, C-DTOR-FAIL.",
body: String.raw`The store lives in memory, so a restart loses it. Writing the whole map to a file after each change would be far too slow. You write only the change.

![The five parts of the store. This part keeps the log.](fig:arch-log)

An **append-only log** gets one line for each change, always at the end. Databases use this idea under the name write-ahead log.

~~~text
S CL-1 NORTH
S CL-2 EAST
D CL-2
~~~

Write the log line first and change the map after, while holding the lock for that shard. Then the log never lacks a change that a caller has already seen.

The function should not care whether the target is a file, a socket or memory. The trait ~std::io::Write~ covers them all, and a ~Vec<u8>~ implements it, which makes tests easy.

~~~rust
use std::io::{self, Write};

fn greet(out: &mut impl Write) -> io::Result<()> {
    writeln!(out, "S name Ada")?;
    out.flush()
}

fn main() {
    let mut buffer = Vec::new();
    greet(&mut buffer).unwrap();
    println!("{}", buffer.len()); // 11
}
~~~

~writeln!~ can fail, so the function returns ~io::Result~ and uses ~?~. ~flush~ hands buffered bytes to the operating system. For a file, surviving a power cut also needs ~sync_data~, which is slow, so databases choose how often to call it.

A key or value must not contain a newline, or one change would be read as two.`,
task: ['`log_set` writes `S key value` and `log_del` writes `D key`, one line each', '`log_set` refuses a key or value that holds a newline, with an error and nothing written'],
starter: String.raw`use std::io::{self, Write};

fn log_set(out: &mut impl Write, key: &str, value: &str) -> io::Result<()> {
    Ok(())
}

fn log_del(out: &mut impl Write, key: &str) -> io::Result<()> {
    Ok(())
}

fn main() -> io::Result<()> {
    let mut log = Vec::new();
    log_set(&mut log, "CL-1", "NORTH")?;
    log_del(&mut log, "CL-1")?;
    print!("{}", String::from_utf8_lossy(&log));
    Ok(())
}
`,
tests: String.raw`#[test]
fn writes_one_line_per_change() {
    let mut log = Vec::new();
    log_set(&mut log, "a", "x y").unwrap();
    log_del(&mut log, "a").unwrap();
    assert_eq!(log, b"S a x y\nD a\n");
}

#[test]
fn refuses_a_newline() {
    let mut log = Vec::new();
    assert!(log_set(&mut log, "a", "1\nD b").is_err());
    assert!(log_set(&mut log, "a\n", "1").is_err());
    assert!(log.is_empty());
}`,
solution: String.raw`use std::io::{self, Write};

fn log_set(out: &mut impl Write, key: &str, value: &str) -> io::Result<()> {
    if key.contains('\n') || value.contains('\n') {
        return Err(io::Error::new(io::ErrorKind::InvalidInput, "newline in entry"));
    }
    writeln!(out, "S {key} {value}")
}

fn log_del(out: &mut impl Write, key: &str) -> io::Result<()> {
    writeln!(out, "D {key}")
}

fn main() -> io::Result<()> {
    let mut log = Vec::new();
    log_set(&mut log, "CL-1", "NORTH")?;
    log_del(&mut log, "CL-1")?;
    print!("{}", String::from_utf8_lossy(&log));
    Ok(())
}
`,
hint: 'Check both strings before writing. `io::Error::new` takes `io::ErrorKind::InvalidInput` and a message.',
wrong: [["key.contains('\\n') || ", '']],
snippets: [
{ compiles: true, stdout: '11', code: String.raw`use std::io::{self, Write};

fn greet(out: &mut impl Write) -> io::Result<()> {
    writeln!(out, "S name Ada")?;
    out.flush()
}

fn main() {
    let mut buffer = Vec::new();
    greet(&mut buffer).unwrap();
    println!("{}", buffer.len());
}` }] },

{ id: 'append-log', bin: 'ch20_11_replay', title: 'Replaying the log', type: 'code', kind: 'step', difficulty: 8,
body: String.raw`To rebuild the store, read the lines from the start and apply them in order. After a set, a delete and another set of one key, only the last value is left. ~std::io::BufReader~ wraps any reader. Its ~read_line~ appends one line **including** its newline to a ~String~, and returns 0 at the end.

~~~rust
use std::io::{BufRead, BufReader};

fn main() {
    let data: &[u8] = b"one\ntw";
    let mut reader = BufReader::new(data);
    let mut line = String::new();
    while reader.read_line(&mut line).unwrap() > 0 {
        println!("{:?}", line); // "one\n" then "tw"
        line.clear();
    }
}
~~~

The second line has no newline, which tells you it is incomplete. If the program dies while writing, the log can end with half a line, and replaying it would store a wrong value. Treat a line without its newline as never written.

~read_line~ belongs to the trait ~BufRead~. Without the import you get this:

~~~rust
fn main() {
    let data: &[u8] = b"one\n";
    let mut line = String::new();
    let mut reader = data;
    reader.read_line(&mut line).unwrap();
}
~~~

~~~text
error[E0599]: no method named ${'`'}read_line${'`'} found for reference ${'`'}&[u8]${'`'} in the current scope
...
~~~

- ~use std::io::BufRead;~: choose this, as the note below the message suggests.
- ~reader.lines()~: it also needs the trait and it strips the newline, so you cannot tell a torn line from a whole one.`,
task: ['`replay(reader)` returns the map that the log describes, with lines `S key value` and `D key`', 'A last line without a newline is ignored, and so is a line that fits no form'],
starter: String.raw`use std::collections::HashMap;
use std::io::{self, BufRead, BufReader, Read, Write};

fn log_set(out: &mut impl Write, key: &str, value: &str) -> io::Result<()> {
    Ok(())
}

fn log_del(out: &mut impl Write, key: &str) -> io::Result<()> {
    Ok(())
}

fn replay(input: impl Read) -> io::Result<HashMap<String, String>> {
    let map = HashMap::new();
    Ok(map)
}

fn main() -> io::Result<()> {
    let mut log = Vec::new();
    log_set(&mut log, "name", "Ada Lovelace")?;
    log_set(&mut log, "city", "London")?;
    log_del(&mut log, "city")?;
    println!("{:?}", replay(log.as_slice())?);
    Ok(())
}
`,
expected: '{"name": "Ada Lovelace"}',
tests: String.raw`#[test]
fn writes_one_line_per_change() {
    let mut log = Vec::new();
    log_set(&mut log, "a", "x y").unwrap();
    log_del(&mut log, "a").unwrap();
    assert_eq!(log, b"S a x y\nD a\n");
}

#[test]
fn replay_applies_in_order() {
    let map = replay(&b"S a 1\nS b 2\nS a 3\nD b\n"[..]).unwrap();
    assert_eq!(map.len(), 1);
    assert_eq!(map["a"], "3");
}

#[test]
fn torn_and_broken_lines_are_ignored() {
    let map = replay(&b"S a 1\njunk\nS b 22"[..]).unwrap();
    assert_eq!(map.len(), 1);
    assert_eq!(map.get("b"), None);
    assert!(replay(&b""[..]).unwrap().is_empty());
}`,
solution: String.raw`use std::collections::HashMap;
use std::io::{self, BufRead, BufReader, Read, Write};

fn log_set(out: &mut impl Write, key: &str, value: &str) -> io::Result<()> {
    writeln!(out, "S {key} {value}")
}

fn log_del(out: &mut impl Write, key: &str) -> io::Result<()> {
    writeln!(out, "D {key}")
}

fn replay(input: impl Read) -> io::Result<HashMap<String, String>> {
    let mut map = HashMap::new();
    let mut reader = BufReader::new(input);
    let mut line = String::new();
    loop {
        line.clear();
        reader.read_line(&mut line)?;
        let Some(entry) = line.strip_suffix('\n') else {
            break;
        };
        match entry.split_once(' ') {
            Some(("S", rest)) => {
                if let Some((key, value)) = rest.split_once(' ') {
                    map.insert(key.to_string(), value.to_string());
                }
            }
            Some(("D", key)) => {
                map.remove(key);
            }
            _ => {}
        }
    }
    Ok(map)
}

fn main() -> io::Result<()> {
    let mut log = Vec::new();
    log_set(&mut log, "name", "Ada Lovelace")?;
    log_set(&mut log, "city", "London")?;
    log_del(&mut log, "city")?;
    println!("{:?}", replay(log.as_slice())?);
    Ok(())
}
`,
hint: 'Strip the newline from each line. A line that has none tells you where to stop.',
wrong: [['let Some(entry) = line.strip_suffix(\'\\n\') else {\n            break;\n        };', 'if line.is_empty() {\n            break;\n        }\n        let entry = line.trim_end();']],
snippets: [
{ compiles: true, stdout: '"one\\n"\n"tw"', code: String.raw`use std::io::{BufRead, BufReader};

fn main() {
    let data: &[u8] = b"one\ntw";
    let mut reader = BufReader::new(data);
    let mut line = String::new();
    while reader.read_line(&mut line).unwrap() > 0 {
        println!("{:?}", line);
        line.clear();
    }
}` },
{ compiles: false, errorCode: 'E0599', code: String.raw`fn main() {
    let data: &[u8] = b"one\n";
    let mut line = String::new();
    let mut reader = data;
    reader.read_line(&mut line).unwrap();
}` }] },

{ id: 'compaction', bin: 'ch20_12_compaction', title: 'Keeping the log short', type: 'code', kind: 'step', difficulty: 8,
body: String.raw`A log grows for ever. A counter bumped a million times leaves a million lines, and only the last one matters. Every restart reads all of them.

So databases now and then write the current map as a new, short log and switch to it. This is called **compaction**. The new log holds one ~S~ line for each live key. Deleted keys simply do not appear, so no ~D~ lines are needed.

The order of the lines makes no difference to the result of a replay, because each key appears once. A fixed order still helps. A ~HashMap~ walks its keys in an order that changes from run to run, so two compactions of the same data would give different files. Sort the keys, and you can compare two logs byte by byte.

~~~rust
use std::collections::HashMap;

fn main() {
    let map = HashMap::from([("b", 2), ("a", 1)]);
    let mut keys: Vec<_> = map.keys().collect();
    keys.sort();
    println!("{keys:?}"); // ["a", "b"]
}
~~~

Switching needs care in a program that writes to disk. Write the new log to a second file, call ~sync_all~ on it, and then rename it over the old one. A crash before the rename leaves the old log whole. A crash after it leaves the new one. Writing over the old file in place would risk losing both.`,
task: ['The depot server takes too long to restart', 'Write `compact(map, out)`: one `S key value` line for each entry, keys in sorted order'],
starter: String.raw`use std::collections::HashMap;
use std::io::{self, Write};

fn compact(map: &HashMap<String, String>, out: &mut impl Write) -> io::Result<()> {
    Ok(())
}

fn main() -> io::Result<()> {
    let map = HashMap::from([("CL-1".to_string(), "NORTH".to_string())]);
    let mut log = Vec::new();
    compact(&map, &mut log)?;
    print!("{}", String::from_utf8_lossy(&log));
    Ok(())
}
`,
tests: String.raw`#[test]
fn writes_sorted_set_lines() {
    let map: HashMap<String, String> = (0..20)
        .map(|i| (format!("k{i:02}"), format!("v {i}")))
        .collect();
    let mut log = Vec::new();
    compact(&map, &mut log).unwrap();
    let want: String = (0..20).map(|i| format!("S k{i:02} v {i}\n")).collect();
    assert_eq!(String::from_utf8(log).unwrap(), want);
}

#[test]
fn an_empty_map_writes_nothing() {
    let mut log = Vec::new();
    compact(&HashMap::new(), &mut log).unwrap();
    assert!(log.is_empty());
}`,
solution: String.raw`use std::collections::HashMap;
use std::io::{self, Write};

fn compact(map: &HashMap<String, String>, out: &mut impl Write) -> io::Result<()> {
    let mut entries: Vec<_> = map.iter().collect();
    entries.sort();
    for (key, value) in entries {
        writeln!(out, "S {key} {value}")?;
    }
    out.flush()
}

fn main() -> io::Result<()> {
    let map = HashMap::from([("CL-1".to_string(), "NORTH".to_string())]);
    let mut log = Vec::new();
    compact(&map, &mut log)?;
    print!("{}", String::from_utf8_lossy(&log));
    Ok(())
}
`,
hint: 'Collect the pairs into a vector so that you can sort them.',
wrong: [['entries.sort();', 'entries.reverse();']],
snippets: [
{ compiles: true, stdout: '["a", "b"]', code: String.raw`use std::collections::HashMap;

fn main() {
    let map = HashMap::from([("b", 2), ("a", 1)]);
    let mut keys: Vec<_> = map.keys().collect();
    keys.sort();
    println!("{keys:?}");
}` }] },

{ id: 'reply-channel', bin: 'ch20_13_reply_channel', title: 'A reply for each request', type: 'code', kind: 'step', difficulty: 8,
tip: "Watch for circles. If two workers send to each other through channels with a limit, both can wait for room for ever. Let requests flow one way and replies travel on their own channel. Source: Alice Ryhl, Actors with Tokio.",
body: String.raw`The last part lets many callers use the store at once. Each caller sends a request and waits for its answer, and worker threads do the work.

![The five parts of the store. This part serves the callers.](fig:arch-server)

One channel carries requests to the workers. The answer needs a way back to the one caller who asked, so each request brings its own sender:

~~~rust
use std::sync::mpsc::{channel, Sender};
use std::thread;

struct Ask {
    number: u32,
    reply: Sender<u32>,
}

fn main() {
    let (tx, rx) = channel::<Ask>();
    let worker = thread::spawn(move || {
        for ask in rx {
            let _ = ask.reply.send(ask.number * 2);
        }
    });
    let (reply, answer) = channel();
    tx.send(Ask { number: 21, reply }).unwrap();
    println!("{}", answer.recv().unwrap()); // 42
    drop(tx);
    worker.join().unwrap();
}
~~~

Dropping the request sender ends the loop in the worker, and then ~join~ returns. The worker ignores a failed ~send~ on the reply. It fails only when the caller has gone away, and that must not stop the server.

This is the request and response pattern on top of one-way channels. You find it in async code as well, where Tokio offers a ~oneshot~ channel made for a single reply.`,
task: ['The label service answers one question per request: how long is this code?', 'Write `serve`, the worker loop, and `ask`, which sends a request and waits', '`ask` returns `None` when the worker is gone'],
starter: String.raw`use std::sync::mpsc::{channel, Receiver, Sender};

struct Ask {
    code: String,
    reply: Sender<usize>,
}

fn serve(requests: Receiver<Ask>) {}

fn ask(tx: &Sender<Ask>, code: &str) -> Option<usize> {
    None
}

fn main() {
    let (tx, rx) = channel();
    let worker = std::thread::spawn(move || serve(rx));
    println!("{:?}", ask(&tx, "CL-4821"));
    drop(tx);
    worker.join().unwrap();
}
`,
tests: String.raw`#[test]
fn answers_each_caller() {
    let (tx, rx) = channel();
    let worker = std::thread::spawn(move || serve(rx));
    assert_eq!(ask(&tx, "CL-1"), Some(4));
    assert_eq!(ask(&tx, ""), Some(0));
    drop(tx);
    worker.join().unwrap();
}

#[test]
fn a_caller_that_left_does_not_stop_the_worker() {
    let (tx, rx) = channel();
    let (reply, answer) = channel();
    drop(answer);
    tx.send(Ask { code: "x".into(), reply }).unwrap();
    let (reply, answer) = channel();
    tx.send(Ask { code: "ab".into(), reply }).unwrap();
    drop(tx);
    serve(rx);
    assert_eq!(answer.try_recv(), Ok(2));
}

#[test]
fn no_worker_means_none() {
    let (tx, rx) = channel();
    drop(rx);
    assert_eq!(ask(&tx, "a"), None);
}`,
solution: String.raw`use std::sync::mpsc::{channel, Receiver, Sender};

struct Ask {
    code: String,
    reply: Sender<usize>,
}

fn serve(requests: Receiver<Ask>) {
    for request in requests {
        let _ = request.reply.send(request.code.len());
    }
}

fn ask(tx: &Sender<Ask>, code: &str) -> Option<usize> {
    let (reply, answer) = channel();
    tx.send(Ask { code: code.to_string(), reply }).ok()?;
    answer.recv().ok()
}

fn main() {
    let (tx, rx) = channel();
    let worker = std::thread::spawn(move || serve(rx));
    println!("{:?}", ask(&tx, "CL-4821"));
    drop(tx);
    worker.join().unwrap();
}
`,
hint: 'Each call to `ask` makes a channel of its own, and `ok()` turns a closed channel into `None`.',
wrong: [['let _ = request.reply.send(request.code.len());', 'request.reply.send(request.code.len()).unwrap();']],
snippets: [
{ compiles: true, stdout: '42', code: String.raw`use std::sync::mpsc::{channel, Sender};
use std::thread;

struct Ask {
    number: u32,
    reply: Sender<u32>,
}

fn main() {
    let (tx, rx) = channel::<Ask>();
    let worker = thread::spawn(move || {
        for ask in rx {
            let _ = ask.reply.send(ask.number * 2);
        }
    });
    let (reply, answer) = channel();
    tx.send(Ask { number: 21, reply }).unwrap();
    println!("{}", answer.recv().unwrap());
    drop(tx);
    worker.join().unwrap();
}` }] },

{ id: 'line-protocol', bin: 'ch20_17_line_protocol', title: 'A protocol of lines', type: 'code', kind: 'step', difficulty: 8,
body: String.raw`Callers on other machines reach the store over a network connection, which is a stream of bytes in each direction. Your protocol puts one request on each line and sends one line back.

Write the server loop against the traits ~BufRead~ and ~Write~. A test can then pass a byte slice and a ~Vec~, and the program passes a TCP connection. This short echo server shows the wiring:

~~~rust
use std::io::{self, BufRead, BufReader, Write};
use std::net::TcpListener;

fn serve<R: BufRead, W: Write>(input: R, out: &mut W) -> io::Result<()> {
    for line in input.lines() {
        writeln!(out, "you sent {}", line?)?;
    }
    Ok(())
}

fn main() -> io::Result<()> {
    let listener = TcpListener::bind("127.0.0.1:7878")?;
    for stream in listener.incoming() {
        let stream = stream?;
        if let Err(e) = serve(BufReader::new(&stream), &mut &stream) {
            eprintln!("client: {e}");
        }
    }
    Ok(())
}
~~~

A shared reference to a ~TcpStream~ can both read and write. This sample serves one client at a time. A server would give each connection a thread, and set a time limit with ~set_read_timeout~ so that a silent client cannot hold one for ever.

The echo loop has a flaw. Input from the network is not trusted, and ~lines~ collects bytes until it meets a newline. A client that never sends one makes your memory grow without end. ~take(n)~ returns a reader that stops after ~n~ bytes. Put it in front of each line, with ~by_ref~ so that you keep the reader for the next one. ~read_until~ then reads up to the newline or the limit.

The client waits for a reply before it sends more, so call ~flush~ after each one. A buffered writer would otherwise keep the reply.`,
task: ['`answer` turns one request into its reply and is given', 'Write `serve`: read each line, write its reply and a newline, then flush', 'A line may hold `MAX_LINE` bytes before the newline. For a longer one, reply `ERR too long` and return', 'A line that is not UTF-8 gets `ERR not text`, and an unfinished last line is ignored'],
starter: String.raw`use std::collections::HashMap;
use std::io::{self, BufRead, Read, Write};

/// The most bytes a line may hold, not counting its newline.
const MAX_LINE: u64 = 32;

fn answer(line: &str, store: &mut HashMap<String, String>) -> String {
    let mut words = line.splitn(3, ' ');
    match (words.next(), words.next(), words.next()) {
        (Some("SET"), Some(key), Some(value)) => {
            store.insert(key.to_string(), value.to_string());
            "OK".to_string()
        }
        (Some("GET"), Some(key), None) => {
            store.get(key).cloned().unwrap_or("NONE".to_string())
        }
        _ => "ERR unknown".to_string(),
    }
}

fn serve<R: BufRead, W: Write>(
    mut input: R,
    out: &mut W,
    store: &mut HashMap<String, String>,
) -> io::Result<()> {
    Ok(())
}

fn main() -> io::Result<()> {
    let input: &[u8] = b"SET CL-1 NORTH\nGET CL-1\n";
    let mut store = HashMap::new();
    serve(input, &mut io::stdout(), &mut store)
}
`,
expected: 'OK\nNORTH',
tests: String.raw`#[derive(Default)]
struct Wire {
    waiting: Vec<u8>,
    sent: Vec<u8>,
    flushes: usize,
}

impl Write for Wire {
    fn write(&mut self, bytes: &[u8]) -> io::Result<usize> {
        self.waiting.extend_from_slice(bytes);
        Ok(bytes.len())
    }

    fn flush(&mut self) -> io::Result<()> {
        self.flushes += 1;
        self.sent.append(&mut self.waiting);
        Ok(())
    }
}

fn run(input: &[u8]) -> (String, usize) {
    let mut wire = Wire::default();
    serve(input, &mut wire, &mut HashMap::new()).unwrap();
    (String::from_utf8(wire.sent).unwrap(), wire.flushes)
}

#[test]
fn one_reply_for_each_line() {
    let (sent, flushes) = run(b"SET a x y\nGET a\nGET b\nPING\n");
    assert_eq!(sent, "OK\nx y\nNONE\nERR unknown\n");
    assert_eq!(flushes, 4);
}

#[test]
fn a_line_at_the_limit_is_served() {
    let line = format!("SET k {}\nGET k\n", "v".repeat(26));
    assert_eq!(run(line.as_bytes()).0, format!("OK\n{}\n", "v".repeat(26)));
}

#[test]
fn a_long_line_ends_the_session() {
    let input = format!("GET a\nSET k {}\nGET a\n", "v".repeat(27));
    assert_eq!(run(input.as_bytes()).0, "NONE\nERR too long\n");
}

#[test]
fn an_unfinished_line_is_ignored() {
    assert_eq!(run(b"GET a\nGET b").0, "NONE\n");
    assert_eq!(run(b"").0, "");
}

#[test]
fn bytes_that_are_not_text_get_an_error() {
    assert_eq!(run(b"\xff\nGET a\n").0, "ERR not text\nNONE\n");
}`,
solution: String.raw`use std::collections::HashMap;
use std::io::{self, BufRead, Read, Write};

/// The most bytes a line may hold, not counting its newline.
const MAX_LINE: u64 = 32;

fn answer(line: &str, store: &mut HashMap<String, String>) -> String {
    let mut words = line.splitn(3, ' ');
    match (words.next(), words.next(), words.next()) {
        (Some("SET"), Some(key), Some(value)) => {
            store.insert(key.to_string(), value.to_string());
            "OK".to_string()
        }
        (Some("GET"), Some(key), None) => {
            store.get(key).cloned().unwrap_or("NONE".to_string())
        }
        _ => "ERR unknown".to_string(),
    }
}

fn serve<R: BufRead, W: Write>(
    mut input: R,
    out: &mut W,
    store: &mut HashMap<String, String>,
) -> io::Result<()> {
    let mut line = Vec::new();
    loop {
        line.clear();
        input.by_ref().take(MAX_LINE + 1).read_until(b'\n', &mut line)?;
        if line.pop() != Some(b'\n') {
            // The input ended, or the line passed the limit. The call to pop took one byte.
            if line.len() as u64 >= MAX_LINE {
                writeln!(out, "ERR too long")?;
                out.flush()?;
            }
            return Ok(());
        }
        let reply = match std::str::from_utf8(&line) {
            Ok(text) => answer(text, store),
            Err(_) => "ERR not text".to_string(),
        };
        writeln!(out, "{reply}")?;
        out.flush()?;
    }
}

fn main() -> io::Result<()> {
    let input: &[u8] = b"SET CL-1 NORTH\nGET CL-1\n";
    let mut store = HashMap::new();
    serve(input, &mut io::stdout(), &mut store)
}
`,
hint: 'Allow one byte more than the limit for the newline. A missing newline then means either a line that is too long or the end of the input, and the length tells which.',
wrong: [['take(MAX_LINE + 1)', 'take(MAX_LINE)'], ['        writeln!(out, "{reply}")?;\n        out.flush()?;', '        writeln!(out, "{reply}")?;'], ['writeln!(out, "ERR too long")?;', ''], ['take(MAX_LINE + 1)', 'take(u64::MAX)']],
snippets: [
{ compiles: true, code: String.raw`use std::io::{self, BufRead, BufReader, Write};
use std::net::TcpListener;

fn serve<R: BufRead, W: Write>(input: R, out: &mut W) -> io::Result<()> {
    for line in input.lines() {
        writeln!(out, "you sent {}", line?)?;
    }
    Ok(())
}

fn main() -> io::Result<()> {
    let listener = TcpListener::bind("127.0.0.1:7878")?;
    for stream in listener.incoming() {
        let stream = stream?;
        if let Err(e) = serve(BufReader::new(&stream), &mut &stream) {
            eprintln!("client: {e}");
        }
    }
    Ok(())
}` } ] },

{ id: 'server', bin: 'ch20_14_server', title: 'Serving with workers', type: 'code', kind: 'step', difficulty: 9,
body: String.raw`A ~Client~ wraps a clone of the request sender and has one method, ~call~. Several workers share one receiver, which cannot simply be moved into each thread:

~~~rust
use std::sync::mpsc::channel;
use std::thread;

fn main() {
    let (_tx, rx) = channel::<u32>();
    for _ in 0..2 {
        thread::spawn(move || rx.recv());
    }
}
~~~

This fails with ~error[E0382]~, because a ~Receiver~ has one owner.

- Wrap it in ~Arc<Mutex<_>>~ and give each worker a clone: choose this for a shared queue.
- Give each worker its own channel, chosen by the hash of the key: choose this when requests for one key must stay in order.

A ~Sender~ can be cloned, and the channel closes only when all clones are gone. A client that lives on would keep the workers waiting. So the server sends one ~Stop~ message per worker. Requests queued before them are still served.

The store sits behind one ~Mutex~ here. Your sharded map can replace it without any change to ~Client~, because callers only see requests and replies.

### Where to go next

Your store parses without copying, expires entries, locks in parts, survives restarts and serves threads. The line protocol from the step before can put it on the network, with one ~Client~ for each connection.

- The Rust Book, to fill any gap: ~doc.rust-lang.org/book~
- The Rustonomicon, for unsafe code in depth: ~doc.rust-lang.org/nomicon~
- The Tokio tutorial, which builds a small Redis with async: ~tokio.rs/tokio/tutorial~
- The source of the standard library. In VS Code, jump to the definition of ~Vec::push~ and read it

> Remember: send a reply channel with each request, and stop workers before you join them.`,
task: ['`start(n)` spawns `n` workers that share the receiver and the store', '`Set` stores and answers `None`, `Get` answers the value', '`Drop` sends one `Stop` for each worker and joins them'],
extra: ['Connect your parser: read lines, parse them and send them as requests'],
starter: String.raw`use std::collections::HashMap;
use std::sync::mpsc::{channel, Sender};
use std::sync::{Arc, Mutex};
use std::thread::{self, JoinHandle};

enum Request {
    Set(String, String),
    Get(String),
}

enum Message {
    Work(Request, Sender<Option<String>>),
    Stop,
}

#[derive(Clone)]
struct Client(Sender<Message>);

impl Client {
    fn call(&self, request: Request) -> Option<String> {
        let (reply, answer) = channel();
        self.0.send(Message::Work(request, reply)).ok()?;
        answer.recv().ok()?
    }
}

struct Server {
    sender: Sender<Message>,
    workers: Vec<JoinHandle<()>>,
}

impl Server {
    fn start(n: usize) -> Self {
        let (sender, receiver) = channel::<Message>();
        // share the receiver and a store, then spawn n workers
        Server { sender, workers: Vec::new() }
    }

    fn client(&self) -> Client {
        Client(self.sender.clone())
    }
}

impl Drop for Server {
    fn drop(&mut self) {
        // one Stop for each worker, then join
    }
}

fn main() {
    let server = Server::start(3);
    let client = server.client();
    client.call(Request::Set("lang".into(), "Rust".into()));
    println!("{:?}", client.call(Request::Get("lang".into())));
}
`,
expected: 'Some("Rust")',
tests: String.raw`#[test]
fn serves_many_callers() {
    let server = Server::start(3);
    thread::scope(|s| {
        for i in 0..4 {
            let c = server.client();
            s.spawn(move || {
                for j in 0..50 {
                    let key = format!("{i}-{j}");
                    assert_eq!(c.call(Request::Set(key.clone(), j.to_string())), None);
                    assert_eq!(c.call(Request::Get(key)), Some(j.to_string()));
                }
            });
        }
    });
}

#[test]
fn starts_the_workers_it_was_asked_for() {
    assert_eq!(Server::start(3).workers.len(), 3);
}

#[test]
fn shuts_down_while_a_client_lives() {
    let server = Server::start(2);
    let client = server.client();
    drop(server);
    assert_eq!(client.call(Request::Get("x".into())), None);
}`,
solution: String.raw`use std::collections::HashMap;
use std::sync::mpsc::{channel, Sender};
use std::sync::{Arc, Mutex};
use std::thread::{self, JoinHandle};

enum Request {
    Set(String, String),
    Get(String),
}

enum Message {
    Work(Request, Sender<Option<String>>),
    Stop,
}

#[derive(Clone)]
struct Client(Sender<Message>);

impl Client {
    fn call(&self, request: Request) -> Option<String> {
        let (reply, answer) = channel();
        self.0.send(Message::Work(request, reply)).ok()?;
        answer.recv().ok()?
    }
}

struct Server {
    sender: Sender<Message>,
    workers: Vec<JoinHandle<()>>,
}

impl Server {
    fn start(n: usize) -> Self {
        let (sender, receiver) = channel::<Message>();
        let receiver = Arc::new(Mutex::new(receiver));
        let store = Arc::new(Mutex::new(HashMap::new()));
        let workers = (0..n)
            .map(|_| {
                let receiver = receiver.clone();
                let store = store.clone();
                thread::spawn(move || loop {
                    let message = receiver.lock().unwrap().recv();
                    let Ok(Message::Work(request, reply)) = message else {
                        break;
                    };
                    let answer = match request {
                        Request::Set(key, value) => {
                            store.lock().unwrap().insert(key, value);
                            None
                        }
                        Request::Get(key) => store.lock().unwrap().get(&key).cloned(),
                    };
                    let _ = reply.send(answer);
                })
            })
            .collect();
        Server { sender, workers }
    }

    fn client(&self) -> Client {
        Client(self.sender.clone())
    }
}

impl Drop for Server {
    fn drop(&mut self) {
        for _ in &self.workers {
            let _ = self.sender.send(Message::Stop);
        }
        for worker in self.workers.drain(..) {
            let _ = worker.join();
        }
    }
}

fn main() {
    let server = Server::start(3);
    let client = server.client();
    client.call(Request::Set("lang".into(), "Rust".into()));
    println!("{:?}", client.call(Request::Get("lang".into())));
}
`,
hint: 'Take each message in a statement of its own, so the queue lock is free while you work.',
wrong: [['(0..n)', '(0..n.min(1))']],
snippets: [
{ compiles: false, errorCode: 'E0382', code: String.raw`use std::sync::mpsc::channel;
use std::thread;

fn main() {
    let (_tx, rx) = channel::<u32>();
    for _ in 0..2 {
        thread::spawn(move || rx.recv());
    }
}` }] }
],

challenges: [
{ id: 'full-store', bin: 'ch20_15_full_store', title: 'A store with a size limit', type: 'code', kind: 'challenge', difficulty: 9,
body: String.raw`The handheld scanner can hold only a few tracking entries. Build ~Cache<C>~ with a clock and a limit ~cap~.

~~~rust
fn set(&mut self, key: &str, value: &str, ttl: u64)
fn get(&self, key: &str) -> Option<&str>
fn len(&self) -> usize
~~~

An entry is alive while ~now~ is below its deadline, ~now + ttl~. ~set~ first removes all dead entries. If the key is new and the cache is still full, it removes the entry with the **earliest deadline**, taking the smallest key on a tie. Replacing a key removes no other entry. With ~cap~ 0 nothing is stored.

~~~text
cap 2: set a 10, set b 5, set c 7  removes b
~~~`,
starter: String.raw`use std::cell::Cell;
use std::collections::HashMap;

struct Cache<'c> {
    clock: &'c Cell<u64>,
    cap: usize,
    map: HashMap<String, (String, u64)>,
}

impl<'c> Cache<'c> {
    fn new(clock: &'c Cell<u64>, cap: usize) -> Self {
        Cache { clock, cap, map: HashMap::new() }
    }

    fn set(&mut self, key: &str, value: &str, ttl: u64) {
        todo!()
    }

    fn get(&self, key: &str) -> Option<&str> {
        todo!()
    }

    fn len(&self) -> usize {
        self.map.len()
    }
}

fn main() {
    let clock = Cell::new(0);
    let mut c = Cache::new(&clock, 2);
    c.set("a", "1", 5);
    println!("{:?} {}", c.get("a"), c.len());
}
`,
tests: String.raw`#[test]
fn stores_and_expires() {
    let t = Cell::new(10);
    let mut c = Cache::new(&t, 3);
    c.set("a", "1", 5);
    t.set(14);
    assert_eq!(c.get("a"), Some("1"));
    t.set(15);
    assert_eq!(c.get("a"), None);
}

#[test]
fn evicts_the_earliest_deadline() {
    let t = Cell::new(0);
    let mut c = Cache::new(&t, 2);
    c.set("a", "1", 10);
    c.set("b", "2", 5);
    c.set("c", "3", 7);
    assert_eq!((c.get("a"), c.get("b"), c.get("c")), (Some("1"), None, Some("3")));
}

#[test]
fn a_tie_goes_to_the_smallest_key() {
    let t = Cell::new(0);
    let mut c = Cache::new(&t, 3);
    for k in ["m", "b", "z"] {
        c.set(k, "v", 9);
    }
    c.set("x", "v", 9);
    assert_eq!(c.get("b"), None);
    assert_eq!(c.len(), 3);
}

#[test]
fn replacing_removes_nothing_else() {
    let t = Cell::new(0);
    let mut c = Cache::new(&t, 2);
    c.set("a", "1", 3);
    c.set("b", "2", 9);
    c.set("b", "3", 9);
    assert_eq!((c.get("a"), c.get("b")), (Some("1"), Some("3")));
}

#[test]
fn dead_entries_make_room_first() {
    let t = Cell::new(0);
    let mut c = Cache::new(&t, 2);
    c.set("a", "1", 100);
    c.set("b", "2", 1);
    t.set(1);
    c.set("c", "3", 100);
    assert_eq!((c.get("a"), c.get("c")), (Some("1"), Some("3")));
}

#[test]
fn any_set_drops_the_dead() {
    let t = Cell::new(0);
    let mut c = Cache::new(&t, 5);
    c.set("a", "1", 1);
    c.set("b", "2", 1);
    t.set(2);
    c.set("c", "3", 1);
    assert_eq!(c.len(), 1);
}

#[test]
fn zero_capacity_holds_nothing() {
    let t = Cell::new(0);
    let mut c = Cache::new(&t, 0);
    c.set("a", "1", 5);
    assert_eq!(c.len(), 0);
}`,
solution: String.raw`use std::cell::Cell;
use std::collections::HashMap;

struct Cache<'c> {
    clock: &'c Cell<u64>,
    cap: usize,
    map: HashMap<String, (String, u64)>,
}

impl<'c> Cache<'c> {
    fn new(clock: &'c Cell<u64>, cap: usize) -> Self {
        Cache { clock, cap, map: HashMap::new() }
    }

    fn set(&mut self, key: &str, value: &str, ttl: u64) {
        let now = self.clock.get();
        self.map.retain(|_, (_, until)| now < *until);
        if self.cap == 0 {
            return;
        }
        if !self.map.contains_key(key) && self.map.len() >= self.cap {
            let victim = self
                .map
                .iter()
                .min_by_key(|(k, (_, until))| (*until, k.as_str()))
                .map(|(k, _)| k.clone());
            if let Some(victim) = victim {
                self.map.remove(&victim);
            }
        }
        self.map.insert(key.to_string(), (value.to_string(), now + ttl));
    }

    fn get(&self, key: &str) -> Option<&str> {
        let now = self.clock.get();
        self.map.get(key).filter(|(_, until)| now < *until).map(|(v, _)| v.as_str())
    }

    fn len(&self) -> usize {
        self.map.len()
    }
}

fn main() {
    let clock = Cell::new(0);
    let mut c = Cache::new(&clock, 2);
    c.set("a", "1", 5);
    println!("{:?} {}", c.get("a"), c.len());
}
`,
hint: 'Do the steps in the order the text gives them. `min_by_key` accepts a tuple, which settles ties.',
wrong: [['!self.map.contains_key(key) && ', '']] },

{ id: 'batch-replay', bin: 'ch20_16_batch_replay', title: 'All or nothing', type: 'code', kind: 'challenge', difficulty: 9,
body: String.raw`Moving a sack changes many keys, and a crash must not leave half of the move behind. The log gains two lines: ~B~ begins a batch and ~C~ commits it. Your job is to write ~replay(log)~.

~S key value~ and ~D key~ lines inside a batch take effect together at its ~C~. Outside a batch they apply at once. A batch with no ~C~ is discarded. A new ~B~ discards the open batch and starts another. A ~C~ with no open batch does nothing. A last line without a newline was never written. Other lines are ignored.

~~~rust
fn replay(log: &str) -> HashMap<String, String>
~~~

~~~text
"S a 1\nB\nD a\nS b 2\n"   gives a=1
"S a 1\nB\nD a\nS b 2\nC\n" gives b=2
~~~`,
starter: String.raw`use std::collections::HashMap;

fn replay(log: &str) -> HashMap<String, String> {
    todo!()
}

fn main() {
    println!("{:?}", replay("B\nS a 1\nC\n"));
}
`,
tests: String.raw`fn entries(log: &str) -> Vec<String> {
    let mut out: Vec<String> = replay(log).iter().map(|(k, v)| format!("{k}={v}")).collect();
    out.sort();
    out
}

#[test]
fn plain_lines_apply_at_once() {
    assert_eq!(entries("S a 1\nS b two words\nD a\n"), ["b=two words"]);
}

#[test]
fn a_committed_batch_applies() {
    assert_eq!(entries("S a 1\nB\nD a\nS b 2\nC\n"), ["b=2"]);
}

#[test]
fn an_open_batch_is_discarded() {
    assert_eq!(entries("S a 1\nB\nD a\nS b 2\n"), ["a=1"]);
}

#[test]
fn a_new_begin_drops_the_old_batch() {
    assert_eq!(entries("B\nS a 1\nB\nS b 2\nC\n"), ["b=2"]);
}

#[test]
fn a_torn_commit_does_not_count() {
    assert_eq!(entries("B\nS a 1\nC"), Vec::<String>::new());
}

#[test]
fn a_stray_commit_and_junk_are_ignored() {
    assert_eq!(entries("C\njunk\nS a 1\nC\n"), ["a=1"]);
}

#[test]
fn order_inside_a_batch_is_kept() {
    assert_eq!(entries("B\nS a 1\nD a\nS a 3\nC\nS c 4\n"), ["a=3", "c=4"]);
}`,
solution: String.raw`use std::collections::HashMap;

fn apply(map: &mut HashMap<String, String>, entry: &str) {
    match entry.split_once(' ') {
        Some(("S", rest)) => {
            if let Some((key, value)) = rest.split_once(' ') {
                map.insert(key.to_string(), value.to_string());
            }
        }
        Some(("D", key)) => {
            map.remove(key);
        }
        _ => {}
    }
}

fn replay(log: &str) -> HashMap<String, String> {
    let mut map = HashMap::new();
    let mut batch: Option<Vec<&str>> = None;
    for line in log.split_inclusive('\n') {
        let Some(entry) = line.strip_suffix('\n') else { break };
        match entry {
            "B" => batch = Some(Vec::new()),
            "C" => {
                for held in batch.take().unwrap_or_default() {
                    apply(&mut map, held);
                }
            }
            _ => match &mut batch {
                Some(held) => held.push(entry),
                None => apply(&mut map, entry),
            },
        }
    }
    map
}

fn main() {
    println!("{:?}", replay("B\nS a 1\nC\n"));
}
`,
hint: 'Hold the lines of an open batch in an `Option<Vec<&str>>`. `split_inclusive` keeps each newline, so you can spot a torn line.',
wrong: [['"B" => batch = Some(Vec::new()),', '"B" => batch = batch.or(Some(Vec::new())),']] }
]
} satisfies Chapter;
