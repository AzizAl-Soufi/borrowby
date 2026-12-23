import type { Chapter } from '../../src/lib/course/types.ts';

export default {
id: 'ch11', title: 'Modules, tests and concurrency', summary: 'Organise code, test and document it, add crates, and use threads safely.',
lessons: [

{ id: 'modules', bin: 'ch11_01_modules', title: 'Modules and pub', type: 'code', kind: 'step', difficulty: 4,
body: String.raw`Crateline's code has grown into one long file. A **module** is a named group of functions, types and other modules. Everything inside is **private** unless it is marked ~pub~.

~~~rust
mod labels {
    pub fn local(number: u32) -> String {
        prefix() + &number.to_string()
    }

    fn prefix() -> String {
        String::from("LOC-")
    }
}

use labels::local;

fn main() {
    println!("{}", local(17)); // LOC-17
}
~~~

~labels::local~ is a **path**: the module name, ~::~, the item. ~use~ brings the last name into scope, so that you can write ~local~ alone.

~main~ can call ~local~, which is public. It cannot call ~prefix~, although ~local~ can, since both live in the same module.

~pub~ is given item by item. ~pub struct~ makes a type visible, but each of its methods needs its own ~pub~. Calling a private function from outside gives E0603, and calling a private method gives E0624. Both raise the same question: should this be part of what the module offers?

Everything marked ~pub~ is a promise to the callers. You can change private code freely, while a public function has users who depend on its signature. Start private and open one item when something outside needs it.

> Remember: ~pub~ is your public contract, so keep it small.`,
task: ['Make the code compile by adding `pub` only where it is needed', '`fee` is used from outside, and `base` stays private'],
starterError: 'E0603',
starter: String.raw`mod billing {
    fn fee(grams: u32) -> u32 {
        base() + grams / 100
    }

    fn base() -> u32 {
        40
    }
}

use billing::fee;

fn main() {
    println!("{}", fee(500));
}
`,
expected: '45',
tests: String.raw`#[test]
fn adds_the_weight_part() {
    assert_eq!(fee(500), 45);
    assert_eq!(fee(99), 40);
}`,
solution: String.raw`mod billing {
    pub fn fee(grams: u32) -> u32 {
        base() + grams / 100
    }

    fn base() -> u32 {
        40
    }
}

use billing::fee;

fn main() {
    println!("{}", fee(500));
}
`,
hint: 'Only the item that `main` and the tests name has to be public.',
wrong: [['grams / 100', 'grams / 10']],
snippets: [
{ compiles: true, stdout: 'LOC-17', code: String.raw`mod labels {
    pub fn local(number: u32) -> String {
        prefix() + &number.to_string()
    }

    fn prefix() -> String {
        String::from("LOC-")
    }
}

use labels::local;

fn main() {
    println!("{}", local(17));
}` },
{ compiles: false, errorCode: 'E0603', code: String.raw`mod m {
    fn f() {}
}
fn main() {
    m::f();
}` },
{ compiles: false, errorCode: 'E0624', code: String.raw`mod m {
    pub struct A;
    impl A {
        fn f() {}
    }
}
fn main() {
    m::A::f();
}` }] },

{ id: 'private-fields', bin: 'ch11_02_private_fields', title: 'Private fields', type: 'code', kind: 'step', difficulty: 4,
body: String.raw`An account has a balance, and one rule: it changes only through ~deposit~. If any line in the program can write to the field, you have to read every line to trust the rule. ~pub struct~ makes the type visible, but not its fields:

~~~rust
mod bank {
    pub struct Account {
        balance: u64,
    }

    impl Account {
        pub fn new() -> Self {
            Self { balance: 0 }
        }
    }
}

fn main() {
    let a = bank::Account::new();
    println!("{}", a.balance);
}
~~~

~~~text
error[E0616]: field ${'`'}balance${'`'} of struct ${'`'}Account${'`'} is private
  --> src/main.rs:15:22
   |
15 |     println!("{}", a.balance);
   |                      ^^^^^^^ private field
~~~

- Add a method such as ~pub fn balance(&self)~: choose this to allow reading while keeping writes inside.
- Mark the field ~pub~: choose this only for plain data with no rule to protect.

A private field also blocks ~Account { balance: 100 }~ outside the module, because building a struct names every field. The constructor is the only way in.

| Written | Who can reach it |
| --- | --- |
| no keyword | this module and its children |
| ~pub(crate)~ | anywhere in your crate |
| ~pub~ | anyone who can see the module |

A **crate** is one library or one program.`,
task: ['Mara must not let anyone set a shelf count by hand', 'Add `count`, and make `take` return `false` and change nothing when stock is too low', 'Keep the field private'],
starterError: 'E0599',
starter: String.raw`mod shop {
    pub struct Shelf {
        count: u32,
    }

    impl Shelf {
        pub fn new(count: u32) -> Self {
            Self { count }
        }

        pub fn take(&mut self, n: u32) -> bool {
            self.count -= n;
            true
        }
    }
}

use shop::Shelf;

fn main() {
    let mut s = Shelf::new(5);
    println!("{} {}", s.take(2), s.count());
}
`,
expected: 'true 3',
tests: String.raw`#[test]
fn takes_stock() {
    let mut s = Shelf::new(5);
    assert!(s.take(5));
    assert_eq!(s.count(), 0);
}

#[test]
fn refuses_when_low() {
    let mut s = Shelf::new(1);
    assert!(!s.take(2));
    assert_eq!(s.count(), 1);
}`,
solution: String.raw`mod shop {
    pub struct Shelf {
        count: u32,
    }

    impl Shelf {
        pub fn new(count: u32) -> Self {
            Self { count }
        }

        pub fn count(&self) -> u32 {
            self.count
        }

        pub fn take(&mut self, n: u32) -> bool {
            if n > self.count {
                return false;
            }
            self.count -= n;
            true
        }
    }
}

use shop::Shelf;

fn main() {
    let mut s = Shelf::new(5);
    println!("{} {}", s.take(2), s.count());
}
`,
hint: 'A public method can read a private field. Check the amount before you subtract.',
wrong: [['n > self.count', 'n >= self.count']],
snippets: [
{ compiles: false, errorCode: 'E0616', code: String.raw`mod bank {
    pub struct Account {
        balance: u64,
    }

    impl Account {
        pub fn new() -> Self {
            Self { balance: 0 }
        }
    }
}

fn main() {
    let a = bank::Account::new();
    println!("{}", a.balance);
}` },
{ compiles: false, errorCode: 'E0451', code: String.raw`mod bank {
    pub struct Account {
        balance: u64,
    }
}
fn main() {
    let a = bank::Account { balance: 100 };
}` }] },

{ id: 'module-paths', bin: 'ch11_03_paths', title: 'Paths and files', type: 'quiz', kind: 'step', difficulty: 4,
tip: "Aleksey Kladov, who started rust-analyzer, keeps large workspaces flat: every crate sits directly under `crates/`, in a folder with the name of the crate. Nobody has to guess where a new one belongs. Source: Aleksey Kladov, Large Rust Workspaces.",
body: String.raw`Modules can nest, and a path walks down through them, such as ~depot::stock::Shelf~. Every module along the way has to be visible from where you stand.

~~~rust
mod depot {
    pub const BAYS: u32 = 4;

    pub mod stock {
        pub fn free(used: u32) -> u32 {
            super::BAYS - used
        }
    }
}

fn main() {
    println!("{}", crate::depot::stock::free(1)); // 3
}
~~~

A path that starts with ~crate::~ begins at the top of your crate, and ~super::~ goes one level up. A child module can see the private items of its parents, but a parent cannot see the private items of a child.

In a larger project, the module body moves to its own file. The line ~mod stock;~ loads ~stock.rs~. The contents are the same, without the outer braces, and the paths that other code writes stay exactly as before. A file does nothing until some ~mod~ line names it. When a project outgrows one crate, a Cargo **workspace** keeps several crates in one repository, with one lock file and one ~target/~ folder.

~use~ only shortens names. It does not load code or grant access, so a private item stays private however you import it. ~pub use~ is different: it offers the name again from your module, which keeps the public surface tidy while the files behind it stay free to move.

Python treats every file as a module and marks privacy with a leading underscore, which is only a habit. JavaScript files use ~export~, and Go uses a capital letter. Rust makes private the default and checks it while compiling.`,
question: 'You add `use billing::base;` in `main.rs`, and `base` is private in `billing`. What happens?',
options: ['It now works', 'It works only in `main`', 'The compiler rejects it', 'It panics when called'],
answer: 2,
explain: '`use` only shortens a name. It never grants access to a private item.',
why: ['An import does not change visibility.', '`main` follows the same privacy rules.', null, 'Privacy is checked while compiling.'],
more: [
{ question: 'What does the line `mod routes;` in `main.rs` do?', options: ['Downloads a library', 'Loads the module from `routes.rs`', 'Creates an empty file', 'Imports every name into `main`'], answer: 1, explain: 'The line tells the compiler where the module lives.', why: ['Libraries are listed in the project settings.', null, 'The file has to exist already.', 'Names still need a path or a `use` line.'] }],
snippets: [
{ compiles: true, stdout: '3', code: String.raw`mod depot {
    pub const BAYS: u32 = 4;

    pub mod stock {
        pub fn free(used: u32) -> u32 {
            super::BAYS - used
        }
    }
}

fn main() {
    println!("{}", crate::depot::stock::free(1));
}` }] },

{ id: 'tests', bin: 'ch11_04_tests', title: 'A test is a function', type: 'code', kind: 'step', difficulty: 3,
body: String.raw`You changed one helper on a Friday. Which of the forty places that use it still behave the same? Running the tests takes seconds.

~cargo test~ builds your code and runs every function marked ~#[test]~. You have been reading such functions under each task in this course.

~~~rust
fn clamp(n: i32) -> i32 {
    if n > 10 { 10 } else { n }
}

#[test]
fn caps_large_values() {
    assert_eq!(clamp(99), 10);
}

#[test]
fn keeps_the_limit() {
    assert_eq!(clamp(10), 10);
}
~~~

A test passes when it returns without a panic. Three macros panic when something is wrong.

| Macro | Fails when | Prints |
| --- | --- | --- |
| ~assert!(x)~ | ~x~ is false | the expression |
| ~assert_eq!(a, b)~ | ~a != b~ | both values |
| ~assert_ne!(a, b)~ | ~a == b~ | both values |

Prefer ~assert_eq!~ to ~assert!(a == b)~, because a failure then shows what you got. It needs ~PartialEq~ and ~Debug~.

Test the edges first: empty input, zero, the exact limit and one past it. Most bugs sit there. Give each test a name that reads as a fact about the code, such as ~keeps_the_limit~, so that a failure explains itself.

> Remember: test the edges, which are empty, zero and the exact limit.`,
task: ['Parcels up to and including 2000 grams ship for 50 cents, heavier ones for 90, and an empty parcel is free', 'One test below fails. Read the tests and fix `postage`'],
starter: String.raw`fn postage(grams: u32) -> u32 {
    if grams == 0 {
        0
    } else if grams < 2000 {
        50
    } else {
        90
    }
}

fn main() {
    println!("{}", postage(2000));
}
`,
expected: '50',
tests: String.raw`#[test]
fn nothing_is_free() {
    assert_eq!(postage(0), 0);
}

#[test]
fn light_parcels_cost_50() {
    assert_eq!(postage(1), 50);
}

#[test]
fn the_limit_is_still_light() {
    assert_eq!(postage(2000), 50);
}

#[test]
fn one_past_the_limit_costs_90() {
    assert_eq!(postage(2001), 90);
}`,
solution: String.raw`fn postage(grams: u32) -> u32 {
    if grams == 0 {
        0
    } else if grams <= 2000 {
        50
    } else {
        90
    }
}

fn main() {
    println!("{}", postage(2000));
}
`,
hint: 'Look at what happens at exactly the limit.',
wrong: [['grams <= 2000', 'grams <= 2001']],
snippets: [
{ compiles: true, test: true, code: String.raw`fn clamp(n: i32) -> i32 {
    if n > 10 { 10 } else { n }
}

#[test]
fn caps_large_values() {
    assert_eq!(clamp(99), 10);
}

#[test]
fn keeps_the_limit() {
    assert_eq!(clamp(10), 10);
}` }] },

{ id: 'test-module', bin: 'ch11_05_test_module', title: 'The test module', type: 'code', kind: 'step', difficulty: 4,
tip: "Send similar tests through one helper such as `check(input, expected)`. When the API changes, you fix the helper and not forty tests. Source: Aleksey Kladov, How to Test.",
body: String.raw`Unit tests usually sit in their own module at the bottom of the file they test:

~~~rust
#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn caps_large_values() {
        assert_eq!(clamp(99), 10);
    }
}
~~~

~#[cfg(test)]~ compiles the module only when testing, so none of it reaches your release build. ~mod tests~ is a child module, so it can reach private helpers of its parent.

It is a module like any other, though, and the parent's names are not in scope inside it. Leave out the ~use~ line, keep a call to ~clamp~, and you get:

~~~text
error[E0425]: cannot find function ${'`'}clamp${'`'} in this scope
 --> src/main.rs:9:20
  |
9 |         assert_eq!(clamp(99), 10);
  |                    ^^^^^ not found in this scope
...
~~~

Add ~use super::*;~ to bring in everything from the parent, private items included, or call ~super::clamp~ with its path.

A plain ~cargo build~ would not show this error, because the module is skipped. Run ~cargo test~ often.

The same rule applies to any child module, not only to tests. A module never inherits the names around it.`,
task: ['A self check module inspects the tracking code rule at startup', 'Make `check` compile without moving `is_local` and without making it `pub`'],
starterError: 'E0425',
starter: String.raw`fn is_local(code: &str) -> bool {
    code.starts_with("LOC-")
}

mod check {
    pub fn run() -> bool {
        is_local("LOC-1") && !is_local("CL-1")
    }
}

fn main() {
    println!("{}", check::run());
}
`,
expected: 'true',
tests: String.raw`#[test]
fn the_rule_holds() {
    assert!(check::run());
}

#[test]
fn needs_the_dash() {
    assert!(!is_local("LOCKER-2"));
}`,
solution: String.raw`fn is_local(code: &str) -> bool {
    code.starts_with("LOC-")
}

mod check {
    use super::*;

    pub fn run() -> bool {
        is_local("LOC-1") && !is_local("CL-1")
    }
}

fn main() {
    println!("{}", check::run());
}
`,
hint: 'The child has to bring the names of its parent into scope.',
wrong: [['is_local("LOC-1") && !is_local("CL-1")', 'false']],
snippets: [
{ compiles: false, errorCode: 'E0425', test: true, code: String.raw`fn clamp(n: i32) -> i32 {
    if n > 10 { 10 } else { n }
}

#[cfg(test)]
mod tests {
    #[test]
    fn caps_large_values() {
        assert_eq!(clamp(99), 10);
    }
}` },
{ compiles: true, test: true, code: String.raw`fn clamp(n: i32) -> i32 {
    if n > 10 { 10 } else { n }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn caps_large_values() {
        assert_eq!(clamp(99), 10);
    }
}` }] },

{ id: 'test-kinds', bin: 'ch11_06_running_tests', title: 'Panics and running tests', type: 'quiz', kind: 'step', difficulty: 4,
body: String.raw`~#[should_panic]~ marks a test that passes only if the code panics:

~~~rust
#[test]
#[should_panic]
fn index_past_end() {
    let v: Vec<u8> = Vec::new();
    v[0];
}
~~~

For functions that return ~Result~, check the error with ~assert!(r.is_err())~ or compare the whole result. A test may also return ~Result~ itself, which lets you use ~?~ in place of ~unwrap~ inside it.

Unit tests sit beside the code. **Integration tests** sit in a ~tests/~ folder next to ~src/~. Each file there is built as a separate crate that uses your library, so it sees only what is ~pub~.

~cargo test~ runs all tests, several at a time on separate threads. A test must therefore not depend on another one having run first. ~cargo test clamp~ runs only the tests whose names contain that word. The output of a passing test is hidden, and ~-- --nocapture~ shows it.

Jest and pytest are libraries that you choose and set up. Go has a built-in runner, as Rust does, and puts tests in files ending in ~_test.go~.

~~~predict
A test has no assertion and only calls your code once. Can it fail?
---
It can, because any panic fails a test, including an ~unwrap~ or a bad index inside your code.
~~~`,
question: 'Where must a test be to call a private function of your module?',
options: ['In the `tests/` folder', 'In a child module of it', 'In `main.rs` only', 'In another crate'],
answer: 1,
explain: 'A child module can see its parent\'s private items. Files in `tests/` see only the public API.',
why: ['Files in `tests/` are separate crates and see only public items.', null, 'A call from `main.rs` follows the same privacy rules as other code.', 'Another crate sees only the public API.'],
more: [
{ question: 'What does this print?', code: 'let ok = std::panic::catch_unwind(|| assert_eq!(2 + 2, 4)).is_ok();\nlet bad = std::panic::catch_unwind(|| assert!(1 > 2)).is_ok();\nprintln!("{ok} {bad}");', options: ['`true true`', '`true false`', '`false false`', 'It stops the program'], answer: 1, explain: 'A passing assertion returns, and a failing one panics. `catch_unwind` catches the panic, much as the test runner does.', why: ['The second assertion is false, so it panics.', null, 'The first assertion holds and returns normally.', 'The panic is caught, so the program goes on.'] }],
snippets: [
{ compiles: true, test: true, code: String.raw`#[test]
#[should_panic]
fn index_past_end() {
    let v: Vec<u8> = Vec::new();
    v[0];
}

#[test]
fn parses_a_port() -> Result<(), std::num::ParseIntError> {
    let port: u16 = "80".parse()?;
    assert_eq!(port, 80);
    Ok(())
}` },
{ compiles: true, stdout: 'true false', code: String.raw`fn main() {
    let ok = std::panic::catch_unwind(|| assert_eq!(2 + 2, 4)).is_ok();
    let bad = std::panic::catch_unwind(|| assert!(1 > 2)).is_ok();
    println!("{ok} {bad}");
}` }] },

{ id: 'test-double', bin: 'ch11_18_test_double', title: 'A fake for the outside part', type: 'code', kind: 'step', difficulty: 5,
tip: "The easiest fake is the one you do not need. Keep input and output at the edge and write the core as functions from data to data, which need no fake at all. Source: Aleksey Kladov, How to Test.",
body: String.raw`A function that prints labels is hard to test if it talks to the printer itself. The test would need the device, and it would have no way to read what came out. The same goes for a price service on the network or a mail server.

Put a trait between your code and the outside part. The program passes in the type that does the work, and the test passes in a **test double**, a small fake that implements the same trait.

~~~rust
use std::cell::RefCell;

trait Printer {
    fn print(&self, label: &str);
}

struct FakePrinter {
    printed: RefCell<Vec<String>>,
}

impl Printer for FakePrinter {
    fn print(&self, label: &str) {
        self.printed.borrow_mut().push(label.to_string());
    }
}

fn print_all(printer: &impl Printer, codes: &[&str]) {
    for code in codes {
        printer.print(code);
    }
}

fn main() {
    let fake = FakePrinter { printed: RefCell::new(Vec::new()) };
    print_all(&fake, &["CL-1", "CL-2"]);
    println!("{:?}", fake.printed.borrow()); // ["CL-1", "CL-2"]
}
~~~

The fake does two jobs. It answers in a way the test controls, and it records what it was asked. The methods of this trait take ~&self~, so the record sits in a ~RefCell~.

A record lets you test things that no return value shows: how often the outside part was called, with what and in which order. That matters when each call costs money or sends a message to a customer.

A fake also has limits. It behaves as you believe the service behaves, so keep a few tests that use the service itself. In production code, the crate mockall can generate such doubles from a trait.

> Remember: depend on a trait at the edge, and hand the test a fake.`,
task: ['Each price lookup at the carrier costs money, so Idris wants one lookup per city', 'Make `FakeCarrier` record every city it is asked about and answer from `prices`', 'Fix `quote` so that it asks once for each distinct city and still counts every parcel'],
starter: String.raw`use std::cell::RefCell;
use std::collections::HashMap;

trait Carrier {
    fn price_cents(&self, city: &str) -> Option<u64>;
}

struct FakeCarrier {
    prices: HashMap<String, u64>,
    calls: RefCell<Vec<String>>,
}

impl Carrier for FakeCarrier {
    fn price_cents(&self, city: &str) -> Option<u64> {
        // record the city, then look up its price
        None
    }
}

fn quote(carrier: &impl Carrier, cities: &[&str]) -> Option<u64> {
    let mut total = 0;
    for &city in cities {
        total += carrier.price_cents(city)?;
    }
    Some(total)
}

fn main() {
    let fake = FakeCarrier {
        prices: HashMap::from([("Lund".to_string(), 900)]),
        calls: RefCell::new(Vec::new()),
    };
    println!("{:?}", quote(&fake, &["Lund", "Lund"]));
    println!("{}", fake.calls.borrow().len());
}
`,
expected: 'Some(1800)\n1',
tests: String.raw`fn fake() -> FakeCarrier {
    FakeCarrier {
        prices: HashMap::from([("Lund".to_string(), 900), ("Umea".to_string(), 1500)]),
        calls: RefCell::new(Vec::new()),
    }
}

#[test]
fn adds_every_parcel() {
    assert_eq!(quote(&fake(), &["Lund", "Umea", "Lund"]), Some(3300));
    assert_eq!(quote(&fake(), &[]), Some(0));
}

#[test]
fn asks_once_for_each_city() {
    let carrier = fake();
    quote(&carrier, &["Lund", "Umea", "Lund", "Lund"]);
    assert_eq!(*carrier.calls.borrow(), ["Lund", "Umea"]);
}

#[test]
fn an_unknown_city_gives_no_quote() {
    assert_eq!(quote(&fake(), &["Lund", "Oslo"]), None);
}`,
solution: String.raw`use std::cell::RefCell;
use std::collections::HashMap;

trait Carrier {
    fn price_cents(&self, city: &str) -> Option<u64>;
}

struct FakeCarrier {
    prices: HashMap<String, u64>,
    calls: RefCell<Vec<String>>,
}

impl Carrier for FakeCarrier {
    fn price_cents(&self, city: &str) -> Option<u64> {
        self.calls.borrow_mut().push(city.to_string());
        self.prices.get(city).copied()
    }
}

fn quote(carrier: &impl Carrier, cities: &[&str]) -> Option<u64> {
    let mut known = HashMap::new();
    let mut total = 0;
    for &city in cities {
        let price = match known.get(city) {
            Some(&price) => price,
            None => {
                let price = carrier.price_cents(city)?;
                known.insert(city, price);
                price
            }
        };
        total += price;
    }
    Some(total)
}

fn main() {
    let fake = FakeCarrier {
        prices: HashMap::from([("Lund".to_string(), 900)]),
        calls: RefCell::new(Vec::new()),
    };
    println!("{:?}", quote(&fake, &["Lund", "Lund"]));
    println!("{}", fake.calls.borrow().len());
}
`,
hint: 'Keep the prices you already received in a map, and ask the carrier only when the city is not in it.',
wrong: [['self.calls.borrow_mut().push(city.to_string());', ''], ['known.insert(city, price);', ''], ['total += price;', 'total = price;']],
snippets: [
{ compiles: true, stdout: '["CL-1", "CL-2"]', code: String.raw`use std::cell::RefCell;

trait Printer {
    fn print(&self, label: &str);
}

struct FakePrinter {
    printed: RefCell<Vec<String>>,
}

impl Printer for FakePrinter {
    fn print(&self, label: &str) {
        self.printed.borrow_mut().push(label.to_string());
    }
}

fn print_all(printer: &impl Printer, codes: &[&str]) {
    for code in codes {
        printer.print(code);
    }
}

fn main() {
    let fake = FakePrinter { printed: RefCell::new(Vec::new()) };
    print_all(&fake, &["CL-1", "CL-2"]);
    println!("{:?}", fake.printed.borrow()); // ["CL-1", "CL-2"]
}` } ] },

{ id: 'property-tests', bin: 'ch11_19_property_tests', title: 'Testing a rule', type: 'code', kind: 'step', difficulty: 6,
body: String.raw`An ordinary test checks the examples you thought of. Bugs tend to live in the inputs you did not think of. A **property test** states a rule that must hold for every input, then tries it on many generated ones.

Three kinds of rule come up often:

- a round trip: decoding what you encoded gives the original
- a limit: a van load never exceeds its capacity
- agreement: the fast version gives the same answer as a slow, simple one

~~~rust
struct Rng(u64);

impl Rng {
    fn below(&mut self, n: u64) -> u64 {
        self.0 = self.0.wrapping_mul(6364136223846793005).wrapping_add(1);
        (self.0 >> 33) % n
    }
}

fn encode(number: u64) -> String {
    format!("CL-{number}")
}

fn decode(code: &str) -> Option<u64> {
    code.strip_prefix("CL-")?.parse().ok()
}

fn main() {
    let mut rng = Rng(7);
    for _ in 0..1000 {
        let n = rng.below(1_000_000);
        assert_eq!(decode(&encode(n)), Some(n), "failed for {n}");
    }
    println!("ok"); // ok
}
~~~

~Rng~ is a tiny generator of numbers that look random. Its ~wrapping~ methods let the arithmetic overflow without a panic. It starts from a fixed **seed**, so every run tries the same inputs and a failure comes back when you run the test again. The message names the input that broke the rule.

Choose ranges that reach the edges. If all numbers are huge, you never try zero or one.

The crate proptest is a common choice in production. It generates inputs for you and, after a failure, **shrinks** the input: it searches for a simpler one that still fails, which is far easier to debug.

> Remember: state the rule, generate the inputs, keep the run repeatable.`,
task: ['Idris splits an invoice into instalments, and you write the property test for it', '`find_failure` tries 1000 inputs: `cents` below 200 and `parts` from 1 to 12', 'The rules: there are `parts` shares, they add up to `cents`, and no two differ by more than 1', 'Return the first input that breaks a rule, or `None`'],
starter: String.raw`struct Rng(u64);

impl Rng {
    fn below(&mut self, n: u64) -> u64 {
        self.0 = self.0.wrapping_mul(6364136223846793005).wrapping_add(1);
        (self.0 >> 33) % n
    }
}

fn split(cents: u64, parts: u64) -> Vec<u64> {
    (0..parts)
        .map(|i| cents / parts + u64::from(i < cents % parts))
        .collect()
}

/// Returns the first generated (cents, parts) for which ${'`'}split${'`'} breaks a rule.
fn find_failure(split: fn(u64, u64) -> Vec<u64>) -> Option<(u64, u64)> {
    None
}

fn main() {
    println!("{:?}", find_failure(split));
}
`,
expected: 'None',
tests: String.raw`fn drops_the_rest(cents: u64, parts: u64) -> Vec<u64> {
    vec![cents / parts; parts as usize]
}

fn first_takes_the_rest(cents: u64, parts: u64) -> Vec<u64> {
    let mut shares = drops_the_rest(cents, parts);
    shares[0] += cents % parts;
    shares
}

fn one_share_too_many(cents: u64, parts: u64) -> Vec<u64> {
    let mut shares = split(cents, parts);
    if cents <= parts {
        shares.push(0);
    }
    shares
}

#[test]
fn a_correct_split_passes() {
    assert_eq!(find_failure(split), None);
}

#[test]
fn finds_lost_cents() {
    let (cents, parts) = find_failure(drops_the_rest).expect("cents go missing");
    assert_ne!(cents % parts, 0);
}

#[test]
fn finds_unfair_shares() {
    let (cents, parts) = find_failure(first_takes_the_rest).expect("one share is too big");
    assert!(cents % parts > 1);
}

#[test]
fn finds_a_wrong_count() {
    let (cents, parts) = find_failure(one_share_too_many).expect("too many shares");
    assert!(cents <= parts);
}`,
solution: String.raw`struct Rng(u64);

impl Rng {
    fn below(&mut self, n: u64) -> u64 {
        self.0 = self.0.wrapping_mul(6364136223846793005).wrapping_add(1);
        (self.0 >> 33) % n
    }
}

fn split(cents: u64, parts: u64) -> Vec<u64> {
    (0..parts)
        .map(|i| cents / parts + u64::from(i < cents % parts))
        .collect()
}

/// Returns the first generated (cents, parts) for which ${'`'}split${'`'} breaks a rule.
fn find_failure(split: fn(u64, u64) -> Vec<u64>) -> Option<(u64, u64)> {
    let mut rng = Rng(7);
    for _ in 0..1000 {
        let cents = rng.below(200);
        let parts = rng.below(12) + 1;
        let shares = split(cents, parts);
        let most = shares.iter().max().copied().unwrap_or(0);
        let least = shares.iter().min().copied().unwrap_or(0);
        let holds = shares.len() as u64 == parts
            && shares.iter().sum::<u64>() == cents
            && most - least <= 1;
        if !holds {
            return Some((cents, parts));
        }
    }
    None
}

fn main() {
    println!("{:?}", find_failure(split));
}
`,
hint: 'Make one generator before the loop. In each round draw both numbers, call `split` and check all three rules.',
wrong: [['shares.len() as u64 == parts\n            && ', ''], ['== cents\n', '<= cents\n'], ['\n            && most - least <= 1', '']],
snippets: [
{ compiles: true, stdout: 'ok', code: String.raw`struct Rng(u64);

impl Rng {
    fn below(&mut self, n: u64) -> u64 {
        self.0 = self.0.wrapping_mul(6364136223846793005).wrapping_add(1);
        (self.0 >> 33) % n
    }
}

fn encode(number: u64) -> String {
    format!("CL-{number}")
}

fn decode(code: &str) -> Option<u64> {
    code.strip_prefix("CL-")?.parse().ok()
}

fn main() {
    let mut rng = Rng(7);
    for _ in 0..1000 {
        let n = rng.below(1_000_000);
        assert_eq!(decode(&encode(n)), Some(n), "failed for {n}");
    }
    println!("ok"); // ok
}` } ] },

{ id: 'slow-tests', bin: 'ch11_22_slow_tests', title: 'Slow tests', type: 'quiz', kind: 'step', difficulty: 4,
body: String.raw`One test plans every route that Mara's vans can take, and it needs minutes. People who wait that long after each small edit soon stop running tests at all. You want to leave this one out of the usual run and still keep it.

Mark it ~#[ignore]~, and say why:

~~~rust
#[test]
fn plans_one_route() {}

#[test]
#[ignore = "plans every route, takes minutes"]
fn plans_all_routes() {}
~~~

A plain ~cargo test~ skips the second test and reports it, with your reason:

~~~text
test plans_all_routes ... ignored, plans every route, takes minutes
~~~

The options after ~--~ go to the test program itself:

| Command | Runs |
| --- | --- |
| ~cargo test~ | tests that are not ignored |
| ~cargo test -- --ignored~ | only the ignored tests |
| ~cargo test -- --include-ignored~ | all tests |

You could also comment the test out or delete it. A commented test is no longer compiled, so it drifts away from the code, and nothing reminds you that it exists. An ignored test is still compiled in every test run, and the summary counts it.

Compiling is not passing, though. A test that nobody runs can be broken for months before someone finds out. Give the ignored tests a fixed time to run, such as a nightly job or the checks before a release.

> Remember: ignore a slow test with a reason, and schedule a run for it.`,
question: 'Before a release you want every test in one run, the ignored ones too. Which command does that?',
options: ['`cargo test`', '`cargo test -- --ignored`', '`cargo test -- --include-ignored`', '`cargo test ignored`'],
answer: 2,
explain: '`--include-ignored` runs the ignored tests together with all the others.',
why: ['A plain run skips the ignored tests.', 'This runs only the ignored tests and leaves out the others.', null, 'A bare word is a filter on test names.'],
more: [
{ question: 'You rename a function that only an ignored test calls, and you leave the test as it was. What does a plain `cargo test` do?',
options: ['It passes, since the test is skipped', 'It fails to compile', 'It runs the ignored test and fails it', 'It passes with one test fewer in the summary'],
answer: 1,
explain: 'Ignored tests are compiled in test mode, so the old name is an error.',
why: ['The test is skipped when running, but it is still compiled.', null, 'An ignored test is not started by a plain run.', 'The build stops before there is any summary.'] }],
snippets: [
{ compiles: true, test: true, code: String.raw`#[test]
fn plans_one_route() {}

#[test]
#[ignore = "plans every route, takes minutes"]
fn plans_all_routes() {}` }] },

{ id: 'doc-comments', bin: 'ch11_20_doc_comments', title: 'Documentation that is tested', type: 'quiz', kind: 'step', difficulty: 4,
tip: "Give a function that returns a `Result` a section `# Errors`, and one that can panic a section `# Panics`. These are the headings that Rust readers look for. Source: Rust API Guidelines, C-FAILURE.",
body: String.raw`A comment that starts with ~///~ is a **doc comment**. It documents the item written after it, and it may use Markdown. A comment that starts with ~//!~ documents the item it sits inside, so at the top of ~src/lib.rs~ it describes the whole crate.

~~~rust
//! Prices for Crateline parcels.

/// Adds the fuel fee to a price in cents.
///
/// ${'`'}${'`'}${'`'}
/// assert_eq!(crateline::with_fee(100), 107);
/// ${'`'}${'`'}${'`'}
pub fn with_fee(cents: u64) -> u64 {
    cents + 7
}
~~~

~cargo doc --open~ builds web pages from these comments and opens them in your browser. The pages show the public items of your library with their signatures, so a caller does not have to read your source.

The code block inside the comment is more than decoration. For a library crate, ~cargo test~ compiles each such example and runs it. This is a **documentation test**. It passes when the code compiles and does not panic. If you change the fee to 9 cents and leave the comment alone, the test fails. An outdated example then shows up in your test run, not in a caller's bug report.

The example is compiled as code outside your crate. It names your function through the crate, here ~crateline::with_fee~, and it can reach only public items. A binary crate with no library part does not get these tests.

Write what the signature cannot say: the unit of a number, when you return ~None~, or when the function panics.

> Remember: document the public items, and let the examples be tested.`,
question: 'The crate has only `src/main.rs`. A doc comment there has an example with a wrong `assert_eq!`. What does `cargo test` do with the example?',
options: ['It fails the test run', 'It does not run it', 'It runs it and prints a warning', 'It refuses to build the program'],
answer: 1,
explain: 'Documentation tests run for library targets.',
why: ['That happens for a library crate.', null, 'A documentation test passes or fails, and this one is never started.', 'The example sits in a comment, so the program itself builds.'],
more: [
{ question: 'Which comment describes the module that contains it?',
options: ['`///`', '`//`', '`//!`', '`/*`'],
answer: 2,
explain: 'The `!` form documents the surrounding item.',
why: ['This documents the item that follows it.', 'A plain comment is left out of the documentation.', null, 'A plain block comment is left out of the documentation.'] }],
snippets: [
{ compiles: true, code: String.raw`//! Prices for Crateline parcels.

/// Adds the fuel fee to a price in cents.
///
/// ${'`'}${'`'}${'`'}
/// assert_eq!(crateline::with_fee(100), 107);
/// ${'`'}${'`'}${'`'}
pub fn with_fee(cents: u64) -> u64 {
    cents + 7
}

fn main() {}` } ] },

{ id: 'dependencies', bin: 'ch11_21_dependencies', title: 'Using other crates', type: 'quiz', kind: 'step', difficulty: 4,
body: String.raw`A **dependency** is a crate that your project uses. ~cargo add serde~ looks it up in the registry at crates.io and writes it into ~Cargo.toml~ for you, as a line like this one:

~~~toml
[dependencies]
serde = "1.4"
~~~

The text ~"1.4"~ is a requirement, not one exact version. It accepts 1.4.0 and any later version below 2.0.0. Below 1.0 the range is narrower: ~"0.3"~ stays below 0.4.0.

~Cargo.lock~ records the exact version that Cargo picked. Later builds use that one, even when a newer version appears. ~cargo update~ moves the lock to newer versions that the requirements still allow. It does not edit your requirements. Commit the lock file, so that your colleagues and your server build the same code.

Some crates put parts behind **features**, which you switch on when you need them. This keeps builds small. A dependency marked ~optional = true~ is left out until a feature asks for it.

~~~toml
[dependencies]
serde = { version = "1.4", features = ["derive"] }

[dev-dependencies]
proptest = "1"
~~~

Crates under ~[dev-dependencies]~ serve tests, examples and benchmarks only. They are not part of the program you ship. ~cargo add --dev proptest~ puts a crate there.

Each dependency is code that you now rely on. Read its documentation and check that someone maintains it before you add it.`,
question: '`Cargo.toml` asks for `"1.4"` and the lock file records 1.4.2. Version 1.6.0 comes out. Which version does `cargo build` use?',
options: ['1.6.0', '1.4.0', '1.4.2', 'It stops with an error'],
answer: 2,
explain: 'A build keeps to the lock file while it satisfies the requirement.',
why: ['A new release does not move the lock by itself.', 'The lock records the version that is used.', null, '1.4.2 satisfies the requirement, so nothing is wrong.'],
more: [
{ question: 'The newest releases are now 1.6.0 and 2.0.0. You run `cargo update`. Which one is picked?',
options: ['1.4.2', '1.6.0', '2.0.0'],
answer: 1,
explain: 'The newest version inside the requirement wins.',
why: ['An update moves to newer allowed versions.', null, '2.0.0 is outside the range of `"1.4"`.'] }] },

{ id: 'cfg-code', bin: 'ch11_23_cfg_code', title: 'Code for some builds', type: 'code', kind: 'step', difficulty: 5,
body: String.raw`Some code belongs only in certain builds: a call that one operating system has, or an extra check while you develop. You have seen ~#[cfg(test)]~. Other conditions work the same way.

| Condition | True when |
| --- | --- |
| ~debug_assertions~ | the build has them on, as unoptimised builds do by default |
| ~target_os = "linux"~ | you compile for that system |
| ~feature = "sound"~ | that crate feature is switched on |
| ~not(...)~ | the condition inside is false |

There are two ways to ask, and they differ. The attribute ~#[cfg(...)]~ removes the item when the condition is false, before types are checked. The macro ~cfg!(...)~ is only a ~true~ or ~false~ value. An ~if~ on it is an ordinary ~if~, so **both branches must compile**.

That is the usual trap. Here the feature is off:

~~~rust
#[cfg(feature = "sound")]
fn beep() {}

fn main() {
    if cfg!(feature = "sound") {
        beep();
    }
}
~~~

~~~text
error[E0425]: cannot find function ${'`'}beep${'`'} in this scope
 --> src/main.rs:6:9
  |
6 |         beep();
  |         ^^^^ not found in this scope
...
~~~

The branch would never run, yet the compiler still has to know what ~beep~ is.

Use ~cfg!~ when both branches are valid everywhere, because the compiler then keeps checking both. Use ~#[cfg]~ when some code cannot compile elsewhere. Code that is removed is not type checked, so build for every system you support.

> Remember: the attribute removes code, and the macro only answers yes or no.`,
task: ["Noor's manifest lines end in `\\r\\n` on Windows and in `\\n` elsewhere, but the code does not compile on Linux or macOS", 'Make it compile on every system with the right line ending', 'When debug assertions are on, also start the line with `DEBUG `'],
starterError: 'E0425',
starter: String.raw`#[cfg(target_os = "windows")]
fn line_end() -> &'static str {
    "\r\n"
}

fn manifest_line(code: &str) -> String {
    let end = if cfg!(target_os = "windows") {
        line_end()
    } else {
        "\n"
    };
    format!("{code}{end}")
}

fn main() {
    print!("{}", manifest_line("CL-4821"));
}
`,
tests: String.raw`fn want(code: &str) -> String {
    let start = if cfg!(debug_assertions) { "DEBUG " } else { "" };
    let end = if cfg!(target_os = "windows") { "\r\n" } else { "\n" };
    format!("{start}{code}{end}")
}

#[test]
fn builds_the_line() {
    assert_eq!(manifest_line("CL-4821"), want("CL-4821"));
    assert_eq!(manifest_line("LOC-17"), want("LOC-17"));
}`,
solution: String.raw`#[cfg(target_os = "windows")]
fn line_end() -> &'static str {
    "\r\n"
}

#[cfg(not(target_os = "windows"))]
fn line_end() -> &'static str {
    "\n"
}

