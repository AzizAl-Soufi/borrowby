import type { Chapter } from '../../src/lib/course/types.ts';

export default {
id: 'ch04', title: 'Borrowing', summary: 'References and slices: use a value without owning it.',
lessons: [

{ id: 'shared-refs', bin: 'ch04_01_shared_refs', title: 'Lend it, do not hand it over', type: 'code', kind: 'step', difficulty: 3,
body: String.raw`In the Ownership chapter, a function that only wanted to measure a ~String~ had to take it and then hand it back:

~~~rust
fn measure(s: String) -> (String, usize) {
    let size = s.len();
    (s, size)
}
~~~

All that moving exists so that the caller can keep what was already theirs. There is a direct way. A **reference** lets code use a value without owning it. Creating one is called **borrowing**. You write ~&value~, and its type is ~&T~, where ~T~ stands for any type.

~~~rust
fn length(s: &String) -> usize {
    s.len()
}

fn main() {
    let name = String::from("Ada");
    let n = length(&name);
    println!("{name} {n}");
}
~~~

~name~ owns a heap block. The call passes ~&name~, which is the address of ~name~, not the text. Inside ~length~, ~s~ follows that address to read the length. When ~length~ returns, ~s~ disappears, and nothing is freed because ~s~ owned nothing.

![The parameter s holds the address of name. The owner and its text do not move.](fig:shared-ref)

> Remember: ~&~ means look, but do not keep.`,
task: ['Mara’s intake desk prints two labels after measuring them', 'Make `total_len` borrow both strings, and fix the call in `main`'],
starterError: 'E0382',
starter: String.raw`fn total_len(a: String, b: String) -> usize {
    a.len() + b.len()
}

fn main() {
    let a = String::from("CL-1");
    let b = String::from("LOC-22");
    let n = total_len(a, b);
    println!("{a} {b} {n}");
}
`,
tests: String.raw`#[test]
fn borrows_both() {
    let a = String::from("ab");
    let b = String::from("cde");
    assert_eq!(total_len(&a, &b), 5);
    assert_eq!(a, "ab");
}`,
solution: String.raw`fn total_len(a: &String, b: &String) -> usize {
    a.len() + b.len()
}

fn main() {
    let a = String::from("CL-1");
    let b = String::from("LOC-22");
    let n = total_len(&a, &b);
    println!("{a} {b} {n}");
}
`,
hint: 'The change is in two places: the parameter types and the call.',
wrong: [['a.len() + b.len()', 'a.len()']],
snippets: [
{ compiles: true, stdout: 'ping 4', code: String.raw`fn measure(s: String) -> (String, usize) {
    let size = s.len();
    (s, size)
}

fn main() {
    let (body, size) = measure(String::from("ping"));
    println!("{body} {size}");
}` },
{ compiles: true, stdout: 'Ada 3', code: String.raw`fn length(s: &String) -> usize {
    s.len()
}

fn main() {
    let name = String::from("Ada");
    let n = length(&name);
    println!("{name} {n}");
}` }] },

{ id: 'many-readers', bin: 'ch04_02_many_readers', title: 'Many readers are fine', type: 'quiz', kind: 'step', difficulty: 3,
body: String.raw`A plain ~&~ reference is **shared**. You may have as many as you like at once, because none of them can change the value.

~~~rust
fn main() {
    let title = String::from("report");
    let header = &title;
    let footer = &title;
    println!("{header} {footer} {}", title.len());
}
~~~

~header~, ~footer~ and the owner all read the same text. A reference also prints like the value it points to, so you rarely need to write ~*header~ to follow it by hand.

A reference is one address, so passing it is as cheap as passing a number. It does not matter whether the value behind it holds three bytes or three million.

A reference is also never empty. There is no ~null~ in this type: a ~&String~ always points at a ~String~. When a value may be missing, Rust says so with ~Option~, which the Enums and matching chapter covers. In Java or Go you would have to check for ~null~ or ~nil~ and could forget to.

While a reference is in use, the owner cannot be moved or dropped. The compiler checks this, so the address cannot go stale. You pay nothing for that check while the program runs.

> Remember: a shared borrow is cheap, and you may hold many.`,
question: 'A `String` holds three million bytes. What does passing `&label` to a function copy?',
options: ['All three million bytes', 'One address', 'The three fields and the text', 'Nothing until the function reads'],
answer: 1,
explain: 'A reference is a single address, whatever the size of the value behind it.',
why: ['Only `clone` copies the text.', null, 'The text stays where it is.', 'The address is passed at the call.'],
more: [
{ question: 'What does this print?', code: 'let code = String::from("CL-7");\nlet a = &code;\nlet b = &code;\nprintln!("{a}{b}");', options: ['`CL-7CL-7`', 'A compile error, because of two borrows', 'Two addresses', '`CL-7` once'], answer: 0, explain: 'Shared references may overlap freely, and they print like the value.', why: [null, 'Any number of shared borrows may exist at once.', 'Printing a reference shows the value behind it.', 'Both names are printed.'] }],
snippets: [
{ compiles: true, stdout: 'report report 6', code: String.raw`fn main() {
    let title = String::from("report");
    let header = &title;
    let footer = &title;
    println!("{header} {footer} {}", title.len());
}` },
{ compiles: true, stdout: 'CL-7CL-7', code: String.raw`fn main() {
    let code = String::from("CL-7");
    let a = &code;
    let b = &code;
    println!("{a}{b}");
}` }] },

{ id: 'borrow-to-inspect', bin: 'ch04_03_borrow_to_inspect', title: 'Borrow to inspect', type: 'code', kind: 'step', difficulty: 3,
tip: "If a function needs to keep its argument, take it by value. Borrowing it and cloning inside hides the cost, while an owned parameter lets the caller choose between a move and a clone. Source: Rust API Guidelines, C-CALLER-CONTROL.",
body: String.raw`In work code, borrowing fits any function that inspects data: counting, searching, validating or formatting.

~~~rust
fn count_failed(codes: &[u16; 3]) -> usize {
    let mut failed = 0;
    for code in codes {
        if *code >= 400 {
            failed += 1;
        }
    }
    failed
}

fn main() {
    let codes = [200, 404, 500];
    println!("{} of {} failed", count_failed(&codes), codes.len());
}
~~~

~&[u16; 3]~ is a borrowed array of three numbers. The caller keeps the array and can still ask for its length after the call.

Walking over a borrowed array gives a reference to each number. The ~*~ follows the reference and reads the number, so it can be compared. This is called **dereferencing**. Method calls such as ~code.pow(2)~ do it for you, while comparisons with a plain number do not.

The signature already tells a reader a lot. This function can look at the codes and can neither change them nor keep them. In Java or Python every variable is a reference, and any holder may change the object behind it.

> Remember: read with ~&T~, and use ~*~ to reach a number behind a reference.`,
task: ['Idris counts the invoices above a limit without giving the list away', 'Complete `over_limit`: it borrows four amounts in cents and counts those greater than `limit`'],
starter: String.raw`fn over_limit(amounts: &[u64; 4], limit: u64) -> usize {
    0
}

fn main() {
    let amounts = [900, 12000, 4500, 30000];
    println!("{} of {}", over_limit(&amounts, 5000), amounts.len());
}
`,
tests: String.raw`#[test]
fn counts_large_amounts() {
    assert_eq!(over_limit(&[900, 12000, 4500, 30000], 5000), 2);
}

#[test]
fn equal_is_not_over() {
    assert_eq!(over_limit(&[5000, 5000, 5001, 1], 5000), 1);
}`,
solution: String.raw`fn over_limit(amounts: &[u64; 4], limit: u64) -> usize {
    let mut count = 0;
    for amount in amounts {
        if *amount > limit {
            count += 1;
        }
    }
    count
}

fn main() {
    let amounts = [900, 12000, 4500, 30000];
    println!("{} of {}", over_limit(&amounts, 5000), amounts.len());
}
`,
hint: 'Each item in the loop is a `&u64`.',
wrong: [['> limit', '>= limit']],
snippets: [
{ compiles: true, stdout: '2 of 3 failed', code: String.raw`fn count_failed(codes: &[u16; 3]) -> usize {
    let mut failed = 0;
    for code in codes {
        if *code >= 400 {
            failed += 1;
        }
    }
    failed
}

fn main() {
    let codes = [200, 404, 500];
    println!("{} of {} failed", count_failed(&codes), codes.len());
}` }] },

{ id: 'shared-is-read-only', bin: 'ch04_04_read_only', title: 'A shared reference cannot write', type: 'code', kind: 'step', difficulty: 3,
body: String.raw`The owner may be ~mut~, and a ~&~ reference to it still cannot change anything:

~~~rust
fn add_mark(s: &String) {
    s.push('!');
}

fn main() {
    let mut note = String::from("hi");
    add_mark(&note);
    println!("{note}");
}
~~~

~~~text
error[E0596]: cannot borrow ${'`'}*s${'`'} as mutable, as it is behind a ${'`'}&${'`'} reference
 --> src/main.rs:2:5
  |
2 |     s.push('!');
  |     ^ ${'`'}s${'`'} is a ${'`'}&${'`'} reference, so it cannot be borrowed as mutable
  |
...
~~~

Permission to write does not travel with a ~&~. It is part of the reference type. You have two ways out.

- Change the parameter to ~&mut String~: choose this when the function's job is to change the value.
- Build and return a new ~String~: choose this when the caller should keep the original as it was.

So ~length(&name)~ tells the reader that ~name~ will not change. C has ~const~ pointers, but they can be cast away.

| The function | Takes |
| --- | --- |
| only reads | ~&T~ |
| changes in place | ~&mut T~ |
| keeps or consumes the value | ~T~ |

Start with ~&T~, and move to the others only when the body needs them.

In Rust, you can tell from the call alone which values a function is able to change.

> Remember: a ~&~ reference can read and never write.`,
task: ['Pim wants a shouted copy of a customer note, with the original kept', 'Fix `urgent` so that it returns a new `String` with `!` at the end and does not change the input'],
starterError: 'E0596',
starter: String.raw`fn urgent(note: &String) -> String {
    note.push('!');
    note.clone()
}

fn main() {
    let note = String::from("ring twice");
    println!("{} / {note}", urgent(&note));
}
`,
tests: String.raw`#[test]
fn returns_a_marked_copy() {
    let note = String::from("fragile");
    assert_eq!(urgent(&note), "fragile!");
    assert_eq!(note, "fragile");
}`,
solution: String.raw`fn urgent(note: &String) -> String {
    let mut copy = note.clone();
    copy.push('!');
    copy
}

fn main() {
    let note = String::from("ring twice");
    println!("{} / {note}", urgent(&note));
}
`,
hint: 'Make your own `String` first, then change that one.',
wrong: [["push('!')", "push('.')"]],
snippets: [
{ compiles: false, errorCode: 'E0596', code: String.raw`fn add_mark(s: &String) {
    s.push('!');
}

fn main() {
    let mut note = String::from("hi");
    add_mark(&note);
    println!("{note}");
}` }] },

{ id: 'mut-ref', bin: 'ch04_05_mut_ref', title: 'A reference that may write', type: 'code', kind: 'step', difficulty: 3,
body: String.raw`You want a function to tidy up a string in place, without giving the string away. ~&mut~ lends a value and allows changes.

~~~rust
fn add_dot(s: &mut String) {
    s.push('.');
}

fn main() {
    let mut s = String::from("end");
    add_dot(&mut s);
    println!("{s}");
}
~~~

Three places say that a change may happen. The owner is ~let mut~, the call passes ~&mut s~, and the parameter type is ~&mut String~. No change can happen by surprise.

![add_dot writes through its reference into the String that main still owns.](fig:mut-ref)

~push~ runs on the original. There is no copy to hand back, and ~main~ sees the dot after the call.

A number works the same way, with one extra mark. A method call follows the reference for you, but arithmetic does not. To add to a ~&mut u32~ named ~count~, write ~*count += 1;~, which changes the number behind the reference.

A ~Vec~ can be lent too. A ~&mut Vec<u32>~ allows ~push~, and the caller keeps the list.

> Remember: ~&mut~ lends the value with permission to change it.`,
task: ['Noor records each scan in a log and counts it', '`record` pushes `code` onto the log and adds 1 to the counter', 'Change the signature and the call so that the caller sees both changes'],
starterError: 'E0596',
starter: String.raw`fn record(log: &Vec<u32>, count: &u32, code: u32) {
    log.push(code);
    *count += 1;
}

fn main() {
    let mut log = Vec::new();
    let mut count = 0;
    record(&log, &count, 4821);
    println!("{log:?} {count}");
}
`,
tests: String.raw`#[test]
fn records_and_counts() {
    let mut log = Vec::new();
    let mut count = 0;
    record(&mut log, &mut count, 7);
    record(&mut log, &mut count, 9);
    assert_eq!(log, [7, 9]);
    assert_eq!(count, 2);
}`,
solution: String.raw`fn record(log: &mut Vec<u32>, count: &mut u32, code: u32) {
    log.push(code);
    *count += 1;
}

fn main() {
    let mut log = Vec::new();
    let mut count = 0;
    record(&mut log, &mut count, 4821);
    println!("{log:?} {count}");
}
`,
hint: 'Both lent values need the writing kind of reference, at the signature and at the call.',
snippets: [
{ compiles: true, stdout: 'end.', code: String.raw`fn add_dot(s: &mut String) {
    s.push('.');
}

fn main() {
    let mut s = String::from("end");
    add_dot(&mut s);
    println!("{s}");
}` }] },

{ id: 'mutable-refs', bin: 'ch04_06_one_writer', title: 'Many readers or one writer', type: 'quiz', kind: 'step', difficulty: 4,
body: String.raw`One rule covers all borrowing. At any moment a value may have **many ~&~ references or exactly one ~&mut~**, never both.

Think of a shared document. Any number of people can read a printed copy. While one person is editing, nobody else gets to look at a half-finished sentence.

~~~rust
fn main() {
    let mut text = String::new();
    let a = &mut text;
    let b = &mut text;
    a.push('1');
    b.push('2');
}
~~~

~~~text
error[E0499]: cannot borrow ${'`'}text${'`'} as mutable more than once at a time
 --> src/main.rs:4:13
  |
3 |     let a = &mut text;
  |             --------- first mutable borrow occurs here
4 |     let b = &mut text;
  |             ^^^^^^^^^ second mutable borrow occurs here
5 |     a.push('1');
  |     - first borrow later used here
...
~~~

Two writers at once give E0499. The rule also prevents data races between threads, as you will see in the Concurrency chapter.

| You hold | You may also create |
| --- | --- |
| ~&T~ | more ~&T~ |
| ~&mut T~ | nothing until its last use |

The "last use" matters. A borrow stays alive for as long as something still uses the reference.

While ~a~ is waiting to be used on line 5, the second borrow on line 4 has nowhere to go. The compiler refuses it at that point, and nothing runs.

> Remember: many readers or one writer.`,
question: '`let a = &mut s; let b = &mut s; b.push(1); a.push(2);` (s is a `Vec`). What happens to this code?',
options: ['Compile error E0499', 'Both pushes work', 'Only `b` can push', 'Panic at run time'],
answer: 0,
explain: '`a` is used after `b` is created, so two mutable borrows are alive at the same time.',
why: [null, 'The borrow of `a` is still alive, because `a` is used after `b` is made.', 'The compiler refuses the program before any push happens.', 'This is checked while compiling, not while running.'],
more: [
{ question: 'You need both edits. Which change makes this compile?', code: 'let mut text = String::new();\nlet a = &mut text;\nlet b = &mut text;\na.push(\'1\');\nb.push(\'2\');', options: ['Create `b` after the last use of `a`', 'Declare `a` with `let mut`', 'Make both references `&text`', 'Swap the two `push` lines'], answer: 0, explain: 'With `b` created after `a.push`, the borrows no longer overlap.', why: [null, 'The variable `a` is never assigned again. The problem is two borrows.', 'Shared references cannot push.', 'The two mutable borrows would still overlap.'] }],
snippets: [
{ compiles: false, errorCode: 'E0499', code: String.raw`fn main() {
    let mut text = String::new();
    let a = &mut text;
    let b = &mut text;
    a.push('1');
    b.push('2');
}` },
{ compiles: false, errorCode: 'E0499', code: String.raw`fn main() {
    let mut s = vec![0];
    let a = &mut s;
    let b = &mut s;
    b.push(1);
    a.push(2);
}` }] },

{ id: 'last-use', bin: 'ch04_07_last_use', title: 'A borrow ends at its last use', type: 'code', kind: 'step', difficulty: 4,
body: String.raw`A borrow does not last until the closing brace. It ends after the last line that uses the reference. So the order of lines can fix or break a program:

~~~rust
fn main() {
    let mut v = String::from("a");
    let first = &v;
    v.push('b');
    println!("{first}");
}
~~~

~~~text
error[E0502]: cannot borrow ${'`'}v${'`'} as mutable because it is also borrowed as immutable
 --> src/main.rs:4:5
  |
3 |     let first = &v;
  |                 -- immutable borrow occurs here
4 |     v.push('b');
  |     ^^^^^^^^^^^ mutable borrow occurs here
5 |     println!("{first}");
  |                ----- immutable borrow later used here
~~~

Read the three markers in order: where the shared borrow starts, where the write is attempted, and where the old reference is still needed.

It matters because ~push~ may move the text to a bigger heap block. ~first~ would then point to freed memory. C++ has this bug with iterators, and it compiles there.

- Use ~first~ before the ~push~: choose this when you only needed an early look.
- Store a copy, with ~let first = v.clone();~: choose this when you need the old text after the change.

Here the borrow held by ~first~ is still needed on line 5, so line 4 may not write. Move the ~println!~ up one line and the same code compiles.

> Remember: finish reading before you write.`,
task: ['Mara’s report shows how many parcels there were before one more arrived', 'Fix `arrive` so that it returns the old copy of the first label and the new list length', 'Do not remove the `push`'],
starterError: 'E0502',
starter: String.raw`fn arrive(shelf: &mut Vec<String>) -> (String, usize) {
    let first = &shelf[0];
    shelf.push(String::from("CL-new"));
    (first.clone(), shelf.len())
}

fn main() {
    let mut shelf = vec![String::from("CL-1")];
    println!("{:?}", arrive(&mut shelf));
}
`,
tests: String.raw`#[test]
fn reports_and_adds() {
    let mut shelf = vec![String::from("CL-1"), String::from("CL-2")];
    assert_eq!(arrive(&mut shelf), (String::from("CL-1"), 3));
    assert_eq!(shelf[2], "CL-new");
}`,
solution: String.raw`fn arrive(shelf: &mut Vec<String>) -> (String, usize) {
    let first = shelf[0].clone();
    shelf.push(String::from("CL-new"));
    (first, shelf.len())
}

fn main() {
    let mut shelf = vec![String::from("CL-1")];
    println!("{:?}", arrive(&mut shelf));
}
`,
hint: 'What must `first` be so that no borrow of `shelf` is alive at the `push`?',
wrong: [['shelf[0]', 'shelf[1]']],
snippets: [
{ compiles: false, errorCode: 'E0502', code: String.raw`fn main() {
    let mut v = String::from("a");
    let first = &v;
    v.push('b');
    println!("{first}");
}` }] },

{ id: 'reborrow', bin: 'ch04_08_reborrow', title: 'Passing the permission on', type: 'code', kind: 'step', difficulty: 4,
body: String.raw`A function that received ~&mut~ may lend it further, one call at a time:

~~~rust
fn add_dot(s: &mut String) {
    s.push('.');
}

fn add_two(s: &mut String) {
    add_dot(s);
    add_dot(s);
}

fn main() {
    let mut s = String::from("end");
    add_two(&mut s);
    println!("{s}");
}
~~~

Inside ~add_two~, ~s~ is already a reference, so you pass ~s~ and not ~&mut s~. Each inner call borrows from it and returns before the next one starts. There is never more than one writer at a time.

This is how larger jobs are split in Rust. The owner lends a value once, and the function that received it shares the work among smaller helpers. Each helper gets the value for the length of its own call.

~~~predict
~let a = &mut n; *a += 1; let b = &mut n; *b += 1;~ with ~let mut n = 0;~. Does it compile?
---
Yes, because ~a~ is not used after its own line, so its borrow has ended before ~b~ starts. ~n~ becomes 2.
~~~

> Remember: a borrowed ~&mut~ can be lent on, one call after another.`,
task: ['Noor’s app builds a scan line from a tracking code and a hub', 'Write `stamp` so that it appends `@` and the hub to the text', 'Then `scan_twice` calls it for both hubs, in order'],
starter: String.raw`fn stamp(line: &mut String, hub: &str) {
    // append "@" and the hub
}

fn scan_twice(line: &mut String) {
    // NORTH first, then EAST
}

fn main() {
    let mut line = String::from("CL-4821");
    scan_twice(&mut line);
    println!("{line}");
}
`,
tests: String.raw`#[test]
fn stamps_once() {
    let mut line = String::from("CL-1");
    stamp(&mut line, "WEST");
    assert_eq!(line, "CL-1@WEST");
}

#[test]
fn stamps_both_hubs() {
    let mut line = String::from("CL-1");
    scan_twice(&mut line);
    assert_eq!(line, "CL-1@NORTH@EAST");
}`,
solution: String.raw`fn stamp(line: &mut String, hub: &str) {
    line.push('@');
    line.push_str(hub);
}

fn scan_twice(line: &mut String) {
    stamp(line, "NORTH");
    stamp(line, "EAST");
}

fn main() {
    let mut line = String::from("CL-4821");
    scan_twice(&mut line);
    println!("{line}");
}
`,
hint: 'Use `push` for one character and `push_str` for the hub. `scan_twice` only needs two calls.',
snippets: [
{ compiles: true, stdout: 'end..', code: String.raw`fn add_dot(s: &mut String) {
    s.push('.');
}

fn add_two(s: &mut String) {
    add_dot(s);
    add_dot(s);
}

fn main() {
    let mut s = String::from("end");
    add_two(&mut s);
    println!("{s}");
}` },
{ compiles: true, stdout: '2', code: String.raw`fn main() {
    let mut n = 0;
    let a = &mut n;
    *a += 1;
    let b = &mut n;
    *b += 1;
    println!("{n}");
}` }] },

{ id: 'dangling', bin: 'ch04_09_dangling', title: 'No dangling references', type: 'quiz', kind: 'step', difficulty: 4,
body: String.raw`In C, this compiles with only a warning and fails later, often somewhere far away:

~~~text
char *make(void) {
    char s[] = "temp";
    return s;
}
~~~

The function returns the address of a local array, which stops existing as the function returns. A **dangling** reference points to data that is gone. Rust promises that safe programs have none, and checks that promise while compiling.

The span of code in which a reference is valid is called its **lifetime**. The compiler works it out from your braces and moves. A borrow has to fit inside the life of the value it borrows.

![When make returns, its String is dropped. A reference to it would point at freed memory.](fig:dangling)

A garbage collected language would notice the reference and keep the string around, so Java, Go and Python avoid this bug that way. Rust decides when a value is dropped from the code alone: at the end of its owner's scope. A reference never changes that moment.

This keeps cleanup predictable. It also means that the question "who keeps this data?" has to be answered in the signature. ~String~ says the caller keeps it. ~&str~, a borrowed view of text, says someone else already does.

> Remember: a reference must not outlive its value.`,
question: 'A function builds a new `String` and the caller needs it. What should the return type be?',
options: ['`&String`', '`String`', '`&mut String`', '`&str`'],
answer: 1,
explain: 'Returning `String` moves ownership to the caller. A reference to a local would dangle.',
why: ['The new string would be dropped at the end of the function, so the reference would dangle.', null, 'A mutable reference to a local dangles in the same way.', 'The text is built inside the function, so there is nothing for `&str` to borrow.'],
more: [
{ question: 'When is a local `String` dropped, if nothing moves it out?', options: ['When the last reference to it goes away', 'At the end of its owner’s scope', 'When a collector runs', 'When the program ends'], answer: 1, explain: 'The scope of the owner decides, and references cannot extend it.', why: ['References never keep a value alive.', null, 'Rust has no garbage collector.', 'A local value ends with its scope.'] }] },

{ id: 'return-ref', bin: 'ch04_10_return_ref', title: 'Returning from a function', type: 'code', kind: 'step', difficulty: 4,
body: String.raw`This function promises a reference to a ~String~ that it creates itself:

~~~rust
fn make() -> &String {
    let s = String::from("temp");
    &s
}

fn main() {
    println!("{}", make());
}
~~~

~~~text
error[E0106]: missing lifetime specifier
 --> src/main.rs:1:14
  |
1 | fn make() -> &String {
  |              ^ expected named lifetime parameter
  |
  = help: this function's return type contains a borrowed value, but there is no value for it to be borrowed from
...
~~~

The message mentions a lifetime, which you have not written yet. Read the ~help~ line instead: the function promises a borrowed value, and it has nothing to borrow from.

- Return ~String~: choose this when the function **creates** the data. Ownership moves to the caller, and nothing is copied.
- Borrow from a parameter and return that: choose this when the data already belongs to the caller.

~~~rust
fn first_three(text: &str) -> &str {
    &text[..3]
}
~~~

~&text[..3]~ is a view of the first three bytes. It is allowed because that text was there before the call and remains after it.

Nothing is copied when you return a ~String~. Only the pointer, the length and the capacity move to the caller, and the text stays in its heap block.

> Remember: return the owned value when you created it inside the function.`,
task: ['Pim’s page shows a greeting and the start of a tracking code', 'Fix `greeting`, which creates new text', 'Complete `prefix`, which returns the first two letters of the input without copying'],
starterError: 'E0106',
starter: String.raw`fn greeting() -> &String {
    let text = String::from("Your parcel");
    &text
}

fn prefix(code: &str) -> &str {
    ""
}

fn main() {
    println!("{} {}", greeting(), prefix("CL-4821"));
}
`,
tests: String.raw`#[test]
fn builds_the_greeting() {
    assert_eq!(greeting(), "Your parcel");
}

#[test]
fn takes_the_prefix() {
    assert_eq!(prefix("CL-4821"), "CL");
    assert_eq!(prefix("LOC-17"), "LO");
}`,
solution: String.raw`fn greeting() -> String {
    String::from("Your parcel")
}

fn prefix(code: &str) -> &str {
    &code[..2]
}

fn main() {
    println!("{} {}", greeting(), prefix("CL-4821"));
}
`,
hint: 'One function hands over ownership, and the other hands back a view of what it was lent.',
wrong: [['[..2]', '[..3]']],
snippets: [
{ compiles: false, errorCode: 'E0106', code: String.raw`fn make() -> &String {
    let s = String::from("temp");
    &s
}

fn main() {
    println!("{}", make());
}` },
{ compiles: true, stdout: 'key', code: String.raw`fn first_three(text: &str) -> &str {
    &text[..3]
}

fn main() {
    println!("{}", first_three("key-17"));
}` }] },

{ id: 'outlives', bin: 'ch04_11_outlives', title: 'A value that ends too soon', type: 'code', kind: 'step', difficulty: 4,
body: String.raw`The same rule holds inside one function. A reference cannot be used after its value is gone:

~~~rust
fn main() {
    let kept;
    {
        let short = String::from("x");
        kept = &short;
    }
    println!("{kept}");
}
~~~

~~~text
error[E0597]: ${'`'}short${'`'} does not live long enough
 --> src/main.rs:5:16
  |
4 |         let short = String::from("x");
  |             ----- binding ${'`'}short${'`'} declared here
5 |         kept = &short;
  |                ^^^^^^ borrowed value does not live long enough
6 |     }
  |     - ${'`'}short${'`'} dropped here while still borrowed
7 |     println!("{kept}");
  |                ---- borrow later used here
~~~

~short~ ends at the inner brace, while ~kept~ is used after it. ~let kept;~ on its own only declares the name, and the value arrives later.

Declare ~short~ in the outer block, or store the value itself with ~kept = short;~, which moves it out.

~~~predict
In the program above you delete the final ~println!~. Does it compile now?
---
Yes, because nothing uses ~kept~ after ~short~ is gone, so the borrow has already ended.
~~~

The Lifetimes chapter shows how to describe longer chains of borrows.

The message names all three moments: where the value was declared, where it was borrowed and where it was dropped while still borrowed. The last marker shows the later use that makes this a problem.

> Remember: move the value out if it must survive its block.`,
task: ['Mara’s label is built in a block and used after it', 'Fix `label` so that the text survives the block'],
starterError: 'E0597',
starter: String.raw`fn label(number: u32) -> String {
    let kept;
    {
        let text = format!("CL-{number}");
        kept = &text;
    }
    kept.clone()
}

fn main() {
    println!("{}", label(4821));
}
`,
tests: String.raw`#[test]
fn builds_the_label() {
    assert_eq!(label(4821), "CL-4821");
    assert_eq!(label(7), "CL-7");
}`,
solution: String.raw`fn label(number: u32) -> String {
    let kept;
    {
        let text = format!("CL-{number}");
        kept = text;
    }
    kept
}

fn main() {
    println!("{}", label(4821));
}
`,
hint: 'What if `kept` owned the text instead of pointing at it?',
snippets: [
{ compiles: false, errorCode: 'E0597', code: String.raw`fn main() {
    let kept;
    {
        let short = String::from("x");
        kept = &short;
    }
    println!("{kept}");
}` },
{ compiles: true, code: String.raw`fn main() {
    let kept;
    {
        let short = String::from("x");
        kept = &short;
    }
}` }] },

{ id: 'string-str', bin: 'ch04_12_string_str', title: 'String and &str', type: 'code', kind: 'step', difficulty: 4,
tip: "Steve Klabnik, co-author of The Rust Programming Language, suggests a simple start: take `&str`, return `String`. Return a `&str` only when the result is a part of an argument. Source: Steve Klabnik, When should I use String vs &str?",
body: String.raw`You wrote a function that takes ~&String~. A colleague calls it with a quoted name and it does not compile:

~~~rust
fn greet(name: &String) -> String {
    format!("hi {name}")
}

fn main() {
    println!("{}", greet("Linus"));
}
~~~

~~~text
error[E0308]: mismatched types
 --> src/main.rs:6:26
  |
6 |     println!("{}", greet("Linus"));
  |                    ----- ^^^^^^^ expected ${'`'}&String${'`'}, found ${'`'}&str${'`'}
...
~~~

A literal is a ~&str~, and the parameter demands a whole ~String~. A ~&String~ turns into a ~&str~ automatically. The reverse does not happen, because a ~&str~ has no owner behind it. So a ~&str~ parameter accepts both kinds of caller.

- Change the parameter to ~&str~: choose this whenever you own the function. It is almost always right.
- Pass ~&String::from("Linus")~: choose this only when you cannot change the signature. It allocates for nothing.

~trim~, ~starts_with~ and most other text methods are defined on ~str~, and a ~String~ can use all of them. ~trim~ drops the spaces at both ends.

> Remember: take ~&str~, and return ~String~ when you create new text.`,
task: ['Pim types commands into a support console', 'Change `is_command` so that it accepts a literal and a `&String`', 'It is true when the text starts with `/` after trimming spaces'],
starterError: 'E0308',
starter: String.raw`fn is_command(line: &String) -> bool {
    line.starts_with("/")
}

fn main() {
    println!("{}", is_command("/help"));
}
`,
tests: String.raw`#[test]
fn accepts_literals_and_strings() {
    assert!(is_command("/quit"));
    assert!(is_command(&String::from("/a")));
}

#[test]
fn ignores_leading_spaces() {
    assert!(is_command("   /help"));
}

#[test]
fn rejects_plain_text() {
    assert!(!is_command("a/b"));
    assert!(!is_command(""));
}`,
solution: String.raw`fn is_command(line: &str) -> bool {
    line.trim().starts_with('/')
}

fn main() {
    println!("{}", is_command("/help"));
}
`,
hint: 'The signature fixes the compile error. The spaces need one more method.',
wrong: [['line.trim()', 'line'], ["starts_with('/')", "contains('/')"]],
snippets: [
{ compiles: false, errorCode: 'E0308', code: String.raw`fn greet(name: &String) -> String {
    format!("hi {name}")
}

fn main() {
    println!("{}", greet("Linus"));
}` }] },

{ id: 'str-views', bin: 'ch04_13_str_views', title: 'A view into text', type: 'quiz', kind: 'step', difficulty: 4,
body: String.raw`| Type | Owns the text | Can grow |
| --- | --- | --- |
| ~String~ | yes | yes, if ~mut~ |
| ~&str~ | no, it borrows | no |

A ~String~ is the owner you met in the Ownership chapter: pointer, length and capacity. A ~&str~ is only a pointer and a length. It looks at bytes that someone else owns, so it has no capacity to manage.

![A String and two &str values can look into one heap block. Only the String owns it.](fig:str-views)

Those bytes can be inside a ~String~ or inside the compiled program, as with the literal ~"hi"~.

~~~rust
fn main() {
    let addr = String::from("ada@lab");
    let all: &str = &addr;
    let domain: &str = &addr[4..];
    println!("{addr} {all} {domain}");
}
~~~

Line 2 allocates once. Line 3 views the whole text, and line 4 views it from byte 4 to the end. Neither view allocates or copies.

Use ~to_string()~ or ~String::from~ to make an owned copy. You need one to keep text after the source is gone, or to change it.

| Situation | Type to use |
| --- | --- |
| a parameter that is only read | ~&str~ |
| a result built inside the function | ~String~ |
| a part of the input | ~&str~ |
| text your data keeps | ~String~ |

Go has a similar pair in ~string~ and ~strings.Builder~. Java and JavaScript have one string type and hide who holds the bytes.

> Remember: a ~String~ owns, and a ~&str~ looks.`,
question: 'After `let raw = String::from("  ok  "); let clean = raw.trim();`, does `clean` own a new string?',
options: ['Yes, `trim` allocates', 'No, it points into `raw`', 'Yes, and `raw` is changed', 'No, it points into the compiled program'],
answer: 1,
explain: '`trim` returns a `&str` view of `raw` without the outer spaces. `raw` keeps them.',
why: ['Trimming only chooses where the view begins and ends.', null, 'The original is not touched.', 'The bytes live in the heap block of `raw`.'],
more: [
{ question: 'Which value has to be a `String`?', options: ['A parameter that is only read', 'A part of the input that you hand back', 'Text that your data keeps after the input is gone', 'A fixed message in quotes'], answer: 2, explain: 'Only an owner can keep the bytes alive.', why: ['A `&str` is enough to read.', 'A view into the input costs nothing.', null, 'A literal is already a `&str`.'] }],
snippets: [
{ compiles: true, stdout: 'ada@lab ada@lab lab', code: String.raw`fn main() {
    let addr = String::from("ada@lab");
    let all: &str = &addr;
    let domain: &str = &addr[4..];
    println!("{addr} {all} {domain}");
}` }] },

{ id: 'slices', bin: 'ch04_14_slices', title: 'Slices', type: 'code', kind: 'step', difficulty: 4,
body: String.raw`A **slice** is a borrowed view of part of a sequence. It holds a pointer to the first item and a length, and it copies nothing. The text view you know is a slice of bytes, and arrays and vectors work the same way:

~~~rust
fn sum(nums: &[i32]) -> i32 {
    let mut total = 0;
    for n in nums {
        total += n;
    }
    total
}

fn main() {
    let four = [1, 2, 3, 4];
    let middle = &four[1..3];
    println!("{middle:?} {} {}", sum(&four), sum(middle));
}
~~~

The range works as in loops: ~1..3~ takes positions 1 and 2. Leave out a side to mean the start or the end.

A function that takes ~&[i32]~ accepts a whole array, a part of it or a ~Vec~, of any length. One function serves many callers, and a literal such as ~&[3, 9, 2]~ makes testing easy.

The length travels with the pointer, so the function needs no separate count. In C you pass a pointer and a size, and a wrong size reads past the end. Here every index is checked.

Go slices look alike but can write through and grow. JavaScript and Python slicing make copies.

> Remember: take ~&[T]~ when you only read a list.`,
task: ['Noor wants the heaviest parcel in any part of a round', '`heaviest` returns the biggest weight in the slice, and 0 for an empty one'],
starter: String.raw`fn heaviest(grams: &[u32]) -> u32 {
    0
}

fn main() {
    let round = [300, 900, 200];
    println!("{} {}", heaviest(&round), heaviest(&round[2..]));
}
`,
expected: '900 200',
tests: String.raw`#[test]
fn finds_the_heaviest() {
    assert_eq!(heaviest(&[300, 900, 200]), 900);
    assert_eq!(heaviest(&[1, 2, 7]), 7);
}

#[test]
fn works_on_part_of_a_vec() {
    let round = vec![900, 5, 6];
    assert_eq!(heaviest(&round[1..]), 6);
}

#[test]
fn an_empty_slice() {
    assert_eq!(heaviest(&[]), 0);
}`,
solution: String.raw`fn heaviest(grams: &[u32]) -> u32 {
    let mut best = 0;
    for &weight in grams {
        if weight > best {
            best = weight;
        }
    }
    best
}

fn main() {
    let round = [300, 900, 200];
    println!("{} {}", heaviest(&round), heaviest(&round[2..]));
}
`,
hint: '`for &weight in grams` gives plain numbers, so you can compare them directly.',
wrong: [['weight > best', 'weight < best']],
snippets: [
{ compiles: true, stdout: '[2, 3] 10 5', code: String.raw`fn sum(nums: &[i32]) -> i32 {
    let mut total = 0;
    for n in nums {
        total += n;
    }
    total
}

fn main() {
    let four = [1, 2, 3, 4];
    let middle = &four[1..3];
    println!("{middle:?} {} {}", sum(&four), sum(middle));
}` }] },

{ id: 'empty-slice', bin: 'ch04_15_empty_slice', title: 'When a slice is empty', type: 'code', kind: 'step', difficulty: 4,
body: String.raw`A slice can have length 0, and indexing into it panics:

~~~rust
fn first(nums: &[i32]) -> i32 {
    nums[0]
}

fn main() {
    println!("{} {}", first(&[7, 8]), first(&[-2]));
}
~~~

Both calls here are safe. ~first(&[])~ would stop the program with an index out of bounds.

Check ~is_empty()~ when that can happen. You can also use ~nums.get(0)~ or ~nums.first()~, which give an ~Option~ instead of panicking.

| You want | Write |
| --- | --- |
| the first three | ~&list[..3]~ |
| all but the first | ~&list[1..]~ |
| a safe attempt | ~list.get(1..3)~ |

~get~ with a range returns ~None~ when the range does not fit, so a short list cannot crash you. To open the result with a fallback, write ~.unwrap_or(value)~.

~~~predict
~let a = [5, 6, 7];~ How long is ~&a[1..1]~?
---
Its length is 0. An empty slice is allowed, and ~is_empty()~ returns true for it.
~~~

You could return a start and an end as two numbers. Nothing ties those numbers to the list, so after a change they point at nonsense. A slice is a borrow, and the compiler guards it.

> Remember: ask whether the slice can be empty or too short.`,
task: ['Pim’s page shows the latest stops of a parcel', '`preview` returns the first three stops, or all of them when there are fewer', 'Return a slice, not a copy'],
starter: String.raw`fn preview(stops: &[u32]) -> &[u32] {
    &stops[..3]
}

fn main() {
    println!("{:?}", preview(&[4, 9]));
}
`,
tests: String.raw`#[test]
fn takes_three() {
    assert_eq!(preview(&[1, 2, 3, 4]), [1, 2, 3]);
}

#[test]
fn keeps_a_short_list() {
    assert_eq!(preview(&[4, 9]), [4, 9]);
}

#[test]
fn allows_no_stops() {
    assert!(preview(&[]).is_empty());
}`,
solution: String.raw`fn preview(stops: &[u32]) -> &[u32] {
    stops.get(..3).unwrap_or(stops)
}

fn main() {
    println!("{:?}", preview(&[4, 9]));
}
`,
hint: 'Compare the length first, or try `get` with a fallback.',
wrong: [['unwrap_or(stops)', 'unwrap_or(&[])']],
snippets: [
{ compiles: true, stdout: '7 -2', code: String.raw`fn first(nums: &[i32]) -> i32 {
    nums[0]
}

fn main() {
    println!("{} {}", first(&[7, 8]), first(&[-2]));
}` },
{ compiles: true, stdout: '0 true', code: String.raw`fn main() {
    let a = [5, 6, 7];
    println!("{} {}", a[1..1].len(), a[1..1].is_empty());
}` }] },

{ id: 'slice-guards-source', bin: 'ch04_16_slice_and_source', title: 'The source cannot change', type: 'code', kind: 'step', difficulty: 4,
body: String.raw`A slice points into its source, so the source must stay still while the slice is in use:

~~~rust
fn main() {
    let mut text = String::from("draft one");
    let word = &text[0..5];
    text.clear();
    println!("{word}");
}
~~~

~~~text
error[E0502]: cannot borrow ${'`'}text${'`'} as mutable because it is also borrowed as immutable
 --> src/main.rs:4:5
  |
3 |     let word = &text[0..5];
  |                 ---- immutable borrow occurs here
4 |     text.clear();
  |     ^^^^^^^^^^^^ mutable borrow occurs here
5 |     println!("{word}");
  |                ---- immutable borrow later used here
~~~

This is the rule of many readers or one writer. ~word~ is a reader, and ~clear~, which empties the string, needs to write.

- Finish with the slice first: choose this when the order can change.
- Copy it with ~word.to_string()~: choose this when the part must survive the change.

The same applies to lists. While you hold ~&shelf[..2]~, you cannot ~push~ onto ~shelf~, because the list may move to a bigger block.

The borrow lasts until the last use of the slice. After that line, the source is free again and you may change it however you like.

> Remember: a slice borrows a part, so the whole cannot change while you use it.`,
task: ['Noor’s app reuses one buffer for scans', '`take_hub` returns the last five bytes of the buffer and then empties it', 'Fix the compile error'],
starterError: 'E0502',
starter: String.raw`fn take_hub(buffer: &mut String) -> String {
    let hub = &buffer[buffer.len() - 5..];
    buffer.clear();
    hub.to_string()
}

fn main() {
    let mut buffer = String::from("CL-4821@NORTH");
    println!("{} [{buffer}]", take_hub(&mut buffer));
}
`,
tests: String.raw`#[test]
fn takes_the_hub_and_empties() {
    let mut buffer = String::from("CL-4821@NORTH");
    assert_eq!(take_hub(&mut buffer), "NORTH");
    assert!(buffer.is_empty());
}`,
solution: String.raw`fn take_hub(buffer: &mut String) -> String {
    let hub = buffer[buffer.len() - 5..].to_string();
    buffer.clear();
    hub
}

fn main() {
    let mut buffer = String::from("CL-4821@NORTH");
    println!("{} [{buffer}]", take_hub(&mut buffer));
}
`,
hint: 'The part has to become independent before the buffer is emptied.',
wrong: [['buffer.clear();', '']],
snippets: [
{ compiles: false, errorCode: 'E0502', code: String.raw`fn main() {
    let mut text = String::from("draft one");
    let word = &text[0..5];
    text.clear();
    println!("{word}");
}` }] },

{ id: 'char-boundary', bin: 'ch04_17_char_boundary', title: 'Text ranges count bytes', type: 'code', kind: 'step', difficulty: 4,
body: String.raw`Text in Rust is always valid UTF-8, for both types. ~len~ gives the number of bytes, and ~chars~ walks the characters. For that reason you cannot write ~name[0]~ to get the first letter. Use ~name.chars().next()~ instead.

A letter such as ~é~ takes two bytes, and cutting through it stops the program:

~~~rust
fn main() {
    let word = String::from("é");
    println!("{}", &word[0..1]);
}
~~~

~~~text
thread 'main' panicked at src/main.rs:3:25:
end byte index 1 is not a char boundary; it is inside 'é' (bytes 0..2 of string)
~~~

A **char boundary** is a byte position where one character ends and the next begins. A range must start and end on one.

For text from users, do not guess positions. Find them with a method such as ~find~, or use ~get~, which returns ~None~ for a bad cut.

Two more views are worth knowing. ~year.len()~ counts the bytes of a slice, and ~year.as_ptr()~ gives its address, which matches the source when the slice starts at the beginning.

> Remember: cut text only where a character ends.`,
task: ['Pim shortens customer names for a small screen', '`short` returns at most the first `max` characters, as a slice of the input', 'It must not panic on accented names. `char_indices()` gives each character with its byte position'],
starter: String.raw`fn short(name: &str, max: usize) -> &str {
    &name[..max]
}

fn main() {
    println!("{}", short("Zoë Brontë", 3));
}
`,
tests: String.raw`#[test]
fn cuts_after_three_characters() {
    assert_eq!(short("Zoë Brontë", 3), "Zoë");
}

#[test]
fn keeps_a_short_name() {
    assert_eq!(short("Bo", 5), "Bo");
    assert_eq!(short("Bo", 2), "Bo");
}

#[test]
fn can_cut_to_nothing() {
    assert_eq!(short("Émile", 0), "");
}`,
solution: String.raw`fn short(name: &str, max: usize) -> &str {
    for (count, (position, _)) in name.char_indices().enumerate() {
        if count == max {
            return &name[..position];
        }
    }
    name
}

fn main() {
    println!("{}", short("Zoë Brontë", 3));
}
`,
hint: 'Count the characters as you walk. The byte position of the first one you do not want is where to cut.',
wrong: [['count == max', 'position == max']],
snippets: [
{ compiles: true, panics: 'char boundary', code: String.raw`fn main() {
    let word = String::from("é");
    println!("{}", &word[0..1]);
}` },
{ compiles: false, errorCode: 'E0277', code: String.raw`fn main() {
    let name = String::from("Ada");
    println!("{}", name[0]);
}` }] },

{ id: 'task-domain', bin: 'ch04_18_split_address', title: 'Split without copying', type: 'code', kind: 'step', difficulty: 4,
body: String.raw`A mail server splits millions of addresses. Copying both halves into new strings each time would mean millions of allocations. You can do it with none, and the signature states the whole design:

~~~rust
fn split_email(address: &str) -> (&str, &str)
~~~

It borrows a text and returns two slices that point into it. So the caller cannot change the text while still using the parts.

~find~ looks for a character and reports its byte position, if there is one:

~~~rust
fn main() {
    let setting = "port=8080";
    if let Some(i) = setting.find('=') {
        println!("{} is {}", &setting[..i], &setting[i + 1..]);
    }
}
~~~

Read ~if let Some(i)~ as "if it was found, call the position ~i~". An ~else~ block handles the other case. The range ~..i~ stops before the sign, and ~i + 1..~ starts after it. Both cuts are safe, because ~=~ and ~@~ take one byte each.

A literal such as ~""~ is built into the program, so it fits the return type when there is nothing to slice. In Java or Python the usual ~split~ gives you newly allocated strings.

> Remember: returning slices of an input costs no new memory.`,
task: ['Support needs the two halves of a customer address', '`split_email("ada@lab.dev")` returns `("ada", "lab.dev")`, without the `@`', 'With no `@`, return the whole text and an empty domain'],
starter: String.raw`fn split_email(address: &str) -> (&str, &str) {
    ("", "")
}

fn main() {
    let (user, domain) = split_email("ada@lab.dev");
    println!("{user} at {domain}");
}
`,
tests: String.raw`#[test]
fn splits_at_the_sign() {
    assert_eq!(split_email("ada@lab.dev"), ("ada", "lab.dev"));
}

#[test]
fn no_sign_means_no_domain() {
    assert_eq!(split_email("ada"), ("ada", ""));
}

#[test]
fn empty_parts() {
    assert_eq!(split_email("@x"), ("", "x"));
    assert_eq!(split_email("x@"), ("x", ""));
}`,
solution: String.raw`fn split_email(address: &str) -> (&str, &str) {
    if let Some(i) = address.find('@') {
        (&address[..i], &address[i + 1..])
    } else {
        (address, "")
    }
}

fn main() {
    let (user, domain) = split_email("ada@lab.dev");
    println!("{user} at {domain}");
}
`,
hint: 'One range ends at the sign and the other starts just past it.',
wrong: [['&address[i + 1..]', '&address[i..]']],
snippets: [
{ compiles: true, code: String.raw`fn split_email(address: &str) -> (&str, &str)
{ todo!() }
fn main() {}` },
{ compiles: true, stdout: 'port is 8080', code: String.raw`fn main() {
    let setting = "port=8080";
    if let Some(i) = setting.find('=') {
        println!("{} is {}", &setting[..i], &setting[i + 1..]);
    }
}` }] },

{ id: 'local-slice', bin: 'ch04_19_local_slice', title: 'Do not slice a local copy', type: 'code', kind: 'step', difficulty: 4,
body: String.raw`It is tempting to tidy the input first and then return a part of the result:

~~~rust
fn user(address: &str) -> &str {
    let lower = address.to_lowercase();
    &lower[..3]
}

fn main() {
    println!("{}", user("ADA@lab"));
}
~~~

~~~text
error[E0515]: cannot return value referencing local variable ${'`'}lower${'`'}
 --> src/main.rs:3:5
  |
3 |     &lower[..3]
  |     ^-----^^^^^
  |     ||
  |     |${'`'}lower${'`'} is borrowed here
  |     returns a value referencing data owned by the current function
~~~

~to_lowercase~ makes a new ~String~ that the function owns, and it is dropped on return. This is the dangling case again, one step removed: the slice points into the local copy, not into ~address~.

- Return a ~String~: choose this when you must change the text.
- Slice ~address~ itself and let the caller change case later: choose this to stay free of allocations.

~trim~ is different from ~to_lowercase~. It returns a view of its input, so its result may be returned.

The carets mark the returned slice, and the second label names the local value that owns the bytes. That name tells you which line to look at.

> Remember: a slice of a new local value cannot leave the function.`,
task: ['Noor’s app reads the hub from a scan such as `cl-4821@north`', '`hub` must return it in capitals, or an empty text without `@`', 'Fix the compile error by changing the return type'],
starterError: 'E0515',
starter: String.raw`fn hub(scan: &str) -> &str {
    let upper = scan.to_uppercase();
    if let Some(i) = upper.find('@') {
        &upper[i + 1..]
    } else {
        ""
    }
}

fn main() {
    println!("{}", hub("cl-4821@north"));
}
`,
tests: String.raw`#[test]
fn reads_the_hub() {
    assert_eq!(hub("cl-4821@north"), "NORTH");
}

#[test]
fn no_sign_gives_nothing() {
    assert_eq!(hub("cl-4821"), "");
}`,
solution: String.raw`fn hub(scan: &str) -> String {
    let upper = scan.to_uppercase();
    if let Some(i) = upper.find('@') {
        upper[i + 1..].to_string()
    } else {
        String::new()
    }
}

fn main() {
    println!("{}", hub("cl-4821@north"));
}
`,
hint: 'The capitals are new text, so somebody has to own them. Both branches must give the same type.',
wrong: [['i + 1..', 'i..']],
snippets: [
{ compiles: false, errorCode: 'E0515', code: String.raw`fn user(address: &str) -> &str {
    let lower = address.to_lowercase();
    &lower[..3]
}

fn main() {
    println!("{}", user("ADA@lab"));
}` }] }
],

challenges: [
{ id: 'heavy-run', bin: 'ch04_20_heavy_run', title: 'The heaviest stretch', type: 'code', kind: 'challenge', difficulty: 5,
body: String.raw`Mara loads a cart with parcels that stand next to each other on a belt. She wants the stretch of exactly ~size~ parcels with the largest total weight.

The function ~heaviest_run~ returns that stretch as a slice of the input, with no copying. When two stretches weigh the same, the earlier one wins. When ~size~ is 0 or larger than the belt, the result is empty.

~~~rust
fn heaviest_run(belt: &[u32], size: usize) -> &[u32]
~~~

~~~text
([3, 9, 1, 8, 4], 2)  ->  [3, 9]
  totals of the stretches: 12, 10, 9, 12
~~~`,
starter: String.raw`fn heaviest_run(belt: &[u32], size: usize) -> &[u32] {
    todo!()
}

fn main() {
    println!("{:?}", heaviest_run(&[3, 9, 1, 8, 4], 2));
}
`,
tests: String.raw`#[test]
fn the_earlier_stretch_wins_a_tie() {
    assert_eq!(heaviest_run(&[3, 9, 1, 8, 4], 2), [3, 9]);
}

#[test]
fn finds_a_stretch_in_the_middle() {
    assert_eq!(heaviest_run(&[1, 7, 8, 1], 2), [7, 8]);
}

#[test]
fn finds_a_stretch_at_the_end() {
    assert_eq!(heaviest_run(&[1, 1, 1, 9, 9], 2), [9, 9]);
}

#[test]
fn takes_the_whole_belt() {
    assert_eq!(heaviest_run(&[2, 3], 2), [2, 3]);
}

#[test]
fn too_long_gives_nothing() {
    assert!(heaviest_run(&[2, 3], 3).is_empty());
}

#[test]
fn size_zero_gives_nothing() {
    assert!(heaviest_run(&[2, 3], 0).is_empty());
}

#[test]
fn single_parcels() {
    assert_eq!(heaviest_run(&[4, 6, 5], 1), [6]);
}`,
solution: String.raw`fn heaviest_run(belt: &[u32], size: usize) -> &[u32] {
    let mut best: &[u32] = &[];
    let mut best_total = 0;
    if size == 0 || size > belt.len() {
        return best;
    }
    for start in 0..=belt.len() - size {
        let run = &belt[start..start + size];
        let mut total = 0;
        for weight in run {
            total += weight;
        }
        if best.is_empty() || total > best_total {
            best = run;
            best_total = total;
        }
    }
    best
}

fn main() {
    println!("{:?}", heaviest_run(&[3, 9, 1, 8, 4], 2));
}
`,
hint: 'Try every start position, and keep the best slice seen so far together with its total.',
wrong: [['total > best_total', 'total >= best_total']] },

{ id: 'scan-intake', bin: 'ch04_21_scan_intake', title: 'Take in a scan', type: 'code', kind: 'challenge', difficulty: 6,
body: String.raw`Noor’s scanners send lines such as ~" CL-7@NORTH "~. The app keeps a list of the codes it has seen.

The function ~take_scan~ trims the line and splits it at ~@~. It adds the code to ~seen~, unless the code is there already, and returns the hub as a slice of the input. A line without ~@~, or with an empty code or hub, adds nothing and returns ~""~.

~~~rust
fn take_scan<'a>(seen: &mut Vec<String>, line: &'a str) -> &'a str
~~~

The mark ~'a~ says that the result borrows from ~line~, not from ~seen~. ~list.iter().any(|item| item == code)~ tells whether a list holds a ~&str~ named ~code~.`,
starter: String.raw`fn take_scan<'a>(seen: &mut Vec<String>, line: &'a str) -> &'a str {
    todo!()
}

fn main() {
    let mut seen = Vec::new();
    println!("{} {seen:?}", take_scan(&mut seen, " CL-7@NORTH "));
}
`,
tests: String.raw`#[test]
fn takes_a_scan() {
    let mut seen = Vec::new();
    assert_eq!(take_scan(&mut seen, "CL-7@NORTH"), "NORTH");
    assert_eq!(seen, ["CL-7"]);
}

#[test]
fn trims_the_line() {
    let mut seen = Vec::new();
    assert_eq!(take_scan(&mut seen, "  CL-7@EAST \n"), "EAST");
    assert_eq!(seen, ["CL-7"]);
}

#[test]
fn does_not_add_twice() {
    let mut seen = vec![String::from("CL-7")];
    assert_eq!(take_scan(&mut seen, "CL-7@EAST"), "EAST");
    assert_eq!(seen.len(), 1);
}

#[test]
fn a_longer_code_is_new() {
    let mut seen = vec![String::from("CL-71")];
    take_scan(&mut seen, "CL-7@EAST");
    assert_eq!(seen, ["CL-71", "CL-7"]);
}

#[test]
fn needs_the_sign() {
    let mut seen = Vec::new();
    assert_eq!(take_scan(&mut seen, "CL-7 NORTH"), "");
    assert!(seen.is_empty());
}

#[test]
fn needs_both_parts() {
    let mut seen = Vec::new();
    assert_eq!(take_scan(&mut seen, "@NORTH"), "");
    assert_eq!(take_scan(&mut seen, "CL-7@ "), "");
    assert!(seen.is_empty());
}`,
solution: String.raw`fn take_scan<'a>(seen: &mut Vec<String>, line: &'a str) -> &'a str {
    let line = line.trim();
    if let Some(i) = line.find('@') {
        let code = &line[..i];
        let hub = &line[i + 1..];
        if code.is_empty() || hub.is_empty() {
            return "";
        }
        if !seen.iter().any(|item| item == code) {
            seen.push(code.to_string());
        }
        hub
    } else {
        ""
    }
}

fn main() {
    let mut seen = Vec::new();
    println!("{} {seen:?}", take_scan(&mut seen, " CL-7@NORTH "));
}
`,
hint: 'Trim first, then find the sign. Check both halves before you touch the list, and give the list an owned copy of the code.',
wrong: [['code.is_empty() || hub.is_empty()', 'code.is_empty()']] }
]
} satisfies Chapter;
