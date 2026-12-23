import type { Chapter } from '../../src/lib/course/types.ts';

export default {
id: 'ch10', title: 'Lifetimes and smart pointers', summary: 'How long borrows last, and Box, Rc, RefCell.',
lessons: [

{ id: 'why-lifetimes', bin: 'ch10_01_lifetimes', title: 'A borrow has a length', type: 'quiz', kind: 'step', difficulty: 4,
body: String.raw`Every reference has a **lifetime**: the part of the program in which it may be used. You have relied on it since the Borrowing chapter. A reference must not be used after the value it points to is gone. The compiler draws both stretches and checks that the borrow fits inside the value.

~~~rust
fn main() {
    let r;
    {
        let x = 5;
        r = &x;
    }
    println!("{r}");
}
~~~

This fails with E0597. ~x~ lives from its ~let~ to the inner brace. ~r~ is used after that brace, so the borrow would have to last longer than ~x~ does.

![The borrow must fit inside the life of the value. Here the last use of r comes after x has ended.](fig:overlap)

Move the ~println!~ inside the inner block and the program compiles, because both stretches now agree. Declaring ~x~ outside the block works too:

~~~rust
fn main() {
    let x = 5;
    let r;
    {
        r = &x;
    }
    println!("{r}");
}
~~~

Here ~x~ outlives every use of ~r~. Braces alone are not the problem. What matters is where the value ends and where the reference is last used.

Inside one function the compiler sees every value and every use, so you write nothing. Annotations only appear where references cross from one function or type to another.`,
question: 'What does this print?',
code: 'let text = String::from("ok");\nlet view;\n{\n    let same = &text;\n    view = same;\n}\nprintln!("{view}");',
options: ['A compile error about `same`', 'An empty line', '`ok`', 'A panic'],
answer: 2,
explain: 'The reference points at `text`, which lives until the end of `main`.',
why: ['`view` copies the reference, which points at `text`, not at `same`.', 'The text is still alive and unchanged.', null, 'Borrow problems are found while compiling.'],
more: [
{ question: 'This fails to compile. Which change fixes it without copying text?', code: 'let longest;\n{\n    let name = String::from("Ada");\n    longest = &name;\n}\nprintln!("{longest}");', options: ['Add `\'a` to the `let longest` line', 'Declare `name` before the inner block', 'Declare `longest` inside the outer block only', 'Write `longest = &name.as_str();`'], answer: 1, explain: 'The value must live at least as long as the last use of the reference.', why: ['Annotations cannot be written on a `let` this way, and would not extend any life.', null, 'It is already there, and `name` still ends too soon.', 'It still borrows from `name`, which ends at the brace.'] }],
snippets: [
{ compiles: false, errorCode: 'E0597', code: String.raw`fn main() {
    let r;
    {
        let x = 5;
        r = &x;
    }
    println!("{r}");
}` },
{ compiles: true, stdout: '5', code: String.raw`fn main() {
    let x = 5;
    let r;
    {
        r = &x;
    }
    println!("{r}");
}` },
{ compiles: true, stdout: 'ok', code: String.raw`fn main() {
    let text = String::from("ok");
    let view;
    {
        let same = &text;
        view = same;
    }
    println!("{view}");
}` },
{ compiles: false, errorCode: 'E0597', code: String.raw`fn main() {
    let longest;
    {
        let name = String::from("Ada");
        longest = &name;
    }
    println!("{longest}");
}` }] },

{ id: 'elision', bin: 'ch10_02_elision', title: 'When you may stay silent', type: 'quiz', kind: 'step', difficulty: 4,
body: String.raw`Across functions the compiler reads only the **signature**. It checks the caller against the signature, and checks the body against it, separately. So a signature that returns a reference must say where that reference comes from.

With one reference input, there is only one place the result can come from:

~~~rust
fn first_word(line: &str) -> &str {
    line.split(' ').next().unwrap_or("")
}

fn main() {
    println!("{}", first_word("one two")); // one
}
~~~

The compiler fills in the connection for you. These fill-in rules are called **elision**. In a method, a result without annotations is taken to borrow from ~self~.

| Signature | Annotation needed |
| --- | --- |
| one reference in, one out | no |
| ~&self~ plus others, reference out | no, it is tied to ~self~ |
| two references in, one out | yes |
| nothing borrowed comes out | no |

Why not let the compiler guess from the body? Then editing one line inside a function could break code in every file that calls it, with no change to the signature.

Java, Go and Python never ask, because their garbage collector keeps any referenced data alive. C never asks either, and leaves you with the dangling pointer. Rust asks once, in the signature, and pays nothing while running.`,
question: 'Which signature needs a written lifetime?',
options: ['`fn a(s: &str) -> &str`', '`fn b(x: &str, y: &str) -> usize`', '`fn c(x: &str, y: &str) -> &str`', '`fn d(s: &str) -> String`'],
answer: 2,
explain: 'Two input references and a returned reference: the compiler cannot know which one it comes from.',
why: ['One input reference, so the result can only borrow from it.', 'Nothing borrowed comes out, so there is no link to describe.', null, 'The result is owned, so it borrows from nothing.'],
more: [
{ question: 'A method `fn get(&self, key: &str) -> &str` has no annotations. What does the result borrow from?', options: ['`key`', '`self`', 'Both of them', 'Neither of them'], answer: 1, explain: 'In a method, an unannotated result is taken to borrow from `self`.', why: ['`self` wins over other parameters.', null, 'Elision picks one source.', 'A returned reference must point somewhere.'] }],
snippets: [
{ compiles: true, stdout: 'one', code: String.raw`fn first_word(line: &str) -> &str {
    line.split(' ').next().unwrap_or("")
}

fn main() {
    println!("{}", first_word("one two"));
}` },
{ compiles: true, stdout: 'ab', code: String.raw`struct S { name: String }
impl S {
    fn get(&self, _key: &str) -> &str {
        &self.name
    }
}
fn main() {
    let s = S { name: String::from("ab") };
    println!("{}", s.get("x"));
}` }] },

{ id: 'fn-lifetimes', bin: 'ch10_03_name_lifetime', title: 'Naming a lifetime', type: 'code', kind: 'step', difficulty: 5,
body: String.raw`This function obviously returns one of its arguments. The compiler rejects it all the same:

~~~rust
fn pick(a: &str, b: &str) -> &str {
    a
}

fn main() {
    println!("{}", pick("left", "right"));
}
~~~

~~~text
error[E0106]: missing lifetime specifier
 --> src/main.rs:1:30
  |
1 | fn pick(a: &str, b: &str) -> &str {
  |            ----     ----     ^ expected named lifetime parameter
  |
  = help: this function's return type contains a borrowed value, but the signature does not say whether it is borrowed from ${'`'}a${'`'} or ${'`'}b${'`'}
...
~~~

The ~help~ line states the exact question. To answer it, declare a lifetime parameter. It starts with ~'~ and sits in angle brackets, like a generic type:

~~~rust
fn longer<'a>(a: &'a str, b: &'a str) -> &'a str {
    if a.len() >= b.len() { a } else { b }
}
~~~

Read this as: there is some stretch of code ~'a~, both inputs are valid for it, and the result is valid for it too.

An annotation does not make anything live longer, and it has no effect on the running program. It only tells the compiler which borrows are connected.

- Write annotations: choose this when the result is a view into an input.
- Return a ~String~: choose this when the caller should not be tied to either argument. It costs a copy.

Java, Go and Python never ask this question. Rust asks it once, in the signature.`,
task: ['Mara compares two routes, each written as one line of text', '`longer` returns the longer line without copying, and the first one on a tie'],
starterError: 'E0106',
starter: String.raw`fn longer(a: &str, b: &str) -> &str {
    a
}

fn main() {
    println!("{}", longer("Elm>Oak", "Elm>Oak>Pier"));
}
`,
expected: 'Elm>Oak>Pier',
tests: String.raw`#[test]
fn picks_the_longer_one() {
    assert_eq!(longer("A>B", "A>B>C"), "A>B>C");
    assert_eq!(longer("A>B>C", "A"), "A>B>C");
}

#[test]
fn the_first_wins_a_tie() {
    assert_eq!(longer("A>B", "C>D"), "A>B");
}`,
solution: String.raw`fn longer<'a>(a: &'a str, b: &'a str) -> &'a str {
    if a.len() >= b.len() { a } else { b }
}

fn main() {
    println!("{}", longer("Elm>Oak", "Elm>Oak>Pier"));
}
`,
hint: 'Declare `\'a` after the function name and write it on every reference that takes part.',
wrong: [['a.len() >= b.len()', 'a.len() > b.len()']],
snippets: [
{ compiles: false, errorCode: 'E0106', code: String.raw`fn pick(a: &str, b: &str) -> &str {
    a
}

fn main() {
    println!("{}", pick("left", "right"));
}` },
{ compiles: true, stdout: 'coffee', code: String.raw`fn longer<'a>(a: &'a str, b: &'a str) -> &'a str {
    if a.len() >= b.len() { a } else { b }
}
fn main() {
    println!("{}", longer("tea", "coffee"));
}` }] },

{ id: 'caller-check', bin: 'ch10_04_caller_check', title: 'How a caller is checked', type: 'code', kind: 'step', difficulty: 5,
body: String.raw`For each call, the compiler picks ~'a~ as the overlap of the two arguments' lives. The result may be used only while **both** inputs are alive.

~~~rust
fn longer<'a>(a: &'a str, b: &'a str) -> &'a str {
    if a.len() >= b.len() { a } else { b }
}

fn main() {
    let a = String::from("coffee");
    let result;
    {
        let b = String::from("tea");
        result = longer(&a, &b);
    }
    println!("{result}");
}
~~~

This is refused with E0597, ~b does not live long enough~. At run time the call would return ~a~, which is still alive. The compiler does not know that. The signature says that the result may come from either one, so both must live long enough.

That may feel strict. It is the price of checking each side against the signature alone, and it buys you something: the body of ~longer~ can change tomorrow and return ~b~ more often, without breaking any caller.

You can fix such a call in two ways. Declare the short-lived value in the outer scope, so that it lives as long as the result. Or make an owned copy of the result, with ~to_string()~, before the block ends.

~~~predict
You move ~println!("{result}");~ inside the inner block, right after the call. Does it compile?
---
It does, because the result is now used only while both strings are alive.
~~~`,
task: ['The intake desk keeps the longer of two address lines after the form is closed', 'Make `intake` compile without changing `longer`'],
starterError: 'E0597',
starter: String.raw`fn longer<'a>(a: &'a str, b: &'a str) -> &'a str {
    if a.len() >= b.len() { a } else { b }
}

fn intake(street: &str, number: u32) -> String {
    let result;
    {
        let second = format!("Gate {number}");
        result = longer(street, &second);
    }
    result.to_string()
}

fn main() {
    println!("{}", intake("Elm St", 12));
}
`,
expected: 'Gate 12',
tests: String.raw`#[test]
fn keeps_the_longer_line() {
    assert_eq!(intake("Elm St", 12), "Gate 12");
    assert_eq!(intake("Harbour Road", 1), "Harbour Road");
}`,
solution: String.raw`fn longer<'a>(a: &'a str, b: &'a str) -> &'a str {
    if a.len() >= b.len() { a } else { b }
}

fn intake(street: &str, number: u32) -> String {
    let second = format!("Gate {number}");
    let result = longer(street, &second);
    result.to_string()
}

fn main() {
    println!("{}", intake("Elm St", 12));
}
`,
hint: 'The `second` line has to stay alive until the result has been used.',
wrong: [['longer(street, &second)', 'longer(street, street)']],
snippets: [
{ compiles: false, errorCode: 'E0597', code: String.raw`fn longer<'a>(a: &'a str, b: &'a str) -> &'a str {
    if a.len() >= b.len() { a } else { b }
}

fn main() {
    let a = String::from("coffee");
    let result;
    {
        let b = String::from("tea");
        result = longer(&a, &b);
    }
    println!("{result}");
}` }] },

{ id: 'annotate-source', bin: 'ch10_05_annotate_source', title: 'Annotate the source only', type: 'code', kind: 'step', difficulty: 6,
body: String.raw`When the result can only come from one input, mark only that one:

~~~rust
fn head<'a>(text: &'a str, separator: &str) -> &'a str {
    text.split(separator).next().unwrap_or("")
}
~~~

~separator~ has its own unnamed lifetime, with no link to the result. The caller may drop it at once. Had you written ~'a~ on both, callers with a short-lived separator would be rejected for no good reason.

| The result comes from | Annotate |
| --- | --- |
| either input | both inputs and the output |
| one input only | that input and the output |
| neither, it is new data | nothing, and return an owned type |

The body is checked too. Returning an input that you did not mark fails:

~~~text
error[E0621]: explicit lifetime required in the type of ${'`'}fallback${'`'}
 --> src/main.rs:2:26
  |
2 |     if text.is_empty() { fallback } else { text }
  |                          ^^^^^^^^ lifetime ${'`'}'a${'`'} required
  |
help: add explicit lifetime ${'`'}'a${'`'} to the type of ${'`'}fallback${'`'}
...
~~~

When the fallback may be returned, mark it as well. When tying the caller to both inputs is too strict, return a ~String~. C++ lets you return a reference to either argument and says nothing, so a later caller can read freed memory.

In library documentation, look for the name on the return type and find the parameters that carry it. Those are the values your result depends on.`,
task: ['Pim cuts a support subject such as `Lost: CL-4821` after a marker', '`after(text, marker)` returns what follows the first `marker`, or `""`', 'The result must stay usable when `marker` is dropped'],
extra: ['Return both halves around the marker as a tuple. Which lifetime do the parts need?'],
starterError: 'E0106',
starter: String.raw`fn after(text: &str, marker: &str) -> &str {
    ""
}

fn main() {
    println!("{}", after("Lost: CL-4821", ": "));
}
`,
expected: 'CL-4821',
tests: String.raw`#[test]
fn takes_the_rest() {
    assert_eq!(after("a=b=c", "="), "b=c");
}

#[test]
fn missing_marker() {
    assert_eq!(after("abc", "#"), "");
}

#[test]
fn result_outlives_the_marker() {
    let text = String::from("key -> value");
    let out;
    {
        let marker = String::from("-> ");
        out = after(&text, &marker);
    }
    assert_eq!(out, "value");
}`,
solution: String.raw`fn after<'a>(text: &'a str, marker: &str) -> &'a str {
    match text.find(marker) {
        Some(i) => &text[i + marker.len()..],
        None => "",
    }
}

fn main() {
    println!("{}", after("Lost: CL-4821", ": "));
}
`,
hint: 'Only one input can end up in the result. `text.find(marker)` returns the position of the marker.',
wrong: [['i + marker.len()', 'i + 1']],
snippets: [
{ compiles: true, stdout: 'key', code: String.raw`fn head<'a>(text: &'a str, separator: &str) -> &'a str {
    text.split(separator).next().unwrap_or("")
}

fn main() {
    let line = String::from("key::value");
    let key;
    {
        let separator = String::from("::");
        key = head(&line, &separator);
    }
    println!("{key}");
}` },
{ compiles: false, errorCode: 'E0621', code: String.raw`fn head<'a>(text: &'a str, fallback: &str) -> &'a str {
    if text.is_empty() { fallback } else { text }
}

fn main() {
    println!("{}", head("", "none"));
}` }] },

{ id: 'struct-lifetimes', bin: 'ch10_06_struct_borrows', title: 'A struct that borrows', type: 'code', kind: 'step', difficulty: 5,
body: String.raw`A parser reads a large manifest and wants to remember the heading it is in. Copying each heading into a ~String~ wastes memory, since the text is already there.

A struct may hold references. It then needs a lifetime parameter, because a value of it must not outlive the data it points to.

~~~rust
struct Highlight<'a> {
    part: &'a str,
}

fn main() {
    let doc = String::from("alpha beta");
    let h = Highlight { part: &doc[0..5] };
    println!("{}", h.part); // alpha
}
~~~

~Highlight<'a>~ reads as "a highlight that borrows something for ~'a~". The field stores an address and a length, as any slice does. No text is copied.

The compiler now treats ~h~ as a borrow of ~doc~. While ~h~ is in use, ~doc~ cannot be changed or dropped. Leaving out ~<'a>~ gives E0106, the same code as for functions.

A function that returns such a struct shows the link too. ~fn highlight<'a>(doc: &'a str) -> Highlight<'a>~ tells the caller to keep the document alive for as long as the highlight is in use.

~~~predict
~let h = Highlight { part: "fixed" };~ uses a literal. How long may ~h~ live?
---
For as long as you like. A literal is built into the program and is valid for its whole run, which is written ~'static~.
~~~`,
task: ['A scan such as `CL-4821@NORTH` is looked at many times and never copied', 'Give `Scan` a lifetime and write `parse`, which returns `None` without an `@`'],
starterError: 'E0106',
starter: String.raw`struct Scan {
    code: &str,
    hub: &str,
}

fn parse(line: &str) -> Option<Scan> {
    None
}

fn main() {
    if let Some(scan) = parse("CL-4821@NORTH") {
        println!("{} at {}", scan.code, scan.hub);
    }
}
`,
expected: 'CL-4821 at NORTH',
tests: String.raw`#[test]
fn splits_a_scan() {
    let line = String::from("CL-1@EAST");
    let scan = parse(&line).unwrap();
    assert_eq!((scan.code, scan.hub), ("CL-1", "EAST"));
    assert_eq!(scan.code.as_ptr(), line.as_ptr());
}

#[test]
fn needs_an_at_sign() {
    assert!(parse("CL-1").is_none());
}`,
solution: String.raw`struct Scan<'a> {
    code: &'a str,
    hub: &'a str,
}

fn parse(line: &str) -> Option<Scan<'_>> {
    let (code, hub) = line.split_once('@')?;
    Some(Scan { code, hub })
}

fn main() {
    if let Some(scan) = parse("CL-4821@NORTH") {
        println!("{} at {}", scan.code, scan.hub);
    }
}
`,
hint: 'Both fields borrow from `line`. In the return type, `Scan<\'_>` says that the struct borrows from the input.',
wrong: [['Scan { code, hub }', 'Scan { code: hub, hub: code }']],
snippets: [
{ compiles: true, stdout: 'alpha', code: String.raw`struct Highlight<'a> {
    part: &'a str,
}

fn main() {
    let doc = String::from("alpha beta");
    let h = Highlight { part: &doc[0..5] };
    println!("{}", h.part);
}` },
{ compiles: false, errorCode: 'E0106', code: String.raw`struct Highlight {
    part: &str,
}
fn main() {}` }] },

{ id: 'struct-methods', bin: 'ch10_07_borrowing_methods', title: 'Methods on a view', type: 'code', kind: 'step', difficulty: 6,
body: String.raw`The ~impl~ block of a borrowing struct declares the lifetime again. A method can then say that its result borrows from the **original text**, not from the struct:

~~~rust
struct Highlight<'a> {
    part: &'a str,
}

impl<'a> Highlight<'a> {
    fn text(&self) -> &'a str {
        self.part
    }
}

fn main() {
    let doc = String::from("alpha beta");
    let text;
    {
        let h = Highlight { part: &doc[0..5] };
        text = h.text();
    }
    println!("{text}"); // alpha
}
~~~

~h~ is gone when ~text~ is printed, and that is fine. The return type ~&'a str~ points past the struct to ~doc~.

With a plain ~&str~, elision would tie the result to ~&self~. The program above would then fail with E0597, because ~h~ ends at the inner brace.

The two choices promise different things.

- ~-> &str~: the result lasts as long as your borrow of the struct. Choose this when the data lives inside the struct.
- ~-> &'a str~: the result lasts as long as the source text. Choose this when the struct only points at data owned elsewhere.

Inside the body nothing changes. Only the promise in the signature does, and callers gain the freedom that it describes.`,
task: ['A label reads `name|city`, and the city is kept after the label view is gone', 'Make `city` promise that, so that `city_of` compiles'],
starterError: 'E0505',
starter: String.raw`struct Label<'a> {
    line: &'a str,
}

impl<'a> Label<'a> {
    fn city(&self) -> &str {
        self.line.split('|').nth(1).unwrap_or("")
    }
}

fn city_of(line: &str) -> &str {
    let label = Label { line };
    let city = label.city();
    drop(label);
    city
}

fn main() {
    println!("{}", city_of("Ada|Oslo"));
}
`,
expected: 'Oslo',
tests: String.raw`#[test]
fn reads_the_city() {
    assert_eq!(city_of("Ada|Oslo"), "Oslo");
}

#[test]
fn a_label_without_a_city() {
    assert_eq!(city_of("Ada"), "");
}

#[test]
fn outlives_the_label() {
    let line = String::from("Bo|Moss");
    let city = { Label { line: &line }.city() };
    assert_eq!(city, "Moss");
}`,
solution: String.raw`struct Label<'a> {
    line: &'a str,
}

impl<'a> Label<'a> {
    fn city(&self) -> &'a str {
        self.line.split('|').nth(1).unwrap_or("")
    }
}

fn city_of(line: &str) -> &str {
    let label = Label { line };
    let city = label.city();
    drop(label);
    city
}

fn main() {
    println!("{}", city_of("Ada|Oslo"));
}
`,
hint: 'The city is a slice of the source line, not of the struct. Say so in the return type.',
wrong: [['nth(1)', 'nth(0)']],
snippets: [
{ compiles: true, stdout: 'alpha', code: String.raw`struct Highlight<'a> {
    part: &'a str,
}

impl<'a> Highlight<'a> {
    fn text(&self) -> &'a str {
        self.part
    }
}

fn main() {
    let doc = String::from("alpha beta");
    let text;
    {
        let h = Highlight { part: &doc[0..5] };
        text = h.text();
    }
    println!("{text}");
}` },
{ compiles: false, errorCode: 'E0597', code: String.raw`struct Highlight<'a> {
    part: &'a str,
}
impl<'a> Highlight<'a> {
    fn text(&self) -> &str {
        self.part
    }
}
fn main() {
    let doc = String::from("alpha beta");
    let text;
    {
        let h = Highlight { part: &doc[0..5] };
        text = h.text();
    }
    println!("{text}");
}` }] },

{ id: 'cursor', bin: 'ch10_08_cursor', title: 'Walking without copying', type: 'code', kind: 'step', difficulty: 6,
body: String.raw`A common use of a borrowing struct is a cursor over text. The struct keeps the part that has not been read yet, and each step shortens it:

~~~rust
struct Fields<'a> {
    rest: &'a str,
}

fn main() {
    let line = String::from("a,b,c");
    let mut cursor = Fields { rest: &line };
    if let Some((head, tail)) = cursor.rest.split_once(',') {
        cursor.rest = tail;
        println!("{head}|{}", cursor.rest); // a|b,c
    }
}
~~~

~split_once~ returns two slices of ~line~. Storing ~tail~ back in ~rest~ moves the cursor forward by changing an address and a length. The text stays where it is, however long it is.

As a method, the step takes ~&mut self~, because it changes ~rest~. The item it returns should borrow from the source, ~'a~, not from that mutable borrow of the cursor.

The difference matters as soon as a caller wants two items. If the first item kept the cursor mutably borrowed, asking for the second would be refused while the first was still in use. With ~&'a str~, the caller can hold as many items as it likes, and even drop the cursor.`,
task: ['`Words` walks through a support message without copying it', '`next_word` returns the next word, or `None` at the end', 'A word must stay usable after `Words` is gone'],
extra: ['Write `peek_word`, which returns the next word without moving forward. Which receiver does it need?'],
starterError: 'E0499',
starter: String.raw`struct Words<'a> {
    rest: &'a str,
}

impl<'a> Words<'a> {
    fn next_word(&mut self) -> Option<&str> {
        None
    }
}

fn main() {
    let mut w = Words { rest: "where is it" };
    let first = w.next_word();
    let second = w.next_word();
    println!("{first:?} {second:?}");
}
`,
expected: 'Some("where") Some("is")',
tests: String.raw`#[test]
fn walks_the_words() {
    let mut w = Words { rest: "  one two  " };
    assert_eq!(w.next_word(), Some("one"));
    assert_eq!(w.next_word(), Some("two"));
    assert_eq!(w.next_word(), None);
}

#[test]
fn words_outlive_the_walker() {
    let text = String::from("a b");
    let first;
    let second;
    {
        let mut w = Words { rest: &text };
        first = w.next_word();
        second = w.next_word();
    }
    assert_eq!((first, second), (Some("a"), Some("b")));
}`,
solution: String.raw`struct Words<'a> {
    rest: &'a str,
}

impl<'a> Words<'a> {
    fn next_word(&mut self) -> Option<&'a str> {
        let text: &'a str = self.rest.trim_start();
        if text.is_empty() {
            return None;
        }
        let end = text.find(' ').unwrap_or(text.len());
        self.rest = &text[end..];
        Some(&text[..end])
    }
}

fn main() {
    let mut w = Words { rest: "where is it" };
    let first = w.next_word();
    let second = w.next_word();
    println!("{first:?} {second:?}");
}
`,
hint: 'Fix the return type first. Then trim the start, find the next space and keep the remainder in `self.rest`.',
wrong: [['self.rest = &text[end..];', '']],
snippets: [
{ compiles: true, stdout: 'a|b,c', code: String.raw`struct Fields<'a> {
    rest: &'a str,
}

fn main() {
    let line = String::from("a,b,c");
    let mut cursor = Fields { rest: &line };
    if let Some((head, tail)) = cursor.rest.split_once(',') {
        cursor.rest = tail;
        println!("{head}|{}", cursor.rest);
    }
}` }] },

{ id: 'view-or-own', bin: 'ch10_09_view_or_own', title: 'Borrow or own', type: 'code', kind: 'step', difficulty: 5,
body: String.raw`A borrowing struct holds its source in place. Changing the source while the view is in use is refused:

~~~rust
struct Highlight<'a> {
    part: &'a str,
}

fn main() {
    let mut doc = String::from("alpha");
    let h = Highlight { part: &doc };
    doc.push('!');
    println!("{}", h.part);
}
~~~

~~~text
error[E0502]: cannot borrow ${'`'}doc${'`'} as mutable because it is also borrowed as immutable
 --> src/main.rs:8:5
  |
7 |     let h = Highlight { part: &doc };
  |                               ---- immutable borrow occurs here
8 |     doc.push('!');
  |     ^^^^^^^^^^^^^ mutable borrow occurs here
9 |     println!("{}", h.part);
  |                    ------ immutable borrow later used here
~~~

This is the readers and writer rule from the Borrowing chapter, reaching through a struct. ~push~ may move the text, and ~h.part~ would point at the old place.

| The struct | Store |
| --- | --- |
| is a temporary view while processing | ~&'a str~ |
| is kept, sent elsewhere or returned from a loader | ~String~ |

Start with owned fields. A lifetime on a struct spreads to every type that holds it, so add one when copying costs something you have measured. In Go or Java a substring field keeps the whole source alive without telling you. Here the dependency is written in the type.

You can use the view before the change, or give the struct its own text. Pick by how long the struct has to live.`,
task: ['Idris keeps the last reference of a ledger, and the ledger goes on growing', 'Change `Snapshot` so that it survives changes to the ledger'],
starterError: 'E0502',
starter: String.raw`struct Snapshot<'a> {
    last: &'a str,
}

fn run(ledger: &mut Vec<String>) -> String {
    let snapshot = Snapshot { last: &ledger[ledger.len() - 1] };
    ledger.push(String::from("INV-next"));
    snapshot.last.to_string()
}

fn main() {
    let mut ledger = vec![String::from("INV-1")];
    println!("{}", run(&mut ledger));
}
`,
expected: 'INV-1',
tests: String.raw`#[test]
fn keeps_the_old_last_entry() {
    let mut ledger = vec![String::from("a"), String::from("b")];
    assert_eq!(run(&mut ledger), "b");
    assert_eq!(ledger.len(), 3);
    assert_eq!(ledger[2], "INV-next");
}`,
solution: String.raw`struct Snapshot {
    last: String,
}

fn run(ledger: &mut Vec<String>) -> String {
    let snapshot = Snapshot { last: ledger[ledger.len() - 1].clone() };
    ledger.push(String::from("INV-next"));
    snapshot.last.to_string()
}

fn main() {
    let mut ledger = vec![String::from("INV-1")];
    println!("{}", run(&mut ledger));
}
`,
hint: 'A snapshot that must outlive changes needs text of its own.',
wrong: [['ledger.len() - 1', '0']],
snippets: [
{ compiles: false, errorCode: 'E0502', code: String.raw`struct Highlight<'a> {
    part: &'a str,
}

fn main() {
    let mut doc = String::from("alpha");
    let h = Highlight { part: &doc };
    doc.push('!');
    println!("{}", h.part);
}` }] },

{ id: 'box', bin: 'ch10_10_recursive', title: 'A type that holds itself', type: 'code', kind: 'step', difficulty: 5,
body: String.raw`You model a linked list: a node holds a number and the rest of the list. It reads like a clear definition:

~~~rust
enum List {
    Node(i32, List),
    End,
}

fn main() {}
~~~

~~~text
error[E0072]: recursive type ${'`'}List${'`'} has infinite size
 --> src/main.rs:1:1
  |
1 | enum List {
  | ^^^^^^^^^
2 |     Node(i32, List),
  |               ---- recursive without indirection
  |
help: insert some indirection (e.g., a ${'`'}Box${'`'}, ${'`'}Rc${'`'}, or ${'`'}&${'`'}) to break the cycle
  |
2 |     Node(i32, Box<List>),
  |               ++++    +
~~~

Rust stores values **inline**: a struct inside a struct sits inside its memory. To lay out a ~List~, the compiler needs room for an ~i32~ and a whole ~List~, which needs room for another, without end.

A pointer breaks the chain, because a pointer has one fixed size whatever it points to. ~Box<T>~ puts a value on the heap and owns it, and the box itself is a single pointer. ~Box::new~ moves a value there.

Both halves of the message help. ~recursive without indirection~ names the field, and the ~help~ shows the edit. Wrap the field in ~Box~ when each node has exactly one owner.

![Each node owns the next one through a box, so every node has the same known size.](fig:box-list)`,
task: ['A route is a chain of legs, each with a distance in kilometres', 'Make `Route` compile and write `total`'],
starterError: 'E0072',
starter: String.raw`enum Route {
    Leg(u32, Route),
    Home,
}

fn total(route: &Route) -> u32 {
    0
}

fn main() {
    let route = Route::Leg(4, Box::new(Route::Leg(6, Box::new(Route::Home))));
    println!("{}", total(&route));
}
`,
expected: '10',
tests: String.raw`#[test]
fn adds_every_leg() {
    let route = Route::Leg(4, Box::new(Route::Leg(6, Box::new(Route::Home))));
    assert_eq!(total(&route), 10);
}

#[test]
fn already_home() {
    assert_eq!(total(&Route::Home), 0);
}`,
solution: String.raw`enum Route {
    Leg(u32, Box<Route>),
    Home,
}

fn total(route: &Route) -> u32 {
    match route {
        Route::Leg(km, rest) => km + total(rest),
        Route::Home => 0,
    }
}

fn main() {
    let route = Route::Leg(4, Box::new(Route::Leg(6, Box::new(Route::Home))));
    println!("{}", total(&route));
}
`,
hint: 'Put the recursive field in a box. `total` matches and calls itself on the rest.',
wrong: [['km + total(rest)', '*km']],
snippets: [
{ compiles: false, errorCode: 'E0072', code: String.raw`enum List {
    Node(i32, List),
    End,
}

fn main() {}` }] },

{ id: 'box-use', bin: 'ch10_11_using_boxes', title: 'Using a box', type: 'quiz', kind: 'step', difficulty: 5,
tip: "An enum is as large as its largest variant. If one rare variant is huge, put its data in a `Box` so that the common ones stay small. Source: Clippy documentation, large_enum_variant.",
body: String.raw`A ~Box<T>~ behaves much like the value inside it. You can call the methods of ~T~ on it directly, and ~*boxed~ reaches the value when you need it by itself:

~~~rust
fn main() {
    let name: Box<String> = Box::new(String::from("tree"));
    let mut count = Box::new(4);
    print!("{} ", name.len());
    *count += 1;
    println!("{count}"); // prints 4 5
}
~~~

A box also lends what it holds. A ~&Box<List>~ can be passed where a ~&List~ is expected, which is why recursive functions over a list read so plainly.

When the outer value is dropped, its box is dropped, which drops the next one, down to the end. You free nothing by hand.

You met ~Box<dyn Trait>~ in the Traits and generics chapter, for the same cause: the size is not known. A box also helps when a large value should move cheaply, since only the pointer travels.

For an ordinary list of items, use ~Vec~. It keeps the items side by side, which a processor reads much faster than nodes scattered on the heap.

| You have | Use |
| --- | --- |
| a sequence | ~Vec~ |
| a tree or nested expression | ~Box~ |
| an unknown concrete type | ~Box<dyn Trait>~ |

Java, Python and Go put a reference in such a field without saying so. In C you write ~struct node *next~, and free the chain yourself.`,
question: 'A `List` with `Node(i32, Box<List>)` holds a million nodes. How big is the variable `list` on the stack?',
options: ['A million nodes', 'The size of one node', 'The size of one pointer only', 'Unknown until it runs'],
answer: 1,
explain: 'The variable holds one number, one pointer and the tag. The other nodes are on the heap.',
why: ['Only the first node is stored in the variable.', null, 'The first node also stores its number and tag.', 'Every value on the stack has a size known to the compiler.'],
more: [
{ question: '`struct Folder { name: String, child: Option<Folder> }` does not compile. Which field type fixes it?', options: ['`child: &Folder`', '`child: Option<String>`', '`child: Option<Box<Folder>>`', '`child: [Folder; 1]`'], answer: 2, explain: 'The box is a pointer of fixed size, and `Option` allows a folder without a child.', why: ['A reference needs a lifetime, and the folder would not own its child.', 'That stores a name and loses the structure.', null, 'An array is stored inline, so the size is still endless.'] }],
snippets: [
{ compiles: true, stdout: '4 5', code: String.raw`fn main() {
    let name: Box<String> = Box::new(String::from("tree"));
    let mut count = Box::new(4);
    print!("{} ", name.len());
    *count += 1;
    println!("{count}");
}` },
{ compiles: false, errorCode: 'E0072', code: String.raw`struct Folder {
    name: String,
    child: Option<Folder>,
}
fn main() {}` }] },

{ id: 'rc', bin: 'ch10_12_rc', title: 'Counting owners', type: 'code', kind: 'step', difficulty: 5,
tip: "To share text that never changes, `Rc<str>` is better than `Rc<String>`. It is smaller and saves one jump in memory. Create it with `Rc::from(\"text\")`. Source: Clippy documentation, rc_buffer.",
body: String.raw`A route plan is shown on two screens. You cannot tell which screen will be closed last. One owner does not fit this story.

~Rc<T>~ is a **reference counted** pointer. Several ~Rc~ values own the same data. It keeps a count, and frees the data when the last owner is dropped.

~~~rust
use std::rc::Rc;

fn main() {
    let a = Rc::new(String::from("doc"));
    let b = Rc::clone(&a);
    print!("{} ", Rc::strong_count(&a));
    {
        let c = Rc::clone(&a);
        print!("{} ", Rc::strong_count(&c));
    }
    println!("{}", Rc::strong_count(&b)); // prints 2 3 2
}
~~~

~Rc::clone~ copies the pointer and adds one to the count. It does not copy the text. When ~c~ goes out of scope, the count goes down again.

![Two Rc values point to one shared allocation that records how many owners it has.](fig:rc)

Several owners means several readers, so an ~Rc~ gives only ~&~ access. You can read through it as if it were the value, but you cannot change it.

An ~Rc~ is an owned value like any other, so assigning it moves it. Each extra owner needs its own ~Rc::clone~.

~Rc~ works within one thread only. The Concurrency chapter has the version for several threads.`,
task: ['Two screens share one route plan without copying it', 'Make `open_screens` compile, so that both screens own the same stops', 'It returns the number of owners'],
starterError: 'E0382',
starter: String.raw`use std::rc::Rc;

struct Screen {
    plan: Rc<Vec<String>>,
}

fn open_screens(plan: Rc<Vec<String>>) -> (Screen, Screen, usize) {
    let map = Screen { plan };
    let list = Screen { plan };
    let owners = Rc::strong_count(&list.plan);
    (map, list, owners)
}

fn main() {
    let (map, list, owners) = open_screens(Rc::new(vec![String::from("Elm St")]));
    println!("{owners} {} {}", map.plan.len(), list.plan[0]);
}
`,
expected: '2 1 Elm St',
tests: String.raw`#[test]
fn both_screens_see_one_plan() {
    let (map, list, owners) = open_screens(Rc::new(vec![String::from("a")]));
    assert!(Rc::ptr_eq(&map.plan, &list.plan));
    assert_eq!(owners, 2);
}

#[test]
fn closing_a_screen_lowers_the_count() {
    let (map, list, _) = open_screens(Rc::new(vec![]));
    drop(map);
    assert_eq!(Rc::strong_count(&list.plan), 1);
}`,
solution: String.raw`use std::rc::Rc;

struct Screen {
    plan: Rc<Vec<String>>,
}

fn open_screens(plan: Rc<Vec<String>>) -> (Screen, Screen, usize) {
    let map = Screen { plan: Rc::clone(&plan) };
    let list = Screen { plan };
    let owners = Rc::strong_count(&list.plan);
    (map, list, owners)
}

fn main() {
    let (map, list, owners) = open_screens(Rc::new(vec![String::from("Elm St")]));
    println!("{owners} {} {}", map.plan.len(), list.plan[0]);
}
`,
hint: 'The first screen needs an owner of its own, and the second can take the one you were given.',
wrong: [['Screen { plan: Rc::clone(&plan) };', 'Screen { plan: Rc::new((*plan).clone()) };']],
snippets: [
{ compiles: true, stdout: '2 3 2', code: String.raw`use std::rc::Rc;

fn main() {
    let a = Rc::new(String::from("doc"));
    let b = Rc::clone(&a);
    print!("{} ", Rc::strong_count(&a));
    {
        let c = Rc::clone(&a);
        print!("{} ", Rc::strong_count(&c));
    }
    println!("{}", Rc::strong_count(&b));
}` },
{ compiles: false, errorCode: 'E0277', code: String.raw`fn main() {
    let a = std::rc::Rc::new(1);
    std::thread::spawn(move || println!("{a}"));
}` }] },

{ id: 'rc-refcell', bin: 'ch10_13_refcell', title: 'Changing shared data', type: 'code', kind: 'step', difficulty: 6,
tip: "Before you add a `RefCell` to please the borrow checker, try to split the struct into smaller ones. Separate parts can be borrowed at the same time, and the design often gets clearer. Source: Rust Design Patterns, Struct decomposition for independent borrowing.",
body: String.raw`To change a value that has several owners, you add ~RefCell<T>~. It checks the borrow rules **while the program runs**.

~~~rust
use std::{cell::RefCell, rc::Rc};

fn main() {
    let a = Rc::new(RefCell::new(vec![1]));
    let b = Rc::clone(&a);
    b.borrow_mut().push(2);
    println!("{:?}", a.borrow()); // [1, 2]
}
~~~

~borrow_mut()~ asks for exclusive access and ~borrow()~ for shared access. Each returns a **guard**, and the borrow ends when the guard is dropped. In the ~push~ line, that happens at the semicolon.

The rule is the one you know, many readers or one writer. Only the moment of the check has moved.

| | Plain ownership | ~Rc<RefCell<T>>~ |
| --- | --- | --- |
| owners | one | many |
| borrow errors | at compile time | panic at run time |
| threads | can be moved | one thread only |

Sharing one object between several holders is the normal case in Python and Java. Rust makes it a choice you write down, for the few places that need it.

~~~predict
You change the list through ~b~ and print it through ~a~. Why does ~a~ see the new item?
---
Both owners point at one cell. There is a single list, so a push through any owner is seen by all.
~~~`,
task: ['Two scanners add to one count of parcels', '`scan_both` gives the tally a second owner, adds 1 through each and returns the number of owners'],
starter: String.raw`use std::{cell::RefCell, rc::Rc};

fn scan_both(tally: &Rc<RefCell<u32>>) -> usize {
    let mut second = *tally.borrow();
    second += 2;
    Rc::strong_count(tally)
}

fn main() {
    let tally = Rc::new(RefCell::new(0));
    println!("{} {}", scan_both(&tally), tally.borrow());
}
`,
expected: '2 2',
tests: String.raw`#[test]
fn both_scanners_count() {
    let tally = Rc::new(RefCell::new(5));
    assert_eq!(scan_both(&tally), 2);
    assert_eq!(*tally.borrow(), 7);
}

#[test]
fn the_second_owner_is_dropped_afterwards() {
    let tally = Rc::new(RefCell::new(0));
    scan_both(&tally);
    assert_eq!(Rc::strong_count(&tally), 1);
}`,
solution: String.raw`use std::{cell::RefCell, rc::Rc};

fn scan_both(tally: &Rc<RefCell<u32>>) -> usize {
    let second = Rc::clone(tally);
    *tally.borrow_mut() += 1;
    *second.borrow_mut() += 1;
    Rc::strong_count(tally)
}

fn main() {
    let tally = Rc::new(RefCell::new(0));
    println!("{} {}", scan_both(&tally), tally.borrow());
}
`,
hint: 'The starter adds to a copy of the number. Write through `borrow_mut` with a `*`.',
wrong: [['*second.borrow_mut() += 1;', '']],
snippets: [
{ compiles: true, stdout: '[1, 2]', code: String.raw`use std::{cell::RefCell, rc::Rc};

fn main() {
    let a = Rc::new(RefCell::new(vec![1]));
    let b = Rc::clone(&a);
    b.borrow_mut().push(2);
    println!("{:?}", a.borrow());
}` }] },

{ id: 'refcell-panic', bin: 'ch10_14_refcell_panic', title: 'Two writers at once', type: 'code', kind: 'step', difficulty: 6,
body: String.raw`With ~&mut~, two writers are a compile error. With ~RefCell~, the compiler cannot see them, and you find out when the line runs:

~~~rust
use std::cell::RefCell;

fn main() {
    let count = RefCell::new(0);
    let mut first = count.borrow_mut();
    let mut second = count.borrow_mut();
    *first += 1;
    *second += 1;
}
~~~

~~~text
thread 'main' panicked at src/main.rs:6:28:
RefCell already borrowed
~~~

A reader and a writer clash in the same way. A guard that is stored in a variable stays alive until the end of its block. Most panics with ~RefCell~ come from a function that holds one and then calls another function that borrows the same cell.

- Take what you need out of the cell, by copying or cloning it, and let the guard go before doing anything else: choose this normally.
- Put the first borrow in an inner block: choose this when you need the guard for several lines.
- Use ~try_borrow_mut()~, which returns a ~Result~: choose this when a conflict is possible and you can carry on.

If you find guards passed between several functions, the design probably wants one owner and ~&mut~ references after all.`,
task: ['The depot repeats the last shelf number in its log, and the program panics', 'Fix `repeat_last` so that the reading borrow ends before the writing one'],
starter: String.raw`use std::cell::RefCell;

fn repeat_last(log: &RefCell<Vec<u32>>) {
    let entries = log.borrow();
    if let Some(&last) = entries.last() {
        log.borrow_mut().push(last);
    }
}

fn main() {
    let log = RefCell::new(vec![7]);
    repeat_last(&log);
    println!("{:?}", log.borrow());
}
`,
expected: '[7, 7]',
tests: String.raw`#[test]
fn repeats_the_last_entry() {
    let log = RefCell::new(vec![1, 7]);
    repeat_last(&log);
    assert_eq!(*log.borrow(), vec![1, 7, 7]);
}

#[test]
fn an_empty_log_stays_empty() {
    let log = RefCell::new(Vec::new());
    repeat_last(&log);
    assert!(log.borrow().is_empty());
}`,
solution: String.raw`use std::cell::RefCell;

fn repeat_last(log: &RefCell<Vec<u32>>) {
    let last = log.borrow().last().copied();
    if let Some(last) = last {
        log.borrow_mut().push(last);
    }
}

fn main() {
    let log = RefCell::new(vec![7]);
    repeat_last(&log);
    println!("{:?}", log.borrow());
}
`,
hint: 'Copy the number into its own variable first. The guard of that statement is gone at the semicolon.',
wrong: [['.last().copied()', '.first().copied()']],
snippets: [
{ compiles: true, panics: 'already', code: String.raw`use std::cell::RefCell;

fn main() {
    let count = RefCell::new(0);
    let mut first = count.borrow_mut();
    let mut second = count.borrow_mut();
    *first += 1;
    *second += 1;
}` }] },

{ id: 'weak', bin: 'ch10_15_cycles', title: 'Cycles and Weak', type: 'quiz', kind: 'step', difficulty: 6,
body: String.raw`Counting owners has one blind spot. Suppose a hub holds an ~Rc~ to a van, and the van holds an ~Rc~ back to the hub. Each keeps the count of the other above zero. When your own variables are gone, both counts stay at 1, and the memory is never freed. This is a **cycle**.

The compiler does not catch it. A leak is not a memory safety error: nothing reads freed memory, the data is only never released.

~Weak<T>~ is a pointer that does not count. You make one with ~Rc::downgrade~ and use it for the back link, so that ownership runs in one direction only.

~~~rust
use std::rc::Rc;

fn main() {
    let hub = Rc::new(String::from("NORTH"));
    let back = Rc::downgrade(&hub);
    println!("{}", Rc::strong_count(&hub)); // 1
    println!("{:?}", back.upgrade());
    drop(hub);
    println!("{:?}", back.upgrade()); // None
}
~~~

The value may already be gone, so a ~Weak~ cannot be read directly. ~upgrade()~ returns an ~Option~: ~Some~ with a fresh ~Rc~ while the value lives, and ~None~ afterwards.

A useful rule is that a parent owns its children with ~Rc~, and a child points back with ~Weak~.

Garbage collectors in Java, Go and Python find and free such cycles. Rust has no collector, so you choose the direction of ownership yourself.`,
question: 'What does this print?',
code: 'let a = Rc::new(5);\nlet w = Rc::downgrade(&a);\nlet b = Rc::clone(&a);\ndrop(a);\nprintln!("{}", w.upgrade().is_some());',
options: ['`false`', '`true`', 'A compile error', 'A panic'],
answer: 1,
explain: '`b` is still an owner, so the value lives and `upgrade` succeeds.',
why: ['Only one of the two owners was dropped.', null, '`a` is not used after the drop.', '`upgrade` returns an `Option` and never panics.'],
more: [
{ question: 'Two `Rc` nodes point to each other. What happens when the variables that held them go out of scope?', options: ['Both are freed', 'The program panics', 'Neither is freed', 'It does not compile'], answer: 2, explain: 'Each node keeps the count of the other at one.', why: ['A count never reaches zero.', 'A leak causes no panic.', null, 'The compiler does not look for cycles.'] }],
snippets: [
{ compiles: true, stdout: '1\nSome("NORTH")\nNone', code: String.raw`use std::rc::Rc;

fn main() {
    let hub = Rc::new(String::from("NORTH"));
    let back = Rc::downgrade(&hub);
    println!("{}", Rc::strong_count(&hub));
    println!("{:?}", back.upgrade());
    drop(hub);
    println!("{:?}", back.upgrade());
}` },
{ compiles: true, stdout: 'true', code: String.raw`use std::rc::Rc;
fn main() {
    let a = Rc::new(5);
    let w = Rc::downgrade(&a);
    let b = Rc::clone(&a);
    drop(a);
    println!("{}", w.upgrade().is_some());
}` }] },

{ id: 'task-log', bin: 'ch10_16_audit_log', title: 'A shared audit log', type: 'code', kind: 'step', difficulty: 6,
body: String.raw`Billing and the courier app must both write to one audit log, in order. If each had its own list, you would have to merge them and guess the order. Neither service owns the log alone, and both must change it, so this is a case for ~Rc<RefCell<...>>~.

~type~ declares a shorter name for a long type. It creates nothing new.

~~~rust
use std::{cell::RefCell, rc::Rc};

type Total = Rc<RefCell<u32>>;

fn main() {
    let total = Total::default();
    let handle = Rc::clone(&total);
    *handle.borrow_mut() += 5;
    println!("{} {}", total.borrow(), Rc::strong_count(&total)); // 5 2
}
~~~

~Total::default()~ builds an empty value: a count of 0 inside a cell inside an ~Rc~. ~handle~ is a second owner of the same cell.

Writing ~Log::default()~ inside a constructor would compile and be wrong, because it starts a separate empty log. An extra owner comes from ~Rc::clone~.

A service that is dropped at once leaves its messages behind, because the data lives as long as any owner does.

Before using this pattern, ask whether one owner with ~&mut~ would do. A function that receives ~&mut Vec<String>~ is checked by the compiler and cannot panic. Choose ~Rc~ when no single part of the program clearly outlives the others.`,
task: ['`Service::new(name, &log)` shares the given log', '`record(msg)` appends `<name>: <msg>` to it'],
starter: String.raw`use std::{cell::RefCell, rc::Rc};

type Log = Rc<RefCell<Vec<String>>>;

struct Service {
    name: String,
    log: Log,
}

impl Service {
    fn new(name: &str, log: &Log) -> Self {
        Self { name: name.to_string(), log: Log::default() }
    }

    fn record(&self, msg: &str) {}
}

fn main() {
    let log = Log::default();
    let billing = Service::new("billing", &log);
    billing.record("invoice sent");
    println!("{:?}", log.borrow());
}
`,
expected: '["billing: invoice sent"]',
tests: String.raw`#[test]
fn services_share_one_log() {
    let log = Log::default();
    let a = Service::new("a", &log);
    let b = Service::new("b", &log);
    a.record("1");
    b.record("2");
    assert_eq!(*log.borrow(), vec!["a: 1", "b: 2"]);
    assert_eq!(Rc::strong_count(&log), 3);
}

#[test]
fn log_outlives_a_service() {
    let log = Log::default();
    Service::new("x", &log).record("bye");
    assert_eq!(log.borrow().len(), 1);
    assert_eq!(Rc::strong_count(&log), 1);
}`,
solution: String.raw`use std::{cell::RefCell, rc::Rc};

type Log = Rc<RefCell<Vec<String>>>;

struct Service {
    name: String,
    log: Log,
}

impl Service {
    fn new(name: &str, log: &Log) -> Self {
        Self { name: name.to_string(), log: Rc::clone(log) }
    }

    fn record(&self, msg: &str) {
        self.log.borrow_mut().push(format!("{}: {msg}", self.name));
    }
}

fn main() {
    let log = Log::default();
    let billing = Service::new("billing", &log);
    billing.record("invoice sent");
    println!("{:?}", log.borrow());
}
`,
hint: 'Each service needs another owner of the given log. `record` borrows it mutably for one statement.',
wrong: [['"{}: {msg}", self.name', '"{} {msg}", self.name']],
snippets: [
{ compiles: true, stdout: '5 2', code: String.raw`use std::{cell::RefCell, rc::Rc};

type Total = Rc<RefCell<u32>>;

fn main() {
    let total = Total::default();
    let handle = Rc::clone(&total);
    *handle.borrow_mut() += 5;
    println!("{} {}", total.borrow(), Rc::strong_count(&total));
}` }] }
],

challenges: [
{ id: 'manifest-reader', bin: 'ch10_17_manifest_reader', title: 'Read a manifest without copying', type: 'code', kind: 'challenge', difficulty: 7,
body: String.raw`A manifest is one large text with a parcel per line, ~code;city~. Copying it is too slow.

Your job is to make ~Manifest~ an iterator over its lines that yields ~(code, city)~ slices of the text, and to write ~busiest~. Lines that lack ~;~, or have an empty code or city, are skipped. ~busiest~ returns the city with the most parcels, the first in A to Z order on a tie.

~~~rust
struct Manifest<'a> { rest: &'a str }
fn busiest(text: &str) -> Option<&str>
~~~

~~~text
"CL-1;Oslo\nbad\nCL-2;Moss\nCL-3;Oslo"
  items:   (CL-1, Oslo), (CL-2, Moss), (CL-3, Oslo)
  busiest: Some("Oslo")
~~~`,
starter: String.raw`use std::collections::BTreeMap;

struct Manifest<'a> {
    rest: &'a str,
}

impl<'a> Iterator for Manifest<'a> {
    type Item = (&'a str, &'a str);

    fn next(&mut self) -> Option<Self::Item> {
        todo!()
    }
}

fn busiest(text: &str) -> Option<&str> {
    todo!()
}

fn main() {
    println!("{:?}", busiest("CL-1;Oslo"));
}
`,
tests: String.raw`#[test]
fn yields_each_parcel() {
    let got: Vec<_> = Manifest { rest: "CL-1;Oslo\nCL-2;Moss\n" }.collect();
    assert_eq!(got, vec![("CL-1", "Oslo"), ("CL-2", "Moss")]);
}

#[test]
fn skips_broken_lines() {
    let got: Vec<_> = Manifest { rest: "bad\n;Oslo\nCL-1;\n\nCL-2;Moss" }.collect();
    assert_eq!(got, vec![("CL-2", "Moss")]);
}

#[test]
fn items_point_into_the_text() {
    let text = String::from("CL-1;Oslo");
    let (code, _) = Manifest { rest: &text }.next().unwrap();
    assert_eq!(code.as_ptr(), text.as_ptr());
}

#[test]
fn counts_the_cities() {
    assert_eq!(busiest("a;Oslo\nb;Moss\nc;Oslo"), Some("Oslo"));
}

#[test]
fn a_tie_takes_the_first_name() {
    assert_eq!(busiest("a;Oslo\nb;Moss"), Some("Moss"));
}

#[test]
fn nothing_to_count() {
    assert_eq!(busiest("bad"), None);
    assert!(Manifest { rest: "" }.next().is_none());
}`,
solution: String.raw`use std::collections::BTreeMap;

struct Manifest<'a> {
    rest: &'a str,
}

impl<'a> Iterator for Manifest<'a> {
    type Item = (&'a str, &'a str);

    fn next(&mut self) -> Option<Self::Item> {
        while !self.rest.is_empty() {
            let text: &'a str = self.rest;
            let (line, tail) = text.split_once('\n').unwrap_or((text, ""));
            self.rest = tail;
            if let Some((code, city)) = line.split_once(';') {
                if !code.is_empty() && !city.is_empty() {
                    return Some((code, city));
                }
            }
        }
        None
    }
}

fn busiest(text: &str) -> Option<&str> {
    let mut counts = BTreeMap::new();
    for (_, city) in (Manifest { rest: text }) {
        *counts.entry(city).or_insert(0) += 1;
    }
    let mut best: Option<(&str, u32)> = None;
    for (city, count) in counts {
        if best.map_or(true, |(_, top)| count > top) {
            best = Some((city, count));
        }
    }
    best.map(|(city, _)| city)
}

fn main() {
    println!("{:?}", busiest("CL-1;Oslo"));
}
`,
hint: 'Cut one line off `rest` in a loop until a good one turns up. A sorted map helps with the tie.',
wrong: [['count > top', 'count >= top'], ['!code.is_empty() && !city.is_empty()', '!code.is_empty()']] },

{ id: 'shelf-tree', bin: 'ch10_18_shelf_tree', title: 'A tree of shelf numbers', type: 'code', kind: 'challenge', difficulty: 7,
body: String.raw`Mara wants parcel weights kept in order while they arrive. A binary tree does that: smaller values go left, others go right.

Your job is to write ~insert~ and ~walk~ for ~Tree~. ~insert~ adds a value, and equal values go right. ~walk~ appends every value to ~out~, smallest first. An empty child is ~None~.

~~~rust
fn insert(&mut self, value: u32)
fn walk(&self, out: &mut Vec<u32>)
~~~

~~~text
new(5), insert 3, 8, 4   walk gives [3, 4, 5, 8]
~~~

~if let Some(child) = &mut self.left~ borrows a child for changing.`,
starter: String.raw`struct Tree {
    value: u32,
    left: Option<Box<Tree>>,
    right: Option<Box<Tree>>,
}

impl Tree {
    fn new(value: u32) -> Tree {
        Tree { value, left: None, right: None }
    }

    fn insert(&mut self, value: u32) {
        todo!()
    }

    fn walk(&self, out: &mut Vec<u32>) {
        todo!()
    }
}

fn main() {
    let mut tree = Tree::new(5);
    tree.insert(3);
    let mut out = Vec::new();
    tree.walk(&mut out);
    println!("{out:?}");
}
`,
tests: String.raw`fn build(values: &[u32]) -> Tree {
    let mut tree = Tree::new(values[0]);
    for &v in &values[1..] {
        tree.insert(v);
    }
    tree
}

fn all(tree: &Tree) -> Vec<u32> {
    let mut out = Vec::new();
    tree.walk(&mut out);
    out
}

#[test]
fn follows_the_example() {
    assert_eq!(all(&build(&[5, 3, 8, 4])), vec![3, 4, 5, 8]);
}

#[test]
fn smaller_goes_left() {
    let tree = build(&[5, 3]);
    assert_eq!(tree.left.as_ref().map(|t| t.value), Some(3));
    assert!(tree.right.is_none());
}

#[test]
fn equal_goes_right() {
    let tree = build(&[5, 5]);
    assert!(tree.left.is_none());
    assert_eq!(all(&tree), vec![5, 5]);
}

#[test]
fn goes_down_several_levels() {
    let tree = build(&[9, 1, 8, 2, 7]);
    assert_eq!(all(&tree), vec![1, 2, 7, 8, 9]);
}

#[test]
fn a_single_value() {
    assert_eq!(all(&Tree::new(1)), vec![1]);
}

#[test]
fn appends_to_what_is_there() {
    let mut out = vec![0];
    Tree::new(2).walk(&mut out);
    assert_eq!(out, vec![0, 2]);
}`,
solution: String.raw`struct Tree {
    value: u32,
    left: Option<Box<Tree>>,
    right: Option<Box<Tree>>,
}

impl Tree {
    fn new(value: u32) -> Tree {
        Tree { value, left: None, right: None }
    }

    fn insert(&mut self, value: u32) {
        let side = if value < self.value { &mut self.left } else { &mut self.right };
        match side {
            Some(child) => child.insert(value),
            None => *side = Some(Box::new(Tree::new(value))),
        }
    }

    fn walk(&self, out: &mut Vec<u32>) {
        if let Some(left) = &self.left {
            left.walk(out);
        }
        out.push(self.value);
        if let Some(right) = &self.right {
            right.walk(out);
        }
    }
}

fn main() {
    let mut tree = Tree::new(5);
    tree.insert(3);
    let mut out = Vec::new();
    tree.walk(&mut out);
    println!("{out:?}");
}
`,
hint: 'Choose the side first. A child that exists takes the value itself, and an empty side gets a new box.',
wrong: [['value < self.value', 'value <= self.value']] }
]
} satisfies Chapter;
