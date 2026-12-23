import type { Chapter } from '../../src/lib/course/types.ts';

export default {
id: 'ch14', title: 'Ownership tools in depth', summary: 'Deref, Cow, shared mutation, variance, weak references and arenas.',
lessons: [

{ id: 'deref', bin: 'ch14_01_deref', title: 'Deref and coercion', type: 'quiz', kind: 'step', difficulty: 6,
body: String.raw`This function asks for a ~&str~, and the argument is a reference to a ~Box~ that holds a ~String~. It compiles anyway:

~~~rust
fn greet(name: &str) {
    println!("hello {name}");
}

fn main() {
    let boxed = Box::new(String::from("Ada"));
    greet(&boxed);
}
~~~

Two conversions happened on the way, and you wrote neither of them. Rust converts very little by itself, so it pays to know where this one applies.

A **smart pointer** is a value that owns data and acts like a reference to it. ~Box~, ~Rc~ and ~String~ are examples. What lets them act that way is the trait ~std::ops::Deref~:

~~~rust
pub trait Deref {
    type Target: ?Sized;
    fn deref(&self) -> &Self::Target;
}
~~~

~Target~ is an associated type, as in the Advanced traits chapter. For ~Box<String>~ it is ~String~, and for ~String~ it is ~str~.

When a ~&Box<String>~ arrives where a ~&str~ is expected, the compiler calls ~deref~ as many times as it takes: first to ~&String~, then to ~&str~. This is **deref coercion**. It happens while compiling, and it only applies to references.`,
question: 'What does this print?',
code: 'let name = std::rc::Rc::new(String::from("Kim"));\nprintln!("{}", first(&name));',
options: ['`K`', '`Kim`', 'A compile error', '`?`'],
answer: 0,
explain: '`first` takes a `&str` and returns its first character. `&Rc<String>` coerces to `&str` in two steps.',
why: [null, '`first` returns one character.', '`Rc<String>` dereferences to `String`, which dereferences to `str`.', 'The text is not empty.'],
more: [
{ question: 'Why does `vec.first()` work on a `Vec<u8>`?', options: ['`Vec` copies all slice methods into itself', '`first` is defined for every type', '`Vec<u8>` dereferences to `[u8]`, where `first` is defined', 'The compiler clones the vector into an array'], answer: 2, why: ['No copies are needed.', 'It belongs to slices.', null, 'Nothing is cloned by a method call.'], explain: 'The dot operator follows `Deref` until it finds the method.' }],
snippets: [
{ compiles: true, stdout: 'hello Ada', code: String.raw`fn greet(name: &str) {
    println!("hello {name}");
}

fn main() {
    let boxed = Box::new(String::from("Ada"));
    greet(&boxed);
}` },
{ compiles: true, stdout: 'K', code: String.raw`fn first(s: &str) -> char {
    s.chars().next().unwrap_or('?')
}

fn main() {
    let name = std::rc::Rc::new(String::from("Kim"));
    println!("{}", first(&name));
}` }] },

{ id: 'deref-own', bin: 'ch14_02_deref_wrapper', title: 'Join the chain', type: 'code', kind: 'step', difficulty: 6,
body: String.raw`The dot operator searches along the same chain. ~boxed.len()~ finds no ~len~ on ~Box~, so it looks at ~String~, then at ~str~. That is why a ~Vec<T>~ has all the methods of a slice, such as ~iter~ and ~first~. You can join the chain with your own type:

~~~rust
use std::ops::Deref;

struct Username(String);

impl Deref for Username {
    type Target = str;
    fn deref(&self) -> &str {
        &self.0
    }
}

fn main() {
    let user = Username(String::from("ada"));
    println!("{} {}", user.len(), user.to_uppercase()); // 3 ADA
}
~~~

~len~ and ~to_uppercase~ are methods of ~str~. ~user~ now offers them without one forwarding method.

~DerefMut~ is the partner trait for ~&mut~. Leaving it out, as here, means that outsiders can read the name but not edit it.

A reader sees ~user.len()~ and expects a plain method call. So ~deref~ must be cheap and must not fail, with no lock taken, no file read and no panic. If getting at the inner value needs work, give the method a name such as ~load~ or ~lock~.

> Remember: ~&Wrapper~ turns into ~&Target~ wherever the types ask for it.`,
task: ['Every `TrackingCode` should offer the reading methods of text', 'Implement `Deref` with `str` as the target'],
starterError: 'E0599',
starter: String.raw`struct TrackingCode(String);

fn is_local(code: &TrackingCode) -> bool {
    code.starts_with("LOC-")
}

fn main() {
    println!("{}", is_local(&TrackingCode("LOC-17".into())));
}
`,
tests: String.raw`#[test]
fn text_methods_work() {
    let code = TrackingCode("CL-4821".into());
    assert!(!is_local(&code));
    assert!(is_local(&TrackingCode("LOC-17".into())));
    assert_eq!(code.len(), 7);
}`,
solution: String.raw`use std::ops::Deref;

struct TrackingCode(String);

impl Deref for TrackingCode {
    type Target = str;
    fn deref(&self) -> &str {
        &self.0
    }
}

fn is_local(code: &TrackingCode) -> bool {
    code.starts_with("LOC-")
}

fn main() {
    println!("{}", is_local(&TrackingCode("LOC-17".into())));
}
`,
hint: 'Set `type Target` and return a reference to the field.',
wrong: [['&self.0\n', '""\n']],
snippets: [
{ compiles: true, stdout: '3 ADA', code: String.raw`use std::ops::Deref;

struct Username(String);

impl Deref for Username {
    type Target = str;
    fn deref(&self) -> &str {
        &self.0
    }
}

fn main() {
    let user = Username(String::from("ada"));
    println!("{} {}", user.len(), user.to_uppercase());
}` }] },

{ id: 'deref-limits', bin: 'ch14_03_coercion_stops', title: 'Where coercion stops', type: 'code', kind: 'step', difficulty: 7,
tip: "Do not implement `Deref` to imitate inheritance. Keep it for types that act as pointers, and forward the few methods you need by hand. Source: Rust API Guidelines, C-DEREF.",
body: String.raw`Coercion happens only where the compiler already knows the target type: a function argument, a typed ~let~, or a struct field. It does not apply when a type parameter is still open.

A generic ~fn show<T: Display>(value: &T)~ receives your wrapper as it is. It asks whether the wrapper itself has ~Display~, and fails if it does not, although the target has it. Writing ~&*user~ asks for the target by hand, and ~&**boxed~ goes two steps:

~~~rust
fn main() {
    let boxed = Box::new(String::from("Ada"));
    let name: &str = &boxed;
    let by_hand: &str = &**boxed;
    println!("{name} {by_hand}");
}
~~~

C++ lets a class convert itself to other types in many ways, and the reader has to find them all. Rust offers this one route, through one trait, and only between references.

~~~predict
You have ~fn total(v: &[u32])~ and ~let list = vec![1, 2];~. Does ~total(&list)~ compile?
---
Yes, it compiles. ~Vec<u32>~ dereferences to ~[u32]~, so ~&list~ coerces to a slice. This is why parameters are written as slices.
~~~`,
task: ['The print queue takes anything that can be displayed, and `Code` cannot', 'Fix the call in `print_code` without adding an impl for `Code`'],
starterError: 'E0277',
starter: String.raw`use std::fmt::Display;
use std::ops::Deref;

struct Code(String);

impl Deref for Code {
    type Target = String;
    fn deref(&self) -> &String {
        &self.0
    }
}

fn slip<T: Display>(value: &T) -> String {
    format!("[{value}]")
}

fn print_code(code: &Code) -> String {
    slip(code)
}

fn main() {
    println!("{}", print_code(&Code("CL-4821".into())));
}
`,
tests: String.raw`#[test]
fn prints_the_code() {
    assert_eq!(print_code(&Code("CL-1".into())), "[CL-1]");
}`,
solution: String.raw`use std::fmt::Display;
use std::ops::Deref;

struct Code(String);

impl Deref for Code {
    type Target = String;
    fn deref(&self) -> &String {
        &self.0
    }
}

fn slip<T: Display>(value: &T) -> String {
    format!("[{value}]")
}

fn print_code(code: &Code) -> String {
    slip(&**code)
}

fn main() {
    println!("{}", print_code(&Code("CL-4821".into())));
}
`,
hint: '`code` is already a reference. Go through it to the wrapper, then to the target, and borrow that.',
wrong: [['slip(&**code)', 'slip(&String::new())']],
snippets: [
{ compiles: true, stdout: 'Ada Ada', code: String.raw`fn main() {
    let boxed = Box::new(String::from("Ada"));
    let name: &str = &boxed;
    let by_hand: &str = &**boxed;
    println!("{name} {by_hand}");
}` }] },

{ id: 'deref-owned', bin: 'ch14_04_deref_owned', title: 'A reference, not the value', type: 'code', kind: 'step', difficulty: 6,
body: String.raw`Coercion gives references only. This line asks for the value itself:

~~~rust
use std::ops::Deref;

struct Username(String);

impl Deref for Username {
    type Target = String;
    fn deref(&self) -> &String {
        &self.0
    }
}

fn main() {
    let user = Username(String::from("ada"));
    let name: String = *user;
    println!("{name}");
}
~~~

~~~text
error[E0507]: cannot move out of dereference of ${'`'}Username${'`'}
  --> src/main.rs:14:24
...
~~~

~*user~ means ~*user.deref()~. ~deref~ returns a reference, and you cannot move a ~String~ out from behind one.

- Write ~user.clone()~: choose this when you need a second ~String~.
- Write ~user.0~: choose this when you own the wrapper and are done with it.

Implement ~Deref~ for types that are pointers or thin wrappers. Do not use it to imitate inheritance: a ~Manager~ that dereferences to ~Employee~ gains methods by surprise. A newtype made to keep two ids apart should not implement it either, because it lets one pass as a plain value again.

The test is simple. Ask whether every method of the target makes sense on your type. If some would be surprising or wrong, forward the few you want by hand instead.`,
task: ['Billing is done with the wrapper and wants the owned reference back', 'Fix `unwrap_reference` so that it compiles, without cloning'],
starterError: 'E0507',
starter: String.raw`use std::ops::Deref;

struct Reference(String);

impl Deref for Reference {
    type Target = String;
    fn deref(&self) -> &String {
        &self.0
    }
}

fn unwrap_reference(wrapper: Reference) -> String {
    *wrapper
}

fn main() {
    println!("{}", unwrap_reference(Reference("INV-204".into())));
}
`,
tests: String.raw`#[test]
fn hands_back_the_text() {
    assert_eq!(unwrap_reference(Reference("INV-7".into())), "INV-7");
}`,
solution: String.raw`use std::ops::Deref;

struct Reference(String);

impl Deref for Reference {
    type Target = String;
    fn deref(&self) -> &String {
        &self.0
    }
}

fn unwrap_reference(wrapper: Reference) -> String {
    wrapper.0
}

fn main() {
    println!("{}", unwrap_reference(Reference("INV-204".into())));
}
`,
hint: 'The function owns the wrapper, so it may take the field out directly.',
wrong: [['wrapper.0\n}', 'String::new()\n}']],
snippets: [
{ compiles: false, errorCode: 'E0507', code: String.raw`use std::ops::Deref;

struct Username(String);

impl Deref for Username {
    type Target = String;
    fn deref(&self) -> &String {
        &self.0
    }
}

fn main() {
    let user = Username(String::from("ada"));
    let name: String = *user;
    println!("{name}");
}` }] },

{ id: 'cow', bin: 'ch14_05_cow', title: 'Cow: copy only when needed', type: 'code', kind: 'step', difficulty: 7,
body: String.raw`A function replaces backslashes in a path. Most paths need no change, so returning the input itself would be best:

~~~rust
fn normalize(path: &str) -> &str {
    if path.contains('\\') {
        let fixed = path.replace('\\', "/");
        return &fixed;
    }
    path
}

fn main() {
    println!("{}", normalize(r"a\b"));
}
~~~

~~~text
error[E0515]: cannot return reference to local variable ${'`'}fixed${'`'}
 --> src/main.rs:4:16
...
~~~

~fixed~ is dropped on return, so the reference would dangle. Returning ~String~ compiles, but it allocates even when nothing changed.

~Cow~ stands for **clone on write**. It is an enum from ~std::borrow~:

| Variant | Holds | Cost to create |
| --- | --- | --- |
| ~Cow::Borrowed~ | a ~&str~ that someone else owns | no allocation |
| ~Cow::Owned~ | a ~String~ of its own | one allocation |

![A borrowed Cow points into the caller's text. Calling to_mut makes its own copy first.](fig:cow-states)

The ~'_~ in ~Cow<'_, str>~ says that the result may borrow from an argument. It is a lifetime, and the compiler works out which one.

So one return type covers both paths, and the caller who never gets a changed path never pays for a copy.`,
task: ['Scanners send hub paths with `\\` or `/`', '`normalize(path)` turns every `\\` into `/`', 'When the path has no `\\`, return the input itself without allocating'],
extra: ['Also collapse `//` into `/`, still borrowing when nothing changes'],
starter: String.raw`use std::borrow::Cow;

fn normalize(path: &str) -> Cow<'_, str> {
    Cow::Owned(path.to_string())
}

fn main() {
    println!("{}", normalize(r"north\bay\3"));
}
`,
expected: 'north/bay/3',
tests: String.raw`#[test]
fn replaces_every_backslash() {
    assert_eq!(normalize(r"a\b\c"), "a/b/c");
}

#[test]
fn clean_paths_are_borrowed() {
    assert!(matches!(normalize("a/b"), Cow::Borrowed("a/b")));
    assert!(matches!(normalize(""), Cow::Borrowed("")));
}

#[test]
fn changed_paths_are_owned() {
    assert!(matches!(normalize(r"a\b"), Cow::Owned(_)));
}`,
solution: String.raw`use std::borrow::Cow;

fn normalize(path: &str) -> Cow<'_, str> {
    if path.contains('\\') {
        Cow::Owned(path.replace('\\', "/"))
    } else {
        Cow::Borrowed(path)
    }
}

fn main() {
    println!("{}", normalize(r"north\bay\3"));
}
`,
hint: 'Test for the character first, then pick the variant.',
wrong: [["path.replace('\\\\', \"/\")", "path.replacen('\\\\', \"/\", 1)"]],
snippets: [
{ compiles: false, errorCode: 'E0515', code: String.raw`fn normalize(path: &str) -> &str {
    if path.contains('\\') {
        let fixed = path.replace('\\', "/");
        return &fixed;
    }
    path
}

fn main() {
    println!("{}", normalize(r"a\b"));
}` }] },

{ id: 'cow-reading', bin: 'ch14_06_reading_a_cow', title: 'Reading a Cow', type: 'quiz', kind: 'step', difficulty: 6,
body: String.raw`~Cow<'_, str>~ dereferences to ~str~, so callers read it as they read any text:

~~~rust
use std::borrow::Cow;

fn censor(text: &str) -> Cow<'_, str> {
    if text.contains("secret") {
        Cow::Owned(text.replace("secret", "***"))
    } else {
        Cow::Borrowed(text)
    }
}

fn main() {
    let a = censor("hello");
    let b = censor("the secret key");
    println!("{a} | {b}");
    println!("{}", matches!(a, Cow::Borrowed(_))); // true
}
~~~

~censor~ allocates only on the path that changes the text. ~a~ is the caller's own five bytes, while ~b~ is a new string. The caller can print either, compare it and pass it to any function that wants ~&str~, without asking which case they got.

In garbage-collected languages, ~replace~ often returns the original object when nothing matched, and you never see it. Rust states it in the type, so a caller knows that allocation is possible but not certain.

A ~Cow~ can also live in a struct, as in ~struct Field<'a> { text: Cow<'a, str> }~. A parser can then hand out fields that point into the input, except for the few that needed changes. The input must stay alive as long as the fields do.

~Cow~ is worth its extra noise in parsers, escaping and normalising, where the common case is "leave it alone". It also works for ~[u8]~ and paths.`,
question: 'Which function gains the most from returning `Cow<str>`?',
options: ['One that changes every input', 'One that changes about one input in a thousand', 'One that always returns a fixed literal', 'One whose callers always store a `String`'],
answer: 1,
explain: 'Most calls borrow and allocate nothing, and the rare one can still own its result.',
why: ['It always needs a `String`, so return that.', null, 'A `&str` with a static lifetime is enough.', 'They turn it into a `String` anyway.'],
more: [
{ question: 'What must a caller do to keep a `Cow` result after the input is gone?', options: ['Call `into_owned`', 'Call `deref`', 'Match on `Cow::Borrowed` only', 'Nothing at all'], answer: 0, why: [null, 'That gives another reference into the same text.', 'A borrowed value is the one that cannot outlive the input.', 'The compiler ties the result to the input.'], explain: '`into_owned` returns a `String`, copying only if the value was still borrowed.' }],
snippets: [
{ compiles: true, stdout: 'hello | the *** key\ntrue', code: String.raw`use std::borrow::Cow;

fn censor(text: &str) -> Cow<'_, str> {
    if text.contains("secret") {
        Cow::Owned(text.replace("secret", "***"))
    } else {
        Cow::Borrowed(text)
    }
}

fn main() {
    let a = censor("hello");
    let b = censor("the secret key");
    println!("{a} | {b}");
    println!("{}", matches!(a, Cow::Borrowed(_)));
}` }] },

{ id: 'cow-write', bin: 'ch14_07_writing_a_cow', title: 'Writing into a Cow', type: 'code', kind: 'step', difficulty: 7,
body: String.raw`~to_mut~ gives ~&mut String~. If the value is still borrowed, it copies first, and later calls reuse that copy. ~into_owned~ ends the question and returns a ~String~.

~~~rust
use std::borrow::Cow;

fn main() {
    let base = "log";
    let mut name = Cow::Borrowed(base);
    name.to_mut().push_str(".txt");
    println!("{base} {name}"); // log log.txt
}
~~~

~base~ is unchanged, because the write went to the copy.

This fits a value that is usually read and sometimes edited. A program can start every user with a borrowed default setting, and only the users who change it pay for a string of their own.

The call itself is what forces the copy. Calling ~to_mut~ and then changing nothing still allocates, so test whether an edit is needed before you ask for mutable access.

~~~predict
~to_mut~ is called on a ~Cow::Owned~. Is the string copied again?
---
No, it is not. The value already owns its data, so you get a mutable reference at no cost.
~~~

> Remember: ~Cow~ borrows until a change forces a copy.`,
task: ['A note that is urgent gets ` URGENT` added, and other notes stay as they are', 'Finish `flag` using `to_mut`, and keep ordinary notes borrowed'],
starter: String.raw`use std::borrow::Cow;

fn flag(mut note: Cow<'_, str>, urgent: bool) -> Cow<'_, str> {
    note.to_mut();
    note
}

fn main() {
    println!("{}", flag(Cow::Borrowed("CL-4821"), true));
}
`,
tests: String.raw`#[test]
fn urgent_notes_are_marked() {
    assert_eq!(flag(Cow::Borrowed("a"), true), "a URGENT");
    assert_eq!(flag(Cow::Owned("b".into()), true), "b URGENT");
}

#[test]
fn other_notes_stay_borrowed() {
    assert!(matches!(flag(Cow::Borrowed("a"), false), Cow::Borrowed("a")));
}`,
solution: String.raw`use std::borrow::Cow;

fn flag(mut note: Cow<'_, str>, urgent: bool) -> Cow<'_, str> {
    if urgent {
        note.to_mut().push_str(" URGENT");
    }
    note
}

fn main() {
    println!("{}", flag(Cow::Borrowed("CL-4821"), true));
}
`,
hint: 'Only the urgent path may call `to_mut`.',
wrong: [['" URGENT"', '"URGENT"']],
snippets: [
{ compiles: true, stdout: 'log log.txt', code: String.raw`use std::borrow::Cow;

fn main() {
    let base = "log";
    let mut name = Cow::Borrowed(base);
    name.to_mut().push_str(".txt");
    println!("{base} {name}");
}` }] },

{ id: 'interior', bin: 'ch14_08_interior_mutability', title: 'Interior mutability', type: 'code', kind: 'step', difficulty: 6,
body: String.raw`~scores~ is not mutable, and ~total~ only takes ~&self~. The counter still changes:

~~~rust
use std::cell::Cell;

struct Scores {
    values: Vec<u32>,
    reads: Cell<u32>,
}

impl Scores {
    fn total(&self) -> u32 {
        self.reads.set(self.reads.get() + 1);
        self.values.iter().sum()
    }
}

fn main() {
    let scores = Scores { values: vec![3, 4], reads: Cell::new(0) };
    println!("{} {}", scores.total(), scores.total());
    println!("{}", scores.reads.get()); // 2
}
~~~

A ~&~ reference reads and a ~&mut~ reference writes. A few types in ~std::cell~ are built to allow writing through ~&~. This is **interior mutability**. The signature stays honest about what matters to the caller: asking for a total does not change the scores.

| Type | How it stays safe | Use for |
| --- | --- | --- |
| ~Cell<T>~ | copies or swaps whole values, never lends the inside | counters and flags |
| ~RefCell<T>~ | counts borrows while running | larger values you must borrow |
| ~OnceCell<T>~ | can be filled one time only | a value computed on first use |

All three work on one thread. ~Cell~ never hands out a reference to what it holds: ~get~ returns a copy and ~set~ puts a new value in. No borrow can be left over, so it cannot panic.`,
task: ['Pim wants to know how often a tracking page was viewed', 'Make `view` count each call while still taking `&self`'],
starter: String.raw`use std::cell::Cell;

struct Page {
    text: String,
    views: Cell<u32>,
}

impl Page {
    fn view(&self) -> &str {
        &self.text
    }
}

fn main() {
    let page = Page { text: "CL-4821 sorted".into(), views: Cell::new(0) };
    println!("{} {}", page.view(), page.views.get());
}
`,
tests: String.raw`#[test]
fn counts_each_view() {
    let page = Page { text: "x".into(), views: Cell::new(0) };
    assert_eq!(page.view(), "x");
    page.view();
    page.view();
    assert_eq!(page.views.get(), 3);
}`,
solution: String.raw`use std::cell::Cell;

struct Page {
    text: String,
    views: Cell<u32>,
}

impl Page {
    fn view(&self) -> &str {
        self.views.set(self.views.get() + 1);
        &self.text
    }
}

fn main() {
    let page = Page { text: "CL-4821 sorted".into(), views: Cell::new(0) };
    println!("{} {}", page.view(), page.views.get());
}
`,
hint: 'Read the old count with `get` and store the new one with `set`.',
wrong: [['self.views.get() + 1', '1']],
snippets: [
{ compiles: true, stdout: '7 7\n2', code: String.raw`use std::cell::Cell;

struct Scores {
    values: Vec<u32>,
    reads: Cell<u32>,
}

impl Scores {
    fn total(&self) -> u32 {
        self.reads.set(self.reads.get() + 1);
        self.values.iter().sum()
    }
}

fn main() {
    let scores = Scores { values: vec![3, 4], reads: Cell::new(0) };
    println!("{} {}", scores.total(), scores.total());
    println!("{}", scores.reads.get());
}` }] },

{ id: 'once-cell', bin: 'ch14_09_once_cell', title: 'Computing once', type: 'code', kind: 'step', difficulty: 6,
body: String.raw`Some values are costly to build and often never asked for. ~OnceCell~ starts empty. Its method ~get_or_init~ runs a closure on the first call and returns the stored value after that:

~~~rust
use std::cell::OnceCell;

struct Report {
    lines: Vec<String>,
    joined: OnceCell<String>,
}

impl Report {
    fn text(&self) -> &str {
        self.joined.get_or_init(|| {
            println!("joining");
            self.lines.join("\n")
        })
    }
}

fn main() {
    let r = Report { lines: vec!["a".into(), "b".into()], joined: OnceCell::new() };
    println!("{}", r.text().len());
    println!("{}", r.text().len());
}
~~~

The word ~joining~ appears once. The caller sees a plain read-only method, and the cache is a private detail.

Unlike ~Cell~, this type can lend what it holds. That is safe, because the value is never replaced through ~&self~ once it is there.

The other side of that rule is that a stale cache stays stale. If ~lines~ can change, a ~&mut self~ method that changes them must also throw the cache away, by assigning a fresh ~OnceCell::new()~.

Use it for values that depend only on data that is fixed after construction, such as a summary, a parsed setting or a compiled pattern.

~OnceCell~ stays on one thread. ~std::sync::OnceLock~ does the same job when threads share the value, and ~std::sync::LazyLock~ suits a ~static~ that is built on first use.`,
task: ['A courier manifest is joined into one string only when someone asks', 'Finish `summary` with `get_or_init`: stops joined with `, `'],
starter: String.raw`use std::cell::OnceCell;

struct Manifest {
    stops: Vec<String>,
    summary: OnceCell<String>,
}

impl Manifest {
    fn summary(&self) -> &str {
        ""
    }
}

fn main() {
    let m = Manifest { stops: vec!["Elm".into(), "Oak".into()], summary: OnceCell::new() };
    println!("{}", m.summary());
}
`,
tests: String.raw`#[test]
fn joins_and_stores() {
    let m = Manifest { stops: vec!["a".into(), "b".into()], summary: OnceCell::new() };
    assert!(m.summary.get().is_none());
    assert_eq!(m.summary(), "a, b");
    assert_eq!(m.summary.get().map(String::as_str), Some("a, b"));
}

#[test]
fn a_filled_cell_is_used() {
    let m = Manifest { stops: vec!["a".into()], summary: OnceCell::from(String::from("old")) };
    assert_eq!(m.summary(), "old");
}`,
solution: String.raw`use std::cell::OnceCell;

struct Manifest {
    stops: Vec<String>,
    summary: OnceCell<String>,
}

impl Manifest {
    fn summary(&self) -> &str {
        self.summary.get_or_init(|| self.stops.join(", "))
    }
}

fn main() {
    let m = Manifest { stops: vec!["Elm".into(), "Oak".into()], summary: OnceCell::new() };
    println!("{}", m.summary());
}
`,
hint: 'The closure builds the string, and the method returns what the cell gives back.',
wrong: [['join(", ")', 'join(",")']],
snippets: [
{ compiles: true, stdout: 'joining\n3\n3', code: String.raw`use std::cell::OnceCell;

struct Report {
    lines: Vec<String>,
    joined: OnceCell<String>,
}

impl Report {
    fn text(&self) -> &str {
        self.joined.get_or_init(|| {
            println!("joining");
            self.lines.join("\n")
        })
    }
}

fn main() {
    let r = Report { lines: vec!["a".into(), "b".into()], joined: OnceCell::new() };
    println!("{}", r.text().len());
    println!("{}", r.text().len());
}` }] },

{ id: 'refcell-panic', bin: 'ch14_10_refcell_panic', title: 'When RefCell panics', type: 'code', kind: 'step', difficulty: 7,
body: String.raw`~RefCell~ lends the inside through ~borrow~ and ~borrow_mut~, and each loan is a small guard value that gives the loan back when it is dropped. The borrow check moves to the running program, so a conflict that the compiler would have reported becomes a panic:

~~~rust
use std::cell::RefCell;

fn main() {
    let log = RefCell::new(vec![1]);
    let first = log.borrow();
    log.borrow_mut().push(2);
    println!("{}", first.len());
}
~~~

~~~text
thread 'main' (10255) panicked at src/main.rs:6:9:
RefCell already borrowed
~~~

~first~ is a shared borrow that is still alive, so ~borrow_mut~ refuses. In a large program the two lines may be in different functions, and only one code path hits them.

- Drop the first borrow before writing, with a smaller block or by copying out what you need: choose this as the normal fix.
- Use ~try_borrow_mut~, which returns a ~Result~: choose this when re-entry is expected and can be handled.

~~~predict
Two ~borrow~ calls are alive at the same time on one ~RefCell~. Does the second one panic?
---
It does not. Any number of readers may share the value, and only a writer needs to be alone.
~~~`,
task: ['The scan log panics when it records a repeat of the last scan', 'Fix `repeat_last` so that the read is over before the write'],
starter: String.raw`use std::cell::RefCell;

fn repeat_last(log: &RefCell<Vec<String>>) {
    let entries = log.borrow();
    if let Some(last) = entries.last() {
        log.borrow_mut().push(last.clone());
    }
}

fn main() {
    let log = RefCell::new(vec![String::from("CL-4821@NORTH")]);
    repeat_last(&log);
    println!("{}", log.borrow().len());
}
`,
tests: String.raw`#[test]
fn appends_a_copy_of_the_last() {
    let log = RefCell::new(vec!["a".to_string(), "b".to_string()]);
    repeat_last(&log);
    assert_eq!(*log.borrow(), ["a", "b", "b"]);
}

#[test]
fn an_empty_log_stays_empty() {
    let log = RefCell::new(Vec::new());
    repeat_last(&log);
    assert!(log.borrow().is_empty());
}`,
solution: String.raw`use std::cell::RefCell;

fn repeat_last(log: &RefCell<Vec<String>>) {
    let last = log.borrow().last().cloned();
    if let Some(last) = last {
        log.borrow_mut().push(last);
    }
}

fn main() {
    let log = RefCell::new(vec![String::from("CL-4821@NORTH")]);
    repeat_last(&log);
    println!("{}", log.borrow().len());
}
`,
hint: 'Copy the last entry out in a statement of its own, so the guard is dropped at its end.',
wrong: [['log.borrow_mut().push(last);', 'drop(last);']],
snippets: [
{ compiles: true, panics: 'panicked', code: String.raw`use std::cell::RefCell;

fn main() {
    let log = RefCell::new(vec![1]);
    let first = log.borrow();
    log.borrow_mut().push(2);
    println!("{}", first.len());
}` }] },

{ id: 'cached-squares', bin: 'ch14_11_cache', title: 'A cache behind &self', type: 'code', kind: 'step', difficulty: 7,
body: String.raw`A cache is the classic use of interior mutability. Looking a value up should feel like reading, yet the first lookup has to store something.

Before reaching for ~RefCell~, try to pass ~&mut self~. Use interior mutability for state the caller should not care about, such as caches and counters, or for shared ownership with ~Rc~, as in the Rc and RefCell lesson. The versions for many threads come in the Concurrency in depth chapter.

A review question helps here. If someone calls this method twice, or calls it from inside another method of the same type, can two borrows overlap? When the answer is not obvious from a screen of code, keep each borrow inside one short statement.

The shape of a cached method is always the same:

1. Borrow the map and look for the key. Copy the value out and return early.
2. Compute the missing value with no borrow held.
3. Borrow mutably, insert, and let that loan end.

Computing with no loan held matters when the computation calls the same method again, which a recursive function does.

> Remember: ~RefCell~ keeps the borrow rules, but checks them while the program runs.`,
task: ['A delivery fee is slow to compute, so keep each answer', '`fee(km)` returns `200 + km * 35` and takes `&self`', 'Compute each distance once, and count the computations in `misses`'],
starter: String.raw`use std::cell::{Cell, RefCell};
use std::collections::HashMap;

struct Fees {
    cache: RefCell<HashMap<u64, u64>>,
    misses: Cell<u32>,
}

impl Fees {
    fn new() -> Self {
        Fees { cache: RefCell::new(HashMap::new()), misses: Cell::new(0) }
    }

    fn fee(&self, km: u64) -> u64 {
        self.misses.set(self.misses.get() + 1);
        200 + km * 35
    }
}

fn main() {
    let f = Fees::new();
    println!("{} {} {}", f.fee(4), f.fee(4), f.misses.get());
}
`,
expected: '340 340 1',
tests: String.raw`#[test]
fn second_call_is_cached() {
    let f = Fees::new();
    assert_eq!((f.fee(2), f.fee(2)), (270, 270));
    assert_eq!(f.misses.get(), 1);
    assert_eq!(f.cache.borrow().get(&2), Some(&270));
}

#[test]
fn each_new_distance_is_a_miss() {
    let f = Fees::new();
    f.fee(1);
    f.fee(3);
    f.fee(1);
    assert_eq!(f.misses.get(), 2);
}`,
solution: String.raw`use std::cell::{Cell, RefCell};
use std::collections::HashMap;

struct Fees {
    cache: RefCell<HashMap<u64, u64>>,
    misses: Cell<u32>,
}

impl Fees {
    fn new() -> Self {
        Fees { cache: RefCell::new(HashMap::new()), misses: Cell::new(0) }
    }

    fn fee(&self, km: u64) -> u64 {
        if let Some(&fee) = self.cache.borrow().get(&km) {
            return fee;
        }
        self.misses.set(self.misses.get() + 1);
        let fee = 200 + km * 35;
        self.cache.borrow_mut().insert(km, fee);
        fee
    }
}

fn main() {
    let f = Fees::new();
    println!("{} {} {}", f.fee(4), f.fee(4), f.misses.get());
}
`,
hint: 'Look in the cache first and return early. Borrow mutably only after that block has ended.',
wrong: [['return fee;', 'let _ = fee;']] },

{ id: 'variance', bin: 'ch14_22_variance', title: 'A longer borrow fits a shorter one', type: 'quiz', kind: 'step', difficulty: 7,
body: String.raw`A literal is a ~&'static str~. Functions that ask for some shorter ~&'a str~ accept it anyway:

~~~rust
fn longer<'a>(a: &'a str, b: &'a str) -> &'a str {
    if a.len() >= b.len() { a } else { b }
}

fn main() {
    let fixed: &'static str = "depot";
    let local = String::from("van");
    println!("{}", longer(fixed, &local)); // depot
}
~~~

Both arguments must have the same type, ~&'a str~, and the compiler picks ~'a~ to fit ~local~. The literal lives longer than that, and a reference that is valid for longer can stand in for one that is valid for less. Rust calls the longer type a **subtype** of the shorter one.

The rule carries through to types built from references. A ~Vec<&'static str>~ can be used as a ~Vec<&'a str>~, because a list of long borrows is also a list of short ones. The name for this is **variance**, and ~Vec<T>~ is **covariant** in ~T~: if ~T~ can shrink, ~Vec<T>~ can shrink with it. ~&T~, ~Box<T>~ and ~Option<T>~ behave the same way.

The change goes one way only. A short borrow never turns into a long one, since that would let you use a value after it is gone. Nothing happens while the program runs, either. No bytes move, and the compiler only reads the longer lifetime as a shorter one when it checks the call.

> Remember: you may promise less than you have, never more.`,
question: 'What does this print?',
code: 'let hubs: Vec<&\'static str> = vec!["NORTH"];\nlet spare = String::from("EAST");\nprintln!("{}", first_or(hubs, &spare));',
options: ['`NORTH`', '`EAST`', 'A compile error, because the list holds `\'static` text', 'A compile error, because `spare` does not live long enough'],
answer: 0,
explain: '`first_or` takes `Vec<&\'a str>` and `&\'a str`. The list shrinks to the lifetime of `spare`, and its first item is returned.',
why: [null, '`spare` is used only when the list is empty.', 'A list of longer borrows can be used as a list of shorter ones.', '`spare` lives until the end of `main`, past the last use of the result.'],
more: [
{ question: 'A function takes `&\'static str`. Which argument does it accept?', options: ['`&name`, where `name` is a local `String`', '`name.as_str()` on the same local', 'The literal `"EAST"`'], answer: 2, why: ['That borrow ends with the local, so it is too short.', 'The result borrows from the local and is just as short.', null], explain: 'A literal is valid for the whole run. A borrow of a local cannot be stretched to match.' }],
snippets: [
{ compiles: true, stdout: 'depot', code: String.raw`fn longer<'a>(a: &'a str, b: &'a str) -> &'a str {
    if a.len() >= b.len() { a } else { b }
}

fn main() {
    let fixed: &'static str = "depot";
    let local = String::from("van");
    println!("{}", longer(fixed, &local));
}` },
{ compiles: true, stdout: 'NORTH', code: String.raw`fn first_or<'a>(list: Vec<&'a str>, other: &'a str) -> &'a str {
    list.first().copied().unwrap_or(other)
}

fn main() {
    let hubs: Vec<&'static str> = vec!["NORTH"];
    let spare = String::from("EAST");
    println!("{}", first_or(hubs, &spare));
}` }] },

{ id: 'invariance', bin: 'ch14_23_invariance', title: 'Behind &mut nothing shrinks', type: 'code', kind: 'step', difficulty: 8,
body: String.raw`Shrinking is safe for reading. Writing is another matter:

~~~rust
fn add<'a>(list: &mut Vec<&'a str>, item: &'a str) {
    list.push(item);
}

fn main() {
    let mut hubs: Vec<&'static str> = vec!["NORTH"];
    {
        let local = String::from("EAST");
        add(&mut hubs, &local);
    }
    println!("{hubs:?}");
}
~~~

~~~text
error[E0597]: ${'`'}local${'`'} does not live long enough
  --> src/main.rs:9:24
   |
 6 |     let mut hubs: Vec<&'static str> = vec!["NORTH"];
   |                   ----------------- type annotation requires that ${'`'}local${'`'} is borrowed for ${'`'}'static${'`'}
...
~~~

If ~&mut Vec<&'static str>~ could pass as ~&mut Vec<&'a str>~, ~add~ would store a borrow of ~local~ in ~hubs~, and the last line would read freed text. So ~&mut T~ is **invariant** in ~T~: the lifetimes inside ~T~ must match exactly. ~Cell<T>~ is invariant for the same reason. Function arguments go the other way round, called contravariance: a function that accepts any borrow can be used where one that accepts only ~'static~ text is wanted.

This bites when one name is used twice. In ~&'a mut Vec<&'a str>~ the list is borrowed for as long as its items live. The items cannot shrink, so the borrow of the list stretches instead, and you cannot touch the list again.

Give the two borrows separate lifetimes. The one on ~&mut~ can usually stay unnamed.`,
task: ["Noor's courier app notes each scan in a list, then counts them", 'Fix the signature of `record` so that the list can be used again after a call'],
starterError: 'E0499',
starter: String.raw`fn record<'a>(log: &'a mut Vec<&'a str>, scan: &'a str) {
    log.push(scan);
}

fn shift(first: &str, second: &str) -> usize {
    let mut log = Vec::new();
    record(&mut log, first);
    record(&mut log, second);
    log.len()
}

fn main() {
    println!("{}", shift("CL-4821@NORTH", "CL-4822@EAST"));
}
`,
expected: '2',
tests: String.raw`#[test]
fn counts_both_scans() {
    assert_eq!(shift("a", "b"), 2);
}

#[test]
fn keeps_scans_in_order() {
    let owned = String::from("CL-1");
    let mut log = Vec::new();
    record(&mut log, &owned);
    assert_eq!(log.len(), 1);
    record(&mut log, "CL-2");
    assert_eq!(log, ["CL-1", "CL-2"]);
}`,
solution: String.raw`fn record<'a>(log: &mut Vec<&'a str>, scan: &'a str) {
    log.push(scan);
}

fn shift(first: &str, second: &str) -> usize {
    let mut log = Vec::new();
    record(&mut log, first);
    record(&mut log, second);
    log.len()
}

fn main() {
    println!("{}", shift("CL-4821@NORTH", "CL-4822@EAST"));
}
`,
hint: "One `'a` is doing two jobs. Which of the two references is stored in the list, and which is only used during the call?",
wrong: [["log: &mut Vec<&'a str>", "log: &'a mut Vec<&'a str>"], ['log.push(scan);', 'let _ = (log, scan);']],
snippets: [
{ compiles: false, errorCode: 'E0597', code: String.raw`fn add<'a>(list: &mut Vec<&'a str>, item: &'a str) {
    list.push(item);
}

fn main() {
    let mut hubs: Vec<&'static str> = vec!["NORTH"];
    {
        let local = String::from("EAST");
        add(&mut hubs, &local);
    }
    println!("{hubs:?}");
}` }] },

