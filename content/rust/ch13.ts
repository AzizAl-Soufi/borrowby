import type { Chapter } from '../../src/lib/course/types.ts';

export default {
id: 'ch13', title: 'Advanced traits', summary: 'Associated types, operators, closure traits and types that enforce rules.',
lessons: [

{ id: 'trait-param', bin: 'ch13_01_trait_parameter', title: 'One trait, many impls', type: 'code', kind: 'step', difficulty: 6,
body: String.raw`A sensor can report a number or a label, so you implement one generic trait twice. Each block is fine, and then the call fails:

~~~rust
trait Reading<T> {
    fn read(&self) -> T;
}

struct Sensor;

impl Reading<u32> for Sensor {
    fn read(&self) -> u32 { 21 }
}

impl Reading<String> for Sensor {
    fn read(&self) -> String { String::from("warm") }
}

fn main() {
    let value = Sensor.read(); // error[E0283]
    println!("{value}");
}
~~~

The compiler has two candidates and no reason to prefer one. The ~T~ in ~Reading<T>~ is a **type parameter**. It is an input: the caller, or the code around the call, chooses it. That makes ~Reading<u32>~ and ~Reading<String>~ two different traits, so one type may implement both.

Writing ~let value: u32 = Sensor.read();~ settles the question. You can also name the impl itself, as in ~<Sensor as Reading<u32>>::read(&Sensor)~.

This freedom is what you want when several choices make sense. You saw it with ~From<T>~ in the Errors chapter, where one error type converts from many others.

The price is paid at the call. Whenever nothing around the expression says which impl you mean, the compiler stops and asks, and you add an annotation.`,
task: ['The depot scale reports grams as a number and also a printed label', 'Make `heavier_than` compile: it needs the number'],
starterError: 'E0283',
starter: String.raw`trait Reading<T> {
    fn read(&self) -> T;
}

struct Scale(u32);

impl Reading<u32> for Scale {
    fn read(&self) -> u32 {
        self.0
    }
}

impl Reading<String> for Scale {
    fn read(&self) -> String {
        format!("{} g", self.0)
    }
}

fn heavier_than(scale: &Scale, limit: u32) -> bool {
    let grams = scale.read();
    grams > limit.into()
}

fn main() {
    let label: String = Scale(900).read();
    println!("{label} {}", heavier_than(&Scale(900), 500));
}
`,
tests: String.raw`#[test]
fn compares_the_weight() {
    assert!(heavier_than(&Scale(900), 500));
    assert!(!heavier_than(&Scale(500), 500));
}`,
solution: String.raw`trait Reading<T> {
    fn read(&self) -> T;
}

struct Scale(u32);

impl Reading<u32> for Scale {
    fn read(&self) -> u32 {
        self.0
    }
}

impl Reading<String> for Scale {
    fn read(&self) -> String {
        format!("{} g", self.0)
    }
}

fn heavier_than(scale: &Scale, limit: u32) -> bool {
    let grams: u32 = scale.read();
    grams > limit
}

fn main() {
    let label: String = Scale(900).read();
    println!("{label} {}", heavier_than(&Scale(900), 500));
}
`,
hint: 'Say which of the two readings you want when you declare the variable.',
wrong: [['grams > limit', 'grams >= limit']],
snippets: [
{ compiles: false, errorCode: 'E0283', code: String.raw`trait Reading<T> {
    fn read(&self) -> T;
}

struct Sensor;

impl Reading<u32> for Sensor {
    fn read(&self) -> u32 { 21 }
}

impl Reading<String> for Sensor {
    fn read(&self) -> String { String::from("warm") }
}

fn main() {
    let value = Sensor.read();
    println!("{value}");
}` }] },

{ id: 'associated-types', bin: 'ch13_02_associated_types', title: 'Associated types', type: 'code', kind: 'step', difficulty: 6,
body: String.raw`Often there is only one sensible answer for each type. An **associated type** is a slot inside the trait that each implementation fills once:

~~~rust
trait Reading {
    type Value;
    fn read(&self) -> Self::Value;
}

struct Thermometer;

impl Reading for Thermometer {
    type Value = u32;
    fn read(&self) -> u32 { 21 }
}

fn main() {
    let value = Thermometer.read();
    println!("{value}");
}
~~~

~type Value;~ declares the slot. ~Self::Value~ means "whatever this implementation put there". The impl writes ~type Value = u32;~, so the call in ~main~ needs no annotation.

![With a type parameter, one type can have many impls. With an associated type, it has one impl and the slot is fixed by that impl.](fig:assoc-types)

The difference is who decides. A parameter is chosen from outside, by the code that uses the trait. An associated type is chosen by the implementation, once, and every caller gets that choice.

That also shortens signatures. Code that uses a ~Reading~ value names one trait, with no extra type between angle brackets.

> Remember: a type parameter allows many impls, and an associated type is fixed by one.`,
task: ['The depot has a scale that reads grams and a scanner that reads a tracking code', 'Fill the slot for `Scale`, then implement `Reading` for `Scanner`'],
starterError: 'E0046',
starter: String.raw`trait Reading {
    type Value;
    fn read(&self) -> Self::Value;
}

struct Scale(u32);
struct Scanner(String);

impl Reading for Scale {
    fn read(&self) -> u32 {
        self.0
    }
}

fn main() {
    println!("{}", Scale(900).read());
}
`,
tests: String.raw`#[test]
fn each_device_has_its_own_value() {
    let grams = Scale(900).read();
    assert_eq!(grams, 900u32);
    let code = Scanner("CL-4821".to_string()).read();
    assert_eq!(code, String::from("CL-4821"));
}`,
solution: String.raw`trait Reading {
    type Value;
    fn read(&self) -> Self::Value;
}

struct Scale(u32);
struct Scanner(String);

impl Reading for Scale {
    type Value = u32;
    fn read(&self) -> u32 {
        self.0
    }
}

impl Reading for Scanner {
    type Value = String;
    fn read(&self) -> String {
        self.0.clone()
    }
}

fn main() {
    println!("{}", Scale(900).read());
    println!("{}", Scanner("CL-4821".into()).read());
}
`,
hint: '`read` only borrows the scanner, so it cannot give away the string inside it.',
wrong: [['self.0.clone()', 'String::new()']],
snippets: [
{ compiles: true, stdout: '21', code: String.raw`trait Reading {
    type Value;
    fn read(&self) -> Self::Value;
}

struct Thermometer;

impl Reading for Thermometer {
    type Value = u32;
    fn read(&self) -> u32 { 21 }
}

fn main() {
    let value = Thermometer.read();
    println!("{value}");
}` }] },

{ id: 'item-bounds', bin: 'ch13_03_slot_in_bounds', title: 'The slot in a bound', type: 'code', kind: 'step', difficulty: 6,
body: String.raw`You have used an associated type since the Collections and iterators chapter. ~Iterator~ has ~type Item~, and ~next~ returns ~Option<Self::Item>~. A function can demand a particular item type:

~~~rust
fn total(items: impl Iterator<Item = u32>) -> u32 {
    items.sum()
}

fn main() {
    println!("{}", total([1, 2, 3].into_iter())); // 6
    println!("{}", total((1..=4).filter(|n| n % 2 == 0))); // 6
}
~~~

~Item = u32~ accepts an array iterator and a filtered range alike, because both fill the slot with ~u32~. Java and Go have only the parameter form, so the item type must be repeated at every use.

The same idea works in your own code. A trait for data sources, such as a file, a queue or a test double, can declare ~type Error;~. Each source then reports failures with its own error type, and a generic function passes that type on in its ~Result~. If ~Error~ were a type parameter, every function that accepts a source would need one more name between its angle brackets.

~~~predict
~Vec<u8>~ and ~String~ both implement ~FromIterator~. Is the target of ~collect~ chosen like a type parameter or like an associated type?
---
It is chosen like a parameter. Many targets are possible, so you name one, as in ~let v: Vec<u8> = ...;~.
~~~`,
task: ['Couriers pair each parcel by reading two scans from any source', 'Finish `pair`: return both scans, or pass on the first error the source gives'],
starter: String.raw`trait Source {
    type Error;
    fn scan(&mut self) -> Result<String, Self::Error>;
}

struct Queue(Vec<String>);

impl Source for Queue {
    type Error = &'static str;
    fn scan(&mut self) -> Result<String, &'static str> {
        self.0.pop().ok_or("queue is empty")
    }
}

fn pair<S: Source>(source: &mut S) -> Result<(String, String), S::Error> {
    Ok((String::new(), String::new()))
}

fn main() {
    let mut queue = Queue(vec!["CL-2".into(), "CL-1".into()]);
    println!("{:?}", pair(&mut queue));
}
`,
tests: String.raw`#[test]
fn returns_the_scans_in_order() {
    let mut q = Queue(vec!["b".into(), "a".into()]);
    assert_eq!(pair(&mut q), Ok(("a".to_string(), "b".to_string())));
}

#[test]
fn passes_the_error_on() {
    assert_eq!(pair(&mut Queue(vec!["a".into()])), Err("queue is empty"));
}`,
solution: String.raw`trait Source {
    type Error;
    fn scan(&mut self) -> Result<String, Self::Error>;
}

struct Queue(Vec<String>);

impl Source for Queue {
    type Error = &'static str;
    fn scan(&mut self) -> Result<String, &'static str> {
        self.0.pop().ok_or("queue is empty")
    }
}

fn pair<S: Source>(source: &mut S) -> Result<(String, String), S::Error> {
    let first = source.scan()?;
    let second = source.scan()?;
    Ok((first, second))
}

fn main() {
    let mut queue = Queue(vec!["CL-2".into(), "CL-1".into()]);
    println!("{:?}", pair(&mut queue));
}
`,
hint: 'The `?` operator works, because the error type of `pair` is the one the source declares.',
wrong: [['Ok((first, second))', 'Ok((second, first))']],
snippets: [
{ compiles: true, stdout: '6\n6', code: String.raw`fn total(items: impl Iterator<Item = u32>) -> u32 {
    items.sum()
}

fn main() {
    println!("{}", total([1, 2, 3].into_iter()));
    println!("{}", total((1..=4).filter(|n| n % 2 == 0)));
}` }] },

{ id: 'one-impl', bin: 'ch13_04_one_impl', title: 'Only one impl', type: 'quiz', kind: 'step', difficulty: 6,
body: String.raw`With an associated type, a second implementation for the same type is refused:

~~~rust
trait Reading {
    type Value;
}

struct Sensor;

impl Reading for Sensor {
    type Value = u32;
}

impl Reading for Sensor {
    type Value = String;
}

fn main() {}
~~~

~~~text
error[E0119]: conflicting implementations of trait ${'`'}Reading${'`'} for type ${'`'}Sensor${'`'}
  --> src/main.rs:11:1
   |
 7 | impl Reading for Sensor {
   | ----------------------- first implementation here
...
11 | impl Reading for Sensor {
   | ^^^^^^^^^^^^^^^^^^^^^^^ conflicting implementation for ${'`'}Sensor${'`'}
...
~~~

Both blocks are ~Reading for Sensor~. The slot is not part of the name of the trait, so the two collide.

- Make two types, such as ~Thermometer~ and ~Gauge~: choose this when they are different things.
- Go back to ~Reading<T>~: choose this when one value truly offers several readings.

Ask who should pick the type. If the implementation decides, use an associated type. If the caller decides, use a parameter. The standard library follows the same line: an iterator has one ~Item~, while one error type may have many ~From~ impls.

If you find yourself wanting two answers, that is a sign the slot should have been a parameter.

> Remember: the trait name and the type together allow one impl.`,
question: 'A trait `Parser` should have exactly one output type for each parser. How do you declare it?',
options: ['`trait Parser<Output>`', '`trait Parser: Output`', 'With `type Output;` inside the trait', 'With a field `Output` in the trait'],
answer: 2,
explain: 'An associated type gives each implementation a single slot.',
why: ['That allows one parser to have several outputs.', 'This says every parser must also implement a trait called `Output`.', null, 'Traits cannot hold fields.'],
more: [
{ question: 'What does this print?', code: 'let v: Vec<u8> = Three(0).collect();\nprintln!("{v:?}");', options: ['`[0, 1, 2]`', '`[1, 2, 3]`', '`[1, 2]`', 'A compile error'], answer: 1, why: ['`next` adds one before it returns the number.', null, 'The check happens before adding, so 3 is still produced.', 'Filling `Item` and writing `next` is all an iterator needs.'], explain: '`Three` is an iterator that fills `Item` with `u8`, adds one on each call and stops after 3.' }],
snippets: [
{ compiles: false, errorCode: 'E0119', code: String.raw`trait Reading {
    type Value;
}

struct Sensor;

impl Reading for Sensor {
    type Value = u32;
}

impl Reading for Sensor {
    type Value = String;
}

fn main() {}` },
{ compiles: true, stdout: '[1, 2, 3]', code: String.raw`struct Three(u8);

impl Iterator for Three {
    type Item = u8;
    fn next(&mut self) -> Option<u8> {
        if self.0 == 3 {
            return None;
        }
        self.0 += 1;
        Some(self.0)
    }
}

fn main() {
    let v: Vec<u8> = Three(0).collect();
    println!("{v:?}");
}` }] },

{ id: 'assoc-const', bin: 'ch13_21_assoc_const', title: 'A constant in a trait', type: 'code', kind: 'step', difficulty: 5,
body: String.raw`Each kind of shelf has its own number of slots. The number never changes while the program runs, and generic code needs to read it. A trait can ask for it as an **associated constant**:

~~~rust
trait Shelf {
    const SLOTS: usize;
    const LABEL: &'static str = "shelf";
}

struct Cold;

impl Shelf for Cold {
    const SLOTS: usize = 4;
}

struct Wall;

impl Wall {
    const DOORS: usize = 12;
}

fn describe<S: Shelf>() -> String {
    format!("{} with {} slots", S::LABEL, S::SLOTS)
}

fn main() {
    println!("{}", describe::<Cold>()); // shelf with 4 slots
    let open = [false; Wall::DOORS];
    println!("{}", open.len()); // 12
}
~~~

~SLOTS~ has no value in the trait, so every impl must give one. ~LABEL~ has a **default**, which an impl may replace. Generic code reads them as ~S::SLOTS~, with no value of the type at hand. A plain ~impl~ block can hold constants too, as ~Wall~ does.

A method such as ~fn slots(&self) -> usize~ can return a fixed number as well. A constant says more: the answer depends only on the type. You can also use it where the compiler needs the value early, such as the length of the array above, where a trait method cannot be called.

The price is that a trait with an associated constant is not **dyn compatible**:

~~~text
error[E0038]: the trait ${'`'}Shelf${'`'} is not dyn compatible
...
~~~

So ~&dyn Shelf~ is refused. Keep a method when you need trait objects.`,
task: ['Every carrier takes parcels up to 20000 grams, except a bike, which stops at 5000', 'Give `MAX_GRAMS` a default, override it for `Bike`, and finish `fits` so that a parcel at the limit is accepted'],
starterError: 'E0046',
starter: String.raw`trait Carrier {
    const MAX_GRAMS: u32;
}

struct Van;
struct Bike;

impl Carrier for Van {}
impl Carrier for Bike {}

fn fits<C: Carrier>(grams: u32) -> bool {
    false
}

fn main() {
    println!("{} {}", fits::<Van>(8000), fits::<Bike>(8000));
}
`,
expected: 'true false',
tests: String.raw`#[test]
fn a_van_takes_the_default() {
    assert!(fits::<Van>(20_000));
    assert!(!fits::<Van>(20_001));
}

#[test]
fn a_bike_takes_less() {
    assert!(fits::<Bike>(5_000));
    assert!(!fits::<Bike>(5_001));
}`,
solution: String.raw`trait Carrier {
    const MAX_GRAMS: u32 = 20_000;
}

struct Van;
struct Bike;

impl Carrier for Van {}
impl Carrier for Bike {
    const MAX_GRAMS: u32 = 5_000;
}

fn fits<C: Carrier>(grams: u32) -> bool {
    grams <= C::MAX_GRAMS
}

fn main() {
    println!("{} {}", fits::<Van>(8000), fits::<Bike>(8000));
}
`,
hint: 'A default is written in the trait after `=`. Inside `fits`, the limit is reached through the type parameter.',
wrong: [['grams <= C::MAX_GRAMS', 'grams < C::MAX_GRAMS'], ['    const MAX_GRAMS: u32 = 5_000;\n', ''], ['grams <= C::MAX_GRAMS', 'grams <= 20_000']],
snippets: [
{ compiles: true, stdout: 'shelf with 4 slots\n12', code: String.raw`trait Shelf {
    const SLOTS: usize;
    const LABEL: &'static str = "shelf";
}

struct Cold;

impl Shelf for Cold {
    const SLOTS: usize = 4;
}

struct Wall;

impl Wall {
    const DOORS: usize = 12;
}

fn describe<S: Shelf>() -> String {
    format!("{} with {} slots", S::LABEL, S::SLOTS)
}

fn main() {
    println!("{}", describe::<Cold>());
    let open = [false; Wall::DOORS];
    println!("{}", open.len());
}` },
{ compiles: false, errorCode: 'E0038', code: String.raw`trait Shelf {
    const SLOTS: usize;
}

fn count(shelf: &dyn Shelf) {}

fn main() {}` }] },

{ id: 'operators', bin: 'ch13_05_operators', title: 'Operators are trait methods', type: 'code', kind: 'step', difficulty: 5,
body: String.raw`Your program adds two prices, and the compiler says it does not know how:

~~~rust
struct Cents(u64);

fn main() {
    let total = Cents(250) + Cents(99); // error[E0369]
    println!("{}", total.0);
}
~~~

~Cents~ is a **newtype**: a struct with one field that gives a plain number its own meaning. That meaning does not include arithmetic until you say so. A function that expects ~Cents~ cannot be given a count of items by accident, which is the reason for the wrapper.

The expression ~a + b~ is shorthand for ~a.add(b)~, a method of the trait ~std::ops::Add~. Implement the trait and the operator works:

~~~rust
use std::ops::Add;

struct Grams(u32);

impl Add for Grams {
    type Output = Grams;
    fn add(self, other: Grams) -> Grams {
        Grams(self.0 + other.0)
    }
}

fn main() {
    println!("{}", (Grams(250) + Grams(99)).0); // 349
}
~~~

~Output~ is an associated type: adding two given types has one result type. ~add~ takes ~self~ and ~other~ by value, so derive ~Copy~ on a small type when the originals must stay usable.

Without ~Copy~, the line ~a + b~ moves both values, just as a function call would.`,
task: ['Idris adds up invoice lines held as `Cents`', 'Make `Cents + Cents` give the sum, and keep both originals usable'],
starterError: 'E0369',
starter: String.raw`#[derive(Debug, Clone, Copy, PartialEq)]
struct Cents(u64);

// implement Add here

fn main() {
    println!("{:?}", Cents(250) + Cents(99));
}
`,
tests: String.raw`#[test]
fn adds_two_prices() {
    assert_eq!(Cents(250) + Cents(99), Cents(349));
}

#[test]
fn originals_stay_usable() {
    let a = Cents(5);
    let b = a + a;
    assert_eq!(a + b, Cents(15));
}`,
solution: String.raw`use std::ops::Add;

#[derive(Debug, Clone, Copy, PartialEq)]
struct Cents(u64);

impl Add for Cents {
    type Output = Cents;
    fn add(self, other: Cents) -> Cents {
        Cents(self.0 + other.0)
    }
}

fn main() {
    println!("{:?}", Cents(250) + Cents(99));
}
`,
expected: 'Cents(349)',
hint: 'Bring `std::ops::Add` into scope, then fill `Output` and write `add`.',
wrong: [['self.0 + other.0', 'self.0.max(other.0)']],
snippets: [
{ compiles: false, errorCode: 'E0369', code: String.raw`struct Cents(u64);

fn main() {
    let total = Cents(250) + Cents(99);
    println!("{}", total.0);
}` },
{ compiles: true, stdout: '349', code: String.raw`use std::ops::Add;

struct Grams(u32);

impl Add for Grams {
    type Output = Grams;
    fn add(self, other: Grams) -> Grams {
        Grams(self.0 + other.0)
    }
}

fn main() {
    println!("{}", (Grams(250) + Grams(99)).0);
}` }] },

{ id: 'rhs-default', bin: 'ch13_06_right_side', title: 'A default for the right side', type: 'code', kind: 'step', difficulty: 6,
body: String.raw`The standard library declares the trait like this:

~~~rust
pub trait Add<Rhs = Self> {
    type Output;
    fn add(self, rhs: Rhs) -> Self::Output;
}
~~~

~Rhs = Self~ is a **default type parameter**. If you write ~impl Add for Cents~, the right side is also ~Cents~. Name another type and you get a second impl:

~~~rust
use std::ops::Add;

struct Seconds(u64);
struct Minutes(u64);

impl Add<Minutes> for Seconds {
    type Output = Seconds;
    fn add(self, m: Minutes) -> Seconds {
        Seconds(self.0 + m.0 * 60)
    }
}

fn main() {
    println!("{}", (Seconds(30) + Minutes(2)).0); // 150
}
~~~

The unit conversion now lives in one place. No caller has to remember the factor of 60. A change to the rule touches one impl. ~Rhs~ is a parameter because the caller picks what to add, and ~Output~ is associated because the impl decides what comes out.

~~~predict
With only ~impl Add<Minutes> for Seconds~, does ~Minutes(2) + Seconds(30)~ compile?
---
It does not. The impl covers ~Seconds~ on the left and ~Minutes~ on the right. The other order needs ~impl Add<Seconds> for Minutes~.
~~~

Other operators have their own traits, such as ~Sub~, ~Mul~, ~Neg~, ~AddAssign~ and ~Index~. They follow the same pattern.`,
task: ['Idris prices several identical items at once', 'Make `Cents * u32` give the price of that many items'],
extra: ['Implement `AddAssign` so that `total += price` works', 'Implement `std::iter::Sum` for `Cents` and add up a list with `.sum()`'],
starterError: 'E0369',
starter: String.raw`#[derive(Debug, Clone, Copy, PartialEq)]
struct Cents(u64);

// implement Mul<u32> here

fn main() {
    println!("{:?}", Cents(250) * 3);
}
`,
tests: String.raw`#[test]
fn multiplies_by_a_count() {
    assert_eq!(Cents(250) * 3, Cents(750));
    assert_eq!(Cents(250) * 0, Cents(0));
}`,
solution: String.raw`use std::ops::Mul;

#[derive(Debug, Clone, Copy, PartialEq)]
struct Cents(u64);

impl Mul<u32> for Cents {
    type Output = Cents;
    fn mul(self, count: u32) -> Cents {
        Cents(self.0 * u64::from(count))
    }
}

fn main() {
    println!("{:?}", Cents(250) * 3);
}
`,
hint: 'Name the right side type in the angle brackets of `Mul`, and turn the count into a `u64` with `u64::from`.',
wrong: [['self.0 * u64::from(count)', 'self.0 + u64::from(count)']],
snippets: [
{ compiles: true, stdout: '150', code: String.raw`use std::ops::Add;

struct Seconds(u64);
struct Minutes(u64);

impl Add<Minutes> for Seconds {
    type Output = Seconds;
    fn add(self, m: Minutes) -> Seconds {
        Seconds(self.0 + m.0 * 60)
    }
}

fn main() {
    println!("{}", (Seconds(30) + Minutes(2)).0);
}` }] },

{ id: 'operator-limits', bin: 'ch13_07_when_to_overload', title: 'When an operator helps', type: 'code', kind: 'step', difficulty: 5,
tip: "Keep the rules that people expect from a symbol. If your type has a `*`, then `(a * b) * c` and `a * (b * c)` should agree. Source: Rust API Guidelines, C-OVERLOAD.",
body: String.raw`An operator only accepts the types you gave it. Here a plain number is added to a price:

~~~rust
use std::ops::Add;

struct Cents(u64);

impl Add for Cents {
    type Output = Cents;
    fn add(self, other: Cents) -> Cents {
        Cents(self.0 + other.0)
    }
}

fn main() {
    let total = Cents(250) + 99;
    println!("{}", total.0);
}
~~~

~~~text
error[E0308]: mismatched types
  --> src/main.rs:13:30
   |
13 |     let total = Cents(250) + 99;
   |                 ----------   ^^ expected ${'`'}Cents${'`'}, found integer
...
~~~

The default made the right side ~Cents~, and ~99~ is an integer.

- Write ~Cents(250) + Cents(99)~: choose this almost always, because the wrapper is there to stop loose numbers.
- Add ~impl Add<u64> for Cents~: choose this only when a bare number has one obvious unit.

C++ and Python allow operator overloading too. Java does not, and Go has none. In Rust you cannot invent new symbols.

Overload an operator when its meaning is what a reader would guess.

Operators suit values that behave like numbers: money, durations, sizes, points and vectors. Using ~+~ to mean "add an item to a list" would compile, but the reader would have to open the impl to learn what it does. A named method is clearer there.`,
task: ['A surcharge of 99 cents is added to every remote delivery', 'Fix `with_surcharge` without adding any new impl'],
starterError: 'E0308',
starter: String.raw`use std::ops::Add;

#[derive(Debug, Clone, Copy, PartialEq)]
struct Cents(u64);

impl Add for Cents {
    type Output = Cents;
    fn add(self, other: Cents) -> Cents {
        Cents(self.0 + other.0)
    }
}

fn with_surcharge(price: Cents) -> Cents {
    price + 99
}

fn main() {
    println!("{:?}", with_surcharge(Cents(250)));
}
`,
tests: String.raw`#[test]
fn adds_the_surcharge() {
    assert_eq!(with_surcharge(Cents(250)), Cents(349));
    assert_eq!(with_surcharge(Cents(0)), Cents(99));
}`,
solution: String.raw`use std::ops::Add;

#[derive(Debug, Clone, Copy, PartialEq)]
struct Cents(u64);

impl Add for Cents {
    type Output = Cents;
    fn add(self, other: Cents) -> Cents {
        Cents(self.0 + other.0)
    }
}

fn with_surcharge(price: Cents) -> Cents {
    price + Cents(99)
}

fn main() {
    println!("{:?}", with_surcharge(Cents(250)));
}
`,
hint: 'The number needs the same wrapper as the price.',
wrong: [['Cents(99)\n}', 'Cents(9)\n}']],
snippets: [
{ compiles: false, errorCode: 'E0308', code: String.raw`use std::ops::Add;

struct Cents(u64);

impl Add for Cents {
    type Output = Cents;
    fn add(self, other: Cents) -> Cents {
        Cents(self.0 + other.0)
    }
}

fn main() {
    let total = Cents(250) + 99;
    println!("{}", total.0);
}` }] },

{ id: 'closure-traits', bin: 'ch13_08_closure_traits', title: 'Fn, FnMut and FnOnce', type: 'code', kind: 'step', difficulty: 6,
body: String.raw`Every closure implements one or more of three traits, chosen by what its body does with the captured values.

| Trait | A call may | Call it |
| --- | --- | --- |
| ~Fn~ | only read | any number of times |
| ~FnMut~ | change what it holds | any number of times, through a ~mut~ binding |
| ~FnOnce~ | give away what it holds | one time |

The three nest inside one another. Every ~Fn~ closure also works where ~FnMut~ is wanted, and every closure works where ~FnOnce~ is wanted. So a function that calls its argument once should ask for ~FnOnce~, which accepts the most. ~move~ is a separate matter: it decides how values get into the closure, not which trait it gets.

~~~rust
fn main() {
    let name = String::from("report");
    let take = move || name;
    let a = take();
    let b = take();
    println!("{a} {b}");
}
~~~

~~~text
error[E0382]: use of moved value: ${'`'}take${'`'}
 --> src/main.rs:5:13
...
note: closure cannot be invoked more than once because it moves the variable ${'`'}name${'`'} out of its environment
...
~~~

The body returns ~name~ itself, so the first call moves it out and uses up the closure. Return ~name.clone()~ when it must be called again, or call it once and reuse the result.`,
task: ['The courier app sends a farewell message one time, and the closure hands its text away', 'Change the bound of `send` so that it accepts this closure'],
starterError: 'E0507',
starter: String.raw`fn send<F: Fn() -> String>(message: F) -> String {
    format!("sent: {}", message())
}

fn farewell(courier: String) -> String {
    send(move || courier)
}

fn main() {
    println!("{}", farewell(String::from("Noor")));
}
`,
tests: String.raw`#[test]
fn sends_the_text() {
    assert_eq!(farewell("Ada".to_string()), "sent: Ada");
}`,
solution: String.raw`fn send<F: FnOnce() -> String>(message: F) -> String {
    format!("sent: {}", message())
}

fn farewell(courier: String) -> String {
    send(move || courier)
}

fn main() {
    println!("{}", farewell(String::from("Noor")));
}
`,
hint: '`send` calls its argument one time. Which trait asks for no more than that?',
wrong: [['sent: {}', '{}']],
snippets: [
{ compiles: false, errorCode: 'E0382', code: String.raw`fn main() {
    let name = String::from("report");
    let take = move || name;
    let a = take();
    let b = take();
    println!("{a} {b}");
}` }] },

{ id: 'closure-state', bin: 'ch13_09_closure_state', title: 'A closure that remembers', type: 'code', kind: 'step', difficulty: 7,
body: String.raw`A function that builds a greeting hands back a closure. It looks right, and it is refused:

~~~rust
fn greeter(name: String) -> impl Fn() -> String {
    || format!("hi {name}") // error[E0373]
}

fn main() {
    println!("{}", greeter(String::from("Ada"))());
}
~~~

The closure borrows ~name~, which is dropped when ~greeter~ returns. The fix is ~move~, as in the Closures lesson. The same word lets a returned closure keep state of its own:

~~~rust
fn counter() -> impl FnMut() -> u32 {
    let mut n = 0;
    move || {
        n += 1;
        n
    }
}

fn main() {
    let mut a = counter();
    let mut b = counter();
    println!("{} {} {}", a(), a(), b()); // 1 2 1
}
~~~

~n~ is a local of ~counter~. ~move~ puts it inside the closure, so it survives the return. The closure changes it, so the trait is ~FnMut~ and ~a~ must be ~mut~. ~b~ has its own ~n~, which is why it starts again at 1.

Each call to ~counter~ creates a fresh closure with a separate count, so two users never disturb each other. Nothing outside can read or reset ~n~.

> Remember: accept the weakest trait your function needs, and return the strongest one your closure offers.`,
task: ['A locker allows a limited number of PIN attempts', '`limiter(max)` returns a closure that gives `true` for the first `max` calls and `false` after that'],
starter: String.raw`fn limiter(max: u32) -> impl FnMut() -> bool {
    move || {
        let mut used = 0;
        used += 1;
        used <= max
    }
}

fn main() {
    let mut allow = limiter(2);
    println!("{} {} {}", allow(), allow(), allow());
}
`,
expected: 'true true false',
tests: String.raw`#[test]
fn allows_only_max_calls() {
    let mut f = limiter(2);
    assert_eq!([f(), f(), f(), f()], [true, true, false, false]);
}

#[test]
fn zero_allows_nothing() {
    let mut f = limiter(0);
    assert!(!f());
}

#[test]
fn each_limiter_counts_alone() {
    let mut a = limiter(1);
    let mut b = limiter(1);
    assert!(a());
    assert!(b());
}`,
solution: String.raw`fn limiter(max: u32) -> impl FnMut() -> bool {
    let mut used = 0;
    move || {
        if used < max {
            used += 1;
            true
        } else {
            false
        }
    }
}

fn main() {
    let mut allow = limiter(2);
    println!("{} {} {}", allow(), allow(), allow());
}
`,
hint: 'A variable declared inside the closure is new on every call. Where must `used` live to survive between calls?',
wrong: [['used < max', 'used <= max']],
snippets: [
{ compiles: false, errorCode: 'E0373', code: String.raw`fn greeter(name: String) -> impl Fn() -> String {
    || format!("hi {name}")
}

fn main() {
    println!("{}", greeter(String::from("Ada"))());
}` },
{ compiles: true, stdout: '1 2 1', code: String.raw`fn counter() -> impl FnMut() -> u32 {
    let mut n = 0;
    move || {
        n += 1;
        n
    }
}

fn main() {
    let mut a = counter();
    let mut b = counter();
    println!("{} {} {}", a(), a(), b());
}` }] },

{ id: 'boxed-closures', bin: 'ch13_10_boxed_closures', title: 'Returning one of several', type: 'code', kind: 'step', difficulty: 7,
body: String.raw`Each closure has its own unnamed type, and ~impl Fn~ stands for exactly one of them. To return different closures from different branches, put them behind a pointer:

~~~rust
fn discount(kind: &str) -> Box<dyn Fn(u32) -> u32> {
    match kind {
        "half" => Box::new(|p| p / 2),
        "flat" => Box::new(|p| p.saturating_sub(10)),
        _ => Box::new(|p| p),
    }
}

fn main() {
    println!("{} {}", discount("half")(80), discount("flat")(8)); // 40 0
}
~~~

~Box<dyn Fn>~ is a trait object, as in the dyn or generics lesson. It costs an indirect call, and an allocation when the closure captures something.

You meet the same choice when you store a callback, for example in a retry helper or an event handler. A struct field needs a type you can write down, so it holds either a generic ~F~ with a bound or a ~Box<dyn Fn()>~. Choose the generic when each value of the struct keeps one closure. Choose the box when a list must hold several different ones.

~~~predict
A closure body is ~drop(name)~, where ~name~ is a captured ~String~. Which of the three traits does it implement?
---
It implements only ~FnOnce~. The body gives the string away, so a second call would have nothing left.
~~~`,
task: ['Idris has one fee rule for each delivery zone', 'Write `rule`: `"remote"` adds `extra` cents, `"depot"` costs nothing, and any other zone keeps the price'],
starter: String.raw`fn rule(zone: &str, extra: u32) -> Box<dyn Fn(u32) -> u32> {
    Box::new(|price| price)
}

fn main() {
    println!("{}", rule("remote", 250)(400));
}
`,
tests: String.raw`#[test]
fn remote_adds_the_extra() {
    assert_eq!(rule("remote", 250)(400), 650);
    assert_eq!(rule("remote", 1)(0), 1);
}

#[test]
fn depot_is_free() {
    assert_eq!(rule("depot", 250)(400), 0);
}

#[test]
fn other_zones_keep_the_price() {
    assert_eq!(rule("city", 250)(400), 400);
}`,
solution: String.raw`fn rule(zone: &str, extra: u32) -> Box<dyn Fn(u32) -> u32> {
    match zone {
        "remote" => Box::new(move |price| price + extra),
        "depot" => Box::new(|_| 0),
        _ => Box::new(|price| price),
    }
}

fn main() {
    println!("{}", rule("remote", 250)(400));
}
`,
hint: 'One closure has to carry `extra` out of the function, so think about `move`.',
wrong: [['Box::new(|_| 0)', 'Box::new(|price| price)']],
snippets: [
{ compiles: true, stdout: '40 0', code: String.raw`fn discount(kind: &str) -> Box<dyn Fn(u32) -> u32> {
    match kind {
        "half" => Box::new(|p| p / 2),
        "flat" => Box::new(|p| p.saturating_sub(10)),
        _ => Box::new(|p| p),
    }
}

fn main() {
    println!("{} {}", discount("half")(80), discount("flat")(8));
}` }] },

{ id: 'extension-traits', bin: 'ch13_11_extension_traits', title: 'Extension traits', type: 'code', kind: 'step', difficulty: 5,
body: String.raw`You want ~"disk full".shout()~ to work. ~str~ belongs to the standard library, so you cannot add to its ~impl~ block:

~~~rust
impl str {
    fn shout(&self) -> String {
        self.to_uppercase()
    }
}

fn main() {
    println!("{}", "disk full".shout()); // error[E0390]
}
~~~

A free function ~shout(text)~ would work, but method syntax reads left to right and chains with the other string methods. You may implement **your own** trait for a foreign type. A trait written for this purpose is an **extension trait**:

~~~rust
trait Shout {
    fn shout(&self) -> String;
}

impl Shout for str {
    fn shout(&self) -> String {
        format!("{}!", self.to_uppercase())
    }
}

fn main() {
    println!("{}", "disk full".shout()); // DISK FULL!
}
~~~

The method is visible wherever the trait is in scope, so another module writes ~use~ for the trait first. JavaScript can patch ~String.prototype~ for the whole program. Rust keeps the addition local to code that asks for it. A ~String~ gets the method too, because deref turns it into a ~str~.

Prefer this to a free function when the operation reads as something the value does. Keep the trait small and name it for that job.`,
task: ['Scan texts look like `CL-4821@NORTH`', 'Add a `hub` method to every `str` that returns the part after `@`, or `None`'],
starter: String.raw`trait ScanText {
    fn hub(&self) -> Option<&str>;
}

impl ScanText for str {
    fn hub(&self) -> Option<&str> {
        None
    }
}

fn main() {
    println!("{:?}", "CL-4821@NORTH".hub());
}
`,
tests: String.raw`#[test]
fn finds_the_hub() {
    assert_eq!("CL-4821@NORTH".hub(), Some("NORTH"));
    assert_eq!(String::from("LOC-17@EAST").hub(), Some("EAST"));
}

#[test]
fn a_bare_code_has_none() {
    assert_eq!("CL-4821".hub(), None);
}`,
solution: String.raw`trait ScanText {
    fn hub(&self) -> Option<&str>;
}

impl ScanText for str {
    fn hub(&self) -> Option<&str> {
        self.split_once('@').map(|(_, hub)| hub)
    }
}

fn main() {
    println!("{:?}", "CL-4821@NORTH".hub());
}
`,
hint: '`split_once` returns both sides of the first `@` inside an `Option`.',
wrong: [['|(_, hub)| hub', '|(code, _)| code']],
snippets: [
{ compiles: false, errorCode: 'E0390', code: String.raw`impl str {
    fn shout(&self) -> String {
        self.to_uppercase()
    }
}

fn main() {
    println!("{}", "disk full".shout());
}` },
{ compiles: true, stdout: 'DISK FULL!', code: String.raw`trait Shout {
    fn shout(&self) -> String;
}

impl Shout for str {
    fn shout(&self) -> String {
        format!("{}!", self.to_uppercase())
    }
}

fn main() {
    println!("{}", "disk full".shout());
}` }] },

{ id: 'blanket-impl', bin: 'ch13_12_blanket_impl', title: 'One impl for many types', type: 'quiz', kind: 'step', difficulty: 7,
body: String.raw`A **blanket impl** covers every type that meets a bound:

~~~rust
use std::fmt::Display;

trait Labelled {
    fn labelled(&self, label: &str) -> String;
}

impl<T: Display + ?Sized> Labelled for T {
    fn labelled(&self, label: &str) -> String {
        format!("{label}: {self}")
    }
}

fn main() {
    println!("{}", 8080.labelled("port"));
    println!("{}", "api".labelled("name"));
}
~~~

Read the second block as "for every ~T~ that can be displayed". ~?Sized~ lifts the usual demand for a size known in advance, so plain ~str~ is included. The standard library gets ~to_string~ this way: it is a blanket impl over ~Display~.

A blanket impl is a strong promise. Once ~Labelled~ covers every displayable type, you cannot write a second, special impl for ~u32~, because the two would overlap.

Publish one only when the same behaviour is right for all those types. If some types may need their own version, write the impls one by one, or give the trait a default method.

A library that adds a blanket impl later can also break code that already had its own impl, so decide early.`,
question: 'With the blanket impl above, you add `impl Labelled for u32`. What happens?',
options: ['The new impl wins for `u32`', 'The program does not compile, because the two impls overlap', 'Both run, one after the other', 'The blanket impl stops applying to numbers'],
answer: 1,
explain: '`u32` implements `Display`, so it is already covered, and a type gets one impl of a trait.',
why: ['Rust does not rank a special impl above a general one.', null, 'A method call runs one method.', 'An impl cannot switch parts of another one off.'],
more: [
{ question: 'Which call works only because of `?Sized` in that impl?', options: ['`8080.labelled("port")`', '`"api".labelled("name")`', '`true.labelled("on")`', '`String::new().labelled("x")`'], answer: 1, why: ['A number has a known size.', null, 'A `bool` has a known size.', 'A `String` is three fields of known size.'], explain: 'Here `self` is a `str`, whose length is only known while the program runs.' }],
snippets: [
{ compiles: true, stdout: 'port: 8080\nname: api', code: String.raw`use std::fmt::Display;

trait Labelled {
    fn labelled(&self, label: &str) -> String;
}

impl<T: Display + ?Sized> Labelled for T {
    fn labelled(&self, label: &str) -> String {
        format!("{label}: {self}")
    }
}

fn main() {
    println!("{}", 8080.labelled("port"));
    println!("{}", "api".labelled("name"));
}` }] },

{ id: 'orphan-rule', bin: 'ch13_13_orphan_rule', title: 'Own the trait or the type', type: 'code', kind: 'step', difficulty: 6,
body: String.raw`An impl is allowed only when the trait or the type is local to your **crate**, your own package. Otherwise two libraries could both implement the same pair, and the compiler could not choose. This is the **orphan rule**. Here ~Display~ and ~Vec~ are both foreign:

~~~rust
use std::fmt;

impl fmt::Display for Vec<String> {
    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
        write!(f, "{}", self.join(", "))
    }
}

fn main() {}
~~~

~~~text
error[E0117]: only traits defined in the current crate can be implemented for types defined outside of the crate
 --> src/main.rs:3:1
...
  = note: define and implement a trait or new type instead
...
~~~

The note names your two ways out.

- Wrap the value in a newtype, ~struct Tags(Vec<String>);~, and implement ~Display~ for ~Tags~: choose this when you need that exact foreign trait. The wrapper costs nothing while running, but you reach the inner methods through ~self.0~.
- Declare your own trait and implement it for ~Vec<String>~: choose this when you only want a method.

~~~predict
You add ~trait Area~ and write ~impl Area for u32~. Is it allowed?
---
Yes, it is allowed. ~u32~ is foreign, but the trait is yours, so no other crate can write the same impl.
~~~`,
task: ['Support shows the tags of a parcel as `#fragile #cold`', 'Make it compile with a `Tags` newtype that implements `Display` that way'],
extra: ['Give `Tags` an `impl FromIterator<String>` so that `collect` can build it'],
starterError: 'E0117',
starter: String.raw`use std::fmt;

impl fmt::Display for Vec<String> {
    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
        write!(f, "{}", self.join(" "))
    }
}

fn main() {
    println!("{}", vec![String::from("fragile"), String::from("cold")]);
}
`,
tests: String.raw`#[test]
fn shows_each_tag_with_a_hash() {
    let t = Tags(vec!["fragile".to_string(), "cold".to_string()]);
    assert_eq!(t.to_string(), "#fragile #cold");
}

#[test]
fn an_empty_list_shows_nothing() {
    assert_eq!(Tags(Vec::new()).to_string(), "");
}`,
solution: String.raw`use std::fmt;

struct Tags(Vec<String>);

impl fmt::Display for Tags {
    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
        for (i, tag) in self.0.iter().enumerate() {
            if i > 0 {
                write!(f, " ")?;
            }
            write!(f, "#{tag}")?;
        }
        Ok(())
    }
}

fn main() {
    println!("{}", Tags(vec![String::from("fragile"), String::from("cold")]));
}
`,
hint: 'Loop over `self.0` with `enumerate`, so that you know when to write a space.',
wrong: [['"#{tag}"', '"{tag}"']],
snippets: [
{ compiles: false, errorCode: 'E0117', code: String.raw`use std::fmt;

impl fmt::Display for Vec<String> {
    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
        write!(f, "{}", self.join(", "))
    }
}

fn main() {}` }] },

{ id: 'typestate', bin: 'ch13_14_typestate', title: 'The state is in the type', type: 'code', kind: 'step', difficulty: 7,
tip: "Typestate also helps your editor. Completion offers only the methods that are legal in the current state, so the API explains itself. Source: Cliff L. Biffle, The Typestate Pattern in Rust.",
body: String.raw`Sending on a connection that was never opened is a classic bug. You can make it impossible to write. The idea is called **typestate**: give each state its own type, and give each method to the right one.

~~~rust
use std::marker::PhantomData;

struct Closed;
struct Open;

struct Conn<S> {
    port: u16,
    state: PhantomData<S>,
}

impl Conn<Open> {
    fn send(&self, msg: &str) {
        println!("sent {msg} to {}", self.port);
    }
}

fn main() {
    let c: Conn<Open> = Conn { port: 80, state: PhantomData };
    c.send("ping");
    println!("{}", size_of_val(&c)); // 2
}
~~~

~Conn<Closed>~ and ~Conn<Open>~ are two types made from one struct. ~Closed~ and ~Open~ are empty structs that are never created. They exist only to be written between the angle brackets.

A struct must use every type parameter it declares. ~Conn<S>~ stores no value of type ~S~, so it holds a ~PhantomData<S>~: a marker of size zero that says "treat me as if I were about ~S~". The struct takes 2 bytes, which is the ~u16~ alone. The state costs nothing while the program runs, because it is gone after type checking. The compiler alone uses it.`,
task: ['A van may only deliver once it is on the route', 'Write `deliver` for `Van<OnRoute>` only: it returns `van 7 delivers CL-1`'],
starterError: 'E0599',
starter: String.raw`#![allow(dead_code)]
use std::marker::PhantomData;

struct Loading;
struct OnRoute;

struct Van<S> {
    id: u32,
    state: PhantomData<S>,
}

fn main() {
    let van: Van<OnRoute> = Van { id: 7, state: PhantomData };
    println!("van {} is out", van.id);
}
`,
tests: String.raw`#[test]
fn an_on_route_van_delivers() {
    let van: Van<OnRoute> = Van { id: 7, state: PhantomData };
    assert_eq!(van.deliver("CL-1"), "van 7 delivers CL-1");
}`,
solution: String.raw`#![allow(dead_code)]
use std::marker::PhantomData;

struct Loading;
struct OnRoute;

struct Van<S> {
    id: u32,
    state: PhantomData<S>,
}

impl Van<OnRoute> {
    fn deliver(&self, code: &str) -> String {
        format!("van {} delivers {code}", self.id)
    }
}

fn main() {
    let van: Van<OnRoute> = Van { id: 7, state: PhantomData };
    println!("{}", van.deliver("CL-4821"));
}
`,
hint: 'An `impl` block can name one concrete state between the angle brackets.',
wrong: [['van {} delivers', '{} delivers']],
snippets: [
{ compiles: true, stdout: 'sent ping to 80\n2', code: String.raw`use std::marker::PhantomData;

#[allow(dead_code)]
struct Closed;
struct Open;

struct Conn<S> {
    port: u16,
    state: PhantomData<S>,
}

impl Conn<Open> {
    fn send(&self, msg: &str) {
        println!("sent {msg} to {}", self.port);
    }
}

fn main() {
    let c: Conn<Open> = Conn { port: 80, state: PhantomData };
    c.send("ping");
    println!("{}", size_of_val(&c));
}` }] },

{ id: 'transitions', bin: 'ch13_15_transitions', title: 'Moving between states', type: 'code', kind: 'step', difficulty: 7,
body: String.raw`A **transition** is a method that takes the value in one state and returns it in another:

~~~rust
use std::marker::PhantomData;

struct Closed;
struct Open;

struct Conn<S> {
    state: PhantomData<S>,
}

impl Conn<Closed> {
    fn open(self) -> Conn<Open> {
        Conn { state: PhantomData }
    }
}

impl Conn<Open> {
    fn send(&self, msg: &str) {
        println!("sent {msg}");
    }
}

fn main() {
    let closed: Conn<Closed> = Conn { state: PhantomData };
    let open = closed.open();
    open.send("ping");
}
~~~

~open~ takes ~self~, not ~&self~. The old value is moved and cannot be used again, so nobody keeps a stale closed handle. The move rules from the Ownership chapter now protect a protocol.

No data moves in a meaningful way. The compiler builds a new struct with the same fields, and the optimiser usually removes that work.

A transition can also be the place for work the new state depends on, such as sending a greeting when a connection opens. Put that work in the method that returns the new state.

~~~predict
~open~ returns ~Conn<Open>~. Could it return ~Option<Conn<Open>>~ to report a failure?
---
Yes, it could. A transition is an ordinary method, so it may return ~Option~ or ~Result~ as any other can.
~~~`,
task: ['A locker door is either shut or ajar, and only a shut door can be opened', 'Add `close`, which turns `Locker<Ajar>` back into `Locker<Shut>` with the same number'],
starterError: 'E0599',
starter: String.raw`#![allow(dead_code)]
use std::marker::PhantomData;

struct Shut;
struct Ajar;

struct Locker<S> {
    number: u32,
    state: PhantomData<S>,
}

impl Locker<Shut> {
    fn open(self) -> Locker<Ajar> {
        Locker { number: self.number, state: PhantomData }
    }
}

fn main() {
    let locker: Locker<Shut> = Locker { number: 12, state: PhantomData };
    println!("{}", locker.open().number);
}
`,
tests: String.raw`#[test]
fn can_be_used_again_after_closing() {
    let locker: Locker<Shut> = Locker { number: 12, state: PhantomData };
    let shut: Locker<Shut> = locker.open().close();
    assert_eq!(shut.open().number, 12);
}`,
solution: String.raw`#![allow(dead_code)]
use std::marker::PhantomData;

struct Shut;
struct Ajar;

struct Locker<S> {
    number: u32,
    state: PhantomData<S>,
}

impl Locker<Shut> {
    fn open(self) -> Locker<Ajar> {
        Locker { number: self.number, state: PhantomData }
    }
}

impl Locker<Ajar> {
    fn close(self) -> Locker<Shut> {
        Locker { number: self.number, state: PhantomData }
    }
}

fn main() {
    let locker: Locker<Shut> = Locker { number: 12, state: PhantomData };
    println!("{}", locker.open().close().number);
}
`,
hint: 'It mirrors `open`, in an `impl` block for the other state.',
wrong: [['impl Locker<Ajar> {\n    fn close(self) -> Locker<Shut> {\n        Locker { number: self.number,', 'impl Locker<Ajar> {\n    fn close(self) -> Locker<Shut> {\n        Locker { number: 0,']],
snippets: [
{ compiles: true, stdout: 'sent ping', code: String.raw`use std::marker::PhantomData;

struct Closed;
struct Open;

struct Conn<S> {
    state: PhantomData<S>,
}

impl Conn<Closed> {
    fn open(self) -> Conn<Open> {
        Conn { state: PhantomData }
    }
}

impl Conn<Open> {
    fn send(&self, msg: &str) {
        println!("sent {msg}");
    }
}

fn main() {
    let closed: Conn<Closed> = Conn { state: PhantomData };
    let open = closed.open();
    open.send("ping");
}` }] },

{ id: 'typestate-limits', bin: 'ch13_16_typestate_limits', title: 'When typestate fits', type: 'quiz', kind: 'step', difficulty: 7,
body: String.raw`Call a method of another state and the program does not build:

~~~rust
use std::marker::PhantomData;

struct Closed;
struct Open;

struct Conn<S> {
    state: PhantomData<S>,
}

impl Conn<Open> {
    fn send(&self, msg: &str) {
        println!("sent {msg}");
    }
}

fn main() {
    let conn: Conn<Closed> = Conn { state: PhantomData };
    conn.send("ping");
}
~~~

~~~text
error[E0599]: no method named ${'`'}send${'`'} found for struct ${'`'}Conn<Closed>${'`'} in the current scope
...
   = note: the method was found for ${'`'}Conn<Open>${'`'}
...
~~~

The message names the full type, so you know which state the value was in. Call the transition first and keep the result. Move ~send~ into ~impl<S> Conn<S>~ only when it is valid in every state.

In Java or Python you would keep a flag and check it in every method, and a wrong call would fail while running. Libraries use typestate for a fixed order: connect before query, set the key before signing, begin a transaction before commit. Your editor then lists only the calls that are valid at this point.

The cost is in the writing. Every state needs a name, and errors show longer types. Five independent flags would need a great many combinations. Typestate pays off when a wrong order is costly and the states are few.`,
question: 'When is an enum a better choice than typestate?',
options: ['When the states are few', 'When a wrong call would be costly', 'When the state is only known while the program runs', 'When the struct has fields'],
answer: 2,
explain: 'A value read from a file or a user has one type at compile time, so its state must be data.',
why: ['Few states suit typestate well.', 'That is a reason for typestate.', null, 'Typestate works with any fields.'],
more: [
{ question: '`open` is declared as `fn open(self) -> u8`. What happens here?', code: 'let d = Door;\nlet a = d.open();\nlet b = d.open();\nprintln!("{a} {b}");', options: ['It prints `1 1`', 'It does not compile', 'It panics on the second call', 'It prints `1 0`'], answer: 1, why: ['`open` takes `self`, so the first call moves `d`.', null, 'Ownership is checked while compiling.', 'The program never runs.'], explain: '`open` consumes the value. This is what stops stale states.' }],
snippets: [
{ compiles: false, errorCode: 'E0599', code: String.raw`use std::marker::PhantomData;

struct Closed;
struct Open;

struct Conn<S> {
    state: PhantomData<S>,
}

impl Conn<Open> {
    fn send(&self, msg: &str) {
        println!("sent {msg}");
    }
}

fn main() {
    let conn: Conn<Closed> = Conn { state: PhantomData };
    conn.send("ping");
}` },
{ compiles: false, errorCode: 'E0382', code: String.raw`struct Door;

impl Door {
    fn open(self) -> u8 {
        1
    }
}

fn main() {
    let d = Door;
    let a = d.open();
    let b = d.open();
    println!("{a} {b}");
}` }] },

{ id: 'builder', bin: 'ch13_17_builder', title: 'The builder shape', type: 'code', kind: 'step', difficulty: 5,
body: String.raw`A **builder** is a value that collects settings and then produces the finished thing. Each setting method takes ~self~ and returns the builder, so calls chain:

~~~rust
struct Mail {
    to: String,
    subject: String,
}

struct Draft {
    to: String,
    subject: String,
}

impl Draft {
    fn subject(mut self, text: &str) -> Self {
        self.subject = text.to_string();
        self
    }

    fn build(self) -> Mail {
        Mail { to: self.to, subject: self.subject }
    }
}

fn main() {
    let draft = Draft { to: String::from("ada"), subject: String::new() };
    let mail = draft.subject("hello").build();
    println!("{} {}", mail.to, mail.subject);
}
~~~

~subject~ takes the draft by value, changes one field and hands it back. ~build~ takes it a last time and moves the strings into the ~Mail~, so nothing is cloned.

The setters can change ~self~ in place because the type stays the same. That is different from a transition, which returns a new type and so has to write a new struct.

Because each setter returns ~Self~, the order of the calls is free. You can leave any of them out and keep the default that ~new~ chose.

A builder reads well when most settings are optional. With two required values and nothing else, a plain constructor is shorter and clearer, so do not reach for this shape by habit.`,
task: ['The label printer takes a code, an optional city and a number of copies', 'Finish `city`, `copies` and `build` so that the calls chain. `build` gives text such as `CL-1 Oslo x2`'],
starter: String.raw`struct Label {
    code: String,
    city: String,
    copies: u32,
}

impl Label {
    fn new(code: &str) -> Self {
        Label { code: code.to_string(), city: String::from("LOCAL"), copies: 1 }
    }

    fn city(self, city: &str) -> Self {
        self
    }

    fn copies(self, copies: u32) -> Self {
        self
    }

    fn build(self) -> String {
        self.code
    }
}

fn main() {
    println!("{}", Label::new("CL-4821").city("Oslo").copies(2).build());
}
`,
tests: String.raw`#[test]
fn uses_the_defaults() {
    assert_eq!(Label::new("CL-1").build(), "CL-1 LOCAL x1");
}

#[test]
fn applies_both_settings_in_any_order() {
    assert_eq!(Label::new("CL-1").city("Oslo").copies(2).build(), "CL-1 Oslo x2");
    assert_eq!(Label::new("CL-1").copies(3).city("Bergen").build(), "CL-1 Bergen x3");
}`,
solution: String.raw`struct Label {
    code: String,
    city: String,
    copies: u32,
}

impl Label {
    fn new(code: &str) -> Self {
        Label { code: code.to_string(), city: String::from("LOCAL"), copies: 1 }
    }

    fn city(mut self, city: &str) -> Self {
        self.city = city.to_string();
        self
    }

    fn copies(mut self, copies: u32) -> Self {
        self.copies = copies;
        self
    }

    fn build(self) -> String {
        format!("{} {} x{}", self.code, self.city, self.copies)
    }
}

fn main() {
    println!("{}", Label::new("CL-4821").city("Oslo").copies(2).build());
}
`,
hint: 'A setter needs `mut self` to change a field before returning itself.',
wrong: [['self.copies = copies;', '']],
snippets: [
{ compiles: true, stdout: 'ada hello', code: String.raw`struct Mail {
    to: String,
    subject: String,
}

struct Draft {
    to: String,
    subject: String,
}

impl Draft {
    fn subject(mut self, text: &str) -> Self {
        self.subject = text.to_string();
        self
    }

    fn build(self) -> Mail {
        Mail { to: self.to, subject: self.subject }
    }
}

fn main() {
    let draft = Draft { to: String::from("ada"), subject: String::new() };
    let mail = draft.subject("hello").build();
    println!("{} {}", mail.to, mail.subject);
}` }] },

{ id: 'task-builder', bin: 'ch13_18_typed_builder', title: 'A typed request builder', type: 'code', kind: 'step', difficulty: 8,
body: String.raw`The courier app builds requests step by step. One mistake is common: calling ~build~ before giving a URL. A check while running would return an error that every caller has to handle. With typestate, the mistake cannot be written.

The builder starts as ~Builder<NoUrl>~. The ~url~ method turns it into ~Builder<HasUrl>~, and only that type has ~build~. The setting methods should work in both states, so they live in ~impl<S> Builder<S>~, which is generic over the state and leaves it unchanged.

You cannot change ~S~ in place, so ~url~ writes a new struct and moves every field across. A tempting version starts the second builder fresh. The settings made before it are then lost, and nothing complains.

The compiler does stop the other slip. Calling ~build~ too early fails with ~error[E0599]~, and a note says that the method was found for ~Builder<HasUrl>~. Do not add ~build~ to ~impl<S>~ to silence it, because that removes the guarantee. In a language with only runtime checks you would test this case, but here the type is the test.`,
task: ['`url` moves the builder to the `HasUrl` state and keeps earlier settings', '`method` and `header` work in both states, and headers keep their order', '`build` returns text such as `GET /home` followed by one line for each header'],
extra: ['Add a `body` method that only exists after `method("POST")`, using a third state'],
starter: String.raw`use std::marker::PhantomData;

struct NoUrl;
struct HasUrl;

struct Builder<S> {
    url: String,
    method: String,
    headers: Vec<String>,
    state: PhantomData<S>,
}

impl Builder<NoUrl> {
    fn new() -> Self {
        Builder { url: String::new(), method: "GET".into(), headers: Vec::new(), state: PhantomData }
    }

    fn url(self, url: &str) -> Builder<HasUrl> {
        Builder { url: url.into(), method: "GET".into(), headers: Vec::new(), state: PhantomData }
    }
}

impl<S> Builder<S> {
    fn method(self, method: &str) -> Self {
        self
    }

    fn header(self, name: &str, value: &str) -> Self {
        self
    }
}

impl Builder<HasUrl> {
    fn build(self) -> String {
        format!("{} {}", self.method, self.url)
    }
}

fn main() {
    let req = Builder::new().method("GET").header("accept", "json").url("/home").build();
    println!("{req}");
}
`,
expected: 'GET /home\naccept: json',
tests: String.raw`#[test]
fn get_is_the_default() {
    assert_eq!(Builder::new().url("/a").build(), "GET /a");
}

#[test]
fn settings_before_the_url_are_kept() {
    let r = Builder::new().method("PUT").header("x", "1").url("/a").build();
    assert_eq!(r, "PUT /a\nx: 1");
}

#[test]
fn headers_keep_their_order() {
    let r = Builder::new().url("/a").header("x", "1").header("y", "2").build();
    assert_eq!(r, "GET /a\nx: 1\ny: 2");
}

#[test]
fn method_can_be_set_after_the_url() {
    let r = Builder::new().url("/a").method("POST").build();
    assert_eq!(r, "POST /a");
}`,
solution: String.raw`use std::marker::PhantomData;

struct NoUrl;
struct HasUrl;

struct Builder<S> {
    url: String,
    method: String,
    headers: Vec<String>,
    state: PhantomData<S>,
}

impl Builder<NoUrl> {
    fn new() -> Self {
        Builder { url: String::new(), method: "GET".into(), headers: Vec::new(), state: PhantomData }
    }

    fn url(self, url: &str) -> Builder<HasUrl> {
        Builder { url: url.into(), method: self.method, headers: self.headers, state: PhantomData }
    }
}

impl<S> Builder<S> {
    fn method(mut self, method: &str) -> Self {
        self.method = method.into();
        self
    }

    fn header(mut self, name: &str, value: &str) -> Self {
        self.headers.push(format!("{name}: {value}"));
        self
    }
}

impl Builder<HasUrl> {
    fn build(self) -> String {
        let mut out = format!("{} {}", self.method, self.url);
        for h in self.headers {
            out.push('\n');
            out.push_str(&h);
        }
        out
    }
}

fn main() {
    let req = Builder::new().method("GET").header("accept", "json").url("/home").build();
    println!("{req}");
}
`,
hint: 'Write `new`, `url`, the two settings and then `build`, running the tests after each. In `url`, carry the old fields over.',
wrong: [['method: self.method,', 'method: "GET".into(),'], ['self.headers.push(format!("{name}: {value}"));', 'self.headers.insert(0, format!("{name}: {value}"));']] }
],

challenges: [
{ id: 'money-ledger', bin: 'ch13_19_money_ledger', title: 'Sum the invoice', type: 'code', kind: 'challenge', difficulty: 7,
body: String.raw`Idris wants invoice lines to add up with ordinary operators.

Make these work for ~Cents~: ~Cents + Cents~, ~Cents * u32~, ~total += price~, and ~.sum()~ over an iterator of ~Cents~. An empty sum is zero. Implement ~Display~ so that ~Cents(1205)~ shows as ~12.05~. Then write ~invoice~, which takes lines of price and count and returns their total.

~~~rust
fn invoice(lines: &[(Cents, u32)]) -> Cents
~~~

~~~text
[(Cents(250), 3), (Cents(99), 1)]   total 849, shown as 8.49
~~~

The traits are ~std::ops::{Add, Mul, AddAssign}~ and ~std::iter::Sum~, whose one method is ~fn sum<I: Iterator<Item = Cents>>(iter: I) -> Self~. The format ~{:02}~ pads a number to two digits.`,
starterError: 'E0369',
starter: String.raw`#[derive(Debug, Clone, Copy, PartialEq)]
struct Cents(u64);

fn invoice(lines: &[(Cents, u32)]) -> Cents {
    todo!()
}

fn main() {
    println!("{:?}", invoice(&[(Cents(250), 3)]));
}
`,
tests: String.raw`#[test]
fn adds_and_multiplies() {
    assert_eq!(Cents(250) * 3 + Cents(99), Cents(849));
}

#[test]
fn add_assign_grows_a_total() {
    let mut total = Cents(5);
    total += Cents(7);
    total += Cents(1);
    assert_eq!(total, Cents(13));
}

#[test]
fn sums_an_iterator() {
    let prices = [Cents(1), Cents(2), Cents(3)];
    let total: Cents = prices.iter().copied().sum();
    assert_eq!(total, Cents(6));
}

#[test]
fn an_empty_sum_is_zero() {
    let total: Cents = std::iter::empty::<Cents>().sum();
    assert_eq!(total, Cents(0));
}

#[test]
fn totals_an_invoice() {
    assert_eq!(invoice(&[(Cents(250), 3), (Cents(99), 1)]), Cents(849));
    assert_eq!(invoice(&[]), Cents(0));
}

#[test]
fn shows_whole_and_cents() {
    assert_eq!(Cents(849).to_string(), "8.49");
    assert_eq!(Cents(1205).to_string(), "12.05");
}

#[test]
fn shows_small_amounts() {
    assert_eq!(Cents(7).to_string(), "0.07");
}`,
solution: String.raw`use std::fmt;
use std::iter::Sum;
use std::ops::{Add, AddAssign, Mul};

#[derive(Debug, Clone, Copy, PartialEq)]
struct Cents(u64);

impl Add for Cents {
    type Output = Cents;
    fn add(self, other: Cents) -> Cents {
        Cents(self.0 + other.0)
    }
}

impl AddAssign for Cents {
    fn add_assign(&mut self, other: Cents) {
        self.0 += other.0;
    }
}

impl Mul<u32> for Cents {
    type Output = Cents;
    fn mul(self, count: u32) -> Cents {
        Cents(self.0 * u64::from(count))
    }
}

impl Sum for Cents {
    fn sum<I: Iterator<Item = Cents>>(iter: I) -> Self {
        iter.fold(Cents(0), Add::add)
    }
}

impl fmt::Display for Cents {
    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
        write!(f, "{}.{:02}", self.0 / 100, self.0 % 100)
    }
}

fn invoice(lines: &[(Cents, u32)]) -> Cents {
    lines.iter().map(|&(price, count)| price * count).sum()
}

fn main() {
    println!("{}", invoice(&[(Cents(250), 3)]));
}
`,
hint: 'Once `Add` exists, `Sum` can fold from `Cents(0)`. `Display` uses division and remainder by 100.',
wrong: [['{:02}', '{}'], ['self.0 += other.0;', 'self.0 = other.0;']] },

{ id: 'typed-parcel', bin: 'ch13_20_typed_parcel', title: 'A parcel that cannot skip', type: 'code', kind: 'challenge', difficulty: 8,
body: String.raw`Noor wants the courier app to make a wrong order of actions impossible.

Build ~Parcel<S>~ with the states ~Received~, ~Sorted~ and ~Delivered~. ~Parcel::receive(code)~ makes a received parcel. ~sort(hub)~ exists only on received parcels. ~deliver(courier)~ exists only on sorted ones and returns ~Result~: courier 0 is refused and hands the sorted parcel back. ~history()~ works in every state and returns the events joined by ~, ~.

~~~rust
fn deliver(self, courier: u32) -> Result<Parcel<Delivered>, Parcel<Sorted>>
~~~

~~~text
received CL-1, sorted at NORTH, delivered by 7
~~~

Each transition takes the parcel by value and keeps its history.`,
starter: String.raw`#![allow(dead_code)]
use std::marker::PhantomData;

struct Received;
struct Sorted;
struct Delivered;

struct Parcel<S> {
    events: Vec<String>,
    state: PhantomData<S>,
}

impl Parcel<Received> {
    fn receive(code: &str) -> Self {
        todo!()
    }

    fn sort(self, hub: &str) -> Parcel<Sorted> {
        todo!()
    }
}

impl Parcel<Sorted> {
    fn deliver(self, courier: u32) -> Result<Parcel<Delivered>, Parcel<Sorted>> {
        todo!()
    }
}

impl<S> Parcel<S> {
    fn history(&self) -> String {
        todo!()
    }
}

fn main() {
    println!("{}", Parcel::receive("CL-4821").sort("NORTH").history());
}
`,
tests: String.raw`fn sorted() -> Parcel<Sorted> {
    Parcel::receive("CL-1").sort("NORTH")
}

#[test]
fn starts_with_the_intake() {
    assert_eq!(Parcel::receive("CL-9").history(), "received CL-9");
}

#[test]
fn sorting_adds_an_event() {
    assert_eq!(sorted().history(), "received CL-1, sorted at NORTH");
}

#[test]
fn a_courier_delivers() {
    let done = sorted().deliver(7).ok().expect("courier 7 is valid");
    assert_eq!(done.history(), "received CL-1, sorted at NORTH, delivered by 7");
}

#[test]
fn courier_zero_is_refused() {
    assert!(sorted().deliver(0).is_err());
}

#[test]
fn a_refused_parcel_keeps_its_history() {
    let back = sorted().deliver(0).err().expect("refused");
    assert_eq!(back.history(), "received CL-1, sorted at NORTH");
}

#[test]
fn a_refused_parcel_can_be_tried_again() {
    let done = match sorted().deliver(0) {
        Ok(done) => done,
        Err(back) => back.deliver(3).ok().expect("courier 3 is valid"),
    };
    assert!(done.history().ends_with("delivered by 3"));
}`,
solution: String.raw`#![allow(dead_code)]
use std::marker::PhantomData;

struct Received;
struct Sorted;
struct Delivered;

struct Parcel<S> {
    events: Vec<String>,
    state: PhantomData<S>,
}

impl Parcel<Received> {
    fn receive(code: &str) -> Self {
        Parcel { events: vec![format!("received {code}")], state: PhantomData }
    }

    fn sort(self, hub: &str) -> Parcel<Sorted> {
        let mut events = self.events;
        events.push(format!("sorted at {hub}"));
        Parcel { events, state: PhantomData }
    }
}

impl Parcel<Sorted> {
    fn deliver(self, courier: u32) -> Result<Parcel<Delivered>, Parcel<Sorted>> {
        if courier == 0 {
            return Err(self);
        }
        let mut events = self.events;
        events.push(format!("delivered by {courier}"));
        Ok(Parcel { events, state: PhantomData })
    }
}

impl<S> Parcel<S> {
    fn history(&self) -> String {
        self.events.join(", ")
    }
}

fn main() {
    println!("{}", Parcel::receive("CL-4821").sort("NORTH").history());
}
`,
hint: 'Move `events` out of the old value, push to it, and build a struct of the new state. The refusal can return `self` unchanged.',
wrong: [['courier == 0', 'courier > 1000'], ['events.push(format!("sorted at {hub}"));', '']] }
]
} satisfies Chapter;
