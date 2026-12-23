import type { Chapter } from '../../src/lib/course/types.ts';

export default {
id: 'ch09', title: 'Traits and generics', summary: 'Write code once for many types, with checked promises.',
lessons: [

{ id: 'generics', bin: 'ch09_01_generics', title: 'A type as a parameter', type: 'code', kind: 'step', difficulty: 4,
body: String.raw`You wrote a function that returns the last number of a list. Then you need the same for tracking codes, and later for your own ~Parcel~ type. Three copies of one body differ only in the type.

A **generic** function has a type parameter, written in angle brackets after its name. ~T~ stands for a type that the caller decides.

~~~rust
fn last<T>(items: &[T]) -> Option<&T> {
    items.last()
}

fn main() {
    println!("{:?} {:?}", last(&[1, 2, 3]), last(&["a", "b"]));
}
~~~

Read the signature as: for any type ~T~, take a slice of ~T~ and give back an ~Option~ with a reference to one. In the first call the compiler sees numbers and picks ~i32~ for ~T~. In the second it picks ~&str~. You do not name the type yourself.

You have used generics already. ~Vec<T>~, ~Option<T>~ and ~Result<T, E>~ are generic types.

Inside the function, ~T~ could be anything. So you may only do what works for **every** type: move it, borrow it, put it in a collection. Comparing, adding and printing are not on that list. The next steps show how to ask for more.

Write the concrete version first. Make it generic when a second type arrives that needs the same logic. A generic signature is harder to read, so it should earn its place.`,
task: ['A route is a list of stops, and a sack is a list of weights', 'Make `ends` generic: it returns the first and last item, or `None` for an empty list'],
starterError: 'E0308',
starter: String.raw`fn ends(items: &[u32]) -> Option<(&u32, &u32)> {
    let first = items.first()?;
    Some((first, first))
}

fn main() {
    println!("{:?}", ends(&[4, 5, 6]));
}
`,
expected: 'Some((4, 6))',
tests: String.raw`#[test]
fn numbers() {
    assert_eq!(ends(&[4, 5, 6]), Some((&4, &6)));
    assert_eq!(ends(&[4]), Some((&4, &4)));
}

#[test]
fn stops() {
    let route = [String::from("Elm St"), String::from("Pier 4")];
    assert_eq!(ends(&route), Some((&route[0], &route[1])));
}

#[test]
fn empty() {
    assert_eq!(ends::<bool>(&[]), None);
}`,
solution: String.raw`fn ends<T>(items: &[T]) -> Option<(&T, &T)> {
    let first = items.first()?;
    let last = items.last()?;
    Some((first, last))
}

fn main() {
    println!("{:?}", ends(&[4, 5, 6]));
}
`,
hint: 'Put a type parameter after the name and use it wherever `u32` stands. Neither method needs anything of the items.',
wrong: [['Some((first, last))', 'Some((first, first))']],
snippets: [
{ compiles: true, stdout: 'Some(3) Some("b")', code: String.raw`fn last<T>(items: &[T]) -> Option<&T> {
    items.last()
}

fn main() {
    println!("{:?} {:?}", last(&[1, 2, 3]), last(&["a", "b"]));
}` }] },

{ id: 'generic-struct', bin: 'ch09_02_generic_struct', title: 'Generic structs', type: 'code', kind: 'step', difficulty: 4,
body: String.raw`Your own structs can be generic too. The type parameter goes after the struct name, and the fields use it:

~~~rust
struct Pair<T> {
    left: T,
    right: T,
}

fn main() {
    let numbers = Pair { left: 1, right: 2 };
    let words = Pair { left: "x", right: "y" };
    println!("{} {}", numbers.left + numbers.right, words.left); // 3 x
}
~~~

~Pair<i32>~ and ~Pair<&str>~ are two different types made from one description. Both fields of one pair share the same ~T~, so ~Pair { left: 1, right: "y" }~ does not compile.

For two fields that may differ, use two parameters, such as ~struct Entry<K, V>~. That is how ~HashMap<K, V>~ is declared.

Methods for a generic struct need the parameter on the ~impl~ block as well:

~~~rust
impl<T> Pair<T> {
    fn swapped(self) -> Pair<T> {
        Pair { left: self.right, right: self.left }
    }
}
~~~

Read ~impl<T> Pair<T>~ as: for every ~T~, here are methods of ~Pair<T>~. The first ~<T>~ declares the name, and the second one uses it.

~swapped~ moves both fields into a new pair. It never looks at the values, so it works for any type, including a ~String~.`,
task: ['A shelf slot holds at most one item, whether that is a parcel code or a sack number', 'Make `Slot` generic and write `put`, which stores the item and returns the one that was there'],
starterError: 'E0308',
starter: String.raw`struct Slot {
    item: Option<u32>,
}

impl Slot {
    fn put(&mut self, item: u32) -> Option<u32> {
        None
    }
}

fn main() {
    let mut slot = Slot { item: None };
    println!("{:?} {:?}", slot.put(1), slot.put(2));
}
`,
expected: 'None Some(1)',
tests: String.raw`#[test]
fn returns_the_old_number() {
    let mut s = Slot { item: None };
    assert_eq!(s.put(1), None);
    assert_eq!(s.put(2), Some(1));
    assert_eq!(s.item, Some(2));
}

#[test]
fn holds_text_too() {
    let mut s = Slot { item: Some(String::from("CL-1")) };
    assert_eq!(s.put(String::from("CL-2")), Some(String::from("CL-1")));
}`,
solution: String.raw`struct Slot<T> {
    item: Option<T>,
}

impl<T> Slot<T> {
    fn put(&mut self, item: T) -> Option<T> {
        self.item.replace(item)
    }
}

fn main() {
    let mut slot = Slot { item: None };
    println!("{:?} {:?}", slot.put(1), slot.put(2));
}
`,
hint: 'The `Option` method `replace` stores a new value and hands back the old one.',
wrong: [['self.item.replace(item)', 'self.item.replace(item);\n        None']],
snippets: [
{ compiles: true, stdout: '3 x\ny', code: String.raw`struct Pair<T> {
    left: T,
    right: T,
}

impl<T> Pair<T> {
    fn swapped(self) -> Pair<T> {
        Pair { left: self.right, right: self.left }
    }
}

fn main() {
    let numbers = Pair { left: 1, right: 2 };
    let words = Pair { left: "x", right: "y" };
    println!("{} {}", numbers.left + numbers.right, words.left);
    println!("{}", words.swapped().left);
}` }] },

{ id: 'first-bound', bin: 'ch09_03_first_bound', title: 'Asking for an ability', type: 'code', kind: 'step', difficulty: 4,
body: String.raw`A generic body that compares two values does not compile on its own:

~~~rust
fn bigger<T>(a: T, b: T) -> T {
    if a > b { a } else { b }
}

fn main() {
    println!("{}", bigger(1, 2));
}
~~~

~~~text
error[E0369]: binary operation ${'`'}>${'`'} cannot be applied to type ${'`'}T${'`'}
 --> src/main.rs:2:10
  |
2 |     if a > b { a } else { b }
  |        - ^ - T
  |        |
  |        T
  |
help: consider restricting type parameter ${'`'}T${'`'} with trait ${'`'}PartialOrd${'`'}
  |
1 | fn bigger<T: std::cmp::PartialOrd>(a: T, b: T) -> T {
  |            ++++++++++++++++++++++
~~~

The call with numbers is fine, yet the function is rejected. The compiler judges the body for all possible ~T~, not for the ones you happen to pass.

To get more from ~T~, you state what you need. This is a **bound**. ~T: PartialOrd~ reads as "any type that can be ordered". The body may now use ~>~, and a caller with an unordered type is turned away.

You have two fixes.

- Add the bound ~<T: PartialOrd>~: choose this when the function truly needs to compare.
- Take ~i32~ in place of ~T~: choose this when only one type will ever be used.

> Remember: declare what ~T~ must be able to do.

The ~help~ lines show the edit for the first fix.`,
task: ['Mara wants the heaviest parcel weight and the last code in the alphabet from one function', 'Fix `largest`: it returns the biggest item, or `None` for an empty list'],
extra: ['Write `smallest` with the same bound'],
starterError: 'E0369',
starter: String.raw`fn largest<T>(items: &[T]) -> Option<&T> {
    let mut best = items.first()?;
    for item in items {
        if item > best {
            best = item;
        }
    }
    Some(best)
}

fn main() {
    println!("{:?}", largest(&[2, 9, 4]));
}
`,
expected: 'Some(9)',
tests: String.raw`#[test]
fn numbers() {
    assert_eq!(largest(&[2, 9, 4]), Some(&9));
    assert_eq!(largest(&[-2.5, -9.0]), Some(&-2.5));
}

#[test]
fn text() {
    assert_eq!(largest(&["CL-2", "CL-9", "CL-1"]), Some(&"CL-9"));
}

#[test]
fn empty() {
    assert_eq!(largest::<u8>(&[]), None);
}`,
solution: String.raw`fn largest<T: PartialOrd>(items: &[T]) -> Option<&T> {
    let mut best = items.first()?;
    for item in items {
        if item > best {
            best = item;
        }
    }
    Some(best)
}

fn main() {
    println!("{:?}", largest(&[2, 9, 4]));
}
`,
hint: 'The help lines of the error name the trait that provides `>`.',
wrong: [['item > best', 'item < best']],
snippets: [
{ compiles: false, errorCode: 'E0369', code: String.raw`fn bigger<T>(a: T, b: T) -> T {
    if a > b { a } else { b }
}

fn main() {
    println!("{}", bigger(1, 2));
}` }] },

{ id: 'monomorph', bin: 'ch09_04_monomorphization', title: 'What the compiler builds', type: 'quiz', kind: 'step', difficulty: 4,
body: String.raw`A generic function has one source body. In the program there are several. At compile time, Rust makes a separate copy of the function for each concrete type you use. This is called **monomorphization**.

~~~rust
fn is_first_bigger<T: PartialOrd>(a: T, b: T) -> bool {
    a > b
}

fn main() {
    println!("{} {}", is_first_bigger(2, 1), is_first_bigger("a", "b"));
}
~~~

This program gets one copy for ~i32~ and one for ~&str~. The copy for ~i32~ compares integers directly, with no lookup while the program runs.

The price is paid at build time and in the size of the executable. You do not pay it in speed, which is why you can use generics in the busiest part of a program.

Other languages make other trades.

| Language | When the body is checked | What runs |
| --- | --- | --- |
| Rust | once, against the bounds | one copy per type |
| C++ templates | when used with a type | one copy per type |
| Java | once | one copy that forgets the type |
| Python | while running | one function for anything |

Because C++ checks the body late, its errors can point deep inside a library. Python accepts anything and fails on the line that cannot cope.`,
question: 'A program calls `last` with a slice of `u8`, one of `String` and one more of `u8`. How many copies of `last` are compiled?',
options: ['One', 'Two', 'Three', 'None until the program runs'],
answer: 1,
explain: 'There is one copy for each distinct type. The second call with `u8` reuses the first copy.',
why: ['Each distinct type needs its own machine code.', null, 'Copies follow types, not calls.', 'All the copies are made by the compiler.'],
more: [
{ question: 'What does the program pay for using a generic with five types?', options: ['A table lookup on every call', 'A type check on every call', 'A longer build and a larger executable', 'A heap allocation per value'], answer: 2, explain: 'The copies are made while compiling, so running them costs nothing extra.', why: ['Each copy knows its type, so calls are direct.', 'Types are checked by the compiler, not while running.', null, 'Generics do not move values to the heap.'] }],
snippets: [
{ compiles: true, stdout: 'true false', code: String.raw`fn is_first_bigger<T: PartialOrd>(a: T, b: T) -> bool {
    a > b
}

fn main() {
    println!("{} {}", is_first_bigger(2, 1), is_first_bigger("a", "b"));
}` }] },

{ id: 'traits', bin: 'ch09_05_traits', title: 'Defining a trait', type: 'code', kind: 'step', difficulty: 4,
body: String.raw`A dashboard shows parcels, vans and lockers. Each must give a one-line summary, although they have nothing else in common.

A **trait** is a set of methods that a type promises to provide. It is close to an interface in Java or Go.

~~~rust
trait Speak {
    fn speak(&self) -> String;
}

struct Dog;

impl Speak for Dog {
    fn speak(&self) -> String {
        String::from("woof")
    }
}

fn main() {
    println!("{}", Dog.speak()); // woof
}
~~~

The ~trait~ block lists signatures and no data. The ~impl Speak for Dog~ block supplies the body for one type. Data lives in the ~struct~, the promise in the ~trait~, and each ~impl~ joins one of each.

An ~impl~ is a full promise. Leaving a method out gives an error:

~~~rust
trait Summary {
    fn summary(&self) -> String;
}

struct Build;

impl Summary for Build {}

fn main() {}
~~~

~~~text
error[E0046]: not all trait items implemented, missing: ${'`'}summary${'`'}
 --> src/main.rs:7:1
  |
2 |     fn summary(&self) -> String;
  |     ---------------------------- ${'`'}summary${'`'} from trait
...
7 | impl Summary for Build {}
  | ^^^^^^^^^^^^^^^^^^^^^^ missing ${'`'}summary${'`'} in implementation
~~~

| You want | Use |
| --- | --- |
| data | ~struct~ or ~enum~ |
| behaviour for one type | ~impl Type~ |
| behaviour shared by several types | ~trait~ |

Read the error as a contract that was only half signed. The message names the missing method and points at its declaration, so you know what to write. After that, the method is called like any other method.`,
task: ['The depot screen shows vans and lockers', '`Van` reads `van 3: full` or `van 3: loading`', '`Locker` reads `locker 12`'],
starterError: 'E0046',
starter: String.raw`trait Summary {
    fn summary(&self) -> String;
}

struct Van {
    id: u32,
    full: bool,
}

struct Locker {
    number: u32,
}

impl Summary for Van {}

fn main() {
    println!("{}", Van { id: 3, full: true }.summary());
    println!("{}", Locker { number: 12 }.summary());
}
`,
expected: 'van 3: full\nlocker 12',
tests: String.raw`#[test]
fn describes_vans() {
    assert_eq!(Van { id: 3, full: true }.summary(), "van 3: full");
    assert_eq!(Van { id: 4, full: false }.summary(), "van 4: loading");
}

#[test]
fn describes_lockers() {
    assert_eq!(Locker { number: 12 }.summary(), "locker 12");
}`,
solution: String.raw`trait Summary {
    fn summary(&self) -> String;
}

struct Van {
    id: u32,
    full: bool,
}

struct Locker {
    number: u32,
}

impl Summary for Van {
    fn summary(&self) -> String {
        let state = if self.full { "full" } else { "loading" };
        format!("van {}: {state}", self.id)
    }
}

impl Summary for Locker {
    fn summary(&self) -> String {
        format!("locker {}", self.number)
    }
}

fn main() {
    println!("{}", Van { id: 3, full: true }.summary());
    println!("{}", Locker { number: 12 }.summary());
}
`,
hint: 'Each type needs its own `impl Summary for ...` block with the method inside.',
wrong: [['"loading"', '"empty"']],
snippets: [
{ compiles: true, stdout: 'woof', code: String.raw`trait Speak {
    fn speak(&self) -> String;
}

struct Dog;

impl Speak for Dog {
    fn speak(&self) -> String {
        String::from("woof")
    }
}

fn main() {
    println!("{}", Dog.speak());
}` },
{ compiles: false, errorCode: 'E0046', code: String.raw`trait Summary {
    fn summary(&self) -> String;
}

struct Build;

impl Summary for Build {}

fn main() {}` }] },

{ id: 'trait-param', bin: 'ch09_06_using_traits', title: 'Using the promise', type: 'code', kind: 'step', difficulty: 4,
body: String.raw`A function can ask for any type that implements a trait:

~~~rust
fn shout<T: Speak>(animal: &T) {
    println!("{}!", animal.speak());
}
~~~

Given ~Dog~ and ~Cat~ types that both implement ~Speak~, the calls ~shout(&Dog)~ and ~shout(&Cat)~ both work. ~shout~ knows nothing about dogs or cats. The bound ~T: Speak~ is all it needs, and a type without that ~impl~ is refused at the call.

Each ~impl~ is its own block, apart from the type. So you can implement **your** trait for a type from the standard library, even a number:

~~~rust
trait Parity {
    fn parity(&self) -> &'static str;
}

impl Parity for u32 {
    fn parity(&self) -> &'static str {
        if self % 2 == 0 { "even" } else { "odd" }
    }
}

fn main() {
    println!("{}", 4u32.parity()); // even
}
~~~

Here ~self~ is the number. ~&'static str~ is the type of text written in the program, which the Lifetimes chapter explains.

In Java you cannot make an existing class implement a new interface, so you write a wrapper. Go lets you add methods only to types in your own package.

~~~predict
~Parity~ is implemented for ~u32~. Does ~4i64.parity()~ compile?
---
It does not, since each type needs its own ~impl~, and ~i64~ has none.
~~~`,
task: ['Couriers and hub names both appear in the scan log', 'Implement `Label` for `String`, giving `hub <name>`', 'Write `log_line`, which accepts any `Label` and returns `[<label>]`'],
starterError: 'E0308',
starter: String.raw`trait Label {
    fn label(&self) -> String;
}

struct Courier {
    id: u32,
}

impl Label for Courier {
    fn label(&self) -> String {
        format!("courier {}", self.id)
    }
}

fn log_line(item: &Courier) -> String {
    item.label()
}

fn main() {
    println!("{}", log_line(&Courier { id: 31 }));
}
`,
expected: '[courier 31]',
tests: String.raw`#[test]
fn logs_a_courier() {
    assert_eq!(log_line(&Courier { id: 31 }), "[courier 31]");
}

#[test]
fn logs_a_hub_name() {
    assert_eq!(log_line(&String::from("NORTH")), "[hub NORTH]");
}`,
solution: String.raw`trait Label {
    fn label(&self) -> String;
}

struct Courier {
    id: u32,
}

impl Label for Courier {
    fn label(&self) -> String {
        format!("courier {}", self.id)
    }
}

impl Label for String {
    fn label(&self) -> String {
        format!("hub {self}")
    }
}

fn log_line<T: Label>(item: &T) -> String {
    format!("[{}]", item.label())
}

fn main() {
    println!("{}", log_line(&Courier { id: 31 }));
}
`,
hint: 'One new `impl` block, and one type parameter with a bound on the function.',
wrong: [['format!("hub {self}")', 'self.to_string()']],
snippets: [
{ compiles: true, stdout: 'woof!\nmeow!', code: String.raw`trait Speak {
    fn speak(&self) -> String;
}

struct Dog;
struct Cat;

impl Speak for Dog {
    fn speak(&self) -> String {
        String::from("woof")
    }
}

impl Speak for Cat {
    fn speak(&self) -> String {
        String::from("meow")
    }
}

fn shout<T: Speak>(animal: &T) {
    println!("{}!", animal.speak());
}

fn main() {
    shout(&Dog);
    shout(&Cat);
}` },
{ compiles: true, stdout: 'even', code: String.raw`trait Parity {
    fn parity(&self) -> &'static str;
}

impl Parity for u32 {
    fn parity(&self) -> &'static str {
        if self % 2 == 0 { "even" } else { "odd" }
    }
}

fn main() {
    println!("{}", 4u32.parity());
}` },
{ compiles: false, errorCode: 'E0599', code: String.raw`trait Parity {
    fn parity(&self) -> u8;
}
impl Parity for u32 {
    fn parity(&self) -> u8 {
        0
    }
}
fn main() {
    4i64.parity();
}` }] },

{ id: 'trait-limits', bin: 'ch09_07_orphan_rule', title: 'Where a trait reaches', type: 'quiz', kind: 'step', difficulty: 4,
body: String.raw`You may implement a trait only when the trait or the type is defined in your crate. A **crate** is one library or program, as the Modules chapter explains. Without this rule, two libraries could implement ~Display~ for ~Vec~ in different ways, and your program could not choose.

Implementing a foreign trait for a foreign type gives E0117. To get round it, wrap the foreign type in your own struct and implement the trait for that.

A second rule concerns calls. A trait method can be called only where the trait is in scope. Inside one file you never notice. Once the trait lives in a module or a library, the caller needs a ~use~ line for it:

~~~rust
mod greet {
    pub trait Speak {
        fn speak(&self) -> String {
            String::from("woof")
        }
    }

    pub struct Dog;
    impl Speak for Dog {}
}

fn main() {
    println!("{}", greet::Dog.speak());
}
~~~

This fails with E0599, and the compiler's help suggests the import. Adding ~use greet::Speak;~ above ~main~ fixes it. This is why some libraries ask you to import a trait that your code never names again.

The rule also keeps things predictable. Two traits may each offer a ~speak~ method for ~Dog~, and the imports in a file decide which names are on the table.`,
question: 'Which of these can you not write in your own crate?',
options: ['Your trait for `Vec<u8>`', '`Display` for your struct', '`Display` for `Vec<u8>`', 'Your trait for your struct'],
answer: 2,
explain: 'Both `Display` and `Vec` come from the standard library, so neither is yours.',
why: ['The trait is yours, so this is allowed.', 'The type is yours, so this is allowed.', null, 'Both are yours, so this is allowed.'],
more: [
{ question: 'A method from a library trait is reported as not found, although the type implements the trait. What is the likely fix?', options: ['Add a `use` line for the trait', 'Implement the trait again', 'Wrap the type in a struct', 'Add `dyn` before the type'], answer: 0, explain: 'A trait method can be called only where the trait is in scope.', why: [null, 'A second `impl` of the same trait is refused.', 'Wrapping is for adding a foreign trait to a foreign type.', '`dyn` does not bring a method into scope.'] }],
snippets: [
{ compiles: false, errorCode: 'E0117', code: String.raw`impl std::fmt::Display for Vec<u8> {
    fn fmt(&self, _: &mut std::fmt::Formatter) -> std::fmt::Result {
        Ok(())
    }
}
fn main() {}` },
{ compiles: false, errorCode: 'E0599', code: String.raw`mod greet {
    pub trait Speak {
        fn speak(&self) -> String {
            String::from("woof")
        }
    }

    pub struct Dog;
    impl Speak for Dog {}
}

fn main() {
    println!("{}", greet::Dog.speak());
}` }] },

{ id: 'bounds', bin: 'ch09_08_joined_bounds', title: 'Joining bounds', type: 'code', kind: 'step', difficulty: 5,
body: String.raw`A generic function for an invoice must both compare two amounts and print one. One bound gives it ~>~ but no way to format the value. Use ~+~ to require several traits at once:

~~~rust
use std::fmt::Display;

fn show_max<T: Display + PartialOrd>(a: T, b: T) -> String {
    let m = if a > b { a } else { b };
    format!("max {m}")
}

fn main() {
    println!("{}", show_max(3, 8)); // max 8
}
~~~

The comparison needs ~PartialOrd~, and formatting with ~{}~ needs ~Display~. Take either bound away and one of those lines stops compiling. ~use std::fmt::Display;~ brings the trait name into scope, so that you can write it short.

A type without the ability is refused. Given ~fn log(item: impl Display)~ and a struct ~Price~ with no ~Display~:

~~~text
error[E0277]: ${'`'}Price${'`'} doesn't implement ${'`'}std::fmt::Display${'`'}
  --> src/main.rs:10:9
   |
10 |     log(Price);
   |     --- ^^^^^ unsatisfied trait bound
   |     |
   |     required by a bound introduced by this call
...
~~~

The error sits at the **call**, not inside ~log~. The label names the missing trait, and the carets show the argument that lacks it.

- Implement ~Display~ for ~Price~: choose this when the type has one natural text form.
- Pass a field or a formatted string: choose this when the text depends on the situation.`,
task: ['Idris prints the smaller of two amounts on an invoice', '`cheaper` returns `best: <value>` for the smaller one', 'Add the bounds it needs, so that numbers and text both work'],
starterError: 'E0369',
starter: String.raw`use std::fmt::Display;

fn cheaper<T: Display>(a: T, b: T) -> String {
    let low = if a < b { a } else { b };
    format!("best: {low}")
}

fn main() {
    println!("{}", cheaper(450, 300));
}
`,
expected: 'best: 300',
tests: String.raw`#[test]
fn picks_the_smaller_number() {
    assert_eq!(cheaper(450, 300), "best: 300");
    assert_eq!(cheaper(2.5, 3.0), "best: 2.5");
}

#[test]
fn works_on_text() {
    assert_eq!(cheaper("van", "bike"), "best: bike");
}`,
solution: String.raw`use std::fmt::Display;

fn cheaper<T: Display + PartialOrd>(a: T, b: T) -> String {
    let low = if a < b { a } else { b };
    format!("best: {low}")
}

fn main() {
    println!("{}", cheaper(450, 300));
}
`,
hint: 'The body does two things with the values, so it needs two traits.',
wrong: [['a < b', 'a > b']],
snippets: [
{ compiles: true, stdout: 'max 8', code: String.raw`use std::fmt::Display;

fn show_max<T: Display + PartialOrd>(a: T, b: T) -> String {
    let m = if a > b { a } else { b };
    format!("max {m}")
}

fn main() {
    println!("{}", show_max(3, 8));
}` },
{ compiles: false, errorCode: 'E0277', code: String.raw`use std::fmt::Display;

struct Price;

fn log(item: impl Display) {
    println!("{item}");
}

fn main() {
    log(Price);
}` }] },

{ id: 'where-clause', bin: 'ch09_09_where', title: 'where and impl Trait', type: 'quiz', kind: 'step', difficulty: 5,
body: String.raw`With several parameters, the angle brackets get crowded. A ~where~ clause moves the bounds below the signature:

~~~rust
use std::fmt::Display;

fn pair<K, V>(key: K, value: V) -> String
where
    K: Display,
    V: Display,
{
    format!("{key}={value}")
}

fn main() {
    println!("{}", pair("a", 1)); // a=1
}
~~~

The two parameters may be different types, here text and a number. The meaning is the same as writing the bounds inside the brackets.

When a type appears only once, there is a shorter form. In ~fn log(item: impl Display)~, the parameter means "some type that implements ~Display~". The compiler still builds one copy per type.

| Form | Use it when |
| --- | --- |
| ~impl Trait~ | one simple parameter |
| ~<T: Trait>~ | two parameters must be the same type |
| ~where~ | several bounds or long names |

The signature is a contract. The compiler checks each caller against the bounds, and checks the body against them, separately. A change inside the body cannot silently demand more from callers. Go constraints work similarly, while C++ templates often reveal their demands only through errors.`,
question: 'With `fn f<T: Display>(a: T, b: T)`, what does the call `f(1, "x")` do?',
options: ['Works, since both are `Display`', 'Turns 1 into text', 'Compile error E0308', 'Panics when printing'],
answer: 2,
explain: 'One `T` stands for one type. Two different types need two parameters, such as `<A, B>`.',
why: ['One `T` stands for one type, and these two differ.', 'Rust never turns a number into text on its own.', null, 'The problem is found while compiling, so nothing runs.'],
more: [
{ question: '`fn same<T: Display>(a: T, b: T)` is called as `same(1, 2u64)`. What type is `T`?', options: ['`u64`', '`i32`', 'Both, with two copies', 'It does not compile'], answer: 0, explain: 'The literal 1 has no fixed type yet, so it takes the type of the other argument.', why: [null, '`i32` is only the default when nothing else decides.', 'One call has one `T`.', 'The literal can become a `u64`.'] }],
snippets: [
{ compiles: true, stdout: 'a=1', code: String.raw`use std::fmt::Display;

fn pair<K, V>(key: K, value: V) -> String
where
    K: Display,
    V: Display,
{
    format!("{key}={value}")
}

fn main() {
    println!("{}", pair("a", 1));
}` },
{ compiles: false, errorCode: 'E0308', code: String.raw`fn f<T: std::fmt::Display>(a: T, b: T) {}
fn main() {
    f(1, "x");
}` },
{ compiles: true, stdout: '8', code: String.raw`fn same<T: std::fmt::Display>(_a: T, _b: T) {
    println!("{}", size_of::<T>());
}
fn main() {
    same(1, 2u64);
}` }] },

{ id: 'as-ref', bin: 'ch09_23_as_ref', title: 'Borrowing as str with AsRef', type: 'code', kind: 'step', difficulty: 5,
body: String.raw`A parameter of type ~&str~ already accepts a borrowed ~String~. A list is different: a ~&[String]~ is not a ~&[&str]~, so a function written for one refuses the other.

The bound ~AsRef<str>~ means "can lend itself as a ~&str~". Both ~String~ and ~&str~ implement it, and ~as_ref()~ gives the borrowed view:

~~~rust
fn initials<S: AsRef<str>>(names: &[S]) -> String {
    let mut out = String::new();
    for name in names {
        out.extend(name.as_ref().chars().take(1));
    }
    out
}

fn main() {
    let owned = vec![String::from("Ann"), String::from("Bo")];
    println!("{}", initials(&owned)); // AB
    println!("{}", initials(&["Cy", "Di"])); // CD
}
~~~

Nothing is copied or allocated by ~as_ref~. That is the point of the trait: a cheap reference from a reference.

Compare it with ~impl Into<String>~. ~Into~ consumes the argument and hands you an owned ~String~, which suits a function that stores the value. ~AsRef~ suits a function that only reads it.

The same idea works for file paths. A parameter of type ~impl AsRef<Path>~ accepts a ~&str~, a ~String~ or a ~PathBuf~, and this is why opening a file is so flexible.

A generic signature is harder to read and compiles a copy for each type. When the function takes one piece of text to read, plain ~&str~ is simpler and better.`,
task: ['Pim has codes as `String` values from the database and as literals in tests', 'Change `count_local` so that it accepts a slice of either', 'It counts the codes that start with `LOC-`'],
starterError: 'E0308',
starter: String.raw`fn count_local(codes: &[String]) -> usize {
    codes.iter().filter(|c| c.starts_with("LOC-")).count()
}

fn main() {
    println!("{}", count_local(&["LOC-17", "CL-4821"]));
}
`,
expected: '1',
tests: String.raw`#[test]
fn accepts_literals() {
    assert_eq!(count_local(&["LOC-1", "CL-2", "LOC-3"]), 2);
}

#[test]
fn accepts_owned_text() {
    let codes = vec![String::from("CL-1"), String::from("LOC-2")];
    assert_eq!(count_local(&codes), 1);
}

#[test]
fn only_the_start_counts() {
    assert_eq!(count_local(&["CL-LOC-1", "LOCKER-2"]), 0);
}`,
solution: String.raw`fn count_local<S: AsRef<str>>(codes: &[S]) -> usize {
    codes.iter().filter(|c| c.as_ref().starts_with("LOC-")).count()
}

fn main() {
    println!("{}", count_local(&["LOC-17", "CL-4821"]));
}
`,
hint: 'Give the item type a parameter with a bound, and ask each item for its text before you test it.',
wrong: [['starts_with("LOC-")', 'contains("LOC")']],
snippets: [
{ compiles: true, stdout: 'AB\nCD', code: String.raw`fn initials<S: AsRef<str>>(names: &[S]) -> String {
    let mut out = String::new();
    for name in names {
        out.extend(name.as_ref().chars().take(1));
    }
    out
}

fn main() {
    let owned = vec![String::from("Ann"), String::from("Bo")];
    println!("{}", initials(&owned));
    println!("{}", initials(&["Cy", "Di"]));
}` },
{ compiles: true, stdout: 'true true true', code: String.raw`use std::path::{Path, PathBuf};

fn has_name(path: impl AsRef<Path>) -> bool {
    path.as_ref().file_name().is_some()
}

fn main() {
    println!("{} {} {}", has_name("a.txt"), has_name(String::from("b")), has_name(PathBuf::from("c")));
}` }] },

{ id: 'impl-bounds', bin: 'ch09_10_bounded_impl', title: 'Methods for some types', type: 'code', kind: 'step', difficulty: 5,
tip: "Leave bounds off the struct even when you derive traits. A derive adds the bound it needs by itself, and only to its own impl. Source: Rust API Guidelines, C-STRUCT-BOUNDS.",
body: String.raw`A bound can also limit which versions of a type get a method. The struct below accepts any ~T~, but only offers ~largest~ when ~T~ can be ordered and copied:

~~~rust
struct Pair<T>(T, T);

impl<T> Pair<T> {
    fn swapped(self) -> Pair<T> {
        Pair(self.1, self.0)
    }
}

impl<T: PartialOrd + Copy> Pair<T> {
    fn largest(&self) -> T {
        if self.0 > self.1 { self.0 } else { self.1 }
    }
}

fn main() {
    let p = Pair(2, 7);
    let top = p.largest();
    println!("{top} {}", p.swapped().1); // 7 2
}
~~~

~Pair<T>(T, T)~ is a **tuple struct**: its fields have numbers, ~.0~ and ~.1~, and no names.

~Pair<String>~ still exists and can be swapped, but it has no ~largest~, because ~String~ is not ~Copy~. Ask for a bound only on the methods that use it. A bound placed on the struct itself would have to be repeated on every ~impl~.

The standard library does this often. A ~Vec<T>~ can hold anything, while ~sort~ appears only when the items have an order, and ~contains~ only when they can be compared for equality.

A bounded block changes nothing about the struct. It only says which methods exist for which types, and the compiler checks that at each call. The error for a missing method is E0599.`,
task: ['A `Crate` holds the items of one stop', 'Every crate has `count`', 'Only crates of items that can be added with `sum` offer `total`, and here that means `u32`-like numbers'],
starterError: 'E0599',
starter: String.raw`struct Crate<T>(Vec<T>);

impl<T> Crate<T> {
    fn count(&self) -> usize {
        self.0.len()
    }
}

fn main() {
    let c = Crate(vec![200, 300]);
    println!("{} {}", c.count(), c.total());
}
`,
expected: '2 500',
tests: String.raw`#[test]
fn counts_anything() {
    assert_eq!(Crate(vec!["a", "b", "c"]).count(), 3);
}

#[test]
fn adds_numbers() {
    let small: Crate<u32> = Crate(vec![200, 300]);
    let large: Crate<u64> = Crate(vec![5_000_000_000, 1]);
    assert_eq!(small.total(), 500);
    assert_eq!(large.total(), 5_000_000_001);
}`,
solution: String.raw`use std::iter::Sum;

struct Crate<T>(Vec<T>);

impl<T> Crate<T> {
    fn count(&self) -> usize {
        self.0.len()
    }
}

impl<T: Copy + Sum<T>> Crate<T> {
    fn total(&self) -> T {
        self.0.iter().copied().sum()
    }
}

fn main() {
    let c = Crate(vec![200, 300]);
    println!("{} {}", c.count(), c.total());
}
`,
hint: 'Write a second `impl` block with the bound `Copy + std::iter::Sum<T>`, and use `copied` before `sum`.',
wrong: [['self.0.iter().copied().sum()', 'self.0.iter().copied().take(1).sum()']],
snippets: [
{ compiles: true, stdout: '7 2', code: String.raw`struct Pair<T>(T, T);

impl<T> Pair<T> {
    fn swapped(self) -> Pair<T> {
        Pair(self.1, self.0)
    }
}

impl<T: PartialOrd + Copy> Pair<T> {
    fn largest(&self) -> T {
        if self.0 > self.1 { self.0 } else { self.1 }
    }
}

fn main() {
    let p = Pair(2, 7);
    let top = p.largest();
    println!("{top} {}", p.swapped().1);
}` }] },

{ id: 'defaults', bin: 'ch09_11_defaults', title: 'Default methods', type: 'code', kind: 'step', difficulty: 4,
body: String.raw`Five notification types each need a ~greeting~, and four of them build it the same way from a name. A trait method may come with a **default** body. Implementers receive it without writing anything, and may replace it.

~~~rust
trait Named {
    fn name(&self) -> String;

    fn hello(&self) -> String {
        format!("hello, {}", self.name())
    }
}

struct Bot;
impl Named for Bot {
    fn name(&self) -> String {
        String::from("bot")
    }
}

fn main() {
    println!("{}", Bot.hello()); // hello, bot
}
~~~

~Bot~ writes only ~name~. Calling ~Bot.hello()~ runs the default, which calls ~Bot~'s own ~name~. Another type could override ~hello~ and get its own greeting. A default may call methods that have no body yet, because they will exist on every implementer.

It may also call methods of another trait, if you require that trait after a colon:

~~~rust
use std::fmt::Display;

trait Tagged: Display {
    fn tag(&self) -> String {
        format!("[{self}]")
    }
}

impl Tagged for u32 {}

fn main() {
    println!("{}", 7u32.tag()); // [7]
}
~~~

~Display~ is a **supertrait** of ~Tagged~ here: only types that have ~Display~ can implement ~Tagged~.

A default suits behaviour that follows from the required methods, where one body serves nearly every type. It is a poor idea when it only silences the compiler. A ~price~ that returns 0 unless overridden lets a new type ship for free, and nothing warns you. When forgetting the method would be a bug, leave the body out.

Java has default methods in interfaces too. Go has no defaults, so you embed a helper type.`,
task: ['Couriers, vans and lockers announce themselves on the depot radio', 'Give `announce` a default of `<name> ready`', 'A locker says `<name> open` in place of that'],
starterError: 'E0046',
starter: String.raw`trait Radio {
    fn name(&self) -> String;
    fn announce(&self) -> String;
}

struct Van(u32);
struct Locker(u32);

impl Radio for Van {
    fn name(&self) -> String {
        format!("van {}", self.0)
    }
}

impl Radio for Locker {
    fn name(&self) -> String {
        format!("locker {}", self.0)
    }
}

fn main() {
    println!("{}, {}", Van(2).announce(), Locker(9).announce());
}
`,
expected: 'van 2 ready, locker 9 open',
tests: String.raw`#[test]
fn a_van_uses_the_default() {
    assert_eq!(Van(2).announce(), "van 2 ready");
}

#[test]
fn a_locker_overrides_it() {
    assert_eq!(Locker(9).announce(), "locker 9 open");
}`,
solution: String.raw`trait Radio {
    fn name(&self) -> String;
    fn announce(&self) -> String {
        format!("{} ready", self.name())
    }
}

struct Van(u32);
struct Locker(u32);

impl Radio for Van {
    fn name(&self) -> String {
        format!("van {}", self.0)
    }
}

impl Radio for Locker {
    fn name(&self) -> String {
        format!("locker {}", self.0)
    }

    fn announce(&self) -> String {
        format!("{} open", self.name())
    }
}

fn main() {
    println!("{}, {}", Van(2).announce(), Locker(9).announce());
}
`,
hint: 'The body goes in the trait. One `impl` block then replaces it.',
wrong: [['{} open', '{} ready']],
snippets: [
{ compiles: true, stdout: '[7]', code: String.raw`use std::fmt::Display;

trait Tagged: Display {
    fn tag(&self) -> String {
        format!("[{self}]")
    }
}

impl Tagged for u32 {}

fn main() {
    println!("{}", 7u32.tag());
}` },
{ compiles: true, stdout: 'hello, bot\nbeep, r2', code: String.raw`trait Named {
    fn name(&self) -> String;

    fn hello(&self) -> String {
        format!("hello, {}", self.name())
    }
}

struct Bot;
impl Named for Bot {
    fn name(&self) -> String {
        String::from("bot")
    }
}

struct Droid;
impl Named for Droid {
    fn name(&self) -> String {
        String::from("r2")
    }

    fn hello(&self) -> String {
        format!("beep, {}", self.name())
    }
}

fn main() {
    println!("{}", Bot.hello());
    println!("{}", Droid.hello());
}` }] },

{ id: 'std-traits', bin: 'ch09_12_std_traits', title: 'Standard traits', type: 'code', kind: 'step', difficulty: 5,
tip: "Start conversion names with `as_` when they are free, `to_` when they do work, and `into_` when they consume the value. Readers then know the cost from the name. Source: Rust API Guidelines, C-CONV.",
body: String.raw`The standard library is made of traits. Implement one and your type works with the rest of the language.

| Trait | Enables |
| --- | --- |
| ~Display~ | ~{}~ and ~to_string()~ |
| ~Default~ | ~T::default()~ |
| ~Add~ | ~a + b~ |
| ~Iterator~ | ~for~ loops and adapters |

~~~rust
use std::ops::Add;

struct Point {
    x: i32,
    y: i32,
}

impl Add for Point {
    type Output = Point;

    fn add(self, other: Point) -> Point {
        Point { x: self.x + other.x, y: self.y + other.y }
    }
}

fn main() {
    let p = Point { x: 1, y: 2 } + Point { x: 3, y: 4 };
    println!("({}, {})", p.x, p.y); // (4, 6)
}
~~~

~type Output = Point;~ is an **associated type**: a type that the implementer fills in. Here it says what ~+~ produces.

Some standard traits can be written for you. ~#[derive(Default)]~ builds ~default()~ from the default of every field, which is 0 for numbers and empty for text and lists:

~~~rust
#[derive(Default)]
struct Settings {
    retries: u32,
    name: String,
}
~~~

~Display~ and ~Add~ cannot be derived from the standard library, because only you know how the type should print or what adding two of them means.

Implementing a standard trait is worth it when the meaning is obvious to a reader. Adding two amounts of money makes sense. Adding two parcels does not, so write a method with a clear name in that case.`,
task: ['Idris adds up invoice lines of one customer', 'Implement `Add` for `Money`, and derive `Default` so that a new total starts at zero'],
starterError: 'E0369',
starter: String.raw`#[derive(Debug, Clone, Copy, PartialEq)]
struct Money {
    cents: u64,
}

fn total(lines: &[Money]) -> Money {
    lines.iter().fold(Money { cents: 0 }, |sum, &line| sum + line)
}

fn main() {
    println!("{:?}", total(&[Money { cents: 250 }, Money { cents: 100 }]));
}
`,
expected: 'Money { cents: 350 }',
tests: String.raw`#[test]
fn adds_lines() {
    let lines = [Money { cents: 250 }, Money { cents: 100 }];
    assert_eq!(total(&lines), Money { cents: 350 });
}

#[test]
fn starts_at_zero() {
    assert_eq!(total(&[]), Money::default());
    assert_eq!(Money::default().cents, 0);
}`,
solution: String.raw`use std::ops::Add;

#[derive(Debug, Clone, Copy, PartialEq, Default)]
struct Money {
    cents: u64,
}

impl Add for Money {
    type Output = Money;

    fn add(self, other: Money) -> Money {
        Money { cents: self.cents + other.cents }
    }
}

fn total(lines: &[Money]) -> Money {
    lines.iter().fold(Money::default(), |sum, &line| sum + line)
}

fn main() {
    println!("{:?}", total(&[Money { cents: 250 }, Money { cents: 100 }]));
}
`,
hint: '`Add` needs an `Output` type and a method `add` that builds a new value.',
wrong: [['self.cents + other.cents', 'self.cents']],
snippets: [
{ compiles: true, stdout: '(4, 6)', code: String.raw`use std::ops::Add;

struct Point {
    x: i32,
    y: i32,
}

impl Add for Point {
    type Output = Point;

    fn add(self, other: Point) -> Point {
        Point { x: self.x + other.x, y: self.y + other.y }
    }
}

fn main() {
    let p = Point { x: 1, y: 2 } + Point { x: 3, y: 4 };
    println!("({}, {})", p.x, p.y);
}` },
{ compiles: true, stdout: '0 true', code: String.raw`#[derive(Default)]
struct Settings {
    retries: u32,
    name: String,
}

fn main() {
    let s = Settings::default();
    println!("{} {}", s.retries, s.name.is_empty());
}` }] },

{ id: 'from-str', bin: 'ch09_19_from_str', title: 'parse for your own type', type: 'code', kind: 'step', difficulty: 5,
body: String.raw`You call ~"80".parse::<u16>()~ to read a number. ~parse~ is not limited to the types of the standard library. It works for every type that implements the ~FromStr~ trait, including yours.

The trait asks for two things. ~type Err~ names the error type, and ~from_str~ builds the value from a ~&str~ or explains why it cannot:

~~~rust
use std::num::ParseIntError;
use std::str::FromStr;

#[derive(Debug)]
struct Bay(u32);

impl FromStr for Bay {
    type Err = ParseIntError;

    fn from_str(s: &str) -> Result<Self, Self::Err> {
        let number = s.trim().parse()?;
        Ok(Bay(number))
    }
}

fn main() {
    println!("{:?}", " 12 ".parse::<Bay>()); // Ok(Bay(12))
    println!("{}", "x".parse::<Bay>().is_err()); // true
}
~~~

~Self~ means the type of this ~impl~ block, here ~Bay~. ~Self::Err~ is the associated type chosen above.

You write ~from_str~, and callers usually write ~parse~. Both the turbofish and a type annotation, such as ~let bay: Result<Bay, _>~, tell ~parse~ what to build.

The input often comes from a file or a person, so return an ~Err~ for bad text. An ~unwrap~ inside ~from_str~ would turn a typing mistake into a crash, and the caller could not stop it.

Choose ~FromStr~ when the type has one obvious text form. When there are several formats, functions with clear names say which one they read.`,
task: ['The scanners send lines such as `CL-4821@NORTH`', 'Implement `FromStr` for `Scan`, with `ScanError` as the error type', 'A line without `@` is `NoAt`, and an empty code or hub is `Empty`'],
starterError: 'E0277',
starter: String.raw`use std::str::FromStr;

#[derive(Debug, PartialEq)]
struct Scan {
    code: String,
    hub: String,
}

#[derive(Debug, PartialEq)]
enum ScanError {
    NoAt,
    Empty,
}

fn main() {
    println!("{:?}", "CL-4821@NORTH".parse::<Scan>());
}
`,
expected: 'Ok(Scan { code: "CL-4821", hub: "NORTH" })',
tests: String.raw`#[test]
fn reads_a_line() {
    let scan: Scan = "LOC-17@EAST".parse().unwrap();
    assert_eq!(scan, Scan { code: "LOC-17".to_string(), hub: "EAST".to_string() });
}

#[test]
fn needs_an_at_sign() {
    assert_eq!("CL-4821".parse::<Scan>(), Err(ScanError::NoAt));
    assert_eq!("".parse::<Scan>(), Err(ScanError::NoAt));
}

#[test]
fn rejects_empty_parts() {
    assert_eq!("@NORTH".parse::<Scan>(), Err(ScanError::Empty));
    assert_eq!("CL-4821@".parse::<Scan>(), Err(ScanError::Empty));
}`,
solution: String.raw`use std::str::FromStr;

#[derive(Debug, PartialEq)]
struct Scan {
    code: String,
    hub: String,
}

#[derive(Debug, PartialEq)]
enum ScanError {
    NoAt,
    Empty,
}

impl FromStr for Scan {
    type Err = ScanError;

    fn from_str(s: &str) -> Result<Self, Self::Err> {
        let (code, hub) = s.split_once('@').ok_or(ScanError::NoAt)?;
        if code.is_empty() || hub.is_empty() {
            return Err(ScanError::Empty);
        }
        Ok(Scan { code: code.to_string(), hub: hub.to_string() })
    }
}

fn main() {
    println!("{:?}", "CL-4821@NORTH".parse::<Scan>());
}
`,
hint: '`split_once` gives an `Option`, and `ok_or` turns it into the `Result` that `?` needs.',
wrong: [['code.is_empty() || hub.is_empty()', 'code.is_empty() && hub.is_empty()'], ['code: code.to_string(), hub: hub.to_string()', 'code: hub.to_string(), hub: code.to_string()']],
snippets: [
{ compiles: true, stdout: 'Ok(Bay(12))\ntrue', code: String.raw`use std::num::ParseIntError;
use std::str::FromStr;

#[derive(Debug)]
struct Bay(u32);

impl FromStr for Bay {
    type Err = ParseIntError;

    fn from_str(s: &str) -> Result<Self, Self::Err> {
        let number = s.trim().parse()?;
        Ok(Bay(number))
    }
}

fn main() {
    println!("{:?}", " 12 ".parse::<Bay>());
    println!("{}", "x".parse::<Bay>().is_err());
}` }] },

{ id: 'try-from', bin: 'ch09_20_try_from', title: 'Conversions that can fail', type: 'code', kind: 'step', difficulty: 5,
body: String.raw`You already call ~u8::try_from(n)~ to shrink a number. It comes from the ~TryFrom~ trait, and you can implement that trait for your own types.

~From~ promises that every input gives a value. When some inputs have no sensible value, use ~TryFrom~. It has an associated type ~Error~ and returns a ~Result~:

~~~rust
#[derive(Debug)]
struct Percent(u32);

impl TryFrom<u32> for Percent {
    type Error = String;

    fn try_from(n: u32) -> Result<Self, Self::Error> {
        if n > 100 {
            return Err(format!("{n} is over 100"));
        }
        Ok(Percent(n))
    }
}

fn main() {
    let a = Percent::try_from(40);
    let b: Result<Percent, String> = 140.try_into();
    println!("{a:?} {b:?}");
}
~~~

The second call uses ~try_into~, which you did not write. Every ~TryFrom~ implementation gives you the matching ~TryInto~, just as ~From~ gives you ~Into~. The annotation on ~b~ says which type you want.

A check inside the conversion means that a ~Percent~ made this way is in range. Code that receives one does not need to check again, as long as other code cannot build it directly. Privacy, in the Modules chapter, enforces that.

| You have | Write |
| --- | --- |
| a conversion that always works | ~From~ |
| one input that may be refused | ~TryFrom~ |
| several inputs, or a choice to explain | a named function such as ~from_grams~ |`,
task: ['Noor receives the stage of a parcel from old scanners as a number', 'Implement `TryFrom<u32>` for `Stage`: 1 is `Received`, 2 is `Sorted` and 3 is `Delivered`', 'Any other number is returned as the error'],
starterError: 'E0277',
starter: String.raw`#[derive(Debug, PartialEq)]
enum Stage {
    Received,
    Sorted,
    Delivered,
}

fn main() {
    let stage: Result<Stage, u32> = 2u32.try_into();
    println!("{stage:?}");
}
`,
expected: 'Ok(Sorted)',
tests: String.raw`#[test]
fn reads_the_known_numbers() {
    assert_eq!(Stage::try_from(1), Ok(Stage::Received));
    assert_eq!(Stage::try_from(2), Ok(Stage::Sorted));
    assert_eq!(Stage::try_from(3), Ok(Stage::Delivered));
}

#[test]
fn returns_the_bad_number() {
    assert_eq!(Stage::try_from(0), Err(0));
    assert_eq!(Stage::try_from(4), Err(4));
}`,
solution: String.raw`#[derive(Debug, PartialEq)]
enum Stage {
    Received,
    Sorted,
    Delivered,
}

impl TryFrom<u32> for Stage {
    type Error = u32;

    fn try_from(n: u32) -> Result<Self, Self::Error> {
        match n {
            1 => Ok(Stage::Received),
            2 => Ok(Stage::Sorted),
            3 => Ok(Stage::Delivered),
            other => Err(other),
        }
    }
}

fn main() {
    let stage: Result<Stage, u32> = 2u32.try_into();
    println!("{stage:?}");
}
`,
hint: 'The error type is the number itself. A `match` with a last arm that binds the value covers the rest.',
wrong: [['other => Err(other),', '_ => Ok(Stage::Delivered),'], ['1 => Ok(Stage::Received),', '0 | 1 => Ok(Stage::Received),']],
snippets: [
{ compiles: true, stdout: 'Ok(Percent(40)) Err("140 is over 100")', code: String.raw`#[derive(Debug)]
struct Percent(u32);

impl TryFrom<u32> for Percent {
    type Error = String;

    fn try_from(n: u32) -> Result<Self, Self::Error> {
        if n > 100 {
            return Err(format!("{n} is over 100"));
        }
        Ok(Percent(n))
    }
}

fn main() {
    let a = Percent::try_from(40);
    let b: Result<Percent, String> = 140.try_into();
    println!("{a:?} {b:?}");
}` }] },

{ id: 'map-keys', bin: 'ch09_21_map_keys', title: 'Your type as a map key', type: 'code', kind: 'step', difficulty: 5,
body: String.raw`A ~HashMap~ key must implement ~Eq~ and ~Hash~. A struct of your own has neither until you ask:

~~~rust
use std::collections::HashMap;

struct Bay(u32);

fn main() {
    let mut load: HashMap<Bay, u32> = HashMap::new();
    load.insert(Bay(3), 40);
}
~~~

~~~text
error[E0599]: the method ${'`'}insert${'`'} exists for struct ${'`'}HashMap<Bay, u32>${'`'}, but its trait bounds were not satisfied
 --> src/main.rs:7:10
  |
3 | struct Bay(u32);
  | ---------- doesn't satisfy ${'`'}Bay: Eq${'`'} or ${'`'}Bay: Hash${'`'}
...
7 |     load.insert(Bay(3), 40);
  |          ^^^^^^
...
~~~

~#[derive(PartialEq, Eq, Hash)]~ fixes it, if every field has these traits. ~Eq~ has no methods. It promises that every value equals itself.

The map uses the hash to decide where to look, and ~==~ to confirm the match. So **equal keys must have equal hashes**. The derives agree with each other. If you write ~PartialEq~ by hand, write ~Hash~ by hand too, over the same information. Here two couriers are equal when their ids match:

~~~rust
impl PartialEq for Courier {
    fn eq(&self, other: &Self) -> bool {
        self.id == other.id
    }
}

impl Eq for Courier {}

impl Hash for Courier {
    fn hash<H: Hasher>(&self, state: &mut H) {
        self.id.hash(state);
    }
}
~~~

A derived ~Hash~ would include the name, and a renamed courier could be missed in the map. The compiler cannot detect that.

A ~BTreeMap~ does not hash its keys. It keeps them sorted, so it asks for ~Ord~ in place of ~Eq~ and ~Hash~.`,
task: ['Pim counts questions per tracking code, and customers type codes in any case', '`Code` already compares without regard to case', 'Make it work as a `HashMap` key'],
starterError: 'E0277',
starter: String.raw`use std::collections::HashMap;
use std::hash::{Hash, Hasher};

#[derive(Debug)]
struct Code(String);

impl PartialEq for Code {
    fn eq(&self, other: &Self) -> bool {
        self.0.eq_ignore_ascii_case(&other.0)
    }
}

fn count(codes: &[&str]) -> HashMap<Code, u32> {
    let mut seen = HashMap::new();
    for code in codes {
        *seen.entry(Code(code.to_string())).or_insert(0) += 1;
    }
    seen
}

fn main() {
    println!("{}", count(&["CL-1", "cl-1", "CL-2"]).len());
}
`,
expected: '2',
tests: String.raw`fn hash_of(text: &str) -> u64 {
    let mut state = std::collections::hash_map::DefaultHasher::new();
    Code(text.to_string()).hash(&mut state);
    state.finish()
}

#[test]
fn equal_codes_hash_equally() {
    assert_eq!(hash_of("CL-4821"), hash_of("cl-4821"));
    assert_eq!(hash_of("Loc-17"), hash_of("lOC-17"));
}

#[test]
fn counts_each_code_once() {
    let seen = count(&["CL-1", "CL-2", "CL-1"]);
    assert_eq!(seen.len(), 2);
    assert_eq!(seen[&Code("CL-1".to_string())], 2);
}

#[test]
fn different_codes_hash_apart() {
    assert_ne!(hash_of("CL-1"), hash_of("CL-2"));
}`,
solution: String.raw`use std::collections::HashMap;
use std::hash::{Hash, Hasher};

#[derive(Debug)]
struct Code(String);

impl PartialEq for Code {
    fn eq(&self, other: &Self) -> bool {
        self.0.eq_ignore_ascii_case(&other.0)
    }
}

impl Eq for Code {}

impl Hash for Code {
    fn hash<H: Hasher>(&self, state: &mut H) {
        self.0.to_ascii_uppercase().hash(state);
    }
}

fn count(codes: &[&str]) -> HashMap<Code, u32> {
    let mut seen = HashMap::new();
    for code in codes {
        *seen.entry(Code(code.to_string())).or_insert(0) += 1;
    }
    seen
}

fn main() {
    println!("{}", count(&["CL-1", "cl-1", "CL-2"]).len());
}
`,
hint: 'Two spellings of one code must feed the same data to the hasher. Bring the text to one case first.',
wrong: [['self.0.to_ascii_uppercase().hash(state);', 'self.0.hash(state);']],
snippets: [
{ compiles: false, errorCode: 'E0599', code: String.raw`use std::collections::HashMap;

struct Bay(u32);

fn main() {
    let mut load: HashMap<Bay, u32> = HashMap::new();
    load.insert(Bay(3), 40);
}` },
{ compiles: true, stdout: 'Some(5)', code: String.raw`use std::collections::HashMap;
use std::hash::{Hash, Hasher};

struct Courier {
    id: u32,
    name: String,
}

impl PartialEq for Courier {
    fn eq(&self, other: &Self) -> bool {
        self.id == other.id
    }
}

impl Eq for Courier {}

impl Hash for Courier {
    fn hash<H: Hasher>(&self, state: &mut H) {
        self.id.hash(state);
    }
}

fn main() {
    let mut runs = HashMap::new();
    runs.insert(Courier { id: 31, name: String::from("Ann") }, 5);
    let renamed = Courier { id: 31, name: String::from("Anne") };
    println!("{:?}", runs.get(&renamed));
    let _ = renamed.name;
}` }] },

{ id: 'own-order', bin: 'ch09_22_own_order', title: 'Deciding what comes first', type: 'code', kind: 'step', difficulty: 6,
body: String.raw`~sort~ needs ~Ord~. When you derive it, the compiler picks the order from the source text. A struct compares its fields **top to bottom**, and a later field counts only when the earlier ones are equal. Enum variants follow the order of declaration, so the first one is the smallest.

~~~rust
#[derive(Debug, PartialEq, Eq, PartialOrd, Ord)]
enum Size {
    Small,
    Large,
}

fn main() {
    println!("{}", Size::Small < Size::Large); // true
    println!("{}", (1, "b") < (2, "a")); // true
}
~~~

Tuples compare the same way as struct fields. Moving a line in a struct can therefore change how your program sorts, with no error.

When the rule differs from the layout, write it yourself:

~~~rust
impl Ord for Parcel {
    fn cmp(&self, other: &Self) -> Ordering {
        self.city
            .cmp(&other.city)
            .then_with(|| self.grams.cmp(&other.grams))
    }
}

impl PartialOrd for Parcel {
    fn partial_cmp(&self, other: &Self) -> Option<Ordering> {
        Some(self.cmp(other))
    }
}
~~~

~Ord~ requires ~PartialOrd~, and the two must give the same answer. Calling ~cmp~ from ~partial_cmp~ keeps one rule in one place. They should agree with ~==~ as well, so compare every field that equality looks at.

To turn one comparison around, call ~reverse()~ on the ~Ordering~ it returns. Where you call it matters, because it flips only what stands before it in the chain.`,
task: ['Mara sorts the pick list with a plain `sort()`', 'The highest `priority` comes first', 'Tickets with equal priority go by `code` from A to Z'],
starter: String.raw`use std::cmp::Ordering;

#[derive(Debug, PartialEq, Eq, PartialOrd, Ord)]
struct Ticket {
    code: String,
    priority: u8,
}

fn main() {
    let mut list = vec![
        Ticket { code: "CL-1".to_string(), priority: 1 },
        Ticket { code: "CL-2".to_string(), priority: 9 },
    ];
    list.sort();
    println!("{}", list[0].code);
}
`,
expected: 'CL-2',
tests: String.raw`fn sorted(rows: &[(&str, u8)]) -> Vec<String> {
    let mut list: Vec<Ticket> = rows
        .iter()
        .map(|&(code, priority)| Ticket { code: code.to_string(), priority })
        .collect();
    list.sort();
    list.into_iter().map(|t| t.code).collect()
}

#[test]
fn urgent_first() {
    assert_eq!(sorted(&[("a", 1), ("b", 3), ("c", 2)]), ["b", "c", "a"]);
}

#[test]
fn ties_go_by_code() {
    assert_eq!(sorted(&[("c", 5), ("a", 5), ("d", 9), ("b", 5)]), ["d", "a", "b", "c"]);
}

#[test]
fn comparisons_agree() {
    let low = Ticket { code: "a".to_string(), priority: 1 };
    let high = Ticket { code: "b".to_string(), priority: 2 };
    assert_eq!(high.cmp(&low), Ordering::Less);
    assert_eq!(high.partial_cmp(&low), Some(Ordering::Less));
}`,
solution: String.raw`use std::cmp::Ordering;

#[derive(Debug, PartialEq, Eq)]
struct Ticket {
    code: String,
    priority: u8,
}

impl Ord for Ticket {
    fn cmp(&self, other: &Self) -> Ordering {
        self.priority
            .cmp(&other.priority)
            .reverse()
            .then_with(|| self.code.cmp(&other.code))
    }
}

impl PartialOrd for Ticket {
    fn partial_cmp(&self, other: &Self) -> Option<Ordering> {
        Some(self.cmp(other))
    }
}

fn main() {
    let mut list = vec![
        Ticket { code: "CL-1".to_string(), priority: 1 },
        Ticket { code: "CL-2".to_string(), priority: 9 },
    ];
    list.sort();
    println!("{}", list[0].code);
}
`,
hint: 'Take `PartialOrd` and `Ord` out of the derive and write both. Only the priority is turned around.',
wrong: [['            .reverse()\n', ''], ['.then_with(|| self.code.cmp(&other.code))', ''], ['.reverse()\n            .then_with(|| self.code.cmp(&other.code))', '.then_with(|| self.code.cmp(&other.code))\n            .reverse()']],
snippets: [
{ compiles: true, stdout: 'true\ntrue', code: String.raw`#[derive(Debug, PartialEq, Eq, PartialOrd, Ord)]
enum Size {
    Small,
    Large,
}

fn main() {
    println!("{}", Size::Small < Size::Large);
    println!("{}", (1, "b") < (2, "a"));
}` },
{ compiles: true, stdout: 'Less', code: String.raw`use std::cmp::Ordering;

#[derive(PartialEq, Eq)]
struct Parcel {
    city: String,
    grams: u32,
}

impl Ord for Parcel {
    fn cmp(&self, other: &Self) -> Ordering {
        self.city
            .cmp(&other.city)
            .then_with(|| self.grams.cmp(&other.grams))
    }
}

impl PartialOrd for Parcel {
    fn partial_cmp(&self, other: &Self) -> Option<Ordering> {
        Some(self.cmp(other))
    }
}

fn main() {
    let a = Parcel { city: String::from("Moss"), grams: 900 };
    let b = Parcel { city: String::from("Oslo"), grams: 100 };
    println!("{:?}", a.cmp(&b));
}` }] },

{ id: 'own-iterator', bin: 'ch09_13_own_iterator', title: 'Your own iterator', type: 'code', kind: 'step', difficulty: 5,
body: String.raw`For ~Iterator~ you write a single method, ~next~. In return you receive ~map~, ~filter~, ~sum~, ~collect~ and many more, all as default methods.

~~~rust
struct Doubling(u32);

impl Iterator for Doubling {
    type Item = u32;

    fn next(&mut self) -> Option<u32> {
        if self.0 > 8 {
            return None;
        }
        let now = self.0;
        self.0 *= 2;
        Some(now)
    }
}

fn main() {
    let all: Vec<u32> = Doubling(2).collect();
    let sum: u32 = Doubling(2).sum();
    println!("{all:?} {sum}"); // [2, 4, 8] 14
}
~~~

~Item~ names what the iterator yields. The struct holds the position, and ~next~ returns the current value and moves on. ~None~ ends every loop over it.

The associated type is part of the contract. A block with ~next~ and no ~Item~ fails:

~~~text
error[E0046]: not all trait items implemented, missing: ${'`'}Item${'`'}
 --> src/main.rs:3:1
  |
3 | impl Iterator for Countdown {
  | ^^^^^^^^^^^^^^^^^^^^^^^^^^^ missing ${'`'}Item${'`'} in implementation
  |
  = help: implement the missing item: ${'`'}type Item = /* Type */;${'`'}
~~~

~~~predict
~Doubling(100).count()~ uses a method you did not write. What is the result?
---
It is 0, because the first call to ~next~ already returns ~None~.
~~~

You never call the default methods into being. They are already there, written in terms of ~next~, so every type that keeps this small promise gets the whole toolbox from the Collections and iterators chapter. The struct can hold whatever it needs to remember between calls.`,
task: ['A courier knocks a fixed number of times, counting down', 'Make `Countdown` an iterator: from 3 it gives 3, 2, 1 and then ends'],
extra: ['Call `.map(|n| n * 10)` on a `Countdown`, which you never wrote'],
starter: String.raw`struct Countdown(u32);

impl Iterator for Countdown {
    type Item = u32;

    fn next(&mut self) -> Option<u32> {
        None
    }
}

fn main() {
    let v: Vec<u32> = Countdown(3).collect();
    println!("{v:?}");
}
`,
expected: '[3, 2, 1]',
tests: String.raw`#[test]
fn counts_down() {
    let mut c = Countdown(2);
    assert_eq!(c.next(), Some(2));
    assert_eq!(c.next(), Some(1));
    assert_eq!(c.next(), None);
    assert_eq!(c.next(), None);
}

#[test]
fn works_with_adapters() {
    assert_eq!(Countdown(4).sum::<u32>(), 10);
    assert_eq!(Countdown(0).count(), 0);
}`,
solution: String.raw`struct Countdown(u32);

impl Iterator for Countdown {
    type Item = u32;

    fn next(&mut self) -> Option<u32> {
        if self.0 == 0 {
            return None;
        }
        self.0 -= 1;
        Some(self.0 + 1)
    }
}

fn main() {
    let v: Vec<u32> = Countdown(3).collect();
    println!("{v:?}");
}
`,
hint: 'At 0 there is nothing left. Otherwise move the position down and return the value you had before.',
wrong: [['Some(self.0 + 1)', 'Some(self.0)']],
snippets: [
{ compiles: true, stdout: '[2, 4, 8] 14 0', code: String.raw`struct Doubling(u32);

impl Iterator for Doubling {
    type Item = u32;

    fn next(&mut self) -> Option<u32> {
        if self.0 > 8 {
            return None;
        }
        let now = self.0;
        self.0 *= 2;
        Some(now)
    }
}

fn main() {
    let all: Vec<u32> = Doubling(2).collect();
    let sum: u32 = Doubling(2).sum();
    println!("{all:?} {sum} {}", Doubling(100).count());
}` },
{ compiles: false, errorCode: 'E0046', code: String.raw`struct Countdown(u32);

impl Iterator for Countdown {
    fn next(&mut self) -> Option<u32> {
        None
    }
}

fn main() {}` }] },

{ id: 'dyn', bin: 'ch09_14_dyn', title: 'Trait objects', type: 'quiz', kind: 'step', difficulty: 5,
body: String.raw`A depot list holds vans, bikes and trailers and asks each for its room. A generic ~Vec<T>~ holds exactly one type, so it cannot do this.

~dyn Trait~ means "a value of some type that implements this trait, chosen while the program runs". Values of different types have different sizes, so a **trait object** always sits behind a pointer such as ~Box<dyn Trait>~. A ~Box~ owns a value on the heap.

~~~rust
let shapes: Vec<Box<dyn Area>> = vec![Box::new(Sq(3)), Box::new(Line)];
let total: u32 = shapes.iter().map(|s| s.area()).sum();
~~~

A ~Box<dyn Area>~ is two pointers. One points to the value. The other points to a **vtable**, a table with the addresses of that type's methods.

![A generic function is copied for each type. A trait object carries a pointer to a table of methods.](fig:dispatch)

For ~s.area()~, the program reads the address of ~area~ from the table and jumps there. A generic function skips that step, because each copy already knows the address.

| | Generics | ~dyn~ |
| --- | --- | --- |
| the call | direct, can be inlined | through the vtable |
| mixed types in one list | no | yes |
| compiled code | one copy per type | one copy |

Use generics by default. Choose ~dyn~ for a mixed collection, or when the type is decided at run time. Java and Python always dispatch this way, and Go does with interface values. Rust makes you write ~dyn~, so the choice is visible.`,
question: 'You need one list that holds vans and bikes, both implementing `Vehicle`. Which type should the list have?',
options: ['`Vec<Vehicle>`', '`Vec<Box<dyn Vehicle>>`', '`Vec<T>` with `T: Vehicle`', '`Vec<impl Vehicle>`'],
answer: 1,
explain: 'The values differ in type and size, so each is boxed and used as `dyn Vehicle`.',
why: ['A bare trait name is not a type, and its values have no single size.', null, 'A type parameter stands for one type, so it cannot mix two.', '`impl Trait` also means one concrete type.'],
more: [
{ question: '`Sq` also has its own method `side()`, outside the trait. Can you call `side()` on a `Box<dyn Area>`?', options: ['Yes, the box forwards every method', 'Yes, but only for squares', 'No, only methods of the trait', 'No, a box has no methods'], answer: 2, explain: 'Only the methods of the trait are in the vtable, and the concrete type is no longer known.', why: ['The table lists trait methods only.', 'The compiler does not know which item is a square.', null, 'You can call `area` through the box.'] }],
snippets: [
{ compiles: true, stdout: '9 true', code: String.raw`trait Area { fn area(&self) -> u32; }
struct Sq(u32);
struct Line;
impl Area for Sq { fn area(&self) -> u32 { self.0 * self.0 } }
impl Area for Line { fn area(&self) -> u32 { 0 } }
fn main() {
    let shapes: Vec<Box<dyn Area>> = vec![Box::new(Sq(3)), Box::new(Line)];
    let total: u32 = shapes.iter().map(|s| s.area()).sum();
    println!("{total} {}", size_of::<Box<dyn Area>>() == 2 * size_of::<Box<Sq>>());
}` },
{ compiles: false, errorCode: 'E0599', code: String.raw`trait Area {
    fn area(&self) -> u32;
}
struct Sq;
impl Sq {
    fn side(&self) -> u32 {
        1
    }
}
impl Area for Sq {
    fn area(&self) -> u32 {
        1
    }
}
fn main() {
    let b: Box<dyn Area> = Box::new(Sq);
    b.side();
}` }] },

{ id: 'return-dyn', bin: 'ch09_15_return_dyn', title: 'Return a type picked at run time', type: 'code', kind: 'step', difficulty: 5,
body: String.raw`~impl Area~ in a return type stands for one concrete type, even though the caller does not see which. When a condition picks between two types, return a box:

~~~rust
fn make(side: u32) -> Box<dyn Area> {
    if side == 0 {
        Box::new(Line)
    } else {
        Box::new(Sq(side))
    }
}
~~~

With ~-> impl Area~ the two branches would not match, and the compiler would report E0308. An enum with a variant for each shape also works, with no allocation, when you know the full list of shapes.

The word ~dyn~ is required. A bare trait name is not a type:

~~~rust
trait Area {
    fn area(&self) -> u32;
}

fn main() {
    let shapes: Vec<Box<Area>> = Vec::new();
}
~~~

~~~text
error[E0782]: expected a type, found a trait
 --> src/main.rs:6:25
  |
6 |     let shapes: Vec<Box<Area>> = Vec::new();
  |                         ^^^^
  |
help: you can add the ${'`'}dyn${'`'} keyword if you want a trait object
  |
6 |     let shapes: Vec<Box<dyn Area>> = Vec::new();
  |                         +++
~~~

Without any ~Box~, ~Vec<dyn Area>~ fails too, because a list needs items of one known size.

- ~Vec<Box<dyn Area>>~: choose this to own mixed values.
- ~&dyn Area~: choose this to borrow one for the length of a call, with no allocation.

The error asks you to say that you mean dynamic dispatch. Writing the keyword shows every reader that calls go through a table.`,
task: ['Parcels up to 3000 grams go by bike and the rest by van', 'Make `pick` compile so that it can return either'],
starterError: 'E0308',
starter: String.raw`trait Vehicle {
    fn name(&self) -> &'static str;
}

struct Bike;
struct Van;

impl Vehicle for Bike {
    fn name(&self) -> &'static str {
        "bike"
    }
}

impl Vehicle for Van {
    fn name(&self) -> &'static str {
        "van"
    }
}

fn pick(grams: u32) -> impl Vehicle {
    if grams <= 3000 { Bike } else { Van }
}

fn main() {
    println!("{}", pick(500).name());
}
`,
expected: 'bike',
tests: String.raw`#[test]
fn small_parcels_go_by_bike() {
    assert_eq!(pick(500).name(), "bike");
    assert_eq!(pick(3000).name(), "bike");
}

#[test]
fn heavy_parcels_go_by_van() {
    assert_eq!(pick(3001).name(), "van");
}`,
solution: String.raw`trait Vehicle {
    fn name(&self) -> &'static str;
}

struct Bike;
struct Van;

impl Vehicle for Bike {
    fn name(&self) -> &'static str {
        "bike"
    }
}

impl Vehicle for Van {
    fn name(&self) -> &'static str {
        "van"
    }
}

fn pick(grams: u32) -> Box<dyn Vehicle> {
    if grams <= 3000 { Box::new(Bike) } else { Box::new(Van) }
}

fn main() {
    println!("{}", pick(500).name());
}
`,
hint: 'The two branches have different types, so the return type must hide them behind a pointer.',
wrong: [['<= 3000', '< 3000']],
snippets: [
{ compiles: true, stdout: '4 0', code: String.raw`trait Area {
    fn area(&self) -> u32;
}

struct Sq(u32);
struct Line;
impl Area for Sq {
    fn area(&self) -> u32 {
        self.0 * self.0
    }
}
impl Area for Line {
    fn area(&self) -> u32 {
        0
    }
}

fn make(side: u32) -> Box<dyn Area> {
    if side == 0 {
        Box::new(Line)
    } else {
        Box::new(Sq(side))
    }
}

fn main() {
    println!("{} {}", make(2).area(), make(0).area());
}` },
{ compiles: false, errorCode: 'E0308', code: String.raw`trait Area {}
struct Sq;
struct Line;
impl Area for Sq {}
impl Area for Line {}
fn make(side: u32) -> impl Area {
    if side == 0 { Line } else { Sq }
}
fn main() {}` },
{ compiles: false, errorCode: 'E0782', code: String.raw`trait Area {
    fn area(&self) -> u32;
}

fn main() {
    let shapes: Vec<Box<Area>> = Vec::new();
}` },
{ compiles: false, errorCode: 'E0277', code: String.raw`trait Area {}
fn main() {
    let shapes: Vec<dyn Area> = Vec::new();
}` }] },

{ id: 'same-name', bin: 'ch09_24_same_name', title: 'Two methods, one name', type: 'code', kind: 'step', difficulty: 6,
body: String.raw`Two traits may each declare a ~code~ method, and one type may implement both. That is allowed. The trouble starts at a call that could mean either:

~~~rust
trait Billing {
    fn code(&self) -> u32;
}

trait Routing {
    fn code(&self) -> u32;
}

struct Hub;

impl Billing for Hub {
    fn code(&self) -> u32 { 7 }
}

impl Routing for Hub {
    fn code(&self) -> u32 { 9 }
}

fn main() {
    println!("{}", Hub.code());
}
~~~

~~~text
error[E0034]: multiple applicable items in scope
  --> src/main.rs:20:24
   |
20 |     println!("{}", Hub.code());
   |                        ^^^^ multiple ${'`'}code${'`'} found
   |
...
~~~

Rust does not guess, even though both bodies are short and the two methods have the same shape. You name the trait and pass the value yourself: ~Billing::code(&Hub)~ returns 7.

A function without ~self~ has no value that points to a type. Then you state both the type and the trait, as in ~<Hub as Routing>::region()~.

One case is not ambiguous. A method in a plain ~impl Hub~ block, called an **inherent** method, wins over a trait method of the same name. ~Hub.code()~ would then run it, and the trait versions stay reachable through the longer forms. Adding an inherent method can therefore change which code an old call runs, with no error.`,
task: ['A parcel has a staff view and a public view, and both traits use the same names', 'Fix `public_page` so that it shows only the public title and line'],
starterError: 'E0034',
starter: String.raw`trait Staff {
    fn title() -> &'static str;
    fn line(&self) -> String;
}

trait Public {
    fn title() -> &'static str;
    fn line(&self) -> String;
}

struct Parcel {
    code: String,
    shelf: u32,
}

impl Staff for Parcel {
    fn title() -> &'static str {
        "Depot"
    }

    fn line(&self) -> String {
        format!("{} on shelf {}", self.code, self.shelf)
    }
}

impl Public for Parcel {
    fn title() -> &'static str {
        "Tracking"
    }

    fn line(&self) -> String {
        format!("{} is at the depot", self.code)
    }
}

fn public_page(p: &Parcel) -> String {
    format!("{}: {}", Parcel::title(), p.line())
}

fn main() {
    let p = Parcel { code: String::from("CL-4821"), shelf: 3 };
    println!("{}", public_page(&p));
    println!("{}, {}", <Parcel as Staff>::title(), Staff::line(&p));
}
`,
expected: 'Tracking: CL-4821 is at the depot\nDepot, CL-4821 on shelf 3',
tests: String.raw`#[test]
fn shows_the_public_view() {
    let p = Parcel { code: String::from("CL-9"), shelf: 12 };
    assert_eq!(public_page(&p), "Tracking: CL-9 is at the depot");
}

#[test]
fn keeps_both_views() {
    let p = Parcel { code: String::from("CL-9"), shelf: 12 };
    assert_eq!(Staff::line(&p), "CL-9 on shelf 12");
    assert_eq!(<Parcel as Staff>::title(), "Depot");
}`,
solution: String.raw`trait Staff {
    fn title() -> &'static str;
    fn line(&self) -> String;
}

trait Public {
    fn title() -> &'static str;
    fn line(&self) -> String;
}

struct Parcel {
    code: String,
    shelf: u32,
}

impl Staff for Parcel {
    fn title() -> &'static str {
        "Depot"
    }

    fn line(&self) -> String {
        format!("{} on shelf {}", self.code, self.shelf)
    }
}

impl Public for Parcel {
    fn title() -> &'static str {
        "Tracking"
    }

    fn line(&self) -> String {
        format!("{} is at the depot", self.code)
    }
}

fn public_page(p: &Parcel) -> String {
    format!("{}: {}", <Parcel as Public>::title(), Public::line(p))
}

fn main() {
    let p = Parcel { code: String::from("CL-4821"), shelf: 3 };
    println!("{}", public_page(&p));
    println!("{}, {}", <Parcel as Staff>::title(), Staff::line(&p));
}
`,
hint: 'The title has no `self`, so name the type and the trait. For the line, the trait and the value are enough.',
wrong: [['Public::line(p)', 'Staff::line(p)'], ['<Parcel as Public>::title()', '<Parcel as Staff>::title()']],
snippets: [
{ compiles: false, errorCode: 'E0034', code: String.raw`trait Billing {
    fn code(&self) -> u32;
}

trait Routing {
    fn code(&self) -> u32;
}

struct Hub;

impl Billing for Hub {
    fn code(&self) -> u32 { 7 }
}

impl Routing for Hub {
    fn code(&self) -> u32 { 9 }
}

fn main() {
    println!("{}", Hub.code());
}` },
{ compiles: true, stdout: '1 7 north', code: String.raw`trait Billing {
    fn code(&self) -> u32;
}

trait Routing {
    fn code(&self) -> u32;
    fn region() -> &'static str;
}

struct Hub;

impl Hub {
    fn code(&self) -> u32 { 1 }
}

impl Billing for Hub {
    fn code(&self) -> u32 { 7 }
}

impl Routing for Hub {
    fn code(&self) -> u32 { 9 }
    fn region() -> &'static str { "north" }
}

fn main() {
    println!("{} {} {}", Hub.code(), Billing::code(&Hub), <Hub as Routing>::region());
    let _ = Routing::code(&Hub);
}` }] },

{ id: 'task-notify', bin: 'ch09_16_channels', title: 'Notification channels', type: 'code', kind: 'step', difficulty: 6,
body: String.raw`Crateline tells customers what happened, by email today and by text message tomorrow. The code that sends the news should not change each time a new way of sending appears.

A trait describes what every channel can do. A list holds different channels, and one function walks over them.

Adding a channel to this design means one ~struct~ and one ~impl~, and ~broadcast~ does not change. With an enum, you would add a variant and edit every ~match~. The enum is better when the set is fixed and you want the compiler to check every case. The trait is better when other people add types.

Each ~send~ returns a ~String~ in place of talking to a network. That keeps the tests simple: call the method and compare the text. A sender in production would return a ~Result~, so that a failed message is not lost.

The text message keeps at most 10 **characters**. A byte range would cut a letter such as ~é~ in half, so count characters with ~chars().take(10)~.

One mistake is common here:

~~~text
error[E0308]: mismatched types
 --> src/main.rs:8:51
  |
8 |     let channels = vec![Box::new(Email), Box::new(Sms)];
  |                                          -------- ^^^ expected ${'`'}Email${'`'}, found ${'`'}Sms${'`'}
...
~~~

The first item fixed the type of the list as ~Box<Email>~. Annotate it as ~Vec<Box<dyn Channel>>~, so that both boxes become trait objects.`,
task: ['`Email` sends `email to <address>: <msg>`', '`Sms` sends `sms: ` and at most the first 10 characters', '`broadcast` returns one line per channel, in order'],
starter: String.raw`trait Channel {
    fn send(&self, msg: &str) -> String;
}

struct Email(String);
struct Sms;

impl Channel for Email {
    fn send(&self, msg: &str) -> String {
        String::new()
    }
}

impl Channel for Sms {
    fn send(&self, msg: &str) -> String {
        String::new()
    }
}

fn broadcast(channels: &[Box<dyn Channel>], msg: &str) -> Vec<String> {
    Vec::new()
}

fn main() {
    let channels: Vec<Box<dyn Channel>> = vec![Box::new(Email("a@b.c".into())), Box::new(Sms)];
    for line in broadcast(&channels, "parcel delivered") {
        println!("{line}");
    }
}
`,
expected: 'email to a@b.c: parcel delivered\nsms: parcel del',
tests: String.raw`#[test]
fn email_has_full_text() {
    let e = Email(String::from("x@y.z"));
    assert_eq!(e.send("a long message"), "email to x@y.z: a long message");
}

#[test]
fn sms_is_cut_by_characters() {
    assert_eq!(Sms.send("hi"), "sms: hi");
    assert_eq!(Sms.send("ééééééééééé"), "sms: éééééééééé");
}

#[test]
fn broadcasts_in_order() {
    let list: Vec<Box<dyn Channel>> = vec![Box::new(Sms), Box::new(Email("a".into()))];
    assert_eq!(broadcast(&list, "go"), vec!["sms: go", "email to a: go"]);
}`,
solution: String.raw`trait Channel {
    fn send(&self, msg: &str) -> String;
}

struct Email(String);
struct Sms;

impl Channel for Email {
    fn send(&self, msg: &str) -> String {
        format!("email to {}: {msg}", self.0)
    }
}

impl Channel for Sms {
    fn send(&self, msg: &str) -> String {
        let short: String = msg.chars().take(10).collect();
        format!("sms: {short}")
    }
}

fn broadcast(channels: &[Box<dyn Channel>], msg: &str) -> Vec<String> {
    channels.iter().map(|c| c.send(msg)).collect()
}

fn main() {
    let channels: Vec<Box<dyn Channel>> = vec![Box::new(Email("a@b.c".into())), Box::new(Sms)];
    for line in broadcast(&channels, "parcel delivered") {
        println!("{line}");
    }
}
`,
hint: 'Collect characters for the short text. For the list, one call of `send` per channel.',
wrong: [['msg.chars().take(10).collect()', 'msg[..msg.len().min(10)].to_string()']],
snippets: [
{ compiles: false, errorCode: 'E0308', code: String.raw`trait Channel {}
struct Email;
struct Sms;
impl Channel for Email {}
impl Channel for Sms {}

fn main() {
    let channels = vec![Box::new(Email), Box::new(Sms)];
}` }] }
],

challenges: [
{ id: 'group-by', bin: 'ch09_17_group_by', title: 'Group by anything', type: 'code', kind: 'challenge', difficulty: 7,
body: String.raw`Scans are grouped by hub today, parcels by city tomorrow and invoices by customer next week. Write the grouping once.

Your job is to write the generic function ~group_by~. It takes items and a key function, and returns a map from each key to its items. Items keep their order, and the map keeps keys sorted. The items are not cloned or copied, so ~T~ needs no bound.

~~~rust
fn group_by<T, K: Ord>(items: Vec<T>, key: impl Fn(&T) -> K) -> BTreeMap<K, Vec<T>>
~~~

~~~text
[5, 12, 7, 30], key = n / 10
  0: [5, 7]
  1: [12]
  3: [30]
~~~

~BTreeMap~ has the same ~entry~ method as ~HashMap~.`,
starter: String.raw`use std::collections::BTreeMap;

fn group_by<T, K: Ord>(items: Vec<T>, key: impl Fn(&T) -> K) -> BTreeMap<K, Vec<T>> {
    todo!()
}

fn main() {
    println!("{:?}", group_by(vec![5, 12, 7, 30], |n| n / 10));
}
`,
tests: String.raw`#[derive(Debug, PartialEq)]
struct Parcel(&'static str, u32);

#[test]
fn groups_numbers() {
    let g = group_by(vec![5, 12, 7, 30], |n| n / 10);
    assert_eq!(g[&0], vec![5, 7]);
    assert_eq!(g[&1], vec![12]);
    assert_eq!(g.len(), 3);
}

#[test]
fn moves_items_that_cannot_be_cloned() {
    let g = group_by(vec![Parcel("Oslo", 1), Parcel("Moss", 2), Parcel("Oslo", 3)], |p| p.0);
    assert_eq!(g["Oslo"], vec![Parcel("Oslo", 1), Parcel("Oslo", 3)]);
}

#[test]
fn keys_are_sorted() {
    let g = group_by(vec![3, 1, 2], |&n| n);
    assert_eq!(g.keys().copied().collect::<Vec<_>>(), vec![1, 2, 3]);
}

#[test]
fn keys_may_be_owned_text() {
    let g = group_by(vec!["CL-1", "LOC-2"], |c| c[..2].to_string());
    assert_eq!(g["LO"], vec!["LOC-2"]);
}

#[test]
fn the_key_may_use_outside_values() {
    let limit = 10;
    let g = group_by(vec![9, 11], |&n| n > limit);
    assert_eq!(g[&true], vec![11]);
}

#[test]
fn no_items() {
    assert!(group_by(Vec::<u8>::new(), |&n| n).is_empty());
}`,
solution: String.raw`use std::collections::BTreeMap;

fn group_by<T, K: Ord>(items: Vec<T>, key: impl Fn(&T) -> K) -> BTreeMap<K, Vec<T>> {
    let mut groups: BTreeMap<K, Vec<T>> = BTreeMap::new();
    for item in items {
        groups.entry(key(&item)).or_default().push(item);
    }
    groups
}

fn main() {
    println!("{:?}", group_by(vec![5, 12, 7, 30], |n| n / 10));
}
`,
hint: 'Work out the key from a borrow of the item, then move the item into the slot of that key.',
wrong: [['groups.entry(key(&item)).or_default().push(item);', 'groups.insert(key(&item), vec![item]);']] },

{ id: 'price-rules', bin: 'ch09_18_price_rules', title: 'A chain of price rules', type: 'code', kind: 'challenge', difficulty: 7,
body: String.raw`Idris builds a delivery price from rules, and the set of rules changes with each campaign. Each rule takes the price so far and returns the new price, in cents.

Write the trait ~Rule~ with ~apply~, implement it for three types, and write ~price~, which applies a mixed list of rules in order.

| Type | Effect |
| --- | --- |
| ~Fee(c)~ | adds ~c~ |
| ~Discount(p)~ | removes ~p~ percent, rounding the price down |
| ~AtLeast(m)~ | raises a lower price to ~m~ |

~~~rust
fn price(base: u64, rules: &[Box<dyn Rule>]) -> u64
~~~

~~~text
base 1000, [Fee(200), Discount(50), AtLeast(700)] gives 700
base 999, [Discount(10)] gives 899
~~~

A ~Discount~ above 100 counts as 100.`,
starter: String.raw`trait Rule {
    fn apply(&self, cents: u64) -> u64;
}

struct Fee(u64);
struct Discount(u64);
struct AtLeast(u64);

fn price(base: u64, rules: &[Box<dyn Rule>]) -> u64 {
    todo!()
}

impl Rule for Fee {
    fn apply(&self, cents: u64) -> u64 {
        todo!()
    }
}

impl Rule for Discount {
    fn apply(&self, cents: u64) -> u64 {
        todo!()
    }
}

impl Rule for AtLeast {
    fn apply(&self, cents: u64) -> u64 {
        todo!()
    }
}

fn main() {
    let rules: Vec<Box<dyn Rule>> = vec![Box::new(Fee(200)), Box::new(Discount(50)), Box::new(AtLeast(700))];
    println!("{}", price(1000, &rules));
}
`,
tests: String.raw`#[test]
fn follows_the_example() {
    let rules: Vec<Box<dyn Rule>> = vec![Box::new(Fee(200)), Box::new(Discount(50)), Box::new(AtLeast(700))];
    assert_eq!(price(1000, &rules), 700);
}

#[test]
fn the_order_matters() {
    let rules: Vec<Box<dyn Rule>> = vec![Box::new(Discount(50)), Box::new(Fee(200))];
    assert_eq!(price(1000, &rules), 700);
}

#[test]
fn rounds_the_price_down() {
    assert_eq!(Discount(10).apply(999), 899);
}

#[test]
fn caps_the_discount() {
    assert_eq!(Discount(150).apply(500), 0);
}

#[test]
fn keeps_a_higher_price() {
    assert_eq!(AtLeast(100).apply(500), 500);
    assert_eq!(AtLeast(100).apply(5), 100);
}

#[test]
fn no_rules() {
    assert_eq!(price(42, &[]), 42);
}

#[test]
fn accepts_a_rule_from_elsewhere() {
    struct Double;
    impl Rule for Double {
        fn apply(&self, cents: u64) -> u64 {
            cents * 2
        }
    }
    assert_eq!(price(5, &[Box::new(Double), Box::new(Fee(1))]), 11);
}`,
solution: String.raw`trait Rule {
    fn apply(&self, cents: u64) -> u64;
}

struct Fee(u64);
struct Discount(u64);
struct AtLeast(u64);

fn price(base: u64, rules: &[Box<dyn Rule>]) -> u64 {
    rules.iter().fold(base, |cents, rule| rule.apply(cents))
}

impl Rule for Fee {
    fn apply(&self, cents: u64) -> u64 {
        cents + self.0
    }
}

impl Rule for Discount {
    fn apply(&self, cents: u64) -> u64 {
        cents * (100 - self.0.min(100)) / 100
    }
}

impl Rule for AtLeast {
    fn apply(&self, cents: u64) -> u64 {
        cents.max(self.0)
    }
}

fn main() {
    let rules: Vec<Box<dyn Rule>> = vec![Box::new(Fee(200)), Box::new(Discount(50)), Box::new(AtLeast(700))];
    println!("{}", price(1000, &rules));
}
`,
hint: 'The price so far is the running result of a `fold`. Multiply before you divide.',
wrong: [['cents * (100 - self.0.min(100)) / 100', 'cents - cents * self.0.min(100) / 100'], ['cents.max(self.0)', 'cents.min(self.0)']] }
]
} satisfies Chapter;