{ id: 'weak', bin: 'ch14_12_cycles', title: 'Reference cycles', type: 'quiz', kind: 'step', difficulty: 7,
body: String.raw`Each value here announces when it is dropped. Nothing is printed after ~end~:

~~~rust
use std::cell::RefCell;
use std::rc::Rc;

struct Node {
    name: &'static str,
    next: RefCell<Option<Rc<Node>>>,
}

impl Drop for Node {
    fn drop(&mut self) {
        println!("drop {}", self.name);
    }
}

fn main() {
    let a = Rc::new(Node { name: "a", next: RefCell::new(None) });
    let b = Rc::new(Node { name: "b", next: RefCell::new(Some(a.clone())) });
    *a.next.borrow_mut() = Some(b.clone());
    println!("{} {}", Rc::strong_count(&a), Rc::strong_count(&b)); // 2 2
    println!("end");
}
~~~

Both values are leaked. Rust prevents reading freed memory, but it does not promise that every value is freed. A leak is safe in the sense of the language, and it is still a bug.

An ~Rc~ frees its value when the **strong count** drops to 0. When both variables go away, each count falls from 2 to 1 and stays there, because each value still holds the other.

![Two strong references form a ring that keeps itself alive. A Weak link back does not.](fig:weak-cycle)

Languages with a tracing garbage collector find such rings and free them. Reference counting, as in ~Rc~, Swift or Python's counter, cannot do that by itself.

Rings like this appear whenever two objects want to reach each other: a parent and a child, or a subject and its observer.`,
question: 'A server builds such a ring for every request. What happens over time?',
options: ['Its memory keeps growing', 'The compiler rejects the program', 'Each ring is freed when the request ends', 'It panics on the second ring'],
answer: 0,
explain: 'Nothing can reach the old rings, and nothing frees them, until the program runs out of memory.',
why: [null, 'The program compiles and runs.', 'The counts stay at 1, so nothing is freed.', 'Creating a ring is ordinary code.'],
more: [
{ question: 'What keeps `a` alive after the variable `a` is gone?', options: ['The `Drop` impl', 'The `RefCell` borrow', 'The strong reference held by `b`', 'The literal name `"a"`'], answer: 2, why: ['`Drop` runs when a value dies and keeps nothing alive.', 'That borrow ended with its statement.', null, 'The name is a field inside the node.'], explain: '`b.next` is an owner of `a`, so the count stays at 1.' }],
snippets: [
{ compiles: true, stdout: '2 2\nend', code: String.raw`use std::cell::RefCell;
use std::rc::Rc;

struct Node {
    name: &'static str,
    next: RefCell<Option<Rc<Node>>>,
}

impl Drop for Node {
    fn drop(&mut self) {
        println!("drop {}", self.name);
    }
}

fn main() {
    let a = Rc::new(Node { name: "a", next: RefCell::new(None) });
    let b = Rc::new(Node { name: "b", next: RefCell::new(Some(a.clone())) });
    *a.next.borrow_mut() = Some(b.clone());
    println!("{} {}", Rc::strong_count(&a), Rc::strong_count(&b));
    println!("end");
}` }] },