fn manifest_line(code: &str) -> String {
    let start = if cfg!(debug_assertions) { "DEBUG " } else { "" };
    format!("{start}{code}{}", line_end())
}

fn main() {
    print!("{}", manifest_line("CL-4821"));
}
`,
hint: 'Every system needs some `line_end` to call. The prefix is valid everywhere, so a yes or no value is enough for it.',
wrong: [['"\\n"', '"\\r\\n"'], ['cfg!(debug_assertions)', '!cfg!(debug_assertions)'], ['"DEBUG "', '"DEBUG"']],
snippets: [
{ compiles: false, errorCode: 'E0425', code: String.raw`#[cfg(feature = "sound")]
fn beep() {}

fn main() {
    if cfg!(feature = "sound") {
        beep();
    }
}` }] },

{ id: 'editions', bin: 'ch11_24_editions', title: 'Moving to a new edition', type: 'quiz', kind: 'step', difficulty: 4,
body: String.raw`A language sometimes needs a change that would break old code, such as a new keyword. Rust puts such changes in an edition, and each crate opts in when its owners are ready. A crate that stays on its edition keeps compiling with newer compilers.

Crates of different editions link together. You can use a library on a newer edition from an older program, or the other way round, so nobody has to move on the same day.

To move a project, run ~cargo fix --edition~ while the manifest still names the old edition. It rewrites code so that it is valid in the next one. Then change ~edition~ in ~Cargo.toml~ and run your tests. Some cases are left for you, and the tool warns about them.

