import type { Chapter } from '../../src/lib/course/types.ts';

export default {
id: 'ch06', title: 'Enums and matching', summary: 'One of several shapes, checked by the compiler.',
lessons: [

{ id: 'enums', bin: 'ch06_01_enums', title: 'One of several shapes', type: 'code', kind: 'step', difficulty: 4,
tip: "Use a small enum where you would pass a `bool`. A call such as `ship(parcel, Speed::Express)` can be read on its own, and `ship(parcel, true)` cannot. Source: Rust API Guidelines, C-CUSTOM-TYPE.",
body: String.raw`A parcel can be received, out with a courier, or waiting in a locker. Only the second has a courier, and only the third has a locker number. With one record full of optional fields, nothing stops you from reading the locker number of a parcel that is still in a van.

An **enum** value is exactly one of several **variants**. Each variant may carry its own data, in its own shape.

~~~rust
enum Event {
    Quit,
    Key(char),
    Click { x: i32, y: i32 },
}

fn describe(e: Event) -> String {
    match e {
        Event::Quit => String::from("quit"),
        Event::Key(c) => format!("key {c}"),
        Event::Click { x, y } => format!("click {x},{y}"),
    }
}

fn main() {
    println!("{}", describe(Event::Key('q')));
}
~~~

~Quit~ carries nothing. ~Key~ carries one value, written like a tuple. ~Click~ carries named fields, written like a struct. All three have the same type, ~Event~.

~match~ picks the arm for the variant and binds its data to names. Those names exist only inside that arm.

One function can therefore accept any of the three.

> Remember: the data lives inside the variant it belongs to.`,
task: ['Noor’s app describes where a parcel is', 'Finish `describe` for all three statuses', 'The texts are `at depot`, `courier 7` and `locker 12`, with the right numbers'],
starter: String.raw`#[allow(dead_code)]
enum Status {
    Received,
    OutForDelivery { courier: u32 },
    InLocker { locker: u32 },
}

fn describe(s: Status) -> String {
    match s {
        Status::Received => String::from("at depot"),
        _ => String::new(),
    }
}

fn main() {
    println!("{}", describe(Status::InLocker { locker: 12 }));
}
`,
tests: String.raw`#[test]
fn received() {
    assert_eq!(describe(Status::Received), "at depot");
}

#[test]
fn with_a_courier() {
    assert_eq!(describe(Status::OutForDelivery { courier: 7 }), "courier 7");
}

#[test]
fn in_a_locker() {
    assert_eq!(describe(Status::InLocker { locker: 12 }), "locker 12");
}`,
solution: String.raw`#[allow(dead_code)]
enum Status {
    Received,
    OutForDelivery { courier: u32 },
    InLocker { locker: u32 },
}

fn describe(s: Status) -> String {
    match s {
        Status::Received => String::from("at depot"),
        Status::OutForDelivery { courier } => format!("courier {courier}"),
        Status::InLocker { locker } => format!("locker {locker}"),
    }
}

fn main() {
    println!("{}", describe(Status::InLocker { locker: 12 }));
}
`,
hint: 'Each variant with data needs an arm that names its field.',
wrong: [['"courier {courier}"', '"courier"']],
snippets: [
{ compiles: true, stdout: 'key q', code: String.raw`enum Event {
    Quit,
    Key(char),
    Click { x: i32, y: i32 },
}

fn describe(e: Event) -> String {
    match e {
        Event::Quit => String::from("quit"),
        Event::Key(c) => format!("key {c}"),
        Event::Click { x, y } => format!("click {x},{y}"),
    }
}

fn main() {
    println!("{}", describe(Event::Key('q')));
}` }] },

{ id: 'enum-layout', bin: 'ch06_02_enum_layout', title: 'What an enum stores', type: 'quiz', kind: 'step', difficulty: 4,
body: String.raw`A value of an enum is a **tag** that says which variant it is, followed by room for that variant's data. The size is fixed: enough for the largest variant and the tag.

![An enum value holds a tag and the data of the current variant. Every Event has the same size.](fig:enum-layout)

For ~Event::Key('q')~, the value stores the tag for ~Key~ and the character. No space is set aside to hold both a character and a position at once, because a value is never both.

~~~predict
Can you write ~let c = e.0;~ to get the character out of an ~Event~?
---
That does not compile, because the compiler does not know which variant ~e~ holds, so you have to use ~match~ or ~if let~ first.
~~~

Use a struct when every value has all of the parts. Use an enum when a value is one case out of several. A record with a ~kind~ field and several fields that are sometimes empty is a sign that you want an enum.

A C or Java ~enum~ is mainly a set of labels. TypeScript tagged unions and Swift enums are the closest relatives. In Go you would use an interface and a type switch, which the compiler cannot check for missing cases.

> Remember: a struct has all of its parts, and an enum is one case.`,
question: 'Which data is best modelled as an enum?',
options: ['A parcel with a code, a city and a weight', 'A payment that is either cash or a card with its last digits', 'A route with a list of stops', 'A courier with an id and a name'],
answer: 1,
explain: 'A payment is one case out of two, and only one case has card digits.',
why: ['Every parcel has all three parts, so a struct fits.', null, 'A list of the same thing is a `Vec`.', 'Every courier has both parts, so a struct fits.'],
more: [
{ question: 'How large is a value of an enum?', options: ['The sum of all variants', 'The size of the variant in use', 'Enough for the largest variant and a tag', 'Always one byte'], answer: 2, explain: 'The size is fixed when compiling, so it must fit any variant.', why: ['A value is only one variant at a time.', 'The size cannot change while the program runs.', null, 'The data needs room too.'] }] },

{ id: 'variant-fields', bin: 'ch06_03_variant_fields', title: 'Fields belong to a variant', type: 'code', kind: 'step', difficulty: 4,
body: String.raw`You cannot read a field straight from an enum value, even when there is only one variant:

~~~rust
enum Payment {
    Cash { cents: u32 },
}

fn main() {
    let p = Payment::Cash { cents: 5 };
    println!("{}", p.cents);
}
~~~

~~~text
error[E0609]: no field ${'`'}cents${'`'} on type ${'`'}Payment${'`'}
 --> src/main.rs:7:22
  |
7 |     println!("{}", p.cents);
  |                      ^^^^^ unknown field
~~~

The fields belong to a variant, so you say which one you expect.

- Use ~match~: choose this when each variant needs its own handling.
- Write a method on the enum that does the ~match~ once: choose this when many places need the same value.

An enum can have an ~impl~ block, as a struct can. A method takes ~&self~ and matches on it. When you match on a reference, the names in the pattern are references too.

~..~ in a pattern means "ignore the other fields". ~Payment::Card { cents, .. }~ takes the amount and leaves the card digits alone.

The compiler never guesses which variant you meant.

> Remember: match first, then you can reach the data.`,
task: ['Idris totals payments of two kinds', 'Write the method `cents` on `Payment` so that it works for both variants', '`total` then adds the two payments'],
starterError: 'E0609',
starter: String.raw`#[allow(dead_code)]
enum Payment {
    Cash { cents: u32 },
    Card { cents: u32, last4: u16 },
}

fn total(a: &Payment, b: &Payment) -> u32 {
    a.cents + b.cents
}

fn main() {
    let a = Payment::Cash { cents: 300 };
    let b = Payment::Card { cents: 450, last4: 4242 };
    println!("{}", total(&a, &b));
}
`,
tests: String.raw`#[test]
fn adds_cash_and_card() {
    let a = Payment::Cash { cents: 300 };
    let b = Payment::Card { cents: 450, last4: 1 };
    assert_eq!(a.cents(), 300);
    assert_eq!(total(&a, &b), 750);
}`,
solution: String.raw`#[allow(dead_code)]
enum Payment {
    Cash { cents: u32 },
    Card { cents: u32, last4: u16 },
}

impl Payment {
    fn cents(&self) -> u32 {
        match self {
            Payment::Cash { cents } => *cents,
            Payment::Card { cents, .. } => *cents,
        }
    }
}

fn total(a: &Payment, b: &Payment) -> u32 {
    a.cents() + b.cents()
}

fn main() {
    let a = Payment::Cash { cents: 300 };
    let b = Payment::Card { cents: 450, last4: 4242 };
    println!("{}", total(&a, &b));
}
`,
hint: 'Inside the method, `match self` gives references, so use `*` to read the number.',
wrong: [['a.cents() + b.cents()', 'a.cents() + a.cents()']],
snippets: [
{ compiles: false, errorCode: 'E0609', code: String.raw`enum Payment {
    Cash { cents: u32 },
}

fn main() {
    let p = Payment::Cash { cents: 5 };
    println!("{}", p.cents);
}` }] },

{ id: 'complete-match', bin: 'ch06_04_complete_match', title: 'match must be complete', type: 'code', kind: 'step', difficulty: 4,
body: String.raw`A ~match~ must be **exhaustive**: every possible value of the input has to be covered. The compiler checks this from the type. It does not wait to see which values arrive.

~~~rust
fn main() {
    match (true, false) {
        (true, true) => {}
        (true, false) => {}
        (false, true) => {}
    }
}
~~~

~~~text
error[E0004]: non-exhaustive patterns: ${'`'}(false, false)${'`'} not covered
 --> src/main.rs:2:11
  |
2 |     match (true, false) {
  |           ^^^^^^^^^^^^^ pattern ${'`'}(false, false)${'`'} not covered
  |
...
~~~

The message names the value you forgot, and the ~help~ below it shows an arm to add. Nested data is checked too, so a forgotten case inside a variant is found.

~match~ is also an expression. Each arm produces a value, all of one type, as with ~if~. A missing arm would leave that value undefined.

Imagine a large program with twelve places that match on a status. You add a variant, and the compiler stops at each of the twelve. That turns a risky change into a checklist. In C, Java or Go you have to search the code yourself.

> Remember: E0004 is a list of the decisions you still owe.`,
task: ['Mara added `Delivered`, and the build broke', 'Run it, read which variant is missing and give it the text `done`'],
starterError: 'E0004',
starter: String.raw`enum Status {
    Received,
    Sorted,
    Delivered,
}

fn board(s: Status) -> &'static str {
    match s {
        Status::Received => "new",
        Status::Sorted => "shelved",
    }
}

fn main() {
    println!("{}", board(Status::Delivered));
}
`,
tests: String.raw`#[test]
fn names_every_status() {
    assert_eq!(board(Status::Received), "new");
    assert_eq!(board(Status::Sorted), "shelved");
    assert_eq!(board(Status::Delivered), "done");
}`,
solution: String.raw`enum Status {
    Received,
    Sorted,
    Delivered,
}

fn board(s: Status) -> &'static str {
    match s {
        Status::Received => "new",
        Status::Sorted => "shelved",
        Status::Delivered => "done",
    }
}

fn main() {
    let _ = (board(Status::Received), board(Status::Sorted));
    println!("{}", board(Status::Delivered));
}
`,
hint: 'The error names the variant that has no arm.',
snippets: [
{ compiles: false, errorCode: 'E0004', code: String.raw`fn main() {
    match (true, false) {
        (true, true) => {}
        (true, false) => {}
        (false, true) => {}
    }
}` }] },

{ id: 'catch-all', bin: 'ch06_05_catch_all', title: 'The catch-all arm', type: 'code', kind: 'step', difficulty: 4,
body: String.raw`Numbers have too many values to list. There you finish with ~_~, which matches anything left over. A ~|~ joins several values, and ~..=~ gives a range that includes both ends.

~~~rust
fn main() {
    let code = 503;
    let kind = match code {
        200 | 204 => "ok",
        500..=599 => "server",
        _ => "other",
    };
    println!("{kind}");
}
~~~

The first arm does not fit 503. The second does, so ~kind~ becomes ~"server"~ and the rest is skipped.

A name in place of ~_~ also matches everything, and it binds the value so that you can use it:

~~~rust
fn main() {
    match 302 {
        200 => println!("ok"),
        other => println!("code {other}"),
    }
}
~~~

~~~predict
A ~match~ on a ~bool~ has the arms ~true~ and ~false~. Does it need ~_~?
---
It needs none, since a ~bool~ has only those two values, so both arms already cover everything.
~~~

A ~match~ on text or on a ~u64~ can never list everything, so those always need a final arm.

The arms are tried from the top, and only one of them runs.

> Remember: open-ended types end with ~_~ or a name.`,
task: ['Pim groups delivery delays for the support page', '`delay` returns `on time` for 0, `short` for 1 to 3, `weekend` for 6 or 7', 'Any other number gives `late: N days` with the number'],
starter: String.raw`fn delay(days: u32) -> String {
    String::new()
}

fn main() {
    println!("{}", delay(9));
}
`,
tests: String.raw`#[test]
fn on_time() {
    assert_eq!(delay(0), "on time");
}

#[test]
fn short_delays() {
    assert_eq!(delay(1), "short");
    assert_eq!(delay(3), "short");
}

#[test]
fn weekend() {
    assert_eq!(delay(6), "weekend");
    assert_eq!(delay(7), "weekend");
}

#[test]
fn others_name_the_number() {
    assert_eq!(delay(4), "late: 4 days");
    assert_eq!(delay(9), "late: 9 days");
}`,
solution: String.raw`fn delay(days: u32) -> String {
    match days {
        0 => String::from("on time"),
        1..=3 => String::from("short"),
        6 | 7 => String::from("weekend"),
        n => format!("late: {n} days"),
    }
}

fn main() {
    println!("{}", delay(9));
}
`,
hint: 'The last arm needs the value, so give it a name.',
wrong: [['1..=3', '1..3']],
snippets: [
{ compiles: true, stdout: 'server', code: String.raw`fn main() {
    let code = 503;
    let kind = match code {
        200 | 204 => "ok",
        500..=599 => "server",
        _ => "other",
    };
    println!("{kind}");
}` },
{ compiles: true, stdout: 'code 302', code: String.raw`fn main() {
    match 302 {
        200 => println!("ok"),
        other => println!("code {other}"),
    }
}` }] },

{ id: 'exhaustive', bin: 'ch06_06_no_underscore', title: 'Keep _ off your own enums', type: 'quiz', kind: 'step', difficulty: 4,
body: String.raw`~_~ also covers the variants that do not exist yet. When you add one, that ~match~ stays silent and takes the catch-all path. In JavaScript every old ~switch~ behaves that way.

| Matching on | Finish with |
| --- | --- |
| numbers, text, characters | ~_~ or a name |
| your own enum | every variant listed |
| someone else's enum with many variants | ~_~, after the ones you care about |

Suppose a ~Status~ gains ~Lost~. A ~match~ that lists every variant now fails to compile, and you decide what a lost parcel should show. A ~match~ that ends in ~_~ compiles at once and may show it as still on the way.

An arm may be a block, when the answer takes more than one line. The last expression of the block is the arm's value:

~~~rust
fn main() {
    let attempts = 1;
    let next = match attempts {
        0 => 1,
        1 => {
            println!("retrying");
            2
        }
        _ => 0,
    };
    println!("{next}");
}
~~~

> Remember: list your own variants, and let E0004 guide you.`,
question: 'You add a variant to an enum. Which `match` will the compiler NOT report?',
options: ['One that lists each variant', 'One that ends with `_`', 'One that returns nothing', 'One inside a method'],
answer: 1,
explain: 'The `_` arm already covers the new variant, so the match stays complete and silent.',
why: ['This one lacks the new variant, so E0004 points at it.', null, 'The result type makes no difference. A missing variant is still reported.', 'Methods are checked like any other code.'],
more: [
{ question: '`Door` has `Open`, `Closed` and `Locked`. This does not compile. Which change is best?', code: 'enum Door { Open, Closed, Locked }\nfn can_enter(d: Door) -> bool {\n    match d {\n        Door::Open => true,\n        Door::Closed => true,\n    }\n}', options: ['Add `_ => true`', 'Delete the `Closed` arm', 'Add `Door::Locked => false`', 'Return `false` after the `match`'], answer: 2, explain: 'Listing the variant states the decision and keeps the check for later changes.', why: ['A locked door would let people in, and future variants would too.', 'Then two variants are missing.', null, 'The `match` itself is still incomplete.'] }],
snippets: [
{ compiles: true, stdout: 'retrying\n2', code: String.raw`fn main() {
    let attempts = 1;
    let next = match attempts {
        0 => 1,
        1 => {
            println!("retrying");
            2
        }
        _ => 0,
    };
    println!("{next}");
}` },
{ compiles: false, errorCode: 'E0004', code: String.raw`fn main() {
    enum Door { Open, Closed, Locked }
    fn can_enter(d: Door) -> bool {
        match d {
            Door::Open => true,
            Door::Closed => true,
        }
    }
}` }] },

{ id: 'option', bin: 'ch06_07_option', title: 'Option instead of null', type: 'code', kind: 'step', difficulty: 4,
body: String.raw`You ask a list for its first item. What should you get back when the list is empty? Java says ~null~, Python raises an error, and Go often gives you a zero.

Rust has no ~null~. "There may be a value" is an ordinary enum from the standard library:

~~~rust
enum Option<T> {
    Some(T),
    None,
}
~~~

~T~ stands for any type. An ~Option<i32>~ is either ~Some~ with a number inside, or ~None~. It is so common that you write ~Some~ and ~None~ without the ~Option::~ prefix.

An ~Option<i32>~ is not an ~i32~. To get at the number you must say what happens when there is none:

~~~rust
fn main() {
    let nums = [4, 8];
    match nums.get(9) {
        Some(n) => println!("found {n}"),
        None => println!("nothing"),
    }
}
~~~

In a language with ~null~, any reference may turn out to be empty, and the type does not say which. In Rust, a ~String~ is always a string. Only ~Option<String>~ can be empty, and you see that in the signature.

The cost is small. An ~Option<&str>~ takes the same space as a ~&str~.

> Remember: a value that may be missing has the type ~Option<T>~.`,
task: ['Noor’s app asks which courier has a parcel', '`courier_of` returns `Some(id)` for a parcel out for delivery, and `None` otherwise', '`label` turns that into `courier 7` or `unassigned`'],
starter: String.raw`enum Status {
    Sorted,
    OutForDelivery { courier: u32 },
}

fn courier_of(s: &Status) -> Option<u32> {
    None
}

fn label(s: &Status) -> String {
    String::new()
}

fn main() {
    println!("{}", label(&Status::Sorted));
    println!("{}", label(&Status::OutForDelivery { courier: 7 }));
}
`,
tests: String.raw`#[test]
fn finds_the_courier() {
    assert_eq!(courier_of(&Status::OutForDelivery { courier: 0 }), Some(0));
    assert_eq!(courier_of(&Status::Sorted), None);
}

#[test]
fn labels_both_cases() {
    assert_eq!(label(&Status::OutForDelivery { courier: 7 }), "courier 7");
    assert_eq!(label(&Status::Sorted), "unassigned");
}`,
solution: String.raw`enum Status {
    Sorted,
    OutForDelivery { courier: u32 },
}

fn courier_of(s: &Status) -> Option<u32> {
    match s {
        Status::OutForDelivery { courier } => Some(*courier),
        Status::Sorted => None,
    }
}

fn label(s: &Status) -> String {
    match courier_of(s) {
        Some(id) => format!("courier {id}"),
        None => String::from("unassigned"),
    }
}

fn main() {
    println!("{}", label(&Status::Sorted));
    println!("{}", label(&Status::OutForDelivery { courier: 7 }));
}
`,
hint: 'The second function only needs to match on what the first one returns.',
wrong: [['Status::Sorted => None', 'Status::Sorted => Some(0)']],
snippets: [
{ compiles: true, code: String.raw`enum Option<T> {
    Some(T),
    None,
}

fn main() {}` },
{ compiles: true, stdout: 'nothing', code: String.raw`fn main() {
    let nums = [4, 8];
    match nums.get(9) {
        Some(n) => println!("found {n}"),
        None => println!("nothing"),
    }
}` },
{ compiles: true, stdout: 'true', code: String.raw`fn main() {
    println!("{}", size_of::<Option<&str>>() == size_of::<&str>());
}` }] },

{ id: 'option-methods', bin: 'ch06_08_option_methods', title: 'Shortcuts for Option', type: 'code', kind: 'step', difficulty: 4,
body: String.raw`Writing a ~match~ for every option gets long. ~Option~ has methods for the common cases.

| Method | When the value is ~None~ |
| --- | --- |
| ~unwrap_or(x)~ | uses ~x~ |
| ~unwrap()~ | panics |
| ~expect("reason")~ | panics with your message |
| ~map(f)~ | stays ~None~, otherwise applies ~f~ |
| ~is_some()~ | answers ~false~ |

~~~rust
fn main() {
    let set: Option<u32> = Some(80);
    let unset: Option<u32> = None;
    println!("{} {}", set.unwrap_or(8080), unset.unwrap_or(8080));
    println!("{:?} {:?}", set.map(|p| p * 2), unset.map(|p| p * 2));
}
~~~

This prints ~80 8080~ and then ~Some(160) None~. The ~|p| p * 2~ part is a **closure**, a small unnamed function. The Collections and iterators chapter returns to it.

~~~predict
~let a: Option<u8> = Some(0);~ What does ~a.unwrap_or(5)~ give?
---
It gives 0. ~Some(0)~ is a value, and zero is not treated as missing.
~~~

That differs from ~||~ in JavaScript, where ~0 || 5~ gives 5.

Each of these methods still makes you say what an empty value means. Pick the one that reads like the rule you were given.

> Remember: ~unwrap_or~ supplies a default, and ~map~ changes what is inside.`,
task: ['Idris applies a discount that not every customer has', '`discount_of` returns the percent for `gold` (10) and `silver` (5), else `None`', '`price` uses `unwrap_or`, and `badge` uses `map` to turn the percent into text such as `-10%`'],
starter: String.raw`fn discount_of(tier: &str) -> Option<u32> {
    None
}

fn price(cents: u32, tier: &str) -> u32 {
    cents
}

fn badge(tier: &str) -> Option<String> {
    None
}

fn main() {
    println!("{} {:?}", price(1000, "gold"), badge("gold"));
}
`,
tests: String.raw`#[test]
fn knows_the_tiers() {
    assert_eq!(discount_of("gold"), Some(10));
    assert_eq!(discount_of("silver"), Some(5));
    assert_eq!(discount_of("new"), None);
}

#[test]
fn applies_the_discount() {
    assert_eq!(price(1000, "silver"), 950);
    assert_eq!(price(1000, "new"), 1000);
}

#[test]
fn shows_a_badge() {
    assert_eq!(badge("gold"), Some(String::from("-10%")));
    assert_eq!(badge("new"), None);
}`,
solution: String.raw`fn discount_of(tier: &str) -> Option<u32> {
    match tier {
        "gold" => Some(10),
        "silver" => Some(5),
        _ => None,
    }
}

fn price(cents: u32, tier: &str) -> u32 {
    let percent = discount_of(tier).unwrap_or(0);
    cents - cents * percent / 100
}

fn badge(tier: &str) -> Option<String> {
    discount_of(tier).map(|p| format!("-{p}%"))
}

fn main() {
    println!("{} {:?}", price(1000, "gold"), badge("gold"));
}
`,
hint: 'No discount is the same as a discount of zero.',
wrong: [['unwrap_or(0)', 'unwrap_or(5)']],
snippets: [
{ compiles: true, stdout: '80 8080\nSome(160) None', code: String.raw`fn main() {
    let set: Option<u32> = Some(80);
    let unset: Option<u32> = None;
    println!("{} {}", set.unwrap_or(8080), unset.unwrap_or(8080));
    println!("{:?} {:?}", set.map(|p| p * 2), unset.map(|p| p * 2));
}` },
{ compiles: true, stdout: '0', code: String.raw`fn main() {
    let a: Option<u8> = Some(0);
    println!("{}", a.unwrap_or(5));
}` }] },

{ id: 'option-errors', bin: 'ch06_09_option_errors', title: 'An Option is not its value', type: 'code', kind: 'step', difficulty: 4,
body: String.raw`You cannot use an option where a number is wanted:

~~~rust
fn main() {
    let a: Option<i32> = Some(1);
    let b = a + 1;
}
~~~

~~~text
error[E0369]: cannot add ${'`'}{integer}${'`'} to ${'`'}Option<i32>${'`'}
 --> src/main.rs:3:15
  |
3 |     let b = a + 1;
  |             - ^ - {integer}
  |             |
  |             Option<i32>
  |
...
~~~

There is no ~+~ between an ~Option~ and a number. The box has to be opened first.

- Use ~a.unwrap_or(0) + 1~: choose this when a sensible default exists.
- Use ~match~: choose this when the empty case needs different behaviour.

~unwrap()~ would also open it, and it stops the program on ~None~:

~~~rust
fn main() {
    let empty: [u8; 0] = [];
    let first = empty.first().unwrap();
    println!("{first}");
}
~~~

~~~text
thread 'main' panicked at src/main.rs:3:31:
called ${'`'}Option::unwrap()${'`'} on a ${'`'}None${'`'} value
~~~

Keep ~unwrap()~ for tests and quick experiments.

The message looks long, and only its first line and the carets matter here. They say that the left side is an ~Option<i32>~ and the right side is a plain number.

The panic message is different: it appears while the program runs, and it gives the file, line and column of the ~unwrap~ call. In a service that handles many parcels, one empty value would stop the work for all of them.

> Remember: handle ~None~ on purpose, or the program may stop on it.`,
task: ['Noor adds up the weight of the first and last parcel on a belt', 'The function panics on an empty belt. Return 0 then, without `unwrap`', 'With one parcel, it counts as both first and last'],
starter: String.raw`fn ends(belt: &[u32]) -> u32 {
    belt.first().unwrap() + belt.last().unwrap()
}

fn main() {
    println!("{}", ends(&[5, 9]));
}
`,
tests: String.raw`#[test]
fn adds_both_ends() {
    assert_eq!(ends(&[5, 100, 9]), 14);
}

#[test]
fn one_parcel_counts_twice() {
    assert_eq!(ends(&[4]), 8);
}

#[test]
fn an_empty_belt() {
    assert_eq!(ends(&[]), 0);
}`,
solution: String.raw`fn ends(belt: &[u32]) -> u32 {
    match (belt.first(), belt.last()) {
        (Some(a), Some(b)) => a + b,
        _ => 0,
    }
}

fn main() {
    println!("{}", ends(&[5, 9]));
}
`,
hint: 'You can match on both options at once, as a pair.',
wrong: [['a + b', 'a + a']],
snippets: [
{ compiles: false, errorCode: 'E0369', code: String.raw`fn main() {
    let a: Option<i32> = Some(1);
    let b = a + 1;
}` },
{ compiles: true, panics: 'None', code: String.raw`fn main() {
    let empty: [u8; 0] = [];
    let first = empty.first().unwrap();
    println!("{first}");
}` }] },

{ id: 'option-return', bin: 'ch06_10_option_return', title: 'Passing the empty case up', type: 'code', kind: 'step', difficulty: 5,
body: String.raw`A function that can come up empty says so in its return type:

~~~rust
fn domain(email: &str) -> Option<&str> {
    let at = email.find('@')?;
    Some(&email[at + 1..])
}

fn main() {
    println!("{:?} {:?}", domain("ada@lab.dev"), domain("ada"));
}
~~~

The ~?~ on line 2 returns ~None~ from the whole function when ~find~ found nothing. Otherwise it unwraps the position, and the next line runs. The Errors chapter explains it fully. Callers of ~domain~ cannot forget the empty case.

~?~ only works inside a function that itself returns an ~Option~, or a ~Result~ for the other kind of ~?~.

To read an option without taking it apart for good, match on a reference, or call ~as_ref()~. That turns ~&Option<String>~ into ~Option<&String>~. Both leave the original in place, following the borrowing rules.

When you only need to know whether a value exists, ~is_some()~ and ~is_none()~ answer with a ~bool~.

The caller then decides what an empty result means.

> Remember: ~?~ leaves early with ~None~ and keeps the happy path flat.`,
task: ['Pim reads the hub from a scan such as `CL-4821@NORTH`', '`hub` returns `None` without `@` or with nothing after it', '`first_letter` uses `hub` and `?` to give the first character of the hub'],
starter: String.raw`fn hub(scan: &str) -> Option<&str> {
    None
}

fn first_letter(scan: &str) -> Option<char> {
    None
}

fn main() {
    println!("{:?} {:?}", hub("CL-1@NORTH"), first_letter("CL-1@NORTH"));
}
`,
tests: String.raw`#[test]
fn reads_the_hub() {
    assert_eq!(hub("CL-1@NORTH"), Some("NORTH"));
}

#[test]
fn needs_the_sign_and_a_hub() {
    assert_eq!(hub("CL-1"), None);
    assert_eq!(hub("CL-1@"), None);
}

#[test]
fn takes_the_first_letter() {
    assert_eq!(first_letter("CL-1@EAST"), Some('E'));
    assert_eq!(first_letter("CL-1"), None);
}`,
solution: String.raw`fn hub(scan: &str) -> Option<&str> {
    let at = scan.find('@')?;
    let name = &scan[at + 1..];
    if name.is_empty() {
        None
    } else {
        Some(name)
    }
}

fn first_letter(scan: &str) -> Option<char> {
    hub(scan)?.chars().next()
}

fn main() {
    println!("{:?} {:?}", hub("CL-1@NORTH"), first_letter("CL-1@NORTH"));
}
`,
hint: '`chars().next()` already returns an `Option<char>`.',
wrong: [['name.is_empty()', 'false']],
snippets: [
{ compiles: true, stdout: 'Some("lab.dev") None', code: String.raw`fn domain(email: &str) -> Option<&str> {
    let at = email.find('@')?;
    Some(&email[at + 1..])
}

fn main() {
    println!("{:?} {:?}", domain("ada@lab.dev"), domain("ada"));
}` }] },

{ id: 'if-let-basic', bin: 'ch06_11_if_let', title: 'if let', type: 'code', kind: 'step', difficulty: 4,
tip: "If a function takes an `Option` only to do nothing for `None`, move the check to the caller and take the plain value. Decisions gather in one place, and the function has one job. Source: Aleksey Kladov, Push Ifs Up And Fors Down.",
body: String.raw`Often you care about only one variant. A full ~match~ then needs an arm that does nothing, just to satisfy the check:

~~~rust
fn main() {
    let user = Some("ada");
    match user {
        Some(name) => println!("hi {name}"),
        None => {}
    }
}
~~~

~if let~ tests one pattern and runs its block when the value fits:

~~~rust
fn main() {
    let user: Option<&str> = None;
    if let Some(name) = user {
        println!("hi {name}");
    } else {
        println!("hi guest");
    }
}
~~~

Read line 3 as: if ~user~ matches ~Some(name)~, bind ~name~. The ~=~ is part of the pattern test, not a comparison. The names in the pattern exist only inside that block, and the ~else~ block is optional.

Any pattern works, not only ~Some~. In ~if let Some((x, y)) = point~, the block runs when there is a point, and both coordinates are bound at once.

You give up the completeness check. If a variant is added later, ~if let~ will not tell you.

Use it where the other variants need no work.

> Remember: ~if let~ is for "do this when it matches".`,
task: ['Mara counts the parcels that wait in lockers', 'Rewrite `count_waiting` with `if let`: add the number only for `InLocker`', 'The other statuses add nothing'],
starter: String.raw`#[allow(dead_code)]
enum Status {
    Sorted,
    InLocker { locker: u32 },
    Delivered,
}

fn count_waiting(all: &[Status]) -> u32 {
    let mut count = 0;
    for status in all {
        // add with if let
    }
    count
}

fn main() {
    let all = [Status::Sorted, Status::InLocker { locker: 2 }];
    println!("{}", count_waiting(&all));
}
`,
tests: String.raw`#[test]
fn counts_only_lockers() {
    let all = [
        Status::Sorted,
        Status::InLocker { locker: 2 },
        Status::Delivered,
        Status::InLocker { locker: 9 },
    ];
    assert_eq!(count_waiting(&all), 2);
}

#[test]
fn nothing_to_count() {
    assert_eq!(count_waiting(&[]), 0);
}`,
solution: String.raw`#[allow(dead_code)]
enum Status {
    Sorted,
    InLocker { locker: u32 },
    Delivered,
}

fn count_waiting(all: &[Status]) -> u32 {
    let mut count = 0;
    for status in all {
        if let Status::InLocker { .. } = status {
            count += 1;
        }
    }
    count
}

fn main() {
    let all = [Status::Sorted, Status::InLocker { locker: 2 }];
    println!("{}", count_waiting(&all));
}
`,
hint: 'You do not need the locker number, so the pattern can skip the fields.',
snippets: [
{ compiles: true, stdout: 'hi ada', code: String.raw`fn main() {
    let user = Some("ada");
    match user {
        Some(name) => println!("hi {name}"),
        None => {}
    }
}` },
{ compiles: true, stdout: 'hi guest', code: String.raw`fn main() {
    let user: Option<&str> = None;
    if let Some(name) = user {
        println!("hi {name}");
    } else {
        println!("hi guest");
    }
}` }] },

{ id: 'let-else', bin: 'ch06_12_let_else', title: 'let else', type: 'code', kind: 'step', difficulty: 5,
body: String.raw`~let ... else~ is the opposite of ~if let~. It is for leaving early when the pattern does not fit. The name is then bound for the **rest of the function**.

~~~rust
fn port(line: &str) -> u16 {
    let Some(text) = line.strip_prefix("port=") else {
        return 0;
    };
    text.parse().unwrap_or(0)
}

fn main() {
    println!("{} {}", port("port=80"), port("host=x"));
}
~~~

~strip_prefix~ returns ~Some~ with the rest of the text, or ~None~. For ~port=80~, ~text~ becomes ~80~ and the last line parses it. For ~host=x~ the ~else~ block returns at once.

~parse~ returns a ~Result~, with ~Ok~ for success. So ~let Ok(n) = text.parse::<u32>() else { ... };~ works the same way. ~unwrap_or~ exists on it too.

Without ~let else~, each check adds a level of indentation. With it, the failed cases leave one by one and the successful path stays flat. Go programmers write the same shape with ~if err != nil { return }~.

The block after ~else~ ends the current path.

> Remember: ~let else~ means "give me the value, or get out".`,
task: ['Idris sums amounts from a file, one per line, written as `EUR 250`', '`sum` adds the amounts and skips every line that lacks the prefix `EUR ` or has no number', 'Use `let else` with `continue`'],
starter: String.raw`fn sum(lines: &[&str]) -> u32 {
    let mut total = 0;
    for line in lines {
        total += line.parse::<u32>().unwrap_or(0);
    }
    total
}

fn main() {
    println!("{}", sum(&["EUR 250", "note", "EUR 100"]));
}
`,
tests: String.raw`#[test]
fn adds_good_lines() {
    assert_eq!(sum(&["EUR 250", "EUR 100"]), 350);
}

#[test]
fn skips_bad_lines() {
    assert_eq!(sum(&["EUR x", "note", "USD 9", "EUR 5"]), 5);
}

#[test]
fn needs_the_prefix() {
    assert_eq!(sum(&["40"]), 0);
}`,
solution: String.raw`fn sum(lines: &[&str]) -> u32 {
    let mut total = 0;
    for line in lines {
        let Some(number) = line.strip_prefix("EUR ") else {
            continue;
        };
        let Ok(cents) = number.parse::<u32>() else {
            continue;
        };
        total += cents;
    }
    total
}

fn main() {
    println!("{}", sum(&["EUR 250", "note", "EUR 100"]));
}
`,
hint: 'There are two things that can fail, so write two `let else` lines.',
wrong: [['total += cents;', 'total = cents;']],
snippets: [
{ compiles: true, stdout: '80 0', code: String.raw`fn port(line: &str) -> u16 {
    let Some(text) = line.strip_prefix("port=") else {
        return 0;
    };
    text.parse().unwrap_or(0)
}

fn main() {
    println!("{} {}", port("port=80"), port("host=x"));
}` }] },

{ id: 'if-let', bin: 'ch06_13_must_leave', title: 'The else block must leave', type: 'quiz', kind: 'step', difficulty: 5,
body: String.raw`The ~else~ block of a ~let ... else~ may not fall through:

~~~rust
fn main() {
    let x: Option<u8> = None;
    let Some(n) = x else {
        println!("empty");
    };
    println!("{n}");
}
~~~

~~~text
error[E0308]: ${'`'}else${'`'} clause of ${'`'}let...else${'`'} does not diverge
 --> src/main.rs:3:26
  |
3 |       let Some(n) = x else {
  |  __________________________^
4 | |         println!("empty");
5 | |     };
  | |_____^ expected ${'`'}!${'`'}, found ${'`'}()${'`'}
...
~~~

The block must produce ~!~, the type of code that never returns. ~return~, ~break~, ~continue~ and ~panic!~ all do. If the block could carry on, ~n~ would have no value.

- Add ~return;~ after the print: choose this when the function cannot continue.
- Use ~if let ... else~: choose this when both paths should carry on afterwards.

| Situation | Use |
| --- | --- |
| act only when it matches | ~if let~ |
| need the value, or stop here | ~let ... else~ |
| several variants matter | ~match~ |

The message says that the block does not **diverge**, which means that it can finish and let the code continue. After printing, this one simply reaches its closing brace.

The compiler therefore rejects the program before it runs, whatever value ~x~ holds.

> Remember: ~else~ in a ~let~ has to get out.`,
question: 'What must the `else` block of a `let ... else` do?',
options: ['Return a default value', 'Bind the same names', 'Leave the current flow', 'Call `panic!` only'],
answer: 2,
explain: 'It must diverge, for example with `return` or `break`, because the pattern did not bind anything.',
why: ['An `else` block that only produces a value would let the code continue without a binding.', 'The pattern failed, so there is nothing to bind those names to.', null, '`return`, `break` and `continue` are also allowed.'],
more: [
{ question: 'What does this print?', code: 'fn show(v: Option<u8>) {\n    if let Some(5) = v {\n        print!("five ");\n    } else if let Some(n) = v {\n        print!("{n} ");\n    } else {\n        print!("none ");\n    }\n}\nshow(None);\nshow(Some(5));', options: ['`five none`', '`five five`', '`none 5`', '`none five`'], answer: 3, explain: '`None` reaches the last branch. `Some(5)` fits the first pattern.', why: ['The calls run in order, so the output for `None` comes first.', '`None` does not match `Some(5)`.', 'The first pattern catches `Some(5)` before the second can.', null] }],
snippets: [
{ compiles: false, errorCode: 'E0308', code: String.raw`fn main() {
    let x: Option<u8> = None;
    let Some(n) = x else {
        println!("empty");
    };
    println!("{n}");
}` },
{ compiles: true, stdout: 'none five ', code: String.raw`fn main() {
    fn show(v: Option<u8>) {
        if let Some(5) = v {
            print!("five ");
        } else if let Some(n) = v {
            print!("{n} ");
        } else {
            print!("none ");
        }
    }
    show(None);
    show(Some(5));
}` }] },

{ id: 'guards', bin: 'ch06_14_guards', title: 'Match guards', type: 'code', kind: 'step', difficulty: 5,
body: String.raw`A pattern can describe the shape of a whole value, such as the parts of a tuple. An extra ~if~ after the pattern is a **match guard**.

~~~rust
fn place(p: (i32, i32)) -> &'static str {
    match p {
        (0, 0) => "origin",
        (x, 0) if x > 0 => "east",
        (_, 0) => "west",
        _ => "elsewhere",
    }
}

fn main() {
    println!("{}", place((-3, 0)));
}
~~~

A number in a pattern must be equal. A name such as ~x~ matches anything and binds it. ~_~ matches anything and binds nothing.

Arms are tried in order, and the first match wins. Follow the value ~(-3, 0)~ through the arms. The first arm does not fit. The second pattern fits, but the guard ~x > 0~ is false, so the search goes on to ~(_, 0)~. A failed guard only skips its arm.

The compiler cannot reason about a guard, which may be any expression. So a guarded arm never counts towards covering the value, and you still need arms that do.

> Remember: a guard narrows one arm and never completes a ~match~.`,
task: ['Noor decides what the scanner does with a locker: `(number, open, parcels)`', '`report if` the locker is open and holds nothing, otherwise `close` if it is open', 'A shut locker with more than 1 parcel is `check`, and anything else is `ok`'],
starter: String.raw`fn action(locker: (u32, bool, u32)) -> &'static str {
    match locker {
        (_, true, _) => "close",
        _ => "ok",
    }
}

fn main() {
    println!("{}", action((4, true, 0)));
}
`,
tests: String.raw`#[test]
fn an_open_empty_locker() {
    assert_eq!(action((1, true, 0)), "report");
}

#[test]
fn an_open_locker() {
    assert_eq!(action((1, true, 1)), "close");
}

#[test]
fn too_many_parcels() {
    assert_eq!(action((2, false, 2)), "check");
}

#[test]
fn all_good() {
    assert_eq!(action((3, false, 1)), "ok");
    assert_eq!(action((3, false, 0)), "ok");
}`,
solution: String.raw`fn action(locker: (u32, bool, u32)) -> &'static str {
    match locker {
        (_, true, 0) => "report",
        (_, true, _) => "close",
        (_, false, count) if count > 1 => "check",
        _ => "ok",
    }
}

fn main() {
    println!("{}", action((4, true, 0)));
}
`,
hint: 'The more specific of the two open cases has to come first.',
wrong: [['count > 1', 'count >= 1']],
snippets: [
{ compiles: true, stdout: 'west', code: String.raw`fn place(p: (i32, i32)) -> &'static str {
    match p {
        (0, 0) => "origin",
        (x, 0) if x > 0 => "east",
        (_, 0) => "west",
        _ => "elsewhere",
    }
}

fn main() {
    println!("{}", place((-3, 0)));
}` }] },

{ id: 'destructure', bin: 'ch06_15_destructure', title: 'Ranges, names and structs', type: 'code', kind: 'step', difficulty: 5,
body: String.raw`Patterns have more tools. ~@~ gives a name to a value that also has to fit a pattern.

~~~rust
fn group(age: u8) -> String {
    match age {
        0 | 1 => String::from("baby"),
        n @ 13..=19 => format!("teen {n}"),
        _ => String::from("other"),
    }
}
~~~

Structs can be taken apart too. Fields you do not care about disappear behind ~..~.

~~~rust
struct User {
    admin: bool,
    age: u8,
}

fn main() {
    let u = User { admin: false, age: 36 };
    match u {
        User { admin: true, .. } => println!("admin"),
        User { age, .. } => println!("aged {age}"),
    }
}
~~~

The first arm needs ~admin~ to be true. JavaScript destructuring can pull values out, but it cannot test them while doing so. Python ~match~ is close.

With nested ~if~ blocks, a reader has to keep every outer condition in mind. In a ~match~, each arm is a complete rule that you can check against a written specification.

A name such as ~age~ in a pattern is a new binding for that field. Here ~n~ holds the age itself, and the range decides whether the arm applies. Arms are still tried from the top.

> Remember: one pattern can test a value and name its parts.`,
task: ['Mara’s sorter reads a parcel', 'Return `fragile 2500g` style text for fragile parcels, using the weight', 'Otherwise `heavy 25000g` for 20000 grams or more (use `@`)', 'Otherwise `local` for zone 1 or 2, else `standard`'],
starter: String.raw`struct Parcel {
    zone: u8,
    grams: u32,
    fragile: bool,
}

fn sort(p: Parcel) -> String {
    match p {
        _ => String::from("standard"),
    }
}

fn main() {
    println!("{}", sort(Parcel { zone: 1, grams: 300, fragile: false }));
}
`,
tests: String.raw`fn run(zone: u8, grams: u32, fragile: bool) -> String {
    sort(Parcel { zone, grams, fragile })
}

#[test]
fn fragile_comes_first() {
    assert_eq!(run(1, 25000, true), "fragile 25000g");
}

#[test]
fn heavy_parcels() {
    assert_eq!(run(1, 20000, false), "heavy 20000g");
}

#[test]
fn local_zones() {
    assert_eq!(run(2, 19999, false), "local");
    assert_eq!(run(1, 5, false), "local");
}

#[test]
fn everything_else() {
    assert_eq!(run(3, 5, false), "standard");
}`,
solution: String.raw`struct Parcel {
    zone: u8,
    grams: u32,
    fragile: bool,
}

fn sort(p: Parcel) -> String {
    match p {
        Parcel { fragile: true, grams, .. } => format!("fragile {grams}g"),
        Parcel { grams: g @ 20000.., .. } => format!("heavy {g}g"),
        Parcel { zone: 1 | 2, .. } => String::from("local"),
        _ => String::from("standard"),
    }
}

fn main() {
    println!("{}", sort(Parcel { zone: 1, grams: 300, fragile: false }));
}
`,
hint: 'A range may be open at the top, written `20000..`.',
wrong: [['1 | 2', '1']],
snippets: [
{ compiles: true, stdout: 'teen 15', code: String.raw`fn group(age: u8) -> String {
    match age {
        0 | 1 => String::from("baby"),
        n @ 13..=19 => format!("teen {n}"),
        _ => String::from("other"),
    }
}

fn main() {
    println!("{}", group(15));
}` },
{ compiles: true, stdout: 'aged 36', code: String.raw`struct User {
    admin: bool,
    age: u8,
}

fn main() {
    let u = User { admin: false, age: 36 };
    match u {
        User { admin: true, .. } => println!("admin"),
        User { age, .. } => println!("aged {age}"),
    }
}` }] },

{ id: 'unreachable', bin: 'ch06_16_unreachable', title: 'Order of the arms', type: 'quiz', kind: 'step', difficulty: 5,
body: String.raw`A general arm that comes first hides every arm after it:

~~~rust
fn main() {
    match 1u8 {
        _ => println!("any"),
        1 => println!("one"),
    }
}
~~~

~~~text
warning: unreachable pattern
 --> src/main.rs:4:9
  |
3 |         _ => println!("any"),
  |         - matches any value
4 |         1 => println!("one"),
  |         ^ no value can reach this
...
~~~

This is only a warning, and the program prints ~any~. The second arm is dead code. Read warnings, because this one usually marks a bug.

- Move ~_~ to the end: choose this almost always.
- Delete the arm that cannot run: choose this when it was left over from an older design.

| Pattern | Matches |
| --- | --- |
| ~200..=299~ | any value in the range |
| ~404 \| 410~ | either value |
| ~(x, _)~ | any pair, naming the first part |
| ~n if n < 3~ | a value that passes the test |

When a case needs a long condition, move it into a small function and call it from the guard. The arm stays short and the condition gets a name.

The labels point at both arms, so you can see which one hides which.

> Remember: specific patterns first, general ones last.`,
question: 'What does `match 7 { n if n > 5 => "big", 7 => "seven", _ => "small" }` give?',
options: ['`"seven"`', '`"big"`', '`"small"`', 'A compile error'],
answer: 1,
explain: 'The first arm matches and its guard is true, so the arm for 7 is never reached.',
why: ['An exact number does not win over an earlier arm.', null, 'The `_` arm is only tried when nothing above fits.', 'The code is valid. Arms are tried from the top.'],
more: [
{ question: 'Which arm order is right for `(code, retries)`?', options: ['`_` then `(503, n) if n < 3`', '`(503, _)` then `(503, n) if n < 3`', '`(503, n) if n < 3` then `(503, _)`', 'Any order works'], answer: 2, explain: 'The guarded arm must get its chance before the general arm for 503.', why: ['`_` would take everything.', 'The general arm would take every 503 first.', null, 'The first arm that fits wins, so order matters.'] }],
snippets: [
{ compiles: true, warning: 'unreachable pattern', code: String.raw`fn main() {
    match 1u8 {
        _ => println!("any"),
        1 => println!("one"),
    }
}` },
{ compiles: true, stdout: 'big', code: String.raw`fn main() {
    let a = match 7 {
        n if n > 5 => "big",
        7 => "seven",
        _ => "small",
    };
    println!("{a}");
}` }] },

{ id: 'task-machine', bin: 'ch06_17_state_machine', title: 'A state machine', type: 'code', kind: 'step', difficulty: 5,
body: String.raw`A label upload can be waiting, running, finished or failed. A progress number only means something while it runs. With separate ~status~, ~progress~ and ~error~ fields, you could build a finished upload that is 40 percent done and has an error.

A **state machine** is a set of states and the rules for moving between them. As an enum, each state carries only the data that makes sense there.

![The four states of the upload, and the events that move between them.](fig:state-machine)

The next state depends on the current state **and** the event. Put both in a tuple and match it:

~~~rust
enum Light {
    Off,
    On,
}

fn press(light: Light, button: char) -> Light {
    match (light, button) {
        (Light::Off, 'p') => Light::On,
        (Light::On, 'p') => Light::Off,
        (other, _) => other,
    }
}
~~~

Each arm reads as one rule, and the last one keeps the state for events that do not apply. To test a rule, call the function and compare the result. No network or timer is needed.

> Remember: model states as variants, so impossible mixes cannot exist.`,
task: ['`Idle` with `Start` becomes `Running(0)`', '`Running(p)` with `Progress(n)` becomes `Running(p + n)`, or `Done` at 100 or more', '`Running` with `Fail` becomes `Failed`', 'Every other pair keeps the state'],
starter: String.raw`#[derive(Debug, PartialEq)]
enum State {
    Idle,
    Running(u32),
    Done,
    Failed,
}

#[allow(dead_code)]
enum Event {
    Start,
    Progress(u32),
    Fail,
}

fn step(state: State, event: Event) -> State {
    state
}

fn main() {
    let s = step(State::Idle, Event::Start);
    println!("{:?}", step(s, Event::Progress(40)));
}
`,
tests: String.raw`#[test]
fn starts_from_idle() {
    assert_eq!(step(State::Idle, Event::Start), State::Running(0));
}

#[test]
fn adds_progress() {
    assert_eq!(step(State::Running(40), Event::Progress(30)), State::Running(70));
}

#[test]
fn finishes_at_one_hundred() {
    assert_eq!(step(State::Running(60), Event::Progress(40)), State::Done);
    assert_eq!(step(State::Running(90), Event::Progress(40)), State::Done);
}

#[test]
fn fails_only_while_running() {
    assert_eq!(step(State::Running(5), Event::Fail), State::Failed);
    assert_eq!(step(State::Done, Event::Fail), State::Done);
}

#[test]
fn ignores_other_events() {
    assert_eq!(step(State::Running(5), Event::Start), State::Running(5));
    assert_eq!(step(State::Idle, Event::Progress(9)), State::Idle);
}`,
solution: String.raw`#[derive(Debug, PartialEq)]
enum State {
    Idle,
    Running(u32),
    Done,
    Failed,
}

#[allow(dead_code)]
enum Event {
    Start,
    Progress(u32),
    Fail,
}

fn step(state: State, event: Event) -> State {
    match (state, event) {
        (State::Idle, Event::Start) => State::Running(0),
        (State::Running(p), Event::Progress(n)) if p + n >= 100 => State::Done,
        (State::Running(p), Event::Progress(n)) => State::Running(p + n),
        (State::Running(_), Event::Fail) => State::Failed,
        (other, _) => other,
    }
}

fn main() {
    let s = step(State::Idle, Event::Start);
    println!("{:?}", step(s, Event::Progress(40)));
}
`,
hint: 'Two arms share the progress pair, and a guard tells them apart. Think about which comes first.',
wrong: [['p + n >= 100', 'p + n > 100']],
snippets: [
{ compiles: true, code: String.raw`enum Light {
    Off,
    On,
}

fn press(light: Light, button: char) -> Light {
    match (light, button) {
        (Light::Off, 'p') => Light::On,
        (Light::On, 'p') => Light::Off,
        (other, _) => other,
    }
}

fn main() {
    press(press(Light::Off, 'p'), 'p');
}` }] },

{ id: 'moved-state', bin: 'ch06_18_moved_state', title: 'The old state is gone', type: 'code', kind: 'step', difficulty: 5,
body: String.raw`A function that takes a state by value and returns the next one moves the old state away. No code can then act on stale data:

~~~rust
enum Light {
    Off,
    On,
}

fn press(light: Light) -> Light {
    match light {
        Light::Off => Light::On,
        Light::On => Light::Off,
    }
}

fn main() {
    let start = Light::Off;
    let next = press(start);
    let again = press(start);
}
~~~

~~~text
error[E0382]: use of moved value: ${'`'}start${'`'}
  --> src/main.rs:16:23
   |
14 |     let start = Light::Off;
   |         ----- move occurs because ${'`'}start${'`'} has type ${'`'}Light${'`'}, which does not implement the ${'`'}Copy${'`'} trait
15 |     let next = press(start);
   |                      ----- value moved here
16 |     let again = press(start);
   |                       ^^^^^ value used here after move
...
~~~

Pass ~next~ to the second call, which is nearly always what you meant. Derive ~Clone~ and ~Copy~ when a state is small and you truly need both.

~matches!(value, pattern)~ is true when a value fits a pattern. It is handy for a quick check on an enum that has no ~PartialEq~.

The move is the same rule you met in the Ownership chapter. An enum without ~Copy~ moves like a ~String~ does, even when it carries no data at all.

The labels in the message show the line that moved the value and the line that used it too late.

> Remember: chain the states, one result into the next call.`,
task: ['A depot gate has three states, and a script presses its button twice', 'Fix `twice` so that it presses the button two times in a row', 'Then `is_open` uses `matches!` on the result'],
starterError: 'E0382',
starter: String.raw`enum Gate {
    Shut,
    Moving,
    Open,
}

fn press(gate: Gate) -> Gate {
    match gate {
        Gate::Shut => Gate::Moving,
        Gate::Moving => Gate::Open,
        Gate::Open => Gate::Shut,
    }
}

fn twice(start: Gate) -> Gate {
    let first = press(start);
    press(start)
}

fn is_open(gate: &Gate) -> bool {
    false
}

fn main() {
    println!("{}", is_open(&twice(Gate::Shut)));
}
`,
tests: String.raw`#[test]
fn two_presses_open_a_shut_gate() {
    assert!(is_open(&twice(Gate::Shut)));
}

#[test]
fn other_starts() {
    assert!(matches!(twice(Gate::Moving), Gate::Shut));
    assert!(matches!(twice(Gate::Open), Gate::Moving));
    assert!(!is_open(&Gate::Moving));
}`,
solution: String.raw`enum Gate {
    Shut,
    Moving,
    Open,
}

fn press(gate: Gate) -> Gate {
    match gate {
        Gate::Shut => Gate::Moving,
        Gate::Moving => Gate::Open,
        Gate::Open => Gate::Shut,
    }
}

fn twice(start: Gate) -> Gate {
    let first = press(start);
    press(first)
}

fn is_open(gate: &Gate) -> bool {
    matches!(gate, Gate::Open)
}

fn main() {
    println!("{}", is_open(&twice(Gate::Shut)));
}
`,
hint: 'The second press should start where the first one ended.',
wrong: [['Gate::Open)', 'Gate::Moving)']],
snippets: [
{ compiles: false, errorCode: 'E0382', code: String.raw`enum Light {
    Off,
    On,
}

fn press(light: Light) -> Light {
    match light {
        Light::Off => Light::On,
        Light::On => Light::Off,
    }
}

fn main() {
    let start = Light::Off;
    let next = press(start);
    let again = press(start);
}` }] }
],

challenges: [
{ id: 'parcel-life', bin: 'ch06_19_parcel_life', title: 'The life of a parcel', type: 'code', kind: 'challenge', difficulty: 6,
body: String.raw`Support needs the rules that move a parcel forward. The function ~apply~ takes the current status and a scan text, and returns the next status.

~~~rust
fn apply(status: Status, scan: &str) -> Status
~~~

- ~sort~ moves ~Received~ to ~Sorted~.
- ~out:7~ moves ~Sorted~ or ~InLocker~ to ~OutForDelivery~ with courier 7.
- ~drop:12~ moves ~OutForDelivery~ to ~InLocker~ 12.
- ~done~ moves ~OutForDelivery~ or ~InLocker~ to ~Delivered~.

Any other scan, a bad number or a rule that does not apply keeps the status. ~text.strip_prefix("out:")~ returns the rest of the text.`,
starter: String.raw`#[derive(Debug, PartialEq)]
enum Status {
    Received,
    Sorted,
    OutForDelivery { courier: u32 },
    InLocker { locker: u32 },
    Delivered,
}

fn apply(status: Status, scan: &str) -> Status {
    todo!()
}

fn main() {
    println!("{:?}", apply(Status::Received, "sort"));
}
`,
tests: String.raw`use Status::*;

#[test]
fn sorts() {
    assert_eq!(apply(Received, "sort"), Sorted);
}

#[test]
fn goes_out() {
    assert_eq!(apply(Sorted, "out:7"), OutForDelivery { courier: 7 });
    assert_eq!(apply(InLocker { locker: 1 }, "out:2"), OutForDelivery { courier: 2 });
}

#[test]
fn drops_into_a_locker() {
    assert_eq!(apply(OutForDelivery { courier: 7 }, "drop:12"), InLocker { locker: 12 });
}

#[test]
fn delivers() {
    assert_eq!(apply(OutForDelivery { courier: 7 }, "done"), Delivered);
    assert_eq!(apply(InLocker { locker: 3 }, "done"), Delivered);
}

#[test]
fn ignores_rules_that_do_not_apply() {
    assert_eq!(apply(Received, "out:7"), Received);
    assert_eq!(apply(Sorted, "done"), Sorted);
    assert_eq!(apply(Delivered, "sort"), Delivered);
}

#[test]
fn ignores_bad_numbers() {
    assert_eq!(apply(Sorted, "out:x"), Sorted);
    assert_eq!(apply(OutForDelivery { courier: 4 }, "drop:"), OutForDelivery { courier: 4 });
}

#[test]
fn ignores_unknown_scans() {
    assert_eq!(apply(Sorted, "lost"), Sorted);
}`,
solution: String.raw`#[derive(Debug, PartialEq)]
enum Status {
    Received,
    Sorted,
    OutForDelivery { courier: u32 },
    InLocker { locker: u32 },
    Delivered,
}

fn number(scan: &str, prefix: &str) -> Option<u32> {
    scan.strip_prefix(prefix)?.parse().ok()
}

fn apply(status: Status, scan: &str) -> Status {
    let courier = number(scan, "out:");
    let locker = number(scan, "drop:");
    match (status, scan) {
        (Status::Received, "sort") => Status::Sorted,
        (Status::Sorted | Status::InLocker { .. }, _) if courier.is_some() => {
            Status::OutForDelivery { courier: courier.unwrap_or(0) }
        }
        (Status::OutForDelivery { .. }, _) if locker.is_some() => {
            Status::InLocker { locker: locker.unwrap_or(0) }
        }
        (Status::OutForDelivery { .. } | Status::InLocker { .. }, "done") => Status::Delivered,
        (other, _) => other,
    }
}

fn main() {
    println!("{:?}", apply(Status::Received, "sort"));
}
`,
hint: 'Match on the pair of status and scan text. For the two rules with a number, read the number first, and use `if let` or a guard. `parse()` gives `Ok` or `Err`.',
wrong: [['Status::Sorted | Status::InLocker { .. }', 'Status::Sorted']] },

{ id: 'commands', bin: 'ch06_20_commands', title: 'Depot console', type: 'code', kind: 'challenge', difficulty: 6,
body: String.raw`Mara types commands into a console. Write ~parse~, which turns a line into an optional ~Command~, and ~run~, which carries commands out on a shelf of codes.

~~~rust
fn parse(line: &str) -> Option<Command<'_>>
fn run(shelf: &mut Vec<String>, lines: &[&str]) -> u32
~~~

The lines are ~add CL-1~, ~remove CL-1~ and ~clear~. Spaces around a line are ignored, and ~add~ or ~remove~ with no code is not a command. ~run~ returns how many lines were not commands. Removing a missing code does nothing.

The ~'_~ says that the command borrows from the line. ~list.retain(|c| c != code)~ keeps only the other codes.`,
starter: String.raw`#[derive(Debug, PartialEq)]
enum Command<'a> {
    Add(&'a str),
    Remove(&'a str),
    Clear,
}

fn parse(line: &str) -> Option<Command<'_>> {
    todo!()
}

fn run(shelf: &mut Vec<String>, lines: &[&str]) -> u32 {
    todo!()
}

fn main() {
    let mut shelf = Vec::new();
    println!("{} {shelf:?}", run(&mut shelf, &["add CL-1", "hello"]));
    println!("{:?}", parse("clear"));
}
`,
tests: String.raw`#[test]
fn parses_each_command() {
    assert_eq!(parse("add CL-1"), Some(Command::Add("CL-1")));
    assert_eq!(parse("remove CL-2"), Some(Command::Remove("CL-2")));
    assert_eq!(parse("clear"), Some(Command::Clear));
}

#[test]
fn ignores_outer_spaces() {
    assert_eq!(parse("  add   CL-1 "), Some(Command::Add("CL-1")));
}

#[test]
fn rejects_the_rest() {
    assert_eq!(parse("add"), None);
    assert_eq!(parse("add "), None);
    assert_eq!(parse("address CL-1"), None);
    assert_eq!(parse(""), None);
}

#[test]
fn adds_and_removes() {
    let mut shelf = Vec::new();
    assert_eq!(run(&mut shelf, &["add a", "add b", "remove a"]), 0);
    assert_eq!(shelf, ["b"]);
}

#[test]
fn clears_the_shelf() {
    let mut shelf = vec![String::from("x")];
    run(&mut shelf, &["clear"]);
    assert!(shelf.is_empty());
}

#[test]
fn counts_bad_lines() {
    let mut shelf = Vec::new();
    assert_eq!(run(&mut shelf, &["hi", "add a", "drop"]), 2);
    assert_eq!(shelf, ["a"]);
}

#[test]
fn a_missing_code_is_harmless() {
    let mut shelf = vec![String::from("a")];
    assert_eq!(run(&mut shelf, &["remove z"]), 0);
    assert_eq!(shelf, ["a"]);
}`,
solution: String.raw`#[derive(Debug, PartialEq)]
enum Command<'a> {
    Add(&'a str),
    Remove(&'a str),
    Clear,
}

fn parse(line: &str) -> Option<Command<'_>> {
    let line = line.trim();
    if line == "clear" {
        return Some(Command::Clear);
    }
    if let Some(code) = line.strip_prefix("add ") {
        return Some(Command::Add(code.trim()));
    }
    let code = line.strip_prefix("remove ")?;
    Some(Command::Remove(code.trim()))
}

fn run(shelf: &mut Vec<String>, lines: &[&str]) -> u32 {
    let mut bad = 0;
    for line in lines {
        match parse(line) {
            Some(Command::Add(code)) => shelf.push(code.to_string()),
            Some(Command::Remove(code)) => shelf.retain(|c| c != code),
            Some(Command::Clear) => shelf.clear(),
            None => bad += 1,
        }
    }
    bad
}

fn main() {
    let mut shelf = Vec::new();
    println!("{} {shelf:?}", run(&mut shelf, &["add CL-1", "hello"]));
    println!("{:?}", parse("clear"));
}
`,
hint: 'Trim the line, then try the exact word and the two prefixes. `run` is one `match` inside a loop.',
wrong: [['line.strip_prefix("add ")', 'line.strip_prefix("add")'], ['None => bad += 1,', 'None => {}']] }
]
} satisfies Chapter;