{ id: 'weak-upgrade', bin: 'ch14_13_weak', title: 'A reference that does not own', type: 'code', kind: 'step', difficulty: 7,
body: String.raw`~Rc::downgrade~ makes a ~Weak<T>~. It points to the value without raising the strong count. Because the value may be gone, you must ask for it with ~upgrade~, which returns an ~Option<Rc<T>>~.

~~~rust
use std::rc::{Rc, Weak};

fn main() {
    let owner = Rc::new(String::from("config"));
    let watcher: Weak<String> = Rc::downgrade(&owner);
    println!("{:?}", watcher.upgrade()); // Some("config")
    drop(owner);
    println!("{:?}", watcher.upgrade()); // None
}
~~~

A stale pointer cannot be used. A ~Weak~ also does not dereference, because there may be nothing behind it. Reading ~link.name~ through a ~Weak<User>~ fails:

~~~text
error[E0609]: no field ${'`'}name${'`'} on type ${'`'}std::rc::Weak<User>${'`'}
...
~~~

- ~if let Some(user) = link.upgrade()~: choose this when absence is a normal case.
- ~link.upgrade().expect("owner is alive")~: choose this only when your design guarantees it, and say why in the message.

You can test for leaks this way. Keep the value from ~downgrade~, drop your strong handles, and check that ~upgrade~ now gives ~None~. If it does not, something still owns the value.

> Remember: ask a ~Weak~ for the value, and be ready for the answer to be no.`,
task: ['The tracking page watches a courier who may have gone off shift', 'Fix `who`: return the name, or `off shift` once the courier is gone'],
starterError: 'E0609',
starter: String.raw`use std::rc::{Rc, Weak};

struct Courier {
    name: String,
}

fn who(link: &Weak<Courier>) -> String {
    link.name.clone()
}

fn main() {
    let courier = Rc::new(Courier { name: "Noor".into() });
    println!("{}", who(&Rc::downgrade(&courier)));
}
`,
tests: String.raw`#[test]
fn names_then_notices_absence() {
    let courier = Rc::new(Courier { name: "Ada".into() });
    let link = Rc::downgrade(&courier);
    assert_eq!(who(&link), "Ada");
    assert_eq!(Rc::strong_count(&courier), 1);
    drop(courier);
    assert_eq!(who(&link), "off shift");
}`,
solution: String.raw`use std::rc::{Rc, Weak};

struct Courier {
    name: String,
}

fn who(link: &Weak<Courier>) -> String {
    match link.upgrade() {
        Some(courier) => courier.name.clone(),
        None => String::from("off shift"),
    }
}

fn main() {
    let courier = Rc::new(Courier { name: "Noor".into() });
    println!("{}", who(&Rc::downgrade(&courier)));
}
`,
hint: '`upgrade` gives an `Option`. Handle both of its cases.',
wrong: [['"off shift"', '""']],
snippets: [
{ compiles: true, stdout: 'Some("config")\nNone', code: String.raw`use std::rc::{Rc, Weak};

fn main() {
    let owner = Rc::new(String::from("config"));
    let watcher: Weak<String> = Rc::downgrade(&owner);
    println!("{:?}", watcher.upgrade());
    drop(owner);
    println!("{:?}", watcher.upgrade());
}` },
{ compiles: false, errorCode: 'E0609', code: String.raw`use std::rc::{Rc, Weak};

struct User {
    name: String,
}

fn main() {
    let user = Rc::new(User { name: String::from("ada") });
    let link: Weak<User> = Rc::downgrade(&user);
    println!("{}", link.name);
}` }] },