A new keyword may already be your name for something. A **raw identifier** starts with ~r#~ and lets you use a keyword as a name:

~~~rust
struct Scan {
    r#type: u32,
}

fn main() {
    let scan = Scan { r#type: 2 };
    println!("{}", scan.r#type); // 2
}
~~~

~type~ is a keyword in every edition, so this helps when an outside format calls a field ~type~. Edition 2024 also reserves ~gen~. A function named ~gen~ therefore becomes ~r#gen~ during the move. The ~r#~ is not part of the name.

The manifest can also set ~rust-version~, the oldest Rust release your package supports. Cargo then tells a user with an older one what the problem is.

> Remember: an edition is a choice for each crate, and a tool does most of the move.`,
question: 'Your program is on edition 2021. You add a library that is on edition 2024. What do you have to change?',
options: ['Move your program to 2024 first', 'Nothing about your edition', "Run `cargo fix --edition` on the library", 'Mark each call into the library with `r#`'],
answer: 1,
explain: 'Crates of different editions work together. The compiler still has to be new enough to know edition 2024.',
why: ['Each crate chooses its edition on its own.', null, "You do not rewrite a dependency to use it.", '`r#` is needed only for a name that is a keyword where you write it.'],
more: [
{ question: 'A 2021 crate has a function named `gen`, and you run `cargo fix --edition`. What happens to it?',
options: ['It gets a new name such as `gen_1`', 'It is deleted', 'It is written `r#gen`, with the same name', 'Nothing until you edit each call by hand'],
answer: 2,
explain: '`r#gen` is the name `gen`, written so that edition 2024 does not read a keyword.',
why: ['The tool does not invent names.', 'A migration keeps your code.', null, 'The tool rewrites the definition and the calls.'] }],
snippets: [
{ compiles: true, stdout: '2', code: String.raw`struct Scan {
    r#type: u32,
}

fn main() {
    let scan = Scan { r#type: 2 };
    println!("{}", scan.r#type);
}` }] },

{ id: 'threads', bin: 'ch11_07_spawn', title: 'Starting a thread', type: 'code', kind: 'step', difficulty: 5,
body: String.raw`~thread::spawn~ runs a closure on a new thread of the operating system. It returns a **handle**, and ~join~ on the handle waits for the thread and gives back the closure's result.

~~~rust
use std::thread;

fn main() {
    let data = vec![1, 2, 3];
    let handle = thread::spawn(move || data.iter().sum::<i32>());
    println!("{}", handle.join().unwrap()); // 6
}
~~~

~main~ carries on as soon as the thread has started. ~join~ returns a ~Result~, which is ~Err~ if the thread panicked. Without a ~join~, ~main~ may end first, and the other threads are then stopped wherever they are. The order in which threads run is not fixed.

A spawned thread can outlive the function that started it, so the closure has to **own** what it uses. Without ~move~, the compiler refuses:

~~~text
error[E0373]: closure may outlive the current function, but it borrows ${'`'}data${'`'}, which is owned by the current function
 --> src/main.rs:5:32
  |
5 |     let handle = thread::spawn(|| println!("{}", data.len()));
  |                                ^^                ---- ${'`'}data${'`'} is borrowed here
...
~~~

You may see the ~join~ on the next line, but ~spawn~ does not promise that there will be one. The compiler judges ~spawn~ by its signature.

Adding ~move~ hands the data to the thread, as in the Collections and iterators chapter.`,
task: ['The depot adds up sack weights on a second thread', 'Make `weigh` compile and return the total'],
starterError: 'E0373',
starter: String.raw`use std::thread;

fn weigh(sacks: Vec<u32>) -> u32 {
    let handle = thread::spawn(|| sacks.iter().sum());
    handle.join().unwrap()
}

fn main() {
    println!("{}", weigh(vec![12, 30]));
}
`,
expected: '42',
tests: String.raw`#[test]
fn adds_the_sacks() {
    assert_eq!(weigh(vec![12, 30]), 42);
    assert_eq!(weigh(vec![]), 0);
}`,
solution: String.raw`use std::thread;

fn weigh(sacks: Vec<u32>) -> u32 {
    let handle = thread::spawn(move || sacks.iter().sum());
    handle.join().unwrap()
}

fn main() {
    println!("{}", weigh(vec![12, 30]));
}
`,
hint: 'The thread has to own the list.',
wrong: [['sacks.iter().sum()', 'sacks.len() as u32']],
snippets: [
{ compiles: true, stdout: '6', code: String.raw`use std::thread;

fn main() {
    let data = vec![1, 2, 3];
    let handle = thread::spawn(move || data.iter().sum::<i32>());
    println!("{}", handle.join().unwrap());
}` },
{ compiles: false, errorCode: 'E0373', code: String.raw`use std::thread;

fn main() {
    let data = vec![1, 2, 3];
    let handle = thread::spawn(|| println!("{}", data.len()));
    handle.join().unwrap();
}` }] },

{ id: 'data-races', bin: 'ch11_08_data_races', title: 'No data races', type: 'quiz', kind: 'step', difficulty: 5,
body: String.raw`A **data race** is two threads using the same memory at once, with at least one writing and nothing to order them. It shows up once a week in production and never on your machine. Safe Rust refuses to compile it.

The rules are the ones you already know, many readers or one writer, applied across threads. After a ~move~, the old thread can no longer touch the data. Two threads cannot change the same ~Vec~ at once, because only one of them has it.

~~~rust
use std::thread;

fn main() {
    let v = vec![1];
    thread::spawn(move || drop(v));
    println!("{}", v.len());
}
~~~

This is refused with E0382, the ordinary error for using a moved value. No special rule for threads is needed.

When both threads need the data for reading, one simple answer is a clone: the thread gets its own copy, and ~main~ keeps the original.

Java and Go let you write the race. Go has a detector that finds some of them while the program runs. Python's global lock hides many races and permits others.

Rust does not promise that threaded code is correct. The order of work still varies, and threads can still wait for each other forever. It promises that memory is never read while another thread writes it.`,
question: '`main` needs `name` after starting the thread. Which change makes this compile?',
code: 'let name = String::from("job");\nlet h = std::thread::spawn(move || println!("{name}"));\nh.join().unwrap();\nprintln!("{name}");',
options: ['Remove `move`', 'Call `join` twice', 'Declare `name` with `mut`', 'Clone `name` first and move the clone'],
answer: 3,
explain: 'The thread owns the copy, and `main` keeps the original.',
why: ['The thread could then outlive the borrowed string.', 'The string stays in the closure however often you wait.', 'The problem is ownership, not mutability.', null],
more: [
{ question: 'What does this print?', code: 'let a = vec![1, 2];\nlet b = vec![3, 4];\nlet first = std::thread::spawn(move || a.iter().sum::<u8>());\nlet second = std::thread::spawn(move || b.iter().sum::<u8>());\nprintln!("{}", first.join().unwrap() + second.join().unwrap());', options: ['`3` then `7`', 'A different number each run', '`10`', 'A compile error'], answer: 2, explain: 'The threads give back 3 and 7, and `join` waits for both.', why: ['The two results are added before the single print.', 'The order of work may vary, but each sum does not.', null, 'Each thread owns its own list.'] }],
snippets: [
{ compiles: false, errorCode: 'E0382', code: String.raw`use std::thread;

fn main() {
    let v = vec![1];
    thread::spawn(move || drop(v));
    println!("{}", v.len());
}` },
{ compiles: false, errorCode: 'E0382', code: String.raw`fn main() {
    let name = String::from("job");
    let h = std::thread::spawn(move || println!("{name}"));
    h.join().unwrap();
    println!("{name}");
}` },
{ compiles: true, stdout: '10', code: String.raw`fn main() {
    let a = vec![1, 2];
    let b = vec![3, 4];
    let first = std::thread::spawn(move || a.iter().sum::<u8>());
    let second = std::thread::spawn(move || b.iter().sum::<u8>());
    println!("{}", first.join().unwrap() + second.join().unwrap());
}` }] },

{ id: 'scoped', bin: 'ch11_09_scope', title: 'Borrowing with a scope', type: 'code', kind: 'step', difficulty: 5,
body: String.raw`~thread::scope~ starts threads that are all joined before it returns. Because they cannot outlive the data, they may borrow it:

~~~rust
fn main() {
    let v = vec![1, 2, 3];
    std::thread::scope(|s| {
        s.spawn(|| print!("{} ", v.len()));
    });
    println!("{}", v.len()); // prints 3 3
}
~~~

No ~move~, no clone, and ~v~ is still usable afterwards. ~s.spawn~ returns a handle here too, and ~join~ on it gives the thread's result.

| You need | Use |
| --- | --- |
| threads that finish inside this function | ~thread::scope~ |
| a background thread with its own life | ~thread::spawn~ with ~move~ |

Each thread gets its own stack from the operating system. A handful or a few dozen is normal. Thousands of them, one for every request, is wasteful, and servers of that kind use a pool of threads or async tasks, which a later chapter takes apart.

A panic inside a thread does not stop the others. With ~spawn~ it is reported by ~join~, so check the handles you care about. A scope goes further: if a thread that you did not join panics, the scope panics as well.`,
task: ['Noor needs the longest code of a batch and its total length, and the batch is used again afterwards', '`stats` computes each on its own scoped thread and returns both'],
starter: String.raw`use std::thread;

fn stats(codes: &[String]) -> (usize, usize) {
    thread::scope(|s| {
        let longest = s.spawn(|| 0);
        let total = s.spawn(|| codes.len());
        (longest.join().unwrap(), total.join().unwrap())
    })
}

fn main() {
    let codes = vec![String::from("CL-4821"), String::from("LOC-17")];
    println!("{:?} {}", stats(&codes), codes.len());
}
`,
expected: '(7, 13) 2',
tests: String.raw`#[test]
fn measures_the_batch() {
    let codes = vec![String::from("CL-4821"), String::from("LOC-17")];
    assert_eq!(stats(&codes), (7, 13));
}

#[test]
fn an_empty_batch() {
    assert_eq!(stats(&[]), (0, 0));
}`,
solution: String.raw`use std::thread;

fn stats(codes: &[String]) -> (usize, usize) {
    thread::scope(|s| {
        let longest = s.spawn(|| codes.iter().map(|c| c.len()).max().unwrap_or(0));
        let total = s.spawn(|| codes.iter().map(|c| c.len()).sum());
        (longest.join().unwrap(), total.join().unwrap())
    })
}

fn main() {
    let codes = vec![String::from("CL-4821"), String::from("LOC-17")];
    println!("{:?} {}", stats(&codes), codes.len());
}
`,
hint: 'Both closures can borrow `codes`. One takes the largest length, the other adds the lengths.',
wrong: [['.max().unwrap_or(0)', '.min().unwrap_or(0)']],
snippets: [
{ compiles: true, stdout: '3 3', code: String.raw`fn main() {
    let v = vec![1, 2, 3];
    std::thread::scope(|s| {
        s.spawn(|| print!("{} ", v.len()));
    });
    println!("{}", v.len());
}` }] },

{ id: 'channels', bin: 'ch11_10_channels', title: 'Channels pass values', type: 'code', kind: 'step', difficulty: 5,
body: String.raw`Threads can talk while they run. A **channel** has a sending end and a receiving end. ~mpsc~ stands for many producers, single consumer.

~~~rust
use std::sync::mpsc;
use std::thread;

fn main() {
    let (tx, rx) = mpsc::channel();
    thread::spawn(move || tx.send(7).unwrap());
    let total: i32 = rx.iter().sum();
    println!("{total}"); // 7
}
~~~

~send~ moves the value into the channel, so the sender cannot touch it again. That is how two threads avoid sharing it.

~rx.recv()~ waits for one value. It returns a ~Result~, which is ~Err~ once no value can ever arrive. ~rx.iter()~ waits for each value in turn and ends only when **every** sender has been dropped. Here the one sender lives in the thread and is dropped when the thread ends.

Values from one sender arrive in the order they were sent. So one worker that sends a list item by item keeps that list in order.

Go has channels built in, and Java uses queues. In Rust the two ends are separate values with separate owners, so the type tells you which side of the conversation a function is on.

![Each worker has its own sender. All of them feed the one receiver.](fig:channel)

> Remember: send values with channels, and they change owner on the way.`,
task: ['A scanner thread reports each code to the screen thread', '`relay` sends every code, stamped as `<code>@NORTH`, from a spawned thread and collects what arrives'],
starter: String.raw`use std::sync::mpsc;
use std::thread;

fn relay(codes: Vec<String>) -> Vec<String> {
    let (tx, rx) = mpsc::channel::<String>();
    thread::spawn(move || {
        // stamp and send each code
        drop(tx);
    });
    rx.iter().collect()
}

fn main() {
    println!("{:?}", relay(vec![String::from("CL-1"), String::from("CL-2")]));
}
`,
expected: '["CL-1@NORTH", "CL-2@NORTH"]',
tests: String.raw`#[test]
fn sends_in_order() {
    let codes = vec![String::from("a"), String::from("b"), String::from("c")];
    assert_eq!(relay(codes), vec!["a@NORTH", "b@NORTH", "c@NORTH"]);
}

#[test]
fn nothing_to_send() {
    assert!(relay(Vec::new()).is_empty());
}`,
solution: String.raw`use std::sync::mpsc;
use std::thread;

fn relay(codes: Vec<String>) -> Vec<String> {
    let (tx, rx) = mpsc::channel::<String>();
    thread::spawn(move || {
        for code in codes {
            tx.send(format!("{code}@NORTH")).unwrap();
        }
    });
    rx.iter().collect()
}

fn main() {
    println!("{:?}", relay(vec![String::from("CL-1"), String::from("CL-2")]));
}
`,
hint: 'Loop over the codes inside the thread. The sender is dropped by itself when the closure ends.',
wrong: [['{code}@NORTH', '{code}']],
snippets: [
{ compiles: true, stdout: '7', code: String.raw`use std::sync::mpsc;
use std::thread;

fn main() {
    let (tx, rx) = mpsc::channel();
    thread::spawn(move || tx.send(7).unwrap());
    let total: i32 = rx.iter().sum();
    println!("{total}");
}` }] },

{ id: 'many-senders', bin: 'ch11_11_many_senders', title: 'Many senders', type: 'code', kind: 'step', difficulty: 6,
body: String.raw`For several workers, call ~tx.clone()~ once for each. Every clone is another sender into the same channel.

The most common channel bug is a receiver that waits forever. ~rx.iter()~ stops only when no sender is left, and the original ~tx~ counts too, even if it never sends. After giving each worker a clone, drop the original:

~~~rust
use std::sync::mpsc;
use std::thread;

fn main() {
    let (tx, rx) = mpsc::channel();
    for n in [1, 2, 3] {
        let tx = tx.clone();
        thread::spawn(move || tx.send(n).unwrap());
    }
    drop(tx);
    println!("{}", rx.iter().sum::<i32>()); // 6
}
~~~

No ~join~ is needed here, because the loop over the receiver ends exactly when the last worker has finished and dropped its sender.

The results may arrive in any order. A sum does not care, but a list would differ from run to run. Sort it, or send each result together with its position, so that the output of your function is the same every time. A test can then check it reliably.

~~~predict
You remove ~drop(tx);~ from the program above. What does the program do now?
---
The program never ends. All three values arrive, and then the receiver waits for the sender that ~main~ still holds.
~~~`,
task: ['Each van reports its parcel count from its own thread', '`reports(counts)` returns lines `van <i>: <n>` in van order, where `i` counts from 1'],
extra: ['Run your program without the `drop` and see it hang, then stop it'],
starter: String.raw`use std::sync::mpsc;
use std::thread;

fn reports(counts: Vec<u32>) -> Vec<String> {
    let (tx, rx) = mpsc::channel::<(usize, u32)>();
    // one thread per van
    drop(tx);
    rx.iter().map(|(i, n)| format!("van {i}: {n}")).collect()
}

fn main() {
    println!("{:?}", reports(vec![5, 9]));
}
`,
expected: '["van 1: 5", "van 2: 9"]',
tests: String.raw`#[test]
fn keeps_van_order() {
    let lines = reports((1..=60).collect());
    let expected: Vec<String> = (1..=60).map(|n| format!("van {n}: {n}")).collect();
    assert_eq!(lines, expected);
}

#[test]
fn no_vans() {
    assert!(reports(Vec::new()).is_empty());
}`,
solution: String.raw`use std::sync::mpsc;
use std::thread;

fn reports(counts: Vec<u32>) -> Vec<String> {
    let (tx, rx) = mpsc::channel::<(usize, u32)>();
    for (i, n) in counts.into_iter().enumerate() {
        let tx = tx.clone();
        thread::spawn(move || tx.send((i + 1, n)).unwrap());
    }
    drop(tx);
    let mut got: Vec<(usize, u32)> = rx.iter().collect();
    got.sort();
    got.into_iter().map(|(i, n)| format!("van {i}: {n}")).collect()
}

fn main() {
    println!("{:?}", reports(vec![5, 9]));
}
`,
hint: 'Send the van number along with the count, and put the pairs in order before you format them. `enumerate` gives each item its index.',
wrong: [['tx.send((i + 1, n))', 'tx.send((i, n))']],
snippets: [
{ compiles: true, stdout: '6', code: String.raw`use std::sync::mpsc;
use std::thread;

fn main() {
    let (tx, rx) = mpsc::channel();
    for n in [1, 2, 3] {
        let tx = tx.clone();
        thread::spawn(move || tx.send(n).unwrap());
    }
    drop(tx);
    println!("{}", rx.iter().sum::<i32>());
}` }] },

{ id: 'mutex', bin: 'ch11_12_arc_mutex', title: 'Arc and Mutex', type: 'code', kind: 'step', difficulty: 6,
body: String.raw`To let threads update **one** value, combine two types. ~Arc<T>~ is ~Rc<T>~ with a counter that is safe across threads. ~Mutex<T>~ lets one thread at a time reach the data.

~~~rust
use std::sync::{Arc, Mutex};
use std::thread;

fn main() {
    let count = Arc::new(Mutex::new(0));
    let mut handles = Vec::new();
    for _ in 0..3 {
        let count = Arc::clone(&count);
        handles.push(thread::spawn(move || {
            *count.lock().unwrap() += 1;
        }));
    }
    for h in handles {
        h.join().unwrap();
    }
    println!("{}", *count.lock().unwrap()); // 3
}
~~~

Each thread gets its own ~Arc~ to the same mutex. ~lock()~ waits for its turn and returns a guard. You reach the number through the guard, and the lock is released when the guard is dropped.

![Three owners of one Arc. Only the thread that holds the lock can reach the value.](fig:arc-mutex)

In most languages the lock and the data are separate things, and you can forget to lock. Here the data is inside the lock.

~lock~ returns a ~Result~ because a thread that panicked while holding it leaves the mutex **poisoned**.

Join the threads before you read the total, or some additions may not have happened yet.`,
task: ['Every scanner thread adds its batch to one shared count', '`scan_all` starts a thread per batch and returns the total number of parcels'],
starter: String.raw`use std::sync::{Arc, Mutex};
use std::thread;

fn scan_all(batches: Vec<u32>) -> u32 {
    let total = Arc::new(Mutex::new(0));
    let mut handles = Vec::new();
    for batch in batches {
        handles.push(thread::spawn(move || batch));
    }
    for h in handles {
        h.join().unwrap();
    }
    let result = *total.lock().unwrap();
    result
}

fn main() {
    println!("{}", scan_all(vec![3, 4, 5]));
}
`,
expected: '12',
tests: String.raw`#[test]
fn adds_every_batch() {
    assert_eq!(scan_all(vec![3, 4, 5]), 12);
    assert_eq!(scan_all(vec![1; 100]), 100);
}

#[test]
fn no_batches() {
    assert_eq!(scan_all(Vec::new()), 0);
}`,
solution: String.raw`use std::sync::{Arc, Mutex};
use std::thread;

fn scan_all(batches: Vec<u32>) -> u32 {
    let total = Arc::new(Mutex::new(0));
    let mut handles = Vec::new();
    for batch in batches {
        let total = Arc::clone(&total);
        handles.push(thread::spawn(move || *total.lock().unwrap() += batch));
    }
    for h in handles {
        h.join().unwrap();
    }
    let result = *total.lock().unwrap();
    result
}

fn main() {
    println!("{}", scan_all(vec![3, 4, 5]));
}
`,
hint: 'Each thread needs its own `Arc` before the `move`, and then adds through the lock.',
wrong: [['+= batch', '= batch']],
snippets: [
{ compiles: true, stdout: '3', code: String.raw`use std::sync::{Arc, Mutex};
use std::thread;

fn main() {
    let count = Arc::new(Mutex::new(0));
    let mut handles = Vec::new();
    for _ in 0..3 {
        let count = Arc::clone(&count);
        handles.push(thread::spawn(move || {
            *count.lock().unwrap() += 1;
        }));
    }
    for h in handles {
        h.join().unwrap();
    }
    println!("{}", *count.lock().unwrap());
}` }] },

{ id: 'send-trait', bin: 'ch11_13_send', title: 'Rc stays home', type: 'code', kind: 'step', difficulty: 5,
body: String.raw`~Rc~ and ~Arc~ offer the same methods, so why are there two? Try to move an ~Rc~ into a thread:

~~~rust
use std::rc::Rc;
use std::thread;

fn main() {
    let count = Rc::new(0);
    let other = Rc::clone(&count);
    thread::spawn(move || println!("{other}")).join().unwrap();
}
~~~

~~~text
error[E0277]: ${'`'}Rc<i32>${'`'} cannot be sent between threads safely
 --> src/main.rs:7:19
  |
7 |     thread::spawn(move || println!("{other}")).join().unwrap();
  |     ------------- -------^^^^^^^^^^^^^^^^^^^^
  |     |             |
  |     |             ${'`'}Rc<i32>${'`'} cannot be sent between threads safely
...
~~~

~Rc~ updates its count without any protection, so two threads could corrupt it. The compiler knows this from a marker trait called ~Send~, which ~Rc~ does not have. A **marker trait** has no methods and only states a property of a type.

Replace ~Rc~ with ~Arc~. Its count uses operations that the processor keeps whole across threads. They cost a little more, which is why ~Rc~ exists at all.

Most types are ~Send~ on their own: numbers, strings, lists and your structs made of them. You meet the trait only when something is not, and then the compiler names it for you.

The fix is a change of type in two places, and nothing else in the program has to know.`,
task: ['The courier app reads one route list on a second thread', 'Make `first_stop` compile. The route stays usable for the caller'],
starterError: 'E0277',
starter: String.raw`use std::rc::Rc;
use std::thread;

fn first_stop() -> (String, usize) {
    let route = Rc::new(vec![String::from("Elm St"), String::from("Pier 4")]);
    let shared = Rc::clone(&route);
    let first = thread::spawn(move || shared[0].clone()).join().unwrap();
    (first, route.len())
}

fn main() {
    println!("{:?}", first_stop());
}
`,
expected: '("Elm St", 2)',
tests: String.raw`#[test]
fn reads_the_stop_and_keeps_the_route() {
    assert_eq!(first_stop(), (String::from("Elm St"), 2));
}`,
solution: String.raw`use std::sync::Arc;
use std::thread;

fn first_stop() -> (String, usize) {
    let route = Arc::new(vec![String::from("Elm St"), String::from("Pier 4")]);
    let shared = Arc::clone(&route);
    let first = thread::spawn(move || shared[0].clone()).join().unwrap();
    (first, route.len())
}

fn main() {
    println!("{:?}", first_stop());
}
`,
hint: 'One type does the same counting in a way that is safe across threads.',
wrong: [['shared[0].clone()', 'shared[1].clone()']],
snippets: [
{ compiles: false, errorCode: 'E0277', code: String.raw`use std::rc::Rc;
use std::thread;

fn main() {
    let count = Rc::new(0);
    let other = Rc::clone(&count);
    thread::spawn(move || println!("{other}")).join().unwrap();
}` }] },

{ id: 'lock-care', bin: 'ch11_14_choosing', title: 'Locks with care', type: 'quiz', kind: 'step', difficulty: 6,
body: String.raw`The compiler stops data races, but not every mistake with locks. A guard holds the lock until it is dropped. A guard stored in a variable lasts to the end of its block:

~~~rust
use std::sync::Mutex;

fn main() {
    let count = Mutex::new(1);
    {
        let guard = count.lock().unwrap();
        println!("{guard}");
    }
    println!("{}", count.lock().unwrap());
}
~~~

Without the inner block, the second ~lock~ would wait for a guard that this same thread holds. That wait never ends, and it is called a **deadlock**. Two threads that each hold one lock and want the other one deadlock too.

Keep a lock for as short a time as you can, and never wait for slow work while holding it.

| The data | Use |
| --- | --- |
| flows one way, from workers to a collector | channel |
| is one thing that many threads update | ~Arc<Mutex<T>>~ |
| is only read by scoped threads | plain ~&T~ |

Go has channels built in and also offers mutexes. Java uses ~synchronized~ and queues. All three leave the choice to you, and the question is the same: does the value move, or does it stay in one place?`,
question: '`let g = count.lock().unwrap();` is followed by a second `count.lock()` in the same thread, while `g` is alive. What happens?',
options: ['A compile error', 'The second call returns a copy', 'The program cannot go on', 'The first guard is dropped early'],
answer: 2,
explain: 'The second call waits for a guard that this same thread holds, so it usually hangs.',
why: ['The compiler does not track locks.', 'A lock never hands out copies.', null, 'A guard lives until it goes out of scope or you drop it.'],
more: [
{ question: 'Four workers each produce one report, and one thread writes them to a file. What fits best?', options: ['A channel', '`Rc<RefCell<Vec<String>>>`', 'A plain `&mut Vec<String>` in each worker', 'One global variable'], answer: 0, explain: 'The reports flow one way, from workers to a collector.', why: [null, '`Rc` cannot cross threads.', 'Only one mutable borrow can exist at a time.', 'Unprotected shared data is what Rust refuses.'] }],
snippets: [
{ compiles: true, stdout: '1\n1', code: String.raw`use std::sync::Mutex;

fn main() {
    let count = Mutex::new(1);
    {
        let guard = count.lock().unwrap();
        println!("{guard}");
    }
    println!("{}", count.lock().unwrap());
}` }] },

{ id: 'task-parallel', bin: 'ch11_15_parallel_sum', title: 'A parallel sum', type: 'code', kind: 'step', difficulty: 6,
body: String.raw`Idris sums millions of invoice amounts on one core while the others sit idle. Cut the slice into parts, give each part to a scoped thread and add the partial sums.

~chunks(n)~ yields pieces of at most ~n~ items, and the last one may be shorter. ~div_ceil~ divides and rounds up:

~~~rust
fn main() {
    let v = [1, 2, 3, 4, 5];
    let parts: Vec<&[i32]> = v.chunks(2).collect();
    println!("{parts:?} {}", 5_usize.div_ceil(2)); // [[1, 2], [3, 4], [5]] 3
}
~~~

Adapters are lazy. If one chain spawns a thread and joins it at once, each thread has to finish before the next one starts, and the work is not parallel. Collect the handles into a ~Vec~ first, then join them.

An empty slice gives a chunk size of 0, and ~chunks~ refuses it:

~~~text
thread 'main' panicked at src/main.rs:4:23:
chunk size must be non-zero
~~~

~.max(1)~ on the size covers this case, and an empty slice then yields no chunks at all.

Handles joined in the order they were created return results in the order of the parts, whichever thread finished first.

Starting a thread has a cost. For a few thousand small numbers, one loop wins, so measure with a release build before you keep it.

> Remember: spawn all, then join all.`,
task: ['`parallel_sum(cents, parts)` uses at most `parts` threads', '`parts` is at least 1, and the slice may be empty or shorter than `parts`', 'Every amount is counted once'],
starter: String.raw`use std::thread;

fn parallel_sum(cents: &[u64], parts: usize) -> u64 {
    0
}

fn main() {
    let cents: Vec<u64> = (1..=10).collect();
    println!("{}", parallel_sum(&cents, 3));
}
`,
expected: '55',
tests: String.raw`#[test]
fn uneven_split() {
    let v: Vec<u64> = (1..=10).collect();
    assert_eq!(parallel_sum(&v, 3), 55);
}

#[test]
fn more_parts_than_items() {
    assert_eq!(parallel_sum(&[4, 5], 8), 9);
}

#[test]
fn empty_input() {
    assert_eq!(parallel_sum(&[], 4), 0);
}

#[test]
fn one_part() {
    assert_eq!(parallel_sum(&[1, 1, 1], 1), 3);
}`,
solution: String.raw`use std::thread;

fn parallel_sum(cents: &[u64], parts: usize) -> u64 {
    let size = cents.len().div_ceil(parts).max(1);
    thread::scope(|s| {
        let handles: Vec<_> = cents
            .chunks(size)
            .map(|chunk| s.spawn(move || chunk.iter().sum::<u64>()))
            .collect();
        handles.into_iter().map(|h| h.join().unwrap()).sum()
    })
}

fn main() {
    let cents: Vec<u64> = (1..=10).collect();
    println!("{}", parallel_sum(&cents, 3));
}
`,
hint: 'Work out the chunk size first and guard it against zero. Collect the handles, then join them.',
wrong: [['.max(1)', ''], ['.chunks(size)', '.chunks_exact(size)']],
snippets: [
{ compiles: true, stdout: '[[1, 2], [3, 4], [5]] 3', code: String.raw`fn main() {
    let v = [1, 2, 3, 4, 5];
    let parts: Vec<&[i32]> = v.chunks(2).collect();
    println!("{parts:?} {}", 5_usize.div_ceil(2));
}` },
{ compiles: true, panics: 'non-zero', code: String.raw`fn main() {
    let empty: [u64; 0] = [];
    let size = empty.len().div_ceil(4);
    let count = empty.chunks(size).count();
    println!("{count}");
}` }] }
],

