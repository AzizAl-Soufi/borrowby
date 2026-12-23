import type { Chapter } from '../../src/lib/course/types.ts';

// Each lesson supplies the earlier parts, so it stands alone.
const COMMAND = String.raw`#[derive(Debug, PartialEq)]
enum Command {
    Set(String, String),
    Get(String),
    Del(String),
    Count,
}

#[derive(Debug, PartialEq)]
enum KvError {
    Empty,
    Unknown(String),
    WrongArgs,
    NotFound(String),
}
`;
const PARSE = String.raw`
fn parse(line: &str) -> Result<Command, KvError> {
    let words: Vec<&str> = line.split_whitespace().collect();
    let Some((name, args)) = words.split_first() else {
        return Err(KvError::Empty);
    };
    match (name.to_uppercase().as_str(), args) {
        ("SET", [k, v]) => Ok(Command::Set(k.to_string(), v.to_string())),
        ("GET", [k]) => Ok(Command::Get(k.to_string())),
        ("DEL", [k]) => Ok(Command::Del(k.to_string())),
        ("COUNT", []) => Ok(Command::Count),
        ("SET" | "GET" | "DEL" | "COUNT", _) => Err(KvError::WrongArgs),
        _ => Err(KvError::Unknown(name.to_string())),
    }
}
`;
const STORE = String.raw`
#[derive(Default)]
struct Store {
    data: HashMap<String, String>,
}

impl Store {
    fn set(&mut self, key: String, value: String) {
        self.data.insert(key, value);
    }

    fn get(&self, key: &str) -> Option<&str> {
        self.data.get(key).map(String::as_str)
    }

    fn remove(&mut self, key: &str) -> bool {
        self.data.remove(key).is_some()
    }

    fn len(&self) -> usize {
        self.data.len()
    }
}
`;
const EXECUTE = String.raw`
fn execute(store: &mut Store, cmd: Command) -> Result<String, KvError> {
    match cmd {
        Command::Set(k, v) => {
            store.set(k, v);
            Ok(String::from("OK"))
        }
        Command::Get(k) => match store.get(&k) {
            Some(v) => Ok(v.to_string()),
            None => Err(KvError::NotFound(k)),
        },
        Command::Del(k) => {
            if store.remove(&k) {
                Ok(String::from("OK"))
            } else {
                Err(KvError::NotFound(k))
            }
        }
        Command::Count => Ok(store.len().to_string()),
    }
}
`;
const USE = 'use std::collections::HashMap;\n\n';
const ALLOW = '#![allow(dead_code)]\n';

const parseMain = String.raw`
fn main() {
    println!("{:?}", parse("SET CL-4821 sorted"));
}
`;
const storeMain = String.raw`
fn main() {
    let mut s = Store::default();
    s.set("CL-4821".into(), "sorted".into());
    println!("{:?} {}", s.get("CL-4821"), s.len());
}
`;
const execMain = String.raw`
fn main() {
    let mut s = Store::default();
    let out = execute(&mut s, Command::Set("CL-4821".into(), "sorted".into()));
    println!("{out:?}");
}
`;
const runMain = String.raw`
fn main() {
    let script = "SET CL-4821 sorted\nGET CL-4821\nGET CL-9\nCOUNT";
    println!("{}", run(script));
}
`;

const DISPLAY = String.raw`
impl std::fmt::Display for KvError {
    fn fmt(&self, f: &mut std::fmt::Formatter) -> std::fmt::Result {
        match self {
            KvError::Empty => write!(f, "empty line"),
            KvError::Unknown(c) => write!(f, "unknown command {c}"),
            KvError::WrongArgs => write!(f, "wrong arguments"),
            KvError::NotFound(k) => write!(f, "no code {k}"),
        }
    }
}
`;