{ id: 'weak-parent', bin: 'ch14_14_parent_links', title: 'Own down, look up', type: 'code', kind: 'step', difficulty: 8,
body: String.raw`The usual design gives ownership one direction. A parent owns its children with ~Rc~, and a child points back with ~Weak~. Dropping the parent then frees the whole tree. Observer lists and caches use ~Weak~ for the same reason: looking must not keep a thing alive.

A tree with links both ways looks like this. Each parent holds a list of ~Rc<Node>~ children, and each child holds a ~RefCell<Weak<Node>>~ for its parent. The ~RefCell~ is there because the parent link is set after the child exists. ~Weak::new()~ makes an empty link to start from.

~~~predict
In the program with the two-node ring, the second link becomes a ~Weak~. Which drops are printed?
---
Both of them are printed. Once no ring of strong references exists, each count can reach 0.
~~~

Ask of every ~Rc~ link: who owns whom? If two sides would own each other, make one of them ~Weak~.

Note what the two counters say. ~Rc::strong_count~ counts the owners, and ~Rc::weak_count~ counts the weak links. Only the first one decides when the value is dropped.

> Remember: strong references own, ~Weak~ references only look.`,
task: ['A hub owns its bays, and each bay must know its hub', 'Finish `attach`: store the bay in the hub, and point the bay back without creating a cycle'],
starter: String.raw`use std::cell::RefCell;
use std::rc::{Rc, Weak};

struct Hub {
    bays: RefCell<Vec<Rc<Bay>>>,
}

struct Bay {
    hub: RefCell<Weak<Hub>>,
}

fn attach(hub: &Rc<Hub>, bay: Rc<Bay>) {
    hub.bays.borrow_mut().push(bay);
}

fn main() {
    let hub = Rc::new(Hub { bays: RefCell::new(Vec::new()) });
    attach(&hub, Rc::new(Bay { hub: RefCell::new(Weak::new()) }));
    println!("{}", Rc::weak_count(&hub));
}
`,
tests: String.raw`#[test]
fn links_both_ways_without_a_cycle() {
    let hub = Rc::new(Hub { bays: RefCell::new(Vec::new()) });
    let bay = Rc::new(Bay { hub: RefCell::new(Weak::new()) });
    attach(&hub, bay.clone());
    assert_eq!(hub.bays.borrow().len(), 1);
    assert_eq!(Rc::strong_count(&hub), 1);
    assert!(Rc::ptr_eq(&bay.hub.borrow().upgrade().unwrap(), &hub));
    drop(hub);
    assert!(bay.hub.borrow().upgrade().is_none());
    assert_eq!(Rc::strong_count(&bay), 1);
}`,
solution: String.raw`use std::cell::RefCell;
use std::rc::{Rc, Weak};

struct Hub {
    bays: RefCell<Vec<Rc<Bay>>>,
}

struct Bay {
    hub: RefCell<Weak<Hub>>,
}

fn attach(hub: &Rc<Hub>, bay: Rc<Bay>) {
    *bay.hub.borrow_mut() = Rc::downgrade(hub);
    hub.bays.borrow_mut().push(bay);
}

fn main() {
    let hub = Rc::new(Hub { bays: RefCell::new(Vec::new()) });
    attach(&hub, Rc::new(Bay { hub: RefCell::new(Weak::new()) }));
    println!("{}", Rc::weak_count(&hub));
}
`,
hint: 'Set the back link while you still hold the bay, then move the bay into the list.',
wrong: [['*bay.hub.borrow_mut() = Rc::downgrade(hub);', '']] },