challenges: [
{ id: 'parallel-map', bin: 'ch11_16_parallel_map', title: 'A parallel map', type: 'code', kind: 'challenge', difficulty: 8,
body: String.raw`Label printing, route scoring and price checks all do the same thing: apply a function to every item. Write that once, in parallel.

Your job is to write ~parallel_map~. It cuts ~items~ into at most ~workers~ chunks of equal size, the last one possibly shorter, and handles each chunk on its own new thread. The results come back in the order of the items. ~workers~ is at least 1. The bounds say that items and the function may be shared between threads, and that results may be sent back.

~~~rust
fn parallel_map<T: Sync, R: Send>(items: &[T], workers: usize, f: impl Fn(&T) -> R + Sync) -> Vec<R>
~~~

~~~text
[1, 2, 3, 4, 5], 2 workers, n * 10
  chunks:  [1, 2, 3] [4, 5]
  result:  [10, 20, 30, 40, 50]
~~~`,
starter: String.raw`use std::thread;

fn parallel_map<T: Sync, R: Send>(items: &[T], workers: usize, f: impl Fn(&T) -> R + Sync) -> Vec<R> {
    todo!()
}

fn main() {
    println!("{:?}", parallel_map(&[1, 2, 3], 2, |n| n * 10));
}
`,
tests: String.raw`use std::collections::HashSet;
use std::sync::Mutex;

fn threads_used(len: usize, workers: usize) -> usize {
    let seen = Mutex::new(HashSet::new());
    let items = vec![0u8; len];
    let caller = thread::current().id();
    parallel_map(&items, workers, |_| {
        let id = thread::current().id();
        assert_ne!(id, caller);
        seen.lock().unwrap().insert(id);
    });
    let count = seen.lock().unwrap().len();
    count
}

#[test]
fn keeps_the_order() {
    assert_eq!(parallel_map(&[1, 2, 3, 4, 5], 2, |n| n * 10), vec![10, 20, 30, 40, 50]);
}

#[test]
fn may_change_the_type() {
    let got = parallel_map(&["a", "bb"], 2, |s| s.len());
    assert_eq!(got, vec![1, 2]);
}

#[test]
fn may_use_outside_values() {
    let hub = String::from("N");
    assert_eq!(parallel_map(&[1], 3, |n| format!("{hub}{n}")), vec!["N1"]);
}

#[test]
fn one_thread_per_chunk() {
    assert_eq!(threads_used(8, 4), 4);
    assert_eq!(threads_used(9, 2), 2);
}

#[test]
fn never_more_threads_than_items() {
    assert_eq!(threads_used(2, 8), 2);
}

#[test]
fn no_items() {
    assert!(parallel_map(&[] as &[u8], 4, |&n| n).is_empty());
}`,
solution: String.raw`use std::thread;

fn parallel_map<T: Sync, R: Send>(items: &[T], workers: usize, f: impl Fn(&T) -> R + Sync) -> Vec<R> {
    let size = items.len().div_ceil(workers).max(1);
    let f = &f;
    thread::scope(|s| {
        let handles: Vec<_> = items
            .chunks(size)
            .map(|chunk| s.spawn(move || chunk.iter().map(f).collect::<Vec<R>>()))
            .collect();
        handles.into_iter().flat_map(|h| h.join().unwrap()).collect()
    })
}

fn main() {
    println!("{:?}", parallel_map(&[1, 2, 3], 2, |n| n * 10));
}
`,
hint: 'Each thread returns a list for its chunk. Join in order and chain the lists, for example with `flat_map`. Pass a reference to `f` into the threads.',
wrong: [['items.len().div_ceil(workers).max(1)', '1'], ['.max(1)', '']] },

{ id: 'tally-board', bin: 'ch11_17_tally_board', title: 'A shared tally board', type: 'code', kind: 'challenge', difficulty: 8,
body: String.raw`Scanners at every hub report to one board, from many threads at once.

Write the module ~board~ with the type ~Board~. A clone of a board is another handle to the **same** counts. The counts stay private.

| Method | Does |
| --- | --- |
| ~new()~ | an empty board |
| ~add(&self, hub: &str)~ | counts one scan for the hub |
| ~count(&self, hub: &str) -> u32~ | 0 for an unknown hub |
| ~ranking(&self) -> Vec<(String, u32)>~ | most scans first, ties from A to Z |

~~~text
add EAST, add NORTH, add NORTH
  ranking: [("NORTH", 2), ("EAST", 1)]
~~~

The board must be safe to move into a thread.`,
starter: String.raw`mod board {
    #[derive(Clone)]
    pub struct Board {}

    impl Board {
        pub fn new() -> Self {
            todo!()
        }

        pub fn add(&self, hub: &str) {
            todo!()
        }

        pub fn count(&self, hub: &str) -> u32 {
            todo!()
        }

        pub fn ranking(&self) -> Vec<(String, u32)> {
            todo!()
        }
    }
}

use board::Board;

fn main() {
    let b = Board::new();
    b.add("NORTH");
    println!("{} {:?}", b.count("NORTH"), b.ranking());
}
`,
tests: String.raw`use std::thread;

#[test]
fn starts_empty() {
    let b = Board::new();
    assert_eq!(b.count("NORTH"), 0);
    assert!(b.ranking().is_empty());
}

#[test]
fn counts_per_hub() {
    let b = Board::new();
    b.add("N");
    b.add("E");
    b.add("N");
    assert_eq!((b.count("N"), b.count("E")), (2, 1));
}

#[test]
fn clones_share_the_counts() {
    let a = Board::new();
    let b = a.clone();
    b.add("N");
    assert_eq!(a.count("N"), 1);
}

#[test]
fn separate_boards_stay_separate() {
    let a = Board::new();
    Board::new().add("N");
    assert_eq!(a.count("N"), 0);
}

#[test]
fn loses_no_scan_across_threads() {
    let board = Board::new();
    let handles: Vec<_> = (0..8)
        .map(|_| {
            let b = board.clone();
            thread::spawn(move || {
                for _ in 0..500 {
                    b.add("N");
                }
            })
        })
        .collect();
    for h in handles {
        h.join().unwrap();
    }
    assert_eq!(board.count("N"), 4000);
}

#[test]
fn ranks_by_count_then_name() {
    let b = Board::new();
    for hub in ["f", "e", "d", "c", "b", "a", "z", "z"] {
        b.add(hub);
    }
    let names: Vec<String> = b.ranking().into_iter().map(|(n, _)| n).collect();
    assert_eq!(names, vec!["z", "a", "b", "c", "d", "e", "f"]);
}`,
solution: String.raw`mod board {
    use std::collections::HashMap;
    use std::sync::{Arc, Mutex};

    #[derive(Clone)]
    pub struct Board {
        counts: Arc<Mutex<HashMap<String, u32>>>,
    }

    impl Board {
        pub fn new() -> Self {
            Self { counts: Arc::default() }
        }

        pub fn add(&self, hub: &str) {
            *self.counts.lock().unwrap().entry(hub.to_string()).or_insert(0) += 1;
        }

        pub fn count(&self, hub: &str) -> u32 {
            self.counts.lock().unwrap().get(hub).copied().unwrap_or(0)
        }

        pub fn ranking(&self) -> Vec<(String, u32)> {
            let counts = self.counts.lock().unwrap();
            let mut list: Vec<(String, u32)> = counts.iter().map(|(n, &c)| (n.clone(), c)).collect();
            list.sort_by(|a, b| b.1.cmp(&a.1).then_with(|| a.0.cmp(&b.0)));
            list
        }
    }
}

use board::Board;

fn main() {
    let b = Board::new();
    b.add("NORTH");
    println!("{} {:?}", b.count("NORTH"), b.ranking());
}
`,
hint: 'The one field is a map behind a lock, behind a shared pointer. Every method locks for as long as it needs and no longer.',
wrong: [['.then_with(|| a.0.cmp(&b.0))', ''], ['b.1.cmp(&a.1)', 'a.1.cmp(&b.1)']] }
]
} satisfies Chapter;