export default {
id: 'ch12', title: 'Project: key-value store', summary: 'Build a small key-value store with a command language, arguments and a saved file.',
lessons: [

{ id: 'kv-types', bin: 'ch12_01_command_types', title: 'Text becomes a type', type: 'code', kind: 'step', difficulty: 4,
tip: "The phrase comes from an essay by Alexis King. The essay gives a warning sign to look for: if a function checks something and returns nothing, it throws away what it learned. Return a more precise type. Source: Alexis King, Parse, don't validate.",
body: String.raw`Pim wants a tracking store for Crateline: it maps a tracking code to the latest status text. You build it piece by piece. A first try at reading its commands often looks like this, and it accepts a command that does not exist:

~~~rust
fn main() {
    let line = "SETTINGS off";
    println!("{}", line.starts_with("SET")); // true
}
~~~

If every part of the program reads the raw text, every part can make this mistake. So the store reads text exactly once.

![The pieces of the store, with the parser highlighted](fig:store-parse)

The plan is to convert each line into an enum value as soon as it arrives. Code further in receives a ~Command~ and never sees the text. This is often called "parse, don't validate". Checking a string leaves you holding a string, while parsing hands you a value that can only be well formed.

~Command~ has one variant for each action, carrying exactly the data that action needs. A second enum, ~KvError~, names every way a line can be wrong.

> Remember: turn input into types at the edge of the program.`,
task: ['The store knows `SET code status`, `GET code`, `DEL code` and `COUNT`', 'Add the two missing variants to `Command`', 'Finish `changes_store`: only `Set` and `Del` change the data'],
starterError: 'E0599',
starter: String.raw`#![allow(dead_code)]
enum Command {
    Set(String, String),
    Get(String),
}

fn changes_store(cmd: &Command) -> bool {
    matches!(cmd, Command::Set(..))
}

fn main() {
    println!("{}", changes_store(&Command::Get("CL-4821".into())));
}
`,
tests: String.raw`#[test]
fn writes_change_the_store() {
    assert!(changes_store(&Command::Set("CL-1".into(), "sorted".into())));
    assert!(changes_store(&Command::Del("CL-1".into())));
}

#[test]
fn reads_do_not() {
    assert!(!changes_store(&Command::Get("CL-1".into())));
    assert!(!changes_store(&Command::Count));
}`,
solution: String.raw`#![allow(dead_code)]
enum Command {
    Set(String, String),
    Get(String),
    Del(String),
    Count,
}

fn changes_store(cmd: &Command) -> bool {
    matches!(cmd, Command::Set(..) | Command::Del(_))
}

fn main() {
    println!("{}", changes_store(&Command::Get("CL-4821".into())));
}
`,
hint: '`Del` carries one code and `Count` carries nothing. A pattern can list two variants with `|`.',
wrong: [['| Command::Del(_)', '']],
snippets: [
{ compiles: true, stdout: 'true', code: String.raw`fn main() {
    let line = "SETTINGS off";
    println!("{}", line.starts_with("SET"));
}` }] },

{ id: 'kv-words', bin: 'ch12_02_split_words', title: 'Cut the line into words', type: 'code', kind: 'step', difficulty: 4,
body: String.raw`The parser starts by cutting a line into words. ~split_whitespace~ breaks at any run of spaces, so extra spaces cost you nothing. ~split_first~ then returns the first word and a slice of the rest, or ~None~ when the line is blank.

~~~rust
fn describe(line: &str) -> String {
    let words: Vec<&str> = line.split_whitespace().collect();
    let Some((name, args)) = words.split_first() else {
        return String::from("blank");
    };
    format!("{name} takes {}", args.len())
}

fn main() {
    println!("{}", describe("set   a b")); // set takes 2
}
~~~

The ~let ... else~ line leaves the function early for a blank line. After it, ~name~ and ~args~ are ordinary variables, with no extra level of nesting.

Command names should ignore case, because Pim types ~get~ and the courier app sends ~GET~. The method ~to_uppercase~ makes a new ~String~. To compare that string with literals in a ~match~, call ~as_str()~ on it. Codes and statuses keep the case they were typed in.

Collecting into a ~Vec<&str>~ copies no text. Each word is a slice that points into the line, so the words live only as long as the line does. That is enough here, because the parser copies the few words it needs to keep and lets the rest go.`,
task: ['Support wants to log each command line', 'Write `head`: return the command name in capitals and its arguments joined with `,`', 'A blank line gives `None`'],
starter: String.raw`fn head(line: &str) -> Option<(String, String)> {
    None
}

fn main() {
    println!("{:?}", head("set CL-4821 sorted"));
}
`,
tests: String.raw`#[test]
fn splits_name_and_arguments() {
    let want = Some(("SET".to_string(), "Cl-1,Sorted".to_string()));
    assert_eq!(head("  set   Cl-1  Sorted "), want);
}

#[test]
fn a_bare_name_has_no_arguments() {
    assert_eq!(head("Count"), Some(("COUNT".to_string(), String::new())));
}

#[test]
fn blank_is_none() {
    assert_eq!(head("   "), None);
}`,
solution: String.raw`fn head(line: &str) -> Option<(String, String)> {
    let words: Vec<&str> = line.split_whitespace().collect();
    let (name, args) = words.split_first()?;
    Some((name.to_uppercase(), args.join(",")))
}

fn main() {
    println!("{:?}", head("set CL-4821 sorted"));
}
`,
hint: 'Collect the words first. `join` works on a slice of `&str`.',
wrong: [['name.to_uppercase()', 'name.to_string()']],
snippets: [
{ compiles: true, stdout: 'set takes 2', code: String.raw`fn describe(line: &str) -> String {
    let words: Vec<&str> = line.split_whitespace().collect();
    let Some((name, args)) = words.split_first() else {
        return String::from("blank");
    };
    format!("{name} takes {}", args.len())
}

fn main() {
    println!("{}", describe("set   a b"));
}` }] },

{ id: 'kv-shapes', bin: 'ch12_03_slice_patterns', title: 'Match by length', type: 'code', kind: 'step', difficulty: 4,
body: String.raw`Each command needs a fixed number of arguments. Slice patterns state that number: ~[]~, ~[k]~ and ~[k, v]~ each match only that many items, and a name inside the brackets binds the item. The compiler also checks that you covered every length:

~~~rust
fn main() {
    let words = ["GET", "a"];
    let args: &[&str] = &words[1..];
    match args {
        [k] => println!("one {k}"),
        [k, v] => println!("{k}={v}"),
    }
}
~~~

~~~text
error[E0004]: non-exhaustive patterns: ${'`'}&[]${'`'} and ${'`'}&[_, _, _, ..]${'`'} not covered
 --> src/main.rs:4:11
  |
4 |     match args {
  |           ^^^^ patterns ${'`'}&[]${'`'} and ${'`'}&[_, _, _, ..]${'`'} not covered
...
~~~

The missed lengths are zero, and three or more. In JavaScript or Python, reading ~args[1]~ on a short list gives ~undefined~ or raises an error while the program runs.

- Add a ~_~ arm when all the other lengths mean the same thing, such as "wrong arguments".
- Write ~[]~ and ~[_, _, _, ..]~ as separate arms when each deserves its own message.

This check also protects you later. If a command gains a third argument and you forget an arm, the program stops building, and no customer sees a wrong reply. Prefer to name the lengths you know and to reserve ~_~ for cases that truly share one answer.`,
task: ['The `SET` arguments are a code and a status, and Pim wants a clear answer for every other count', 'Cover the missing lengths: none gives `missing code`, three or more gives `too many words`'],
starterError: 'E0004',
starter: String.raw`fn check_set(args: &[&str]) -> String {
    match args {
        [code] => format!("{code} needs a status"),
        [code, status] => format!("{code} is {status}"),
    }
}

fn main() {
    println!("{}", check_set(&["CL-4821", "sorted"]));
}
`,
tests: String.raw`#[test]
fn answers_every_length() {
    assert_eq!(check_set(&[]), "missing code");
    assert_eq!(check_set(&["CL-1"]), "CL-1 needs a status");
    assert_eq!(check_set(&["CL-1", "sorted"]), "CL-1 is sorted");
    assert_eq!(check_set(&["CL-1", "in", "van"]), "too many words");
    assert_eq!(check_set(&["a", "b", "c", "d"]), "too many words");
}`,
solution: String.raw`fn check_set(args: &[&str]) -> String {
    match args {
        [] => String::from("missing code"),
        [code] => format!("{code} needs a status"),
        [code, status] => format!("{code} is {status}"),
        [_, _, _, ..] => String::from("too many words"),
    }
}

fn main() {
    println!("{}", check_set(&["CL-4821", "sorted"]));
}
`,
hint: 'The error message shows both patterns that are missing. Give each its own arm.',
wrong: [['"too many words"', '"missing code"']],
snippets: [
{ compiles: false, errorCode: 'E0004', code: String.raw`fn main() {
    let words = ["GET", "a"];
    let args: &[&str] = &words[1..];
    match args {
        [k] => println!("one {k}"),
        [k, v] => println!("{k}={v}"),
    }
}` }] },

{ id: 'kv-parse', bin: 'ch12_04_parse', title: 'Parse the commands', type: 'code', kind: 'step', difficulty: 6,
body: String.raw`Now join the pieces. Match on the pair ~(name, args)~, so that one arm states both which command it is and how many words it needs:

~~~rust
fn main() {
    let args: &[&str] = &["CL-1"];
    let reply = match ("GET", args) {
        ("GET", [code]) => format!("look up {code}"),
        ("GET", _) => String::from("wrong arguments"),
        _ => String::from("unknown"),
    };
    println!("{reply}");
}
~~~

Arms are tried from the top, so a known name with the wrong count is caught before the last arm.

| Option | Good when | Cost |
| --- | --- | --- |
| an enum and a hand-written ~parse~ | few commands, simple words | you maintain the rules |
| passing strings around | a throwaway script | every reader must check again |
| a parser library | quoting, nesting, many options | a dependency to learn |

An enum wins here because the language is tiny. It has one limit that you should know.

~~~predict
What should ~SET CL-1 left at depot~ give with words split at spaces?
---
The result is ~WrongArgs~, because the line has three arguments after the code and ~SET~ takes one. A status with spaces needs quoting rules, or a rule that it is the rest of the line.
~~~

A parser is easy to test: text goes in and a value comes out. Test each variant, each error, and untidy lines with mixed case.`,
task: ['Write `parse` for `SET code status`, `GET code`, `DEL code` and `COUNT`', 'Command names ignore case; codes and statuses keep theirs', 'Errors: `Empty`, `Unknown(name as typed)`, `WrongArgs`'],
starter: ALLOW + COMMAND + String.raw`
fn parse(line: &str) -> Result<Command, KvError> {
    Err(KvError::Empty)
}
` + parseMain,
solution: ALLOW + COMMAND + PARSE + parseMain,
tests: String.raw`fn s(x: &str) -> String {
    x.to_string()
}

#[test]
fn parses_every_command() {
    assert_eq!(parse("SET Cl-1 Sorted"), Ok(Command::Set(s("Cl-1"), s("Sorted"))));
    assert_eq!(parse("  get   a "), Ok(Command::Get(s("a"))));
    assert_eq!(parse("Del a"), Ok(Command::Del(s("a"))));
    assert_eq!(parse("count"), Ok(Command::Count));
}

#[test]
fn rejects_blank_lines() {
    assert_eq!(parse("   "), Err(KvError::Empty));
}

#[test]
fn reports_unknown_names() {
    assert_eq!(parse("Put a 1"), Err(KvError::Unknown(s("Put"))));
    assert_eq!(parse("SETTINGS off"), Err(KvError::Unknown(s("SETTINGS"))));
}

#[test]
fn counts_the_arguments() {
    assert_eq!(parse("SET a"), Err(KvError::WrongArgs));
    assert_eq!(parse("GET a b"), Err(KvError::WrongArgs));
    assert_eq!(parse("DEL"), Err(KvError::WrongArgs));
    assert_eq!(parse("COUNT x"), Err(KvError::WrongArgs));
}`,
hint: 'Handle the blank line with `let ... else`, then match `(name.to_uppercase().as_str(), args)`. One arm can list all four known names with `|`.',
wrong: [['name.to_uppercase().as_str()', '*name'], ['Unknown(name.to_string())', 'Unknown(name.to_uppercase())']],
snippets: [
{ compiles: true, stdout: 'look up CL-1', code: String.raw`fn main() {
    let args: &[&str] = &["CL-1"];
    let reply = match ("GET", args) {
        ("GET", [code]) => format!("look up {code}"),
        ("GET", _) => String::from("wrong arguments"),
        _ => String::from("unknown"),
    };
    println!("{reply}");
}` }] },

{ id: 'kv-design', bin: 'ch12_05_wrap_the_map', title: 'Wrap the map', type: 'quiz', kind: 'step', difficulty: 4,
body: String.raw`A key-value store is a ~HashMap~ with a few methods, so why not hand the map to everyone? Then any line can insert, clear or iterate it. The day you want a size limit, or saving to disk, you have to find all of those lines.

![The pieces of the store, with the store highlighted](fig:store-data)

So a ~Store~ struct holds the map in one field, and callers use its methods. In a project with several files you would put ~Store~ in its own module, so that the compiler enforces this, as in the Modules chapter. Read the signatures before you write any body, because they are the design.

| Method | Borrows the store | Takes or gives |
| --- | --- | --- |
| ~set(&mut self, key: String, value: String)~ | to change it | takes both strings to keep |
| ~get(&self, key: &str) -> Option<&str>~ | to read it | lends the stored text |
| ~remove(&mut self, key: &str) -> bool~ | to change it | says whether something was there |
| ~len(&self) -> usize~ | to read it | a count |

~HashMap~ finds a key quickly and keeps no order. A ~BTreeMap~ has nearly the same methods and keeps keys sorted, which you would want for listing codes. A ~Vec~ of pairs is simpler and becomes slow as it grows. Because the map is hidden, switching is a change to one struct.

> Remember: take ownership to keep, borrow to show.`,
question: 'Why does `set` take `String` while `get` takes `&str`?',
options: ['A `HashMap` cannot search with a borrowed key', 'The store keeps what `set` receives, and `get` only looks', '`String` keys are faster to hash', '`&str` cannot be passed to a `&mut self` method'],
answer: 1,
explain: 'The store must own the text it holds. A lookup reads the key and is done with it.',
why: ['It can, and that is exactly what `get` does.', null, 'Both hash the same letters.', '`remove` takes `&mut self` and a `&str`.'],
more: [
{ question: 'Pim now wants all codes listed in order. What has to change?', options: ['Every caller of the store', 'Only the inside of `Store`', 'The `Command` enum and every caller', 'Nothing, a `HashMap` is already sorted'], answer: 1, why: ['Callers use methods and never see the map.', null, 'The command types do not depend on the map.', 'A `HashMap` keeps no order.'], explain: 'The map is private to the design, so it can become a `BTreeMap` without the callers noticing.' }] },

{ id: 'kv-store', bin: 'ch12_06_store', title: 'The store', type: 'code', kind: 'step', difficulty: 5,
body: String.raw`Each method of ~Store~ is one call on ~self.data~, with a little care about the types.

~set~ calls ~insert~, which also replaces the value of an existing key. ~get~ promises ~Option<&str>~, but ~HashMap::get~ returns ~Option<&String>~. Calling ~map(String::as_str)~ on the result makes that step. The related method ~as_deref~ does a similar job when you own an ~Option<String>~:

~~~rust
fn main() {
    let v: Option<String> = Some(String::from("sorted"));
    let r: Option<&str> = v.as_deref();
    println!("{r:?}"); // Some("sorted")
}
~~~

~get~ returns a borrow, so reading a status costs no copy, and a caller who needs to keep it calls ~to_string()~. Returning ~Option<String>~ would be easier to hold on to, but it would copy on every read.

~remove~ on a map gives the old value back inside an ~Option~, so ~is_some()~ turns it into the ~bool~ you need.

~~~predict
~s.set~ is called twice with the code ~"CL-1"~. What does ~len~ return?
---
It returns 1. ~insert~ replaces the value of an existing key and adds no new entry.
~~~

Test behaviour through the four methods and leave ~data~ alone, so that the tests survive a change of map.`,
task: ['Finish `set`, `get`, `remove` and `len` of the tracking store', 'A new scan of the same code replaces its status'],
extra: ['Add `fn keys(&self) -> Vec<&str>` that returns the codes sorted', 'Change the field to a `BTreeMap` and check that the same tests pass', 'Make `set` return the old status as an `Option<String>`'],
starter: ALLOW + USE + String.raw`#[derive(Default)]
struct Store {
    data: HashMap<String, String>,
}

impl Store {
    fn set(&mut self, key: String, value: String) {}

    fn get(&self, key: &str) -> Option<&str> {
        None
    }

    fn remove(&mut self, key: &str) -> bool {
        false
    }

    fn len(&self) -> usize {
        0
    }
}
` + storeMain,
solution: ALLOW + USE + STORE.trimStart() + storeMain,
tests: String.raw`fn filled() -> Store {
    let mut s = Store::default();
    s.set("CL-1".into(), "received".into());
    s
}

#[test]
fn reads_back() {
    assert_eq!(filled().get("CL-1"), Some("received"));
    assert_eq!(filled().get("CL-2"), None);
}

#[test]
fn replaces_values() {
    let mut s = filled();
    s.set("CL-1".into(), "sorted".into());
    assert_eq!(s.get("CL-1"), Some("sorted"));
    assert_eq!(s.len(), 1);
}

#[test]
fn removes_once() {
    let mut s = filled();
    assert!(s.remove("CL-1"));
    assert!(!s.remove("CL-1"));
    assert_eq!(s.len(), 0);
}`,
hint: '`map` on the `Option` can turn `&String` into `&str`.',
wrong: [['self.data.remove(key).is_some()', 'true']],
snippets: [
{ compiles: true, stdout: 'Some("sorted")', code: String.raw`fn main() {
    let v: Option<String> = Some(String::from("sorted"));
    let r: Option<&str> = v.as_deref();
    println!("{r:?}");
}` }] },

{ id: 'kv-lent', bin: 'ch12_07_lent_value', title: 'Writing while lent', type: 'code', kind: 'step', difficulty: 5,
body: String.raw`Lending the stored text from ~get~ is cheap, and the compiler makes sure the loan is safe:

~~~rust
use std::collections::HashMap;

fn main() {
    let mut data: HashMap<&str, String> = HashMap::new();
    data.insert("a", String::from("1"));
    let v = data.get("a");
    data.insert("b", String::from("2"));
    println!("{v:?}");
}
~~~

~~~text
error[E0502]: cannot borrow ${'`'}data${'`'} as mutable because it is also borrowed as immutable
 --> src/main.rs:7:5
  |
6 |     let v = data.get("a");
  |             ---- immutable borrow occurs here
7 |     data.insert("b", String::from("2"));
  |     ^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^ mutable borrow occurs here
8 |     println!("{v:?}");
  |                - immutable borrow later used here
~~~

~v~ points inside the map. An insert may move every entry to a bigger block, which would leave ~v~ pointing at freed memory. The same happens with ~get~ and ~set~ on your ~Store~. A Python dict or a JavaScript ~Map~ hands you the value and lets the map change behind it.

- Copy the value out when you must keep it across the change. On an ~Option<&str>~, use ~map(str::to_string)~.
- Finish with the borrowed value before the insert when you only needed a look. This costs nothing.

Which one fits depends on how long you need the old status. A report that is built at once can own its text before the store changes. A value that you hand to another part of the program needs a copy of its own, and then the store is free to move its entries as it likes.`,
task: ['Pim wants each rescan reported as `old then new`', 'Make `rescan` compile. It must still report the earlier status, or `nothing` for a new code'],
starterError: 'E0502',
starter: ALLOW + USE + STORE.trimStart() + String.raw`
fn rescan(store: &mut Store, code: &str, status: &str) -> String {
    let old = store.get(code);
    store.set(code.to_string(), status.to_string());
    format!("{} then {status}", old.unwrap_or("nothing"))
}

fn main() {
    println!("{}", rescan(&mut Store::default(), "CL-4821", "sorted"));
}
`,
tests: String.raw`#[test]
fn reports_the_earlier_status() {
    let mut s = Store::default();
    assert_eq!(rescan(&mut s, "CL-1", "received"), "nothing then received");
    assert_eq!(rescan(&mut s, "CL-1", "sorted"), "received then sorted");
    assert_eq!(s.get("CL-1"), Some("sorted"));
}`,
solution: ALLOW + USE + STORE.trimStart() + String.raw`
fn rescan(store: &mut Store, code: &str, status: &str) -> String {
    let report = format!("{} then {status}", store.get(code).unwrap_or("nothing"));
    store.set(code.to_string(), status.to_string());
    report
}

fn main() {
    println!("{}", rescan(&mut Store::default(), "CL-4821", "sorted"));
}
`,
hint: 'The report must be finished, or own its text, before the store changes.',
wrong: [['unwrap_or("nothing")', 'unwrap_or("")']],
snippets: [
{ compiles: false, errorCode: 'E0502', code: String.raw`use std::collections::HashMap;

fn main() {
    let mut data: HashMap<&str, String> = HashMap::new();
    data.insert("a", String::from("1"));
    let v = data.get("a");
    data.insert("b", String::from("2"));
    println!("{v:?}");
}` }] },

{ id: 'kv-execute', bin: 'ch12_08_execute', title: 'Execute with Result', type: 'code', kind: 'step', difficulty: 6,
body: String.raw`You have a ~Command~ and a ~Store~. Something must connect them and say what happened. The tempting version prints as it goes, and then no test can check the reply without reading the screen.

![The pieces of the store, with execute highlighted](fig:store-execute)

So ~execute~ takes the store by ~&mut~, takes one command, and returns ~Result<String, KvError>~. It prints nothing. The caller decides whether the reply goes to a terminal, a file or a network socket.

| Command | Success | Failure |
| --- | --- | --- |
| ~SET code status~ | ~"OK"~ | none |
| ~GET code~ | the status | ~NotFound(code)~ |
| ~DEL code~ | ~"OK"~ | ~NotFound(code)~ |
| ~COUNT~ | the number as text | none |

The body is one ~match~. It must cover every variant, so when you add a command to the enum, the compiler points here until you handle it. The command arrives by value, so an arm can move its strings out, with no copy. ~store.set(k, v)~ receives them that way.

A missing code is an ~Err~. An empty string would be a poor signal, because a stored status may be empty. A panic would end the whole program for an ordinary typing mistake.`,
task: ['Write `execute` with one arm for each command', 'Follow the table: replies are `Ok`, and a missing code is `NotFound(code)`'],
starter: ALLOW + USE + COMMAND + STORE + String.raw`
fn execute(store: &mut Store, cmd: Command) -> Result<String, KvError> {
    Ok(String::new())
}
` + execMain,
solution: ALLOW + USE + COMMAND + STORE + EXECUTE + execMain,
tests: String.raw`fn set(s: &mut Store, k: &str, v: &str) -> Result<String, KvError> {
    execute(s, Command::Set(k.into(), v.into()))
}

#[test]
fn set_then_get() {
    let mut s = Store::default();
    assert_eq!(set(&mut s, "a", "sorted"), Ok("OK".into()));
    assert_eq!(execute(&mut s, Command::Get("a".into())), Ok("sorted".into()));
}

#[test]
fn missing_codes_are_errors() {
    let mut s = Store::default();
    let missing = Err(KvError::NotFound("x".into()));
    assert_eq!(execute(&mut s, Command::Get("x".into())), missing);
    assert_eq!(execute(&mut s, Command::Del("x".into())), missing);
}

#[test]
fn delete_and_count() {
    let mut s = Store::default();
    set(&mut s, "a", "1").unwrap();
    set(&mut s, "b", "2").unwrap();
    assert_eq!(execute(&mut s, Command::Del("a".into())), Ok("OK".into()));
    assert_eq!(execute(&mut s, Command::Count), Ok("1".into()));
}`,
hint: 'For `Del`, lend the code to `remove` so that you still own it for the error.',
wrong: [['Ok(store.len().to_string())', 'Ok(String::from("0"))']] },

{ id: 'kv-moved', bin: 'ch12_09_moved_strings', title: 'Given away strings', type: 'code', kind: 'step', difficulty: 4,
body: String.raw`Matching a command by value hands its strings to the arm. Once you pass one of them on, you no longer have it:

~~~rust
fn main() {
    let mut kept = Vec::new();
    let key = String::from("CL-1");
    kept.push(key);
    println!("stored {key}");
}
~~~

~~~text
error[E0382]: borrow of moved value: ${'`'}key${'`'}
 --> src/main.rs:5:23
  |
3 |     let key = String::from("CL-1");
  |         --- move occurs because ${'`'}key${'`'} has type ${'`'}String${'`'}, which does not implement the ${'`'}Copy${'`'} trait
4 |     kept.push(key);
  |               --- value moved here
5 |     println!("stored {key}");
  |                       ^^^ value borrowed here after move
...
~~~

~push~ took ownership, so ~key~ is gone. Python and Java share a reference here, and the question of who owns the string never comes up.

- Use the string first and give it away last. This costs nothing and fits most cases.
- Pass ~key.clone()~ when both places need to own the text for longer.

The same order matters in ~execute~. ~NotFound(k)~ takes the code for its message, so anything that only needs to look at ~k~ must borrow it before that.

The error code is the one you met in the Ownership chapter, and the labels read the same way: one for the type, one for the move and one for the late use. Read them in line order. The middle label shows where to look for your fix, which is usually a change of order and not a copy.`,
task: ['Idris wants an audit of scans: the history keeps each pair, and the reply names the code', 'Fix `record` so that it compiles, without `clone`'],
starterError: 'E0382',
starter: String.raw`enum Command {
    Set(String, String),
}

fn record(history: &mut Vec<(String, String)>, cmd: Command) -> String {
    match cmd {
        Command::Set(code, status) => {
            history.push((code, status));
            format!("stored {code}")
        }
    }
}

fn main() {
    let cmd = Command::Set("CL-4821".into(), "sorted".into());
    println!("{}", record(&mut Vec::new(), cmd));
}
`,
tests: String.raw`#[test]
fn keeps_the_pair_and_replies() {
    let mut history = Vec::new();
    let reply = record(&mut history, Command::Set("CL-1".into(), "sorted".into()));
    assert_eq!(reply, "stored CL-1");
    assert_eq!(history, vec![("CL-1".to_string(), "sorted".to_string())]);
}`,
solution: String.raw`enum Command {
    Set(String, String),
}

fn record(history: &mut Vec<(String, String)>, cmd: Command) -> String {
    match cmd {
        Command::Set(code, status) => {
            let reply = format!("stored {code}");
            history.push((code, status));
            reply
        }
    }
}

fn main() {
    let cmd = Command::Set("CL-4821".into(), "sorted".into());
    println!("{}", record(&mut Vec::new(), cmd));
}
`,
hint: 'Build the reply while the arm still owns the code.',
wrong: [['history.push((code, status));', 'drop((code, status));']],
snippets: [
{ compiles: false, errorCode: 'E0382', code: String.raw`fn main() {
    let mut kept = Vec::new();
    let key = String::from("CL-1");
    kept.push(key);
    println!("stored {key}");
}` }] },

{ id: 'kv-replies', bin: 'ch12_10_reply_design', title: 'Choosing the reply type', type: 'quiz', kind: 'step', difficulty: 4,
body: String.raw`~execute~ returns plain text on success. Another design returns a ~Reply~ enum:

~~~rust
#[derive(Debug)]
enum Reply {
    Done,
    Value(String),
    Number(usize),
}

fn main() {
    let replies = [Reply::Done, Reply::Value("sorted".into()), Reply::Number(2)];
    println!("{replies:?}");
}
~~~

It is the better choice when another program reads the replies and must tell them apart. With text, a status that happens to read ~OK~ looks the same as a successful ~SET~. Plain text is enough here, because a person reads it.

A third design puts ~execute~ inside ~impl Store~. Keeping it outside means that ~Store~ knows about codes and statuses and nothing about your command language. You can reuse the store behind a web page that never builds a ~Command~.

To test ~execute~, build the ~Command~ values directly, without ~parse~. A failing test then points at ~execute~ and not at the text handling. Start each test with its own ~Store::default()~, so that tests cannot disturb each other when they run at the same time. Check the failures as carefully as the successes, and read the ~left~ and ~right~ values that ~assert_eq!~ prints before you change any code.`,
question: 'The courier app will read the replies itself. Which return type serves it best?',
options: ['`String`, because text is universal', 'A `Reply` enum inside the `Result`', '`Option<String>`, with `None` for errors', '`bool`, with the status printed separately'],
answer: 1,
explain: 'A program can match on the variants and never has to guess what a piece of text means.',
why: ['The app would have to compare text to find out what kind of reply it got.', null, 'The reason for a failure would be lost.', 'Printing inside `execute` takes the choice away from the caller.'],
more: [
{ question: 'A test first calls `parse`, then `execute`, and fails. What is the drawback?', options: ['It cannot use `assert_eq!`', 'It needs a shared store', 'You cannot tell at once which of the two is wrong', 'Tests may only call one function'], answer: 2, why: ['The results can be compared as usual.', 'Each test can still make its own store.', null, 'A test may call any number of functions.'], explain: 'Building the `Command` by hand keeps the test about `execute` alone.' }],
snippets: [
{ compiles: true, stdout: '[Done, Value("sorted"), Number(2)]', code: String.raw`#[derive(Debug)]
enum Reply {
    Done,
    Value(String),
    Number(usize),
}

fn main() {
    let replies = [Reply::Done, Reply::Value("sorted".into()), Reply::Number(2)];
    println!("{replies:?}");
}` }] },

{ id: 'kv-messages', bin: 'ch12_11_error_messages', title: 'Messages in one place', type: 'code', kind: 'step', difficulty: 5,
body: String.raw`An error must reach Pim as a sentence. ~{e}~ needs the ~Display~ trait, and without it you get this:

~~~rust
#[derive(Debug)]
enum KvError {
    Empty,
}

fn main() {
    let e = KvError::Empty;
    println!("error: {e}");
}
~~~

~~~text
error[E0277]: ${'`'}KvError${'`'} doesn't implement ${'`'}std::fmt::Display${'`'}
 --> src/main.rs:8:22
  |
8 |     println!("error: {e}");
  |                      ^^^ ${'`'}KvError${'`'} cannot be formatted with the default formatter
...
~~~

~{e:?}~ would compile, and it would print ~Empty~, which is meant for programmers. Implement ~Display~ for text that a user reads.

You write one ~match~ inside ~fmt~, with a ~write!~ call for each variant. The wording then lives beside the type, and a new variant will not compile until it has a message.

Implementing ~Display~ also gives you ~to_string()~ on the error for free. A test can compare that string with the exact sentence, so a change of wording is something you do on purpose. Keep the data in the variant and the words in ~fmt~: the variant ~NotFound~ carries the code, and only the message decides how to phrase it.

In many languages an error is a string from the start. Here the rest of the program can still match on the variant, and the sentence appears only when a person reads it.`,
task: ['Give `KvError` the messages that support expects', '`empty line`, `unknown command X`, `wrong arguments`, `no code X`'],
starter: ALLOW + COMMAND + String.raw`
impl std::fmt::Display for KvError {
    fn fmt(&self, f: &mut std::fmt::Formatter) -> std::fmt::Result {
        write!(f, "failed")
    }
}

fn main() {
    println!("{}", KvError::Empty);
}
`,
tests: String.raw`#[test]
fn every_error_has_its_message() {
    assert_eq!(KvError::Empty.to_string(), "empty line");
    assert_eq!(KvError::Unknown("PUT".into()).to_string(), "unknown command PUT");
    assert_eq!(KvError::WrongArgs.to_string(), "wrong arguments");
    assert_eq!(KvError::NotFound("CL-9".into()).to_string(), "no code CL-9");
}`,
solution: ALLOW + COMMAND + DISPLAY + String.raw`
fn main() {
    println!("{}", KvError::Empty);
}
`,
hint: '`match self` and bind the text inside `Unknown` and `NotFound`.',
wrong: [['"no code {k}"', '"no code"']],
snippets: [
{ compiles: false, errorCode: 'E0277', code: String.raw`#[derive(Debug)]
enum KvError {
    Empty,
}

fn main() {
    let e = KvError::Empty;
    println!("error: {e}");
}` }] },

{ id: 'kv-carry-on', bin: 'ch12_12_carry_on', title: 'One bad line', type: 'code', kind: 'step', difficulty: 4,
body: String.raw`A script holds many lines, and line two has a typo. Should the other lines still run? With ~?~ inside the loop, the first bad line ends everything:

~~~rust
fn total(lines: &str) -> Result<u32, std::num::ParseIntError> {
    let mut sum = 0;
    for line in lines.lines() {
        sum += line.parse::<u32>()?;
    }
    Ok(sum)
}

fn main() {
    if let Err(e) = total("1\nx\n3") {
        println!("stopped: {e}");
    }
}
~~~

The line with ~3~ was never read. That is right for a sum, where a partial answer is wrong. A command session should report the bad line and carry on.

So keep each line's ~Result~ and ~match~ on it. Success becomes the reply, and an error becomes a line of text:

~~~rust
fn main() {
    let mut out = Vec::new();
    for line in "2\nx".lines() {
        out.push(match line.parse::<u32>() {
            Ok(n) => (n * 2).to_string(),
            Err(e) => format!("error: {e}"),
        });
    }
    println!("{}", out.join("\n"));
}
~~~

~lines()~ splits the text, and ~join~ puts a newline between the replies and none at the end.

The ~match~ is an expression, so it can sit inside the ~push~ call. Both arms must give a ~String~, which forces you to say what a failed line looks like.

> Remember: handle an error at the place where you can do something useful with it.`,
task: ['The depot scale sends one weight in grams per line, and some lines are garbled', 'Rewrite `check` so that each line gets `ok <grams>` or `bad <line>`, joined with newlines'],
starter: String.raw`fn check(weights: &str) -> String {
    let mut out = Vec::new();
    for line in weights.lines() {
        let Ok(grams) = line.parse::<u32>() else {
            return format!("bad {line}");
        };
        out.push(format!("ok {grams}"));
    }
    out.join("\n")
}

fn main() {
    println!("{}", check("250\n9x\n40"));
}
`,
tests: String.raw`#[test]
fn keeps_going_after_a_bad_line() {
    assert_eq!(check("250\n9x\n40"), "ok 250\nbad 9x\nok 40");
}

#[test]
fn handles_no_lines() {
    assert_eq!(check(""), "");
}`,
solution: String.raw`fn check(weights: &str) -> String {
    let mut out = Vec::new();
    for line in weights.lines() {
        out.push(match line.parse::<u32>() {
            Ok(grams) => format!("ok {grams}"),
            Err(_) => format!("bad {line}"),
        });
    }
    out.join("\n")
}

fn main() {
    println!("{}", check("250\n9x\n40"));
}
`,
hint: 'Both outcomes should push a string, and neither should leave the loop.',
wrong: [['out.join("\\n")', 'out.join(" ")']],
snippets: [
{ compiles: true, stdout: 'stopped: invalid digit found in string', code: String.raw`fn total(lines: &str) -> Result<u32, std::num::ParseIntError> {
    let mut sum = 0;
    for line in lines.lines() {
        sum += line.parse::<u32>()?;
    }
    Ok(sum)
}

fn main() {
    if let Err(e) = total("1\nx\n3") {
        println!("stopped: {e}");
    }
}` },
{ compiles: true, stdout: '4\nerror: invalid digit found in string', code: String.raw`fn main() {
    let mut out = Vec::new();
    for line in "2\nx".lines() {
        out.push(match line.parse::<u32>() {
            Ok(n) => (n * 2).to_string(),
            Err(e) => format!("error: {e}"),
        });
    }
    println!("{}", out.join("\n"));
}` }] },

{ id: 'kv-args', bin: 'ch12_16_args', title: 'Words from the command line', type: 'code', kind: 'step', difficulty: 5,
body: String.raw`Pim wants to type ~kv GET CL-4821~ in a terminal. The words after the program name reach your program through ~std::env::args()~, which yields them as strings:

~~~rust
fn main() {
    for arg in std::env::args() {
        println!("{arg}");
    }
}
~~~

The first item is by convention the program name or path, so the words you want start at the second. Forgetting that gives the classic bug where the program's own path is read as the command. ~skip(1)~ passes over one item of an iterator. The documentation warns that the name can be anything, so do not base a security decision on it. ~args()~ also panics if an argument is not valid Unicode.

A function that calls ~env::args()~ itself is hard to test, because a test cannot choose the arguments. Take them as a parameter:

~~~rust
fn first_word(args: impl Iterator<Item = String>) -> Option<String> {
    args.skip(1).next()
}

fn main() {
    println!("{:?}", first_word(std::env::args())); // None with no arguments
}
~~~

~impl Iterator<Item = String>~ means any iterator that yields ~String~ values. ~main~ passes the true arguments, and a test passes a list it wrote.

Missing words are the user's mistake, so return an ~Err~ with a usage line that shows what to type. For flags, defaults and help text, many projects use the ~clap~ crate.`,
task: ['Write `command_line`: join the words after the program name with single spaces, ready for your parser', 'With no such words, return the error `usage: kv <command> [words]`'],
starter: String.raw`fn command_line(args: impl Iterator<Item = String>) -> Result<String, String> {
    let words: Vec<String> = args.collect();
    Ok(words.join(" "))
}

fn main() {
    println!("{:?}", command_line(std::env::args()));
}
`,
tests: String.raw`fn run(words: &[&str]) -> Result<String, String> {
    let mut args = Vec::new();
    for w in words {
        args.push(w.to_string());
    }
    command_line(args.into_iter())
}

#[test]
fn leaves_out_the_program_name() {
    assert_eq!(run(&["kv", "GET", "CL-1"]), Ok("GET CL-1".to_string()));
    assert_eq!(run(&["/usr/bin/kv", "COUNT"]), Ok("COUNT".to_string()));
}

#[test]
fn explains_how_to_call_it() {
    let usage = Err("usage: kv <command> [words]".to_string());
    assert_eq!(run(&["kv"]), usage);
    assert_eq!(run(&[]), usage);
}`,
solution: String.raw`fn command_line(args: impl Iterator<Item = String>) -> Result<String, String> {
    let words: Vec<String> = args.skip(1).collect();
    if words.is_empty() {
        return Err(String::from("usage: kv <command> [words]"));
    }
    Ok(words.join(" "))
}

fn main() {
    println!("{:?}", command_line(std::env::args()));
}
`,
hint: 'Drop one item before you collect, then check whether anything is left.',
wrong: [['args.skip(1)', 'args.skip(0)'], ['words.is_empty()', 'false'], ['words.join(" ")', 'words.concat()']],
snippets: [
{ compiles: true, code: String.raw`fn main() {
    for arg in std::env::args() {
        println!("{arg}");
    }
}` },
{ compiles: true, stdout: 'None', code: String.raw`fn first_word(args: impl Iterator<Item = String>) -> Option<String> {
    args.skip(1).next()
}

fn main() {
    println!("{:?}", first_word(std::env::args()));
}` }] },

{ id: 'kv-file', bin: 'ch12_17_file', title: 'Load the store from a file', type: 'code', kind: 'step', difficulty: 5,
tip: "File access in Rust has no buffer by default. For many small reads or writes, wrap the file in a `BufReader` or `BufWriter`. Source: The Rust Performance Book, by Nicholas Nethercote and others.",
body: String.raw`The store forgets everything when the program ends. To start where you left off, read a file at startup. ~std::fs::read_to_string~ returns the whole file as a ~String~, wrapped in an ~io::Result~. That is a ~Result~ whose error type is ~io::Error~, so ~?~ passes it on:

~~~rust
use std::{fs, io};

fn line_count(path: &str) -> io::Result<usize> {
    let text = fs::read_to_string(path)?;
    Ok(text.lines().count())
}

fn main() {
    println!("{}", line_count("no-such-file").is_err()); // true
}
~~~

One failure is normal here. On the first run there is no file yet, which means an empty store. ~e.kind()~ tells you what went wrong, and ~ErrorKind::NotFound~ is that case. Match on it, and pass every other error on. Treating all errors as "empty" is the dangerous mistake: a file you may not read would look like no data, and a later save could overwrite it.

The path parameter below has the type ~&Path~. It is to paths what ~&str~ is to text, and ~Path::new("kv.txt")~ makes one.

Tests need files of their own. ~std::env::temp_dir()~ gives a directory for temporary files. Tests run at the same time, so give each a different file name and delete the file afterwards. Other users may share that directory, so a production program should create such files with a crate made for it.`,
task: ['Each line of the file is a code, a space and a status', '`load` returns the filled store, or an empty one if the file does not exist', 'Any other read error must reach the caller. Skip lines without a space'],
starter: ALLOW + String.raw`use std::collections::HashMap;
use std::io;
use std::path::Path;

` + STORE.trimStart() + String.raw`
fn load(path: &Path) -> io::Result<Store> {
    Ok(Store::default())
}

fn main() {
    let store = load(Path::new("kv.txt"));
    println!("{}", store.is_ok());
}
`,
solution: ALLOW + String.raw`use std::collections::HashMap;
use std::fs;
use std::io::{self, ErrorKind};
use std::path::Path;

` + STORE.trimStart() + String.raw`
fn load(path: &Path) -> io::Result<Store> {
    let mut store = Store::default();
    let text = match fs::read_to_string(path) {
        Ok(text) => text,
        Err(e) if e.kind() == ErrorKind::NotFound => return Ok(store),
        Err(e) => return Err(e),
    };
    for line in text.lines() {
        if let Some((code, status)) = line.split_once(' ') {
            store.set(code.to_string(), status.to_string());
        }
    }
    Ok(store)
}

fn main() {
    let store = load(Path::new("kv.txt"));
    println!("{}", store.is_ok());
}
`,
tests: String.raw`fn temp(name: &str) -> std::path::PathBuf {
    let file = format!("kv-{}-{name}", std::process::id());
    std::env::temp_dir().join(file)
}

#[test]
fn reads_each_line() {
    let path = temp("lines");
    std::fs::write(&path, "CL-1 sorted\njunk\nCL-2 received\n").unwrap();
    let loaded = load(&path);
    std::fs::remove_file(&path).unwrap();
    let store = loaded.unwrap();
    assert_eq!(store.get("CL-1"), Some("sorted"));
    assert_eq!(store.get("CL-2"), Some("received"));
    assert_eq!(store.len(), 2);
}

#[test]
fn a_missing_file_is_an_empty_store() {
    let store = load(&temp("missing")).unwrap();
    assert_eq!(store.len(), 0);
}

#[test]
fn other_errors_are_passed_on() {
    let path = temp("folder");
    std::fs::create_dir_all(&path).unwrap();
    let loaded = load(&path);
    std::fs::remove_dir(&path).unwrap();
    assert!(loaded.is_err());
}`,
hint: 'Match on the result of the read. A guard with `e.kind()` picks out the one error that is fine, and `split_once` cuts each line.',
wrong: [['Err(e) if e.kind() == ErrorKind::NotFound =>', 'Err(_) =>'], ['ErrorKind::NotFound =>', 'ErrorKind::PermissionDenied =>'], ["line.split_once(' ')", "line.split_once(',')"]],
snippets: [
{ compiles: true, stdout: 'true', code: String.raw`use std::{fs, io};

fn line_count(path: &str) -> io::Result<usize> {
    let text = fs::read_to_string(path)?;
    Ok(text.lines().count())
}

fn main() {
    println!("{}", line_count("no-such-file").is_err());
}` }] },

{ id: 'kv-dir', bin: 'ch12_18_dir', title: 'Find the store files', type: 'code', kind: 'step', difficulty: 5,
body: String.raw`Each depot now has its own store file, such as ~north.kv~, and the program has to find them all.

~&Path~ is a borrowed path and ~PathBuf~ owns one, like ~&str~ and ~String~. ~join~ adds a part and returns a new ~PathBuf~, using the separator of the system:

~~~rust
use std::path::{Path, PathBuf};

fn main() {
    let data: &Path = Path::new("data");
    let file: PathBuf = data.join("north.kv");
    println!("{}", file.display()); // data/north.kv
}
~~~

If the part you join is an absolute path, it replaces the base, so check names that come from outside.

~extension()~ gives what follows the last dot of the file name, without the dot. It returns ~Option<&OsStr>~: there may be none, and a file name need not be valid Unicode. So a plain string does not fit:

~~~text
error[E0308]: mismatched types
 --> src/main.rs:5:45
  |
5 |     println!("{}", path.extension() == Some("kv"));
  |                                        ---- ^^^^ expected ${'`'}&OsStr${'`'}, found ${'`'}&str${'`'}
...
~~~

~OsStr::new("kv")~ makes the matching type.

~std::fs::read_dir~ lists a directory. The call can fail, and so can each item, so there are two results to handle:

~~~rust
fn main() -> std::io::Result<()> {
    for entry in std::fs::read_dir(".")? {
        println!("{}", entry?.path().display());
    }
    Ok(())
}
~~~

The order of the items is not fixed and depends on the system. Sort them if the order matters.`,
task: ['Write `store_files`: return the paths in `dir` whose extension is `kv`, sorted', 'A directory that cannot be read is an error'],
starter: String.raw`use std::io;
use std::path::{Path, PathBuf};

fn store_files(dir: &Path) -> io::Result<Vec<PathBuf>> {
    Ok(Vec::new())
}

fn main() {
    println!("{}", store_files(Path::new(".")).is_ok());
}
`,
expected: 'true',
tests: String.raw`fn temp_dir_with(name: &str, files: &[&str]) -> PathBuf {
    let dir = std::env::temp_dir().join(format!("kv-dir-{}-{name}", std::process::id()));
    std::fs::create_dir_all(&dir).unwrap();
    for file in files {
        std::fs::write(dir.join(file), "").unwrap();
    }
    dir
}

#[test]
fn finds_the_store_files_in_order() {
    let files = [
        "west.kv", "east.kv", "notes.txt", "south.kv", "kv", "oldkv",
        "north.kv", "east.kv.bak", "hub.kv", "airport.kv", "central.kv",
    ];
    let dir = temp_dir_with("mixed", &files);
    let found = store_files(&dir);
    std::fs::remove_dir_all(&dir).unwrap();
    let names = ["airport", "central", "east", "hub", "north", "south", "west"];
    let want: Vec<PathBuf> = names.iter().map(|n| dir.join(format!("{n}.kv"))).collect();
    assert_eq!(found.unwrap(), want);
}

#[test]
fn may_find_nothing() {
    let dir = temp_dir_with("none", &["notes.txt"]);
    let found = store_files(&dir);
    std::fs::remove_dir_all(&dir).unwrap();
    assert!(found.unwrap().is_empty());
}

#[test]
fn a_missing_directory_is_an_error() {
    let dir = temp_dir_with("gone", &[]);
    std::fs::remove_dir(&dir).unwrap();
    assert!(store_files(&dir).is_err());
}`,
solution: String.raw`use std::ffi::OsStr;
use std::fs;
use std::io;
use std::path::{Path, PathBuf};

fn store_files(dir: &Path) -> io::Result<Vec<PathBuf>> {
    let mut files = Vec::new();
    for entry in fs::read_dir(dir)? {
        let path = entry?.path();
        if path.extension() == Some(OsStr::new("kv")) {
            files.push(path);
        }
    }
    files.sort();
    Ok(files)
}

fn main() {
    println!("{}", store_files(Path::new(".")).is_ok());
}
`,
hint: 'Collect the matching paths in a vector while you walk the directory, then put the vector in order.',
wrong: [['files.sort();', ''], ['OsStr::new("kv")', 'OsStr::new(".kv")'], ['fs::read_dir(dir)?', 'fs::read_dir(dir).into_iter().flatten()']],
snippets: [
{ compiles: true, stdout: 'data/north.kv', code: String.raw`use std::path::{Path, PathBuf};

fn main() {
    let data: &Path = Path::new("data");
    let file: PathBuf = data.join("north.kv");
    println!("{}", file.display());
}` },
{ compiles: false, errorCode: 'E0308', code: String.raw`use std::path::Path;

fn main() {
    let path = Path::new("north.kv");
    println!("{}", path.extension() == Some("kv"));
}` },
{ compiles: true, code: String.raw`fn main() -> std::io::Result<()> {
    for entry in std::fs::read_dir(".")? {
        println!("{}", entry?.path().display());
    }
    Ok(())
}` }] },

{ id: 'kv-hook', bin: 'ch12_19_hook', title: 'Call another program', type: 'code', kind: 'step', difficulty: 6,
body: String.raw`Pim wants a notice when a status changes, and another team already has a program that sends it. ~std::process::Command~ starts programs. ~new~ names one, ~arg~ adds one argument, ~args~ adds a list, and ~output~ runs it and waits.

~~~rust
use std::process::Command;

fn main() -> std::io::Result<()> {
    let out = Command::new("echo").arg("CL-1; echo $HOME").output()?;
    print!("{}", String::from_utf8_lossy(&out.stdout)); // CL-1; echo $HOME
    Ok(())
}
~~~

No shell stands between your program and ~echo~, so ~;~ and ~$~ arrive as ordinary characters. Each argument stays one argument, spaces included. If you start a shell and paste the status into its command line, you lose this, and text typed by a stranger can run commands.

One risk remains. A value that starts with ~-~ may be read as an option by the program you call. Check such values before you pass them on.

The result holds ~stdout~ and ~stderr~ as bytes, which ~from_utf8_lossy~ turns into text, and a ~status~. The common mistake is to think that ~?~ covers failure. It reports trouble such as a program that cannot be started. A program that runs and then fails still gives ~Ok~:

~~~rust
use std::process::Command;

fn main() -> std::io::Result<()> {
    let out = Command::new("false").output()?;
    println!("{}", out.status.success()); // false
    Ok(())
}
~~~

> Remember: pass each value as its own argument, and check the status.`,
task: ['Write `run_hook`: run `program` with each item of `args` as one argument, and return what it prints to standard output', 'If it cannot be started, return `cannot start <program>`', 'If it ends unsuccessfully, return `<program> failed`'],
starter: String.raw`fn run_hook(program: &str, args: &[&str]) -> Result<String, String> {
    Ok(String::new())
}

fn main() {
    println!("{:?}", run_hook("echo", &["CL-4821", "sorted"]));
}
`,
expected: 'Ok("CL-4821 sorted\\n")',
tests: String.raw`#[test]
fn passes_each_value_unchanged() {
    let args = ["[%s]", "CL-1", "left at depot", "$HOME; echo hi", "*"];
    let want = "[CL-1][left at depot][$HOME; echo hi][*]";
    assert_eq!(run_hook("printf", &args), Ok(want.to_string()));
}

#[test]
fn success_may_print_nothing() {
    assert_eq!(run_hook("true", &[]), Ok(String::new()));
}

#[test]
fn a_failing_program_is_an_error() {
    assert_eq!(run_hook("false", &[]), Err("false failed".to_string()));
}

#[test]
fn a_missing_program_is_an_error() {
    let want = Err("cannot start no-such-crateline-hook".to_string());
    assert_eq!(run_hook("no-such-crateline-hook", &[]), want);
}`,
solution: String.raw`use std::process::Command;

fn run_hook(program: &str, args: &[&str]) -> Result<String, String> {
    let out = Command::new(program)
        .args(args)
        .output()
        .map_err(|_| format!("cannot start {program}"))?;
    if !out.status.success() {
        return Err(format!("{program} failed"));
    }
    Ok(String::from_utf8_lossy(&out.stdout).into_owned())
}

fn main() {
    println!("{:?}", run_hook("echo", &["CL-4821", "sorted"]));
}
`,
hint: 'Turn the start error into your message first. Then look at the status before you read the output, and call `into_owned` on the text to get a `String`.',
wrong: [['.args(args)', '.arg(args.join(" "))'], ['!out.status.success()', 'false'], ['&out.stdout', '&out.stderr']],
snippets: [
{ compiles: true, stdout: 'CL-1; echo $HOME', code: String.raw`use std::process::Command;

fn main() -> std::io::Result<()> {
    let out = Command::new("echo").arg("CL-1; echo $HOME").output()?;
    print!("{}", String::from_utf8_lossy(&out.stdout));
    Ok(())
}` },
{ compiles: true, stdout: 'false', code: String.raw`use std::process::Command;

fn main() -> std::io::Result<()> {
    let out = Command::new("false").output()?;
    println!("{}", out.status.success());
    Ok(())
}` }] },

{ id: 'kv-run', bin: 'ch12_13_run_script', title: 'Run a script', type: 'code', kind: 'step', difficulty: 6,
body: String.raw`The last piece drives the others. ~parse(line).and_then(|cmd| execute(&mut store, cmd))~ runs the second only when the first succeeds. Both use ~KvError~, so the types line up.

![The pieces of the store, with the script loop highlighted](fig:store-run)

~run~ takes text and returns text, so one test can drive the whole store with a short script. The finer cases are already covered by the tests of each part. The store is created inside ~run~, so two tests never share data. Reading arguments, files or the keyboard belongs in ~main~, which passes plain text to ~run~ and keeps it testable.

### Where to go next

| Chapter | What it adds |
| --- | --- |
| Advanced traits | associated types and more expressive bounds |
| Ownership tools in depth | more ways to share and hand over data |
| Macros | code that writes code |
| Unsafe Rust | what you may do past the compiler's checks, and your duties |
| Async from the inside | how futures make progress |
| Concurrency in depth | sharing state between threads safely and well |
| Performance and API design | measuring, and designing for callers |
| Project: concurrent store | this store, used by many threads at once |

The last one returns to the choices you made here. Ask yourself which method needs ~&mut self~, because that decides which threads must wait.`,
task: ['`run(script)` returns one reply per line that is not blank, joined with newlines', 'An error replies `error: <message>` and the script carries on', 'The store lives for the whole script'],
extra: ['Add a `KEYS` command that replies with the codes in sorted order', 'Put the line number in front of each error message', 'Read commands from standard input in `main`, one line at a time'],
starter: ALLOW + USE + COMMAND + PARSE + STORE + EXECUTE + DISPLAY + String.raw`
fn run(script: &str) -> String {
    String::new()
}
` + runMain,
solution: ALLOW + USE + COMMAND + PARSE + STORE + EXECUTE + DISPLAY + String.raw`
fn run(script: &str) -> String {
    let mut store = Store::default();
    let mut out = Vec::new();
    for line in script.lines().filter(|l| !l.trim().is_empty()) {
        let result = parse(line).and_then(|cmd| execute(&mut store, cmd));
        out.push(match result {
            Ok(reply) => reply,
            Err(e) => format!("error: {e}"),
        });
    }
    out.join("\n")
}
` + runMain,
expected: 'OK\nsorted\nerror: no code CL-9\n1',
tests: String.raw`#[test]
fn runs_a_session() {
    let script = "SET a received\nSET b sorted\nDEL a\nCOUNT\nGET b";
    assert_eq!(run(script), "OK\nOK\nOK\n1\nsorted");
}

#[test]
fn keeps_going_after_errors() {
    let script = "PUT a\nSET a\nGET a\nSET a loaded\nGET a";
    let want = "error: unknown command PUT\nerror: wrong arguments\nerror: no code a\nOK\nloaded";
    assert_eq!(run(script), want);
}

#[test]
fn skips_blank_lines() {
    assert_eq!(run("\n  \nCOUNT\n\n"), "0");
    assert_eq!(run(""), "");
}`,
hint: 'Skip blank lines before parsing, create the store before the loop, and match each combined result.',
wrong: [['.filter(|l| !l.trim().is_empty())', ''], ['format!("error: {e}")', 'format!("{e}")']] }
],

challenges: [
{ id: 'kv-long-status', bin: 'ch12_14_long_status', title: 'Statuses with spaces', type: 'code', kind: 'challenge', difficulty: 7,
body: String.raw`Pim needs statuses such as ~left at depot~, and a listing for one area.

Your job is to write ~run~. ~SET code status...~ stores all remaining words, joined by single spaces. ~GET code~ replies with the status. ~LIST prefix~ replies with one ~code: status~ line for each code that starts with the prefix, sorted by code, or ~none~. ~SET~ replies ~OK~. A missing code, a wrong word count or an unknown name replies ~error~. Names ignore case, and blank lines give no reply.

~~~rust
fn run(script: &str) -> String
~~~

~~~text
set CL-2 left  at depot    -> OK
LIST CL                    -> CL-2: left at depot
~~~`,
starter: String.raw`fn run(script: &str) -> String {
    todo!()
}

fn main() {
    println!("{}", run("SET CL-4821 left at depot\nLIST CL"));
}
`,
tests: String.raw`#[test]
fn stores_a_long_status() {
    assert_eq!(run("SET CL-1 left at depot\nGET CL-1"), "OK\nleft at depot");
}

#[test]
fn squeezes_extra_spaces() {
    assert_eq!(run("set CL-1   in    van \nget CL-1"), "OK\nin van");
}

#[test]
fn lists_sorted_by_code() {
    let got = run("SET CL-3 c\nSET CL-1 a\nSET CL-2 b\nLIST CL");
    assert_eq!(got, "OK\nOK\nOK\nCL-1: a\nCL-2: b\nCL-3: c");
}

#[test]
fn filters_by_prefix() {
    let got = run("SET LOC-1 here\nSET CL-1 gone\nLIST LOC");
    assert_eq!(got, "OK\nOK\nLOC-1: here");
}

#[test]
fn an_empty_list_says_none() {
    assert_eq!(run("LIST CL"), "none");
}

#[test]
fn a_status_is_required() {
    assert_eq!(run("SET CL-1\nGET CL-1"), "error\nerror");
}

#[test]
fn rejects_bad_lines_and_carries_on() {
    assert_eq!(run("PUT a b\nGET a b\nLIST\nSET a ok"), "error\nerror\nerror\nOK");
}

#[test]
fn skips_blank_lines() {
    assert_eq!(run("\n \n"), "");
}`,
solution: String.raw`use std::collections::BTreeMap;

fn run(script: &str) -> String {
    let mut store: BTreeMap<String, String> = BTreeMap::new();
    let mut out = Vec::new();
    for line in script.lines() {
        let words: Vec<&str> = line.split_whitespace().collect();
        let Some((name, args)) = words.split_first() else {
            continue;
        };
        let reply = match (name.to_uppercase().as_str(), args) {
            ("SET", [code, first, rest @ ..]) => {
                let mut status = first.to_string();
                for word in rest {
                    status.push(' ');
                    status.push_str(word);
                }
                store.insert(code.to_string(), status);
                String::from("OK")
            }
            ("GET", [code]) => match store.get(*code) {
                Some(status) => status.clone(),
                None => String::from("error"),
            },
            ("LIST", [prefix]) => {
                let found: Vec<String> = store
                    .iter()
                    .filter(|(code, _)| code.starts_with(prefix))
                    .map(|(code, status)| format!("{code}: {status}"))
                    .collect();
                if found.is_empty() {
                    String::from("none")
                } else {
                    found.join("\n")
                }
            }
            _ => String::from("error"),
        };
        out.push(reply);
    }
    out.join("\n")
}

fn main() {
    println!("{}", run("SET CL-4821 left at depot\nLIST CL"));
}
`,
hint: 'A pattern like `[code, first, rest @ ..]` needs at least one status word. A `BTreeMap` iterates in key order.',
wrong: [['code.starts_with(prefix)', 'code.contains("")'], ["status.push(' ');", '']] },

{ id: 'kv-undo', bin: 'ch12_15_undo', title: 'Undo a bad scan', type: 'code', kind: 'challenge', difficulty: 7,
body: String.raw`Couriers sometimes scan the wrong parcel, so Pim wants to take changes back.

Write ~run~ with the commands ~SET code status~, ~GET code~, ~DEL code~ and ~UNDO~. ~SET~, ~DEL~ and ~UNDO~ reply ~OK~, and ~GET~ replies with the status. ~UNDO~ reverses the latest change that succeeded and was not yet undone. Repeated calls go further back. A missing code, nothing to undo or a bad line replies ~error~, and failed commands are never undone. Command names are in capitals.

~~~rust
fn run(script: &str) -> String
~~~

~~~text
SET CL-1 sorted    -> OK
SET CL-1 lost      -> OK
UNDO               -> OK
GET CL-1           -> sorted
~~~`,
starter: String.raw`fn run(script: &str) -> String {
    todo!()
}

fn main() {
    println!("{}", run("SET CL-4821 sorted\nUNDO\nGET CL-4821"));
}
`,
tests: String.raw`#[test]
fn sets_and_reads() {
    assert_eq!(run("SET a x\nGET a"), "OK\nx");
}

#[test]
fn undo_restores_the_earlier_status() {
    assert_eq!(run("SET a x\nSET a y\nUNDO\nGET a"), "OK\nOK\nOK\nx");
}

#[test]
fn undo_of_a_first_set_removes_the_code() {
    assert_eq!(run("SET a x\nUNDO\nGET a"), "OK\nOK\nerror");
}

#[test]
fn undo_brings_back_a_deleted_code() {
    assert_eq!(run("SET a x\nDEL a\nUNDO\nGET a"), "OK\nOK\nOK\nx");
}

#[test]
fn goes_back_several_changes() {
    let got = run("SET a 1\nSET b 2\nSET a 3\nUNDO\nUNDO\nGET a\nGET b");
    assert_eq!(got, "OK\nOK\nOK\nOK\nOK\n1\nerror");
}

#[test]
fn nothing_to_undo_is_an_error() {
    assert_eq!(run("UNDO\nSET a x\nUNDO\nUNDO"), "error\nOK\nOK\nerror");
}

#[test]
fn failed_commands_are_not_recorded() {
    assert_eq!(run("SET a x\nDEL b\nSET a\nUNDO\nGET a"), "OK\nerror\nerror\nOK\nerror");
}`,
solution: String.raw`use std::collections::HashMap;

fn run(script: &str) -> String {
    let mut store: HashMap<&str, &str> = HashMap::new();
    let mut history: Vec<(&str, Option<&str>)> = Vec::new();
    let mut out = Vec::new();
    for line in script.lines() {
        let words: Vec<&str> = line.split_whitespace().collect();
        let reply = match words.as_slice() {
            ["SET", code, status] => {
                history.push((code, store.insert(code, status)));
                "OK"
            }
            ["GET", code] => store.get(code).copied().unwrap_or("error"),
            ["DEL", code] => match store.remove(code) {
                Some(old) => {
                    history.push((code, Some(old)));
                    "OK"
                }
                None => "error",
            },
            ["UNDO"] => match history.pop() {
                Some((code, Some(old))) => {
                    store.insert(code, old);
                    "OK"
                }
                Some((code, None)) => {
                    store.remove(code);
                    "OK"
                }
                None => "error",
            },
            _ => "error",
        };
        out.push(reply);
    }
    out.join("\n")
}

fn main() {
    println!("{}", run("SET CL-4821 sorted\nUNDO\nGET CL-4821"));
}
`,
hint: 'For each change, remember the code and what it held before, which may be nothing. `insert` and `remove` both return that old value.',
wrong: [['store.remove(code);\n                    "OK"', '"OK"'], ['history.push((code, Some(old)));', '']] }
]
} satisfies Chapter;