{ id: 'take-replace', bin: 'ch14_15_mem_take', title: 'Leave something behind', type: 'code', kind: 'step', difficulty: 6,
body: String.raw`A queue has pending jobs, and you want to move them out. You hold ~&mut self~, and the obvious line is refused:

~~~rust
struct Queue {
    pending: Vec<String>,
}

impl Queue {
    fn drain(&mut self) -> Vec<String> {
        self.pending
    }
}

fn main() {}
~~~

~~~text
error[E0507]: cannot move out of ${'`'}self.pending${'`'} which is behind a mutable reference
 --> src/main.rs:7:9
...
help: consider cloning the value if the performance cost is acceptable
...
~~~

The struct belongs to someone else, and it must be complete at every moment. The suggested clone compiles, but it copies every string and leaves the queue full. ~std::mem~ can move a value out by putting another one in:

- ~mem::take(&mut x)~ leaves the default value behind, such as an empty ~Vec~ or ~String~
- ~mem::replace(&mut x, new)~ leaves the value you give

~~~rust
fn main() {
    let mut pending = vec!["a"];
    let batch = std::mem::take(&mut pending);
    println!("{batch:?} {pending:?}"); // ["a"] []
}
~~~

Nothing is copied but three small fields, and an empty ~Vec~ does not allocate. Choose the clone only when both sides must keep the items.

Use ~replace~ when the default is not a useful placeholder, for instance when the empty state has its own name.

> Remember: to move out through ~&mut~, put something back.`,
task: ['The van takes the whole sack, and the depot keeps using the same queue', 'Fix `drain` without cloning'],
starterError: 'E0507',
starter: String.raw`struct Sack {
    parcels: Vec<String>,
}

impl Sack {
    fn drain(&mut self) -> Vec<String> {
        self.parcels
    }
}

fn main() {
    let mut sack = Sack { parcels: vec!["CL-4821".into()] };
    println!("{:?}", sack.drain());
}
`,
tests: String.raw`#[test]
fn empties_the_sack() {
    let mut sack = Sack { parcels: vec!["a".into(), "b".into()] };
    let first = sack.parcels[0].as_ptr();
    let out = sack.drain();
    assert_eq!(out, ["a", "b"]);
    assert_eq!(out[0].as_ptr(), first);
    assert!(sack.parcels.is_empty());
}`,
solution: String.raw`struct Sack {
    parcels: Vec<String>,
}

impl Sack {
    fn drain(&mut self) -> Vec<String> {
        std::mem::take(&mut self.parcels)
    }
}

fn main() {
    let mut sack = Sack { parcels: vec!["CL-4821".into()] };
    println!("{:?}", sack.drain());
}
`,
hint: 'One of the two functions leaves an empty list behind by itself.',
wrong: [['std::mem::take(&mut self.parcels)', 'self.parcels.clone()']],
snippets: [
{ compiles: false, errorCode: 'E0507', code: String.raw`struct Queue {
    pending: Vec<String>,
}

impl Queue {
    fn drain(&mut self) -> Vec<String> {
        self.pending
    }
}

fn main() {}` },
{ compiles: true, stdout: '["a"] []', code: String.raw`fn main() {
    let mut pending = vec!["a"];
    let batch = std::mem::take(&mut pending);
    println!("{batch:?} {pending:?}");
}` }] },

{ id: 'option-take', bin: 'ch14_16_option_take', title: 'Moving links and states', type: 'code', kind: 'step', difficulty: 7,
body: String.raw`~Option~ has its own ~take~, which leaves ~None~. It is the standard way to move a link in a linked list:

~~~rust
struct Node {
    value: u32,
    next: Option<Box<Node>>,
}

fn main() {
    let tail = Box::new(Node { value: 2, next: None });
    let mut head = Some(Box::new(Node { value: 1, next: Some(tail) }));
    if let Some(node) = head.take() {
        println!("removed {}", node.value); // removed 1
        head = node.next;
    }
    println!("{}", head.map_or(0, |n| n.value)); // 2
}
~~~

The same idea works for state machines. To go from one enum variant to the next while keeping the data inside, write ~mem::replace(&mut self.state, State::Empty)~, match on the old value, and store the new one. The placeholder variant exists for a few lines only.

A third tool, ~mem::swap(&mut a, &mut b)~, exchanges two values in place. It suits double buffering: you fill one list while another is being read, then swap them.

All of these keep every field valid at each moment, which is why the compiler accepts them without any unsafe code.

Reach for ~take~ first, because it reads shortest and the empty value is usually what you want to leave behind.`,
task: ['Returned parcels pile up in a stack, and the latest one is handled first', '`pop` removes the first node and returns its value, or `None` when the stack is empty'],
starterError: 'E0507',
starter: String.raw`struct Node {
    value: u32,
    next: Option<Box<Node>>,
}

struct Stack {
    head: Option<Box<Node>>,
}

impl Stack {
    fn push(&mut self, value: u32) {
        let next = self.head.take();
        self.head = Some(Box::new(Node { value, next }));
    }

    fn pop(&mut self) -> Option<u32> {
        let node = self.head?;
        self.head = node.next;
        Some(node.value)
    }
}

fn main() {
    let mut s = Stack { head: None };
    s.push(1);
    s.push(2);
    println!("{:?} {:?} {:?}", s.pop(), s.pop(), s.pop());
}
`,
expected: 'Some(2) Some(1) None',
tests: String.raw`#[test]
fn last_in_is_first_out() {
    let mut s = Stack { head: None };
    s.push(1);
    s.push(2);
    assert_eq!(s.pop(), Some(2));
    assert_eq!(s.pop(), Some(1));
    assert_eq!(s.pop(), None);
}

#[test]
fn push_after_empty_works() {
    let mut s = Stack { head: None };
    assert_eq!(s.pop(), None);
    s.push(7);
    assert_eq!(s.pop(), Some(7));
    assert!(s.head.is_none());
}`,
solution: String.raw`struct Node {
    value: u32,
    next: Option<Box<Node>>,
}

struct Stack {
    head: Option<Box<Node>>,
}

impl Stack {
    fn push(&mut self, value: u32) {
        let next = self.head.take();
        self.head = Some(Box::new(Node { value, next }));
    }

    fn pop(&mut self) -> Option<u32> {
        let node = self.head.take()?;
        self.head = node.next;
        Some(node.value)
    }
}

fn main() {
    let mut s = Stack { head: None };
    s.push(1);
    s.push(2);
    println!("{:?} {:?} {:?}", s.pop(), s.pop(), s.pop());
}
`,
hint: 'Move the node out of `head` and leave `None` in its place.',
wrong: [['self.head = node.next;', 'let _ = node.next;']],
snippets: [
{ compiles: true, stdout: 'removed 1\n2', code: String.raw`struct Node {
    value: u32,
    next: Option<Box<Node>>,
}

fn main() {
    let tail = Box::new(Node { value: 2, next: None });
    let mut head = Some(Box::new(Node { value: 1, next: Some(tail) }));
    if let Some(node) = head.take() {
        println!("removed {}", node.value);
        head = node.next;
    }
    println!("{}", head.map_or(0, |n| n.value));
}` }] },

{ id: 'niche', bin: 'ch14_17_niche', title: 'What an Option costs', type: 'quiz', kind: 'step', difficulty: 7,
body: String.raw`An enum needs to know which variant it holds. For some types it can use a bit pattern that the inner type never has, called a **niche**. A ~Box~ is never null, so ~None~ is stored as null and no separate tag is needed.

~~~rust
use std::num::NonZeroU32;

fn main() {
    println!("{}", size_of::<Box<u8>>() == size_of::<Option<Box<u8>>>()); // true
    println!("{} {}", size_of::<u32>(), size_of::<Option<u32>>()); // 4 8
    println!("{}", size_of::<Option<NonZeroU32>>()); // 4
}
~~~

![A u32 has no spare bit pattern, so Option adds a tag and padding. NonZeroU32 leaves zero free for None.](fig:niche)

References, ~Box~, ~bool~, ~char~ and the ~NonZero~ numbers all have a niche. This changes how you design data: an ~Option~ around a pointer is free, so there is no reason to invent a special value that means absent. An optional link costs no more than a raw pointer in C, and it cannot be forgotten.

You can rely on the pointer cases, because the standard library promises that ~Option<Box<T>>~ and ~Option<&T>~ have the size of the pointer. For your own enums the compiler often finds a niche too, but the layout is not promised, so measure with ~size_of~ when it matters.`,
question: 'Is `Option<bool>` larger than `bool`?',
options: ['Yes, it needs a tag byte', 'No, `None` uses a value that `bool` never has', 'Yes, it is padded to 4 bytes', 'Only in release builds'],
answer: 1,
explain: 'A `bool` uses two of the 256 values in its byte, so `None` can take a third one.',
why: ['The spare values of the byte serve as the tag.', null, 'There is nothing to pad for.', 'The layout does not depend on the build profile.'],
more: [
{ question: 'Billing stores millions of optional account numbers, and 0 is never a valid one. What saves the most memory?', options: ['`Option<u32>`', '`(bool, u32)`', '`Option<NonZeroU32>`', '`Box<u32>`'], answer: 2, why: ['A `u32` has no spare pattern, so this takes 8 bytes.', 'The pair also takes 8 bytes with padding.', null, 'The pointer is larger than the number and needs an allocation.'], explain: 'Zero becomes `None`, so the whole value fits in 4 bytes.' }],
snippets: [
{ compiles: true, stdout: 'true\n4 8\n4', code: String.raw`use std::num::NonZeroU32;

fn main() {
    println!("{}", size_of::<Box<u8>>() == size_of::<Option<Box<u8>>>());
    println!("{} {}", size_of::<u32>(), size_of::<Option<u32>>());
    println!("{}", size_of::<Option<NonZeroU32>>());
}` }] },

{ id: 'arena', bin: 'ch14_18_arena', title: 'Indexes in place of pointers', type: 'code', kind: 'step', difficulty: 7,
body: String.raw`Some data points in many directions, such as a tree where each node knows its parent. With references this fights the borrow checker, because a child would borrow the parent that owns it. With ~Rc~ and ~Weak~ it works, but every access goes through ~borrow~ and ~upgrade~.

An **arena** keeps all the nodes in one ~Vec~. A link is the position of a node in that list:

~~~rust
struct Task {
    title: &'static str,
    blocked_by: Option<usize>,
}

fn main() {
    let tasks = vec![
        Task { title: "design", blocked_by: None },
        Task { title: "build", blocked_by: Some(0) },
    ];
    if let Some(i) = tasks[1].blocked_by {
        println!("{} waits for {}", tasks[1].title, tasks[i].title);
    }
}
~~~

An index is a plain number. It borrows nothing, it is ~Copy~, and it can point up, down or sideways. The ~Vec~ is the only owner, so dropping it frees everything at once, and no cycle can leak.

The price is that the compiler does not check an index. If you remove items and reuse their places, an old index can point at the wrong node. A list that only grows has no such problem. Crates such as ~slotmap~ add a generation number to each index, so a reused place rejects old handles. Arenas are common in compilers, game engines and graph code.`,
task: ['Each parcel in a relay may wait for another parcel', 'Finish `add`, which returns the index of the new entry, and `waits_for`, which returns the code that blocks `id`'],
starter: String.raw`struct Entry {
    code: String,
    after: Option<usize>,
}

fn add(list: &mut Vec<Entry>, code: &str, after: Option<usize>) -> usize {
    list.push(Entry { code: code.into(), after });
    0
}

fn waits_for(list: &[Entry], id: usize) -> Option<&str> {
    None
}

fn main() {
    let mut list = Vec::new();
    let a = add(&mut list, "CL-1", None);
    let b = add(&mut list, "CL-2", Some(a));
    println!("{} {:?}", list[b].code, waits_for(&list, b));
}
`,
tests: String.raw`#[test]
fn returns_each_position() {
    let mut list = Vec::new();
    assert_eq!(add(&mut list, "a", None), 0);
    assert_eq!(add(&mut list, "b", Some(0)), 1);
}

#[test]
fn follows_the_link() {
    let mut list = Vec::new();
    add(&mut list, "a", None);
    add(&mut list, "b", None);
    let c = add(&mut list, "c", Some(1));
    assert_eq!(waits_for(&list, c), Some("b"));
    assert_eq!(waits_for(&list, 0), None);
}`,
solution: String.raw`struct Entry {
    code: String,
    after: Option<usize>,
}

fn add(list: &mut Vec<Entry>, code: &str, after: Option<usize>) -> usize {
    list.push(Entry { code: code.into(), after });
    list.len() - 1
}

fn waits_for(list: &[Entry], id: usize) -> Option<&str> {
    list[id].after.map(|i| list[i].code.as_str())
}

fn main() {
    let mut list = Vec::new();
    let a = add(&mut list, "CL-1", None);
    let b = add(&mut list, "CL-2", Some(a));
    println!("{} {:?}", list[b].code, waits_for(&list, b));
}
`,
hint: 'The new entry is the last one. `map` turns an optional index into an optional code.',
wrong: [['list[i].code', 'list[id].code']],
snippets: [
{ compiles: true, stdout: 'build waits for design', code: String.raw`struct Task {
    title: &'static str,
    blocked_by: Option<usize>,
}

fn main() {
    let tasks = vec![
        Task { title: "design", blocked_by: None },
        Task { title: "build", blocked_by: Some(0) },
    ];
    if let Some(i) = tasks[1].blocked_by {
        println!("{} waits for {}", tasks[1].title, tasks[i].title);
    }
}` }] },

{ id: 'task-arena', bin: 'ch14_19_arena_tree', title: 'A tree in an arena', type: 'code', kind: 'step', difficulty: 8,
body: String.raw`To build the full path of a node, follow the parent links until there is none. That visits the names from the node to the root, which is the wrong order, so collect them and reverse the list.

~~~rust
fn main() {
    let parent = [None, Some(0), Some(1)];
    let mut at = Some(2);
    let mut seen = Vec::new();
    while let Some(i) = at {
        seen.push(i);
        at = parent[i];
    }
    seen.reverse();
    println!("{seen:?}"); // [0, 1, 2]
}
~~~

~while let~ runs as long as the pattern matches, so the root ends the loop. One habit from references does not carry over:

~~~rust
fn main() {
    let mut names = vec![String::from("root")];
    let root = &names[0];
    names.push(String::from("src"));
    println!("{root}");
}
~~~

~~~text
error[E0502]: cannot borrow ${'`'}names${'`'} as mutable because it is also borrowed as immutable
 --> src/main.rs:4:5
...
~~~

~push~ may move the whole list to a bigger block, so a reference into it cannot stay alive across the call. Keep the index and look the node up when needed. Clone the name before the push only when you need that one value.

A root has no parent, so its path is simply its own name.

> Remember: when nodes point at each other, let a list own them and link by index.`,
task: ['Mara maps the depot as areas inside areas', '`add(parent, name)` stores a node and returns its index', '`path(id)` returns the names from the root to `id`, joined with `/`', '`children(id)` returns the names of the direct children, in the order added'],
extra: ['Write `size(id)`, the number of nodes in the subtree, without recursion'],
starter: String.raw`struct Node {
    name: String,
    parent: Option<usize>,
}

struct Tree {
    nodes: Vec<Node>,
}

impl Tree {
    fn new(root: &str) -> Self {
        Tree { nodes: vec![Node { name: root.into(), parent: None }] }
    }

    fn add(&mut self, parent: usize, name: &str) -> usize {
        self.nodes.push(Node { name: name.into(), parent: Some(parent) });
        0
    }

    fn path(&self, id: usize) -> String {
        self.nodes[id].name.clone()
    }

    fn children(&self, id: usize) -> Vec<&str> {
        Vec::new()
    }
}

fn main() {
    let mut t = Tree::new("depot");
    let bay = t.add(0, "bay");
    let shelf = t.add(bay, "shelf-3");
    println!("{} {:?}", t.path(shelf), t.children(0));
}
`,
expected: 'depot/bay/shelf-3 ["bay"]',
tests: String.raw`#[test]
fn add_returns_the_new_index() {
    let mut t = Tree::new("r");
    assert_eq!(t.add(0, "a"), 1);
    assert_eq!(t.add(1, "b"), 2);
}

#[test]
fn path_runs_from_the_root() {
    let mut t = Tree::new("r");
    let a = t.add(0, "a");
    let b = t.add(a, "b");
    assert_eq!(t.path(b), "r/a/b");
    assert_eq!(t.path(0), "r");
}

#[test]
fn children_are_direct_only() {
    let mut t = Tree::new("r");
    let a = t.add(0, "a");
    t.add(a, "deep");
    t.add(0, "z");
    assert_eq!(t.children(0), ["a", "z"]);
    assert!(t.children(3).is_empty());
}`,
solution: String.raw`struct Node {
    name: String,
    parent: Option<usize>,
}

struct Tree {
    nodes: Vec<Node>,
}

impl Tree {
    fn new(root: &str) -> Self {
        Tree { nodes: vec![Node { name: root.into(), parent: None }] }
    }

    fn add(&mut self, parent: usize, name: &str) -> usize {
        self.nodes.push(Node { name: name.into(), parent: Some(parent) });
        self.nodes.len() - 1
    }

    fn path(&self, id: usize) -> String {
        let mut names = Vec::new();
        let mut at = Some(id);
        while let Some(i) = at {
            names.push(self.nodes[i].name.as_str());
            at = self.nodes[i].parent;
        }
        names.reverse();
        names.join("/")
    }

    fn children(&self, id: usize) -> Vec<&str> {
        self.nodes
            .iter()
            .filter(|n| n.parent == Some(id))
            .map(|n| n.name.as_str())
            .collect()
    }
}

fn main() {
    let mut t = Tree::new("depot");
    let bay = t.add(0, "bay");
    let shelf = t.add(bay, "shelf-3");
    println!("{} {:?}", t.path(shelf), t.children(0));
}
`,
hint: 'Do `add` first. For `path`, loop while there is a parent to visit, then reverse what you gathered.',
wrong: [['names.reverse();', '']],
snippets: [
{ compiles: true, stdout: '[0, 1, 2]', code: String.raw`fn main() {
    let parent = [None, Some(0), Some(1)];
    let mut at = Some(2);
    let mut seen = Vec::new();
    while let Some(i) = at {
        seen.push(i);
        at = parent[i];
    }
    seen.reverse();
    println!("{seen:?}");
}` },
{ compiles: false, errorCode: 'E0502', code: String.raw`fn main() {
    let mut names = vec![String::from("root")];
    let root = &names[0];
    names.push(String::from("src"));
    println!("{root}");
}` }] }
],

challenges: [
{ id: 'clean-code', bin: 'ch14_20_clean_code', title: 'Clean the tracking code', type: 'code', kind: 'challenge', difficulty: 8,
body: String.raw`Customers type codes in all shapes, but most arrive already clean.

Your job is to write ~clean~. It removes surrounding spaces, turns lowercase ASCII letters into capitals, and replaces ~_~ or an inner space with ~-~. When the result is a part of the input, unchanged, return it borrowed, even if spaces were trimmed. Allocate only when a character has to change. Each ~_~ or inner space becomes one ~-~.

~~~rust
fn clean(input: &str) -> Cow<'_, str>
~~~

~~~text
"CL-4821"     borrowed "CL-4821"
" CL-4821 "   borrowed "CL-4821"
"cl 4821"     owned    "CL-4821"
~~~

Use ~trim~, and ~to_ascii_uppercase~ on a ~char~ or a ~str~.`,
starter: String.raw`use std::borrow::Cow;

fn clean(input: &str) -> Cow<'_, str> {
    todo!()
}

fn main() {
    println!("{}", clean(" cl 4821 "));
}
`,
tests: String.raw`#[test]
fn a_clean_code_is_borrowed() {
    assert!(matches!(clean("CL-4821"), Cow::Borrowed("CL-4821")));
}

#[test]
fn trimming_still_borrows() {
    let input = "  LOC-17 \n";
    let out = clean(input);
    assert!(matches!(out, Cow::Borrowed("LOC-17")));
    assert_eq!(out.as_ptr(), input[2..].as_ptr());
}

#[test]
fn capitals_are_applied() {
    assert!(matches!(clean("cl-4821"), Cow::Owned(s) if s == "CL-4821"));
}

#[test]
fn inner_spaces_and_underscores_become_dashes() {
    assert_eq!(clean("CL 4821"), "CL-4821");
    assert_eq!(clean("LOC_17"), "LOC-17");
}

#[test]
fn every_one_is_replaced() {
    assert_eq!(clean("a  b_c"), "A--B-C");
}

#[test]
fn other_characters_are_kept() {
    assert!(matches!(clean("CL-4821@NORTH"), Cow::Borrowed(_)));
    assert_eq!(clean("é-1"), "é-1");
}

#[test]
fn blank_input_is_empty_and_borrowed() {
    assert!(matches!(clean("   "), Cow::Borrowed("")));
}`,
solution: String.raw`use std::borrow::Cow;

fn clean(input: &str) -> Cow<'_, str> {
    let text = input.trim();
    let dirty = |c: char| c.is_ascii_lowercase() || c == '_' || c == ' ';
    if !text.chars().any(dirty) {
        return Cow::Borrowed(text);
    }
    let fixed = text
        .chars()
        .map(|c| match c {
            '_' | ' ' => '-',
            _ => c.to_ascii_uppercase(),
        })
        .collect();
    Cow::Owned(fixed)
}

fn main() {
    println!("{}", clean(" cl 4821 "));
}
`,
hint: 'Trim first, which only narrows the slice. Then ask whether any character needs a change before you build anything.',
wrong: [['let text = input.trim();', 'let text = input;'], ["'_' | ' ' => '-',", "'_' => '-',"]] },

{ id: 'move-shelves', bin: 'ch14_21_move_shelves', title: 'Rearrange the depot', type: 'code', kind: 'challenge', difficulty: 8,
body: String.raw`Mara wants to move whole areas of the depot, shelves and all.

The arena stores each node's parent index, and node 0 is the root. Your job is to write ~move_under~. It puts node ~id~, with everything below it, under ~new_parent~ and returns ~true~. It refuses with ~false~, changing nothing, when an index does not exist, when ~id~ is the root, or when ~new_parent~ is ~id~ itself or lies below it. Then write ~depth~: the number of steps from a node up to the root.

~~~rust
fn move_under(parent: &mut Vec<Option<usize>>, id: usize, new_parent: usize) -> bool
fn depth(parent: &[Option<usize>], id: usize) -> usize
~~~

~~~text
[None, Some(0), Some(1)]
  move 2 under 0: true, depth of 2 becomes 1
  move 1 under 2: false on the first list
~~~`,
starter: String.raw`fn depth(parent: &[Option<usize>], id: usize) -> usize {
    todo!()
}

fn move_under(parent: &mut Vec<Option<usize>>, id: usize, new_parent: usize) -> bool {
    todo!()
}

fn main() {
    let mut depot = vec![None, Some(0), Some(1)];
    println!("{} {}", move_under(&mut depot, 2, 0), depth(&depot, 2));
}
`,
tests: String.raw`fn chain() -> Vec<Option<usize>> {
    vec![None, Some(0), Some(1), Some(2), Some(0)]
}

#[test]
fn depth_counts_steps() {
    assert_eq!(depth(&chain(), 0), 0);
    assert_eq!(depth(&chain(), 3), 3);
}

#[test]
fn moves_a_node() {
    let mut t = chain();
    assert!(move_under(&mut t, 2, 4));
    assert_eq!(t[2], Some(4));
}

#[test]
fn the_subtree_comes_along() {
    let mut t = chain();
    assert!(move_under(&mut t, 2, 0));
    assert_eq!(depth(&t, 3), 2);
}

#[test]
fn refuses_to_move_under_itself() {
    let mut t = chain();
    assert!(!move_under(&mut t, 2, 2));
    assert_eq!(t, chain());
}

#[test]
fn refuses_to_move_below_itself() {
    let mut t = chain();
    assert!(!move_under(&mut t, 1, 3));
    assert_eq!(t, chain());
}

#[test]
fn refuses_to_move_the_root() {
    let mut t = chain();
    assert!(!move_under(&mut t, 0, 4));
    assert_eq!(t, chain());
}

#[test]
fn refuses_missing_indexes() {
    let mut t = chain();
    assert!(!move_under(&mut t, 9, 0));
    assert!(!move_under(&mut t, 1, 9));
    assert_eq!(t, chain());
}`,
solution: String.raw`fn depth(parent: &[Option<usize>], id: usize) -> usize {
    let mut steps = 0;
    let mut at = parent[id];
    while let Some(i) = at {
        steps += 1;
        at = parent[i];
    }
    steps
}

fn move_under(parent: &mut Vec<Option<usize>>, id: usize, new_parent: usize) -> bool {
    if id == 0 || id >= parent.len() || new_parent >= parent.len() {
        return false;
    }
    let mut at = Some(new_parent);
    while let Some(i) = at {
        if i == id {
            return false;
        }
        at = parent[i];
    }
    parent[id] = Some(new_parent);
    true
}

fn main() {
    let mut depot = vec![None, Some(0), Some(1)];
    println!("{} {}", move_under(&mut depot, 2, 0), depth(&depot, 2));
}
`,
hint: 'A move would make a ring exactly when `id` appears on the way from `new_parent` up to the root.',
wrong: [['if i == id {', 'if i == usize::MAX {'], ['new_parent >= parent.len()', 'false']] }
]
} satisfies Chapter;
