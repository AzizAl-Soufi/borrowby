import type { Chapter } from '../../src/lib/course/types.ts';

export default {
id: 'ch05', title: 'Structs and methods', summary: 'Your own types, their methods and useful derives.',
lessons: [

{ id: 'structs', bin: 'ch05_01_structs', title: 'Naming the parts', type: 'code', kind: 'step', difficulty: 3,
body: String.raw`A parcel has a tracking code, a city and a weight. You could pass three loose values to every function. One day somebody swaps two of them, and if their types match, nothing complains.

A **struct** groups named **fields** into one type of your own. You declare the shape once, then create values of it.

~~~rust
struct Parcel {
    code: String,
    city: String,
    grams: u32,
}

fn main() {
    let a = Parcel {
        code: String::from("CL-4821"),
        city: String::from("Lund"),
        grams: 900,
    };
    println!("{} {} {}", a.code, a.city, a.grams);
}
~~~

Lines 1 to 5 describe the type and create nothing. In ~main~, every field is given by name, in any order. A missing field or a misspelled name is a compile error. You read a field with a dot.

A struct is laid out from its fields. ~a~ lives on the stack of ~main~, and its ~code~ and ~city~ each own a heap block, as any ~String~ does. When ~a~ is dropped, those are dropped with it.

A struct fits values with names that belong together. A tuple fits two or three values used once, and a ~Vec~ fits any number of the same thing.

> Remember: a struct gives each part a name and a type.`,
task: ['Noor’s app needs a record for a courier', 'Declare `struct Courier` with an `id` of type `u32` and a `name` of type `String`', 'Complete `hire` so that it returns one'],
starterError: 'cannot find type',
starter: String.raw`// declare Courier here

fn hire(id: u32, name: &str) -> Courier {
    todo!()
}

fn main() {
    let c = hire(7, "Ada");
    println!("{} {}", c.id, c.name);
}
`,
tests: String.raw`#[test]
fn fills_both_fields() {
    let c = hire(7, "Ada");
    assert_eq!(c.id, 7);
    assert_eq!(c.name, "Ada");
}`,
solution: String.raw`struct Courier {
    id: u32,
    name: String,
}

fn hire(id: u32, name: &str) -> Courier {
    Courier {
        id: id,
        name: name.to_string(),
    }
}

fn main() {
    let c = hire(7, "Ada");
    println!("{} {}", c.id, c.name);
}
`,
hint: 'The field `name` owns its text, so the borrowed text needs a copy of its own.',
wrong: [['id: id', 'id: 0']],
snippets: [
{ compiles: true, stdout: 'CL-4821 Lund 900', code: String.raw`struct Parcel {
    code: String,
    city: String,
    grams: u32,
}

fn main() {
    let a = Parcel {
        code: String::from("CL-4821"),
        city: String::from("Lund"),
        grams: 900,
    };
    println!("{} {} {}", a.code, a.city, a.grams);
}` }] },

{ id: 'change-fields', bin: 'ch05_02_change_fields', title: 'Changing a field', type: 'code', kind: 'step', difficulty: 3,
body: String.raw`Mutability belongs to the binding, as with any other variable. ~let mut p~ makes every field changeable. You cannot mark a single field as mutable.

~~~rust
struct Parcel {
    grams: u32,
}

fn main() {
    let mut p = Parcel { grams: 900 };
    p.grams = 950;
    println!("{}", p.grams);
}
~~~

The same holds through references. A function that takes ~&Parcel~ can read the fields and cannot write them. A function that takes ~&mut Parcel~ can write them, and the caller sees the change afterwards. You do not need a ~*~ to reach a field through a reference, because the dot follows it for you.

This gives you a quick way to read a signature. When you see ~&mut Parcel~, expect one of the fields to change. When you see ~&Parcel~, you know the parcel comes back as it was.

A number field can be changed with ~+=~ as usual. A ~String~ field can grow with ~push_str~, or be replaced by assigning a new ~String~.

> Remember: the whole struct is mutable or none of it is.`,
task: ['Mara reweighs a parcel and records the packaging', '`repack` adds `extra` grams to the weight and appends ` (repacked)` to the note', 'Change the signature so that the caller keeps the changed parcel'],
starterError: 'E0594',
starter: String.raw`struct Parcel {
    grams: u32,
    note: String,
}

fn repack(p: &Parcel, extra: u32) {
    p.grams += extra;
}

fn main() {
    let p = Parcel { grams: 900, note: String::from("books") };
    repack(&p, 50);
    println!("{} {}", p.grams, p.note);
}
`,
tests: String.raw`#[test]
fn changes_both_fields() {
    let mut p = Parcel { grams: 100, note: String::from("glass") };
    repack(&mut p, 25);
    assert_eq!(p.grams, 125);
    assert_eq!(p.note, "glass (repacked)");
}`,
solution: String.raw`struct Parcel {
    grams: u32,
    note: String,
}

fn repack(p: &mut Parcel, extra: u32) {
    p.grams += extra;
    p.note.push_str(" (repacked)");
}

fn main() {
    let mut p = Parcel { grams: 900, note: String::from("books") };
    repack(&mut p, 50);
    println!("{} {}", p.grams, p.note);
}
`,
hint: 'Three places have to agree that a change may happen.',
wrong: [['" (repacked)"', '"(repacked)"']],
snippets: [
{ compiles: true, stdout: '950', code: String.raw`struct Parcel {
    grams: u32,
}

fn main() {
    let mut p = Parcel { grams: 900 };
    p.grams = 950;
    println!("{}", p.grams);
}` }] },

{ id: 'update-syntax', bin: 'ch05_03_update_syntax', title: 'Short forms', type: 'code', kind: 'step', difficulty: 3,
body: String.raw`When a variable has the same name as a field, you write the name once. To build a value that is mostly like another, use **update syntax**, ~..other~:

~~~rust
struct Server {
    host: String,
    port: u16,
    secure: bool,
}

fn server(host: String) -> Server {
    Server { host, port: 80, secure: false }
}

fn main() {
    let a = server(String::from("lab"));
    let b = Server { port: 443, secure: true, ..a };
    println!("{} {} {} {}", b.host, b.port, b.secure, a.port);
}
~~~

Inside ~server~, the variable ~host~ fills the field of the same name. In the line that builds ~b~, the two listed fields are new, and ~..a~ supplies the rest, here only ~host~. The ~..~ part always comes last.

A JavaScript spread, ~{ ...a, port: 443 }~, looks the same but shares nested objects. Here nothing is shared by accident. A Go struct literal may leave fields out and fill them with zero values, while Rust asks for every one.

Both forms save typing, and they also cut down the places where a field can be copied wrongly.

> Remember: name a field once when the variable matches, and use ~..other~ for the rest.`,
task: ['Support changes the delivery address of a parcel', '`redirect` returns the same parcel with a new city and `express` set to true', 'Use update syntax and the short field form'],
starter: String.raw`struct Parcel {
    code: String,
    city: String,
    express: bool,
}

fn redirect(p: Parcel, city: String) -> Parcel {
    p
}

fn main() {
    let p = Parcel { code: String::from("CL-1"), city: String::from("Lund"), express: false };
    let p = redirect(p, String::from("Umea"));
    println!("{} {} {}", p.code, p.city, p.express);
}
`,
tests: String.raw`#[test]
fn redirects() {
    let p = Parcel { code: String::from("CL-9"), city: String::from("A"), express: false };
    let p = redirect(p, String::from("B"));
    assert_eq!(p.code, "CL-9");
    assert_eq!(p.city, "B");
    assert!(p.express);
}`,
solution: String.raw`struct Parcel {
    code: String,
    city: String,
    express: bool,
}

fn redirect(p: Parcel, city: String) -> Parcel {
    Parcel { city, express: true, ..p }
}

fn main() {
    let p = Parcel { code: String::from("CL-1"), city: String::from("Lund"), express: false };
    let p = redirect(p, String::from("Umea"));
    println!("{} {} {}", p.code, p.city, p.express);
}
`,
hint: 'List the two fields that differ, and take the rest from `p`.',
wrong: [['express: true', 'express: false']],
snippets: [
{ compiles: true, stdout: 'lab 443 true 80', code: String.raw`struct Server {
    host: String,
    port: u16,
    secure: bool,
}

fn server(host: String) -> Server {
    Server { host, port: 80, secure: false }
}

fn main() {
    let a = server(String::from("lab"));
    let b = Server { port: 443, secure: true, ..a };
    println!("{} {} {} {}", b.host, b.port, b.secure, a.port);
}` }] },

{ id: 'update-moves', bin: 'ch05_04_update_moves', title: 'Update syntax can move', type: 'code', kind: 'step', difficulty: 4,
body: String.raw`Update syntax follows ownership. A ~String~ taken through ~..a~ **moves** from ~a~ into the new value:

~~~rust
struct Server {
    host: String,
    port: u16,
}

fn main() {
    let a = Server { host: String::from("lab"), port: 80 };
    let b = Server { port: 443, ..a };
    println!("{} {}", a.host, b.port);
}
~~~

~~~text
error[E0382]: borrow of moved value: ${'`'}a.host${'`'}
 --> src/main.rs:9:23
  |
8 |     let b = Server { port: 443, ..a };
  |             ------------------------- value moved here
9 |     println!("{} {}", a.host, b.port);
  |                       ^^^^^^ value borrowed here after move
...
~~~

The first label says that part of ~a~ moved. The field named in the message is the one you tried to read. A ~port~ is ~Copy~, so ~a.port~ can still be read.

- Write ~host: a.host.clone()~ in the new value: choose this when both must keep a host.
- Read ~b.host~ in place of ~a.host~: choose this when ~a~ was only a template.

~~~predict
After ~let b = Server { port: 443, ..a };~, can you still read ~a.port~?
---
Yes, because a ~u16~ is ~Copy~. Only the moved ~host~ is gone from ~a~.
~~~

After the move, ~a~ as a whole cannot be passed to a function, since one of its fields is gone.

> Remember: update syntax moves the fields it takes that are not ~Copy~.`,
task: ['Idris makes a repeat invoice from last month’s one, and both must stay usable', 'Fix `repeat` so that it returns the old and the new invoice', 'The new one has the new amount and the same customer'],
starterError: 'E0382',
starter: String.raw`struct Invoice {
    customer: String,
    cents: u64,
}

fn repeat(old: Invoice, cents: u64) -> (Invoice, Invoice) {
    let new = Invoice { cents, ..old };
    (old, new)
}

fn main() {
    let (old, new) = repeat(Invoice { customer: String::from("Bo"), cents: 500 }, 700);
    println!("{} {} {} {}", old.customer, old.cents, new.customer, new.cents);
}
`,
tests: String.raw`#[test]
fn keeps_both() {
    let (old, new) = repeat(Invoice { customer: String::from("Kim"), cents: 100 }, 250);
    assert_eq!((old.customer.as_str(), old.cents), ("Kim", 100));
    assert_eq!((new.customer.as_str(), new.cents), ("Kim", 250));
}`,
solution: String.raw`struct Invoice {
    customer: String,
    cents: u64,
}

fn repeat(old: Invoice, cents: u64) -> (Invoice, Invoice) {
    let new = Invoice { customer: old.customer.clone(), cents };
    (old, new)
}

fn main() {
    let (old, new) = repeat(Invoice { customer: String::from("Bo"), cents: 500 }, 700);
    println!("{} {} {} {}", old.customer, old.cents, new.customer, new.cents);
}
`,
hint: 'The new invoice needs a customer of its own.',
snippets: [
{ compiles: false, errorCode: 'E0382', code: String.raw`struct Server {
    host: String,
    port: u16,
}

fn main() {
    let a = Server { host: String::from("lab"), port: 80 };
    let b = Server { port: 443, ..a };
    println!("{} {}", a.host, b.port);
}` }] },

{ id: 'methods', bin: 'ch05_05_methods', title: 'Methods live in impl blocks', type: 'code', kind: 'step', difficulty: 4,
tip: "Name a method that hands out a field after the field: `code()`, not `get_code()`. The standard library leaves out the `get_` prefix in most places too. Source: Rust API Guidelines, C-GETTER.",
body: String.raw`Data goes in the ~struct~. Behaviour goes in an ~impl~ block for that type. A function there whose first parameter is ~self~ is a **method**, and you call it with a dot.

~~~rust
struct Counter {
    n: u32,
}

impl Counter {
    fn get(&self) -> u32 {
        self.n
    }

    fn is_busy(&self) -> bool {
        self.get() > 10
    }
}

fn main() {
    let c = Counter { n: 12 };
    println!("{} {}", c.get(), c.is_busy());
}
~~~

~self~ is the value on the left of the dot. ~&self~ borrows it, so the method can read the fields through ~self.n~ and the caller keeps the value. You call ~c.get()~ and not ~(&c).get()~, because Rust adds the borrow for you.

One ~impl~ block can hold several methods, and a type may have more than one block. Methods can call each other through ~self~, so a rule written once is reused everywhere. Callers then cannot forget it.

A method and a field may share a name. ~c.n~ reads the field and ~c.n()~ calls a method, so the parentheses decide.

> Remember: ~&self~ methods read the value they are called on.`,
task: ['Pim’s page describes a parcel', 'Give `Parcel` a method `is_heavy` for more than 10000 grams', 'Add a method `tag` that returns the code, followed by ` HEAVY` when `is_heavy` says so'],
starterError: 'E0599',
starter: String.raw`struct Parcel {
    code: String,
    grams: u32,
}

impl Parcel {
    // write is_heavy and tag here
}

fn main() {
    let p = Parcel { code: String::from("CL-1"), grams: 12000 };
    println!("{} {}", p.is_heavy(), p.tag());
}
`,
tests: String.raw`#[test]
fn heavy_parcels_are_marked() {
    let p = Parcel { code: String::from("CL-1"), grams: 10001 };
    assert!(p.is_heavy());
    assert_eq!(p.tag(), "CL-1 HEAVY");
}

#[test]
fn the_limit_is_not_heavy() {
    let p = Parcel { code: String::from("CL-2"), grams: 10000 };
    assert!(!p.is_heavy());
    assert_eq!(p.tag(), "CL-2");
}`,
solution: String.raw`struct Parcel {
    code: String,
    grams: u32,
}

impl Parcel {
    fn is_heavy(&self) -> bool {
        self.grams > 10000
    }

    fn tag(&self) -> String {
        if self.is_heavy() {
            format!("{} HEAVY", self.code)
        } else {
            self.code.clone()
        }
    }
}

fn main() {
    let p = Parcel { code: String::from("CL-1"), grams: 12000 };
    println!("{} {}", p.is_heavy(), p.tag());
}
`,
hint: 'Inside `tag`, ask `self.is_heavy()`. A borrowed field cannot be moved out, so build or clone the `String`.',
wrong: [['> 10000', '>= 10000']],
snippets: [
{ compiles: true, stdout: '12 true', code: String.raw`struct Counter {
    n: u32,
}

impl Counter {
    fn get(&self) -> u32 {
        self.n
    }

    fn is_busy(&self) -> bool {
        self.get() > 10
    }
}

fn main() {
    let c = Counter { n: 12 };
    println!("{} {}", c.get(), c.is_busy());
}` }] },

{ id: 'mut-methods', bin: 'ch05_06_mut_methods', title: 'Methods that change', type: 'code', kind: 'step', difficulty: 4,
body: String.raw`A method that writes takes ~&mut self~. Calling it needs a mutable borrow, even though you never type ~&mut~:

~~~rust
struct Counter {
    n: u32,
}

impl Counter {
    fn bump(&mut self) {
        self.n += 1;
    }
}

fn main() {
    let c = Counter { n: 0 };
    c.bump();
    println!("{}", c.n);
}
~~~

~~~text
error[E0596]: cannot borrow ${'`'}c${'`'} as mutable, as it is not declared as mutable
  --> src/main.rs:13:5
   |
13 |     c.bump();
   |     ^ cannot borrow as mutable
...
~~~

A mutable borrow needs a mutable owner.

- Declare ~let mut c~: choose this when this piece of code is meant to change the counter.
- Make the method return a new value from ~&self~: choose this when the original must stay as it is.

Changing a balance through methods, not by writing the field directly, keeps the rules in one place. A withdrawal method can refuse to go below zero, and every caller gets that check.

The error points at the call and not at the method, although you did not type the borrow there. The method signature asked for it.

Read the line number in the message first.

> Remember: a ~&mut self~ call needs a ~mut~ value.`,
task: ['Idris keeps a prepaid account for each customer, in cents', '`add` increases the balance', '`withdraw` subtracts and returns true, or changes nothing and returns false if the balance is too small', 'Run the program first and fix the build'],
starterError: 'E0596',
starter: String.raw`struct Account {
    cents: u64,
}

impl Account {
    fn add(&mut self, amount: u64) {}

    fn withdraw(&mut self, amount: u64) -> bool {
        false
    }
}

fn main() {
    let a = Account { cents: 0 };
    a.add(50);
    println!("{} {}", a.withdraw(20), a.cents);
}
`,
expected: 'true 30',
tests: String.raw`#[test]
fn adds_money() {
    let mut a = Account { cents: 5 };
    a.add(10);
    assert_eq!(a.cents, 15);
}

#[test]
fn withdraws_everything() {
    let mut a = Account { cents: 10 };
    assert!(a.withdraw(10));
    assert_eq!(a.cents, 0);
}

#[test]
fn refuses_too_much() {
    let mut a = Account { cents: 10 };
    assert!(!a.withdraw(11));
    assert_eq!(a.cents, 10);
}`,
solution: String.raw`struct Account {
    cents: u64,
}

impl Account {
    fn add(&mut self, amount: u64) {
        self.cents += amount;
    }

    fn withdraw(&mut self, amount: u64) -> bool {
        if amount > self.cents {
            return false;
        }
        self.cents -= amount;
        true
    }
}

fn main() {
    let mut a = Account { cents: 0 };
    a.add(50);
    println!("{} {}", a.withdraw(20), a.cents);
}
`,
hint: 'Test whether the amount fits before you subtract.',
wrong: [['amount > self.cents', 'amount >= self.cents']],
snippets: [
{ compiles: false, errorCode: 'E0596', code: String.raw`struct Counter {
    n: u32,
}

impl Counter {
    fn bump(&mut self) {
        self.n += 1;
    }
}

fn main() {
    let c = Counter { n: 0 };
    c.bump();
    println!("{}", c.n);
}` }] },

{ id: 'receivers', bin: 'ch05_07_receivers', title: 'Three kinds of receiver', type: 'quiz', kind: 'step', difficulty: 4,
body: String.raw`In a large codebase you find the call ~account.check()~. Does it only look at the account, or does it change it? In Rust the signature answers. The first parameter is the **receiver**, and it says how the method uses the value.

| Receiver | The method | The caller afterwards |
| --- | --- | --- |
| ~&self~ | reads | still owns it, unchanged |
| ~&mut self~ | changes | still owns it, maybe changed |
| ~self~ | takes it | cannot use it any more |

![The receiver decides whether the method borrows the value, may write to it, or takes it.](fig:receivers)

A consuming method is useful when the old value must not be used again, such as turning a draft into the finished text:

~~~rust
struct Query {
    table: String,
}

impl Query {
    fn finish(self) -> String {
        format!("SELECT {}", self.table)
    }
}

fn main() {
    let q = Query { table: String::from("users") };
    println!("{}", q.finish());
}
~~~

After the call ~q~ has moved, and a second ~q.finish()~ would not compile.

Pick the weakest receiver that does the job: ~&self~ first, then ~&mut self~, then ~self~. Python writes ~self~ too, but it always allows changes. Java and JavaScript have ~this~ with no promise at all. Go chooses between a value and a pointer, and nothing stops two writers.

> Remember: the receiver tells the caller whether a method reads, writes or consumes.`,
question: 'A method is declared as `fn reset(&mut self)`. Can you call it through a `&Counter`?',
options: ['Yes, the method adds the permission', 'No, a shared reference allows no changes', 'Yes, but the change is thrown away', 'Only when the counter is zero'],
answer: 1,
explain: 'A `&Counter` can only read, so the compiler refuses the call with E0596.',
why: ['A method cannot create a permission that the caller does not have.', null, 'Nothing is silently discarded. The program does not build.', 'The rule is checked from types, not values.'],
more: [
{ question: 'Which receiver should a method have when it only prints the fields?', options: ['`self`', '`&mut self`', '`&self`', 'No parameter'], answer: 2, explain: 'Reading needs no more than a shared borrow.', why: ['That would take the value away from the caller.', 'It would ask for a permission it does not use.', null, 'Without `self` it cannot see the fields of a value.'] }],
snippets: [
{ compiles: true, stdout: 'SELECT users', code: String.raw`struct Query {
    table: String,
}

impl Query {
    fn finish(self) -> String {
        format!("SELECT {}", self.table)
    }
}

fn main() {
    let q = Query { table: String::from("users") };
    println!("{}", q.finish());
}` },
{ compiles: false, errorCode: 'E0382', code: String.raw`struct Query;
impl Query {
    fn finish(self) {}
}
fn main() {
    let q = Query;
    q.finish();
    q.finish();
}` },
{ compiles: false, errorCode: 'E0596', code: String.raw`struct Counter;
impl Counter {
    fn reset(&mut self) {}
}
fn main() {
    let c = Counter;
    let r = &c;
    r.reset();
}` }] },

{ id: 'consume-self', bin: 'ch05_08_consume_self', title: 'Handing the value on', type: 'code', kind: 'step', difficulty: 4,
body: String.raw`A method that takes ~self~ owns the whole value. It can move fields out of it without cloning, because nobody will use the value again.

~~~rust
struct Draft {
    text: String,
}

impl Draft {
    fn publish(self) -> String {
        self.text
    }
}

fn main() {
    let d = Draft { text: String::from("hello") };
    let out = d.publish();
    println!("{out}");
}
~~~

~publish~ hands the heap block over to ~out~. With ~&self~ the same body would fail, since you cannot move a ~String~ out of something you only borrowed.

This shape also describes a one-way step in a process. A draft becomes a message, and an open order becomes a closed one. After the call the compiler stops you from editing the old version, so a whole class of mistakes cannot be written.

The trade is that the caller loses the value. If they need it later, they have to clone it before the call, and that cost is then visible in the code.

> Remember: take ~self~ when the value should be used up.`,
task: ['Mara seals a sack before it leaves, and nothing may be added afterwards', 'Fix `seal` so that it moves the codes out without cloning', 'Change its receiver to match'],
starterError: 'E0507',
starter: String.raw`struct Sack {
    codes: Vec<String>,
}

impl Sack {
    fn seal(&self) -> Vec<String> {
        self.codes
    }
}

fn main() {
    let sack = Sack { codes: vec![String::from("CL-1")] };
    println!("{:?}", sack.seal());
}
`,
tests: String.raw`#[test]
fn hands_over_the_codes() {
    let sack = Sack { codes: vec![String::from("a"), String::from("b")] };
    let before = sack.codes.as_ptr();
    let codes = sack.seal();
    assert_eq!(codes, ["a", "b"]);
    assert_eq!(codes.as_ptr(), before);
}`,
solution: String.raw`struct Sack {
    codes: Vec<String>,
}

impl Sack {
    fn seal(self) -> Vec<String> {
        self.codes
    }
}

fn main() {
    let sack = Sack { codes: vec![String::from("CL-1")] };
    println!("{:?}", sack.seal());
}
`,
hint: 'Which receiver owns the fields?',
snippets: [
{ compiles: true, stdout: 'hello', code: String.raw`struct Draft {
    text: String,
}

impl Draft {
    fn publish(self) -> String {
        self.text
    }
}

fn main() {
    let d = Draft { text: String::from("hello") };
    let out = d.publish();
    println!("{out}");
}` }] },

{ id: 'constructors', bin: 'ch05_09_constructors', title: 'Associated functions', type: 'code', kind: 'step', difficulty: 4,
tip: "When `new()` takes no arguments, give the type a `Default` as well. Often `#[derive(Default)]` is enough, and other code can then create an empty value without knowing your type. Source: Clippy documentation, new_without_default.",
body: String.raw`Java has ~new Rect(3, 4)~, and Python has ~__init__~. Rust has neither, yet you have already written ~String::from~ and ~Vec::new~.

A function inside ~impl~ with **no** ~self~ parameter is an **associated function**. It belongs to the type, not to one value, much like a static method. You call it with ~::~.

~~~rust
struct Rect {
    w: u32,
    h: u32,
}

impl Rect {
    fn new(w: u32, h: u32) -> Self {
        Self { w, h }
    }

    fn square(side: u32) -> Self {
        Self::new(side, side)
    }
}

fn main() {
    let r = Rect::square(3);
    println!("{} {}", r.w, r.h);
}
~~~

~Self~ is short for the type of the ~impl~ block, here ~Rect~. ~Rect::new(3, 4)~ needs no existing value.

The language does not treat ~new~ specially. There is also no overloading, so two functions cannot share a name with different parameters. Each way of building gets its own clear name. ~square(3)~ says more than a constructor with one mystery number, and it calls ~new~ so that the field setup is written once.

> Remember: no ~self~ means you call it as ~Type::function()~.`,
task: ['Noor sets up lockers for the courier app', 'Write `Locker::empty(number)` for a locker with no parcel', 'Write `Locker::filled(number, code)` for one that holds a parcel'],
starterError: 'E0599',
starter: String.raw`struct Locker {
    number: u32,
    parcel: Option<String>,
}

impl Locker {
    // write empty and filled here
}

fn main() {
    let a = Locker::empty(1);
    let b = Locker::filled(2, "CL-1");
    println!("{} {:?} {} {:?}", a.number, a.parcel, b.number, b.parcel);
}
`,
tests: String.raw`#[test]
fn builds_an_empty_locker() {
    let a = Locker::empty(3);
    assert_eq!(a.number, 3);
    assert_eq!(a.parcel, None);
}

#[test]
fn builds_a_filled_locker() {
    let b = Locker::filled(4, "CL-9");
    assert_eq!(b.number, 4);
    assert_eq!(b.parcel, Some(String::from("CL-9")));
}`,
solution: String.raw`struct Locker {
    number: u32,
    parcel: Option<String>,
}

impl Locker {
    fn empty(number: u32) -> Self {
        Self { number, parcel: None }
    }

    fn filled(number: u32, code: &str) -> Self {
        Self { number, parcel: Some(code.to_string()) }
    }
}

fn main() {
    let a = Locker::empty(1);
    let b = Locker::filled(2, "CL-1");
    println!("{} {:?} {} {:?}", a.number, a.parcel, b.number, b.parcel);
}
`,
hint: 'An `Option<String>` is either `None` or `Some` holding a `String`.',
snippets: [
{ compiles: true, stdout: '3 3', code: String.raw`struct Rect {
    w: u32,
    h: u32,
}

impl Rect {
    fn new(w: u32, h: u32) -> Self {
        Self { w, h }
    }

    fn square(side: u32) -> Self {
        Self::new(side, side)
    }
}

fn main() {
    let r = Rect::square(3);
    println!("{} {}", r.w, r.h);
}` }] },

{ id: 'dot-or-path', bin: 'ch05_10_dot_or_path', title: 'A dot needs a value', type: 'quiz', kind: 'step', difficulty: 4,
body: String.raw`Calling an associated function with a dot does not work:

~~~rust
struct Rect;

impl Rect {
    fn new() -> Self {
        Rect
    }
}

fn main() {
    let a = Rect::new();
    let b = a.new();
}
~~~

~~~text
error[E0599]: no method named ${'`'}new${'`'} found for struct ${'`'}Rect${'`'} in the current scope
  --> src/main.rs:11:15
   |
 1 | struct Rect;
   | ----------- method ${'`'}new${'`'} not found for this struct
...
11 |     let b = a.new();
   |               ^^^ this is an associated function, not a method
...
~~~

A dot looks for a function with a receiver, and ~new~ has none. Write ~Rect::new()~ to call it on the type. If the function needs data from the value, give it ~&self~ instead.

| Declared as | Called as |
| --- | --- |
| ~fn new() -> Self~ | ~Type::new()~ |
| ~fn area(&self)~ | ~value.area()~ |

~String::from~, ~String::new~, ~Vec::new~ and ~String::with_capacity~ are all associated functions from the standard library. The ~::~ tells you that the call is about the type. A method can also be written the long way, as ~Rect::area(&r)~, where you pass the value yourself.

The compiler message names the function and says that it is not a method. That line tells you to change the call.

Read the line number in the message first.

> Remember: ~::~ starts from a type, and a dot starts from a value.`,
question: 'Inside `impl User`, which signature is a constructor that you call as `User::guest()`?',
options: ['`fn guest(&self) -> Self`', '`fn guest(self) -> User`', '`fn guest() -> Self`', '`fn Self() -> guest`'],
answer: 2,
explain: 'No `self` parameter means it is called on the type with `::`.',
why: ['This needs an existing `User`, so it cannot be called on the type alone.', 'This takes an existing `User` and consumes it.', null, '`Self` is a type name and cannot be used as a function name.'],
more: [
{ question: 'What does this print?', code: 'struct Tank { level: u32 }\nimpl Tank {\n    fn new() -> Self { Self { level: 5 } }\n    fn fill(&mut self) { self.level += 1; }\n}\nlet mut t = Tank::new();\nt.fill();\nprintln!("{}", t.level);', options: ['`5`', '`1`', 'A compile error', '`6`'], answer: 3, explain: '`new` builds the value with 5, and `fill` adds 1 to that same value.', why: ['`fill` takes `&mut self`, so the change stays.', '`new` sets the level to 5, not 0.', '`t` is `mut`, so the mutable borrow is allowed.', null] }],
snippets: [
{ compiles: false, errorCode: 'E0599', code: String.raw`struct Rect;

impl Rect {
    fn new() -> Self {
        Rect
    }
}

fn main() {
    let a = Rect::new();
    let b = a.new();
}` },
{ compiles: true, stdout: '6', code: String.raw`fn main() {
    struct Tank { level: u32 }
    impl Tank {
        fn new() -> Self { Self { level: 5 } }
        fn fill(&mut self) { self.level += 1; }
    }
    let mut t = Tank::new();
    t.fill();
    println!("{}", t.level);
}` }] },

{ id: 'guarding-constructor', bin: 'ch05_11_guarding', title: 'Constructors that refuse', type: 'code', kind: 'step', difficulty: 5,
body: String.raw`A constructor is a good place to refuse bad input. Return ~Option<Self>~ when building may fail, so that the caller has to deal with it:

~~~rust
struct Percent {
    value: u8,
}

impl Percent {
    const MAX: u8 = 100;

    fn new(value: u8) -> Option<Self> {
        if value > Self::MAX {
            None
        } else {
            Some(Self { value })
        }
    }
}

fn main() {
    let good = Percent::new(40);
    if let Some(p) = &good {
        println!("{}", p.value);
    }
    println!("{}", Percent::new(150).is_some());
}
~~~

~Option~ holds either ~Some~ with a value, or ~None~. The Enums and matching chapter explains it. ~is_some()~ asks which one you have.

~const MAX~ is an **associated constant**. It keeps a limit next to the type it describes, in place of a loose global name. Outside the block you write ~Percent::MAX~.

With the fields kept private in a module, as in the Modules chapter, ~new~ is the only way in. Every ~Percent~ in the program is then valid.

A caller opens the result with ~if let Some(p)~, as above. In a test, ~unwrap()~ takes the value out and fails the test on ~None~.

> Remember: check the rules once, where the value is made.`,
task: ['Idris rejects invoices that are empty or too large', 'Add the associated constant `LIMIT` of 1_000_000 cents', '`Invoice::new` returns `None` for 0 cents, for amounts above `LIMIT` and for an empty customer name'],
starterError: 'no associated function or constant named `LIMIT`',
starter: String.raw`struct Invoice {
    customer: String,
    cents: u64,
}

impl Invoice {
    fn new(customer: &str, cents: u64) -> Option<Self> {
        Some(Self { customer: customer.to_string(), cents })
    }
}

fn main() {
    if let Some(i) = Invoice::new("Bo", 500) {
        println!("{} {}", i.customer, i.cents);
    }
}
`,
tests: String.raw`#[test]
fn accepts_a_normal_invoice() {
    let i = Invoice::new("Bo", 500).unwrap();
    assert_eq!((i.customer.as_str(), i.cents), ("Bo", 500));
}

#[test]
fn accepts_the_limit() {
    assert!(Invoice::new("Bo", Invoice::LIMIT).is_some());
    assert_eq!(Invoice::LIMIT, 1_000_000);
}

#[test]
fn rejects_bad_amounts() {
    assert!(Invoice::new("Bo", 0).is_none());
    assert!(Invoice::new("Bo", 1_000_001).is_none());
}

#[test]
fn rejects_a_missing_name() {
    assert!(Invoice::new("", 5).is_none());
}`,
solution: String.raw`struct Invoice {
    customer: String,
    cents: u64,
}

impl Invoice {
    const LIMIT: u64 = 1_000_000;

    fn new(customer: &str, cents: u64) -> Option<Self> {
        if customer.is_empty() || cents == 0 || cents > Self::LIMIT {
            return None;
        }
        Some(Self { customer: customer.to_string(), cents })
    }
}

fn main() {
    if let Some(i) = Invoice::new("Bo", 500) {
        println!("{} {}", i.customer, i.cents);
    }
}
`,
hint: 'One guard with `||` can cover all three reasons to refuse.',
wrong: [['cents > Self::LIMIT', 'cents >= Self::LIMIT']],
snippets: [
{ compiles: true, stdout: '40\nfalse', code: String.raw`struct Percent {
    value: u8,
}

impl Percent {
    const MAX: u8 = 100;

    fn new(value: u8) -> Option<Self> {
        if value > Self::MAX {
            None
        } else {
            Some(Self { value })
        }
    }
}

fn main() {
    let good = Percent::new(40);
    if let Some(p) = &good {
        println!("{}", p.value);
    }
    println!("{}", Percent::new(150).is_some());
}` }] },

{ id: 'derives', bin: 'ch05_12_derives', title: 'Debug, Clone, PartialEq', type: 'quiz', kind: 'step', difficulty: 4,
tip: "Derive the common traits when you create a public type. Users of your library cannot add `Debug` or `Clone` to it themselves. Source: Rust API Guidelines, C-COMMON-TRAITS.",
body: String.raw`A new struct can do almost nothing: it cannot be printed or compared. Such an ability is a **trait**. For the common ones, the compiler can write the code itself when you ask with ~#[derive(...)]~.

~~~rust
#[derive(Debug, Clone, PartialEq)]
struct Point {
    x: i32,
    y: i32,
}

fn main() {
    let a = Point { x: 1, y: 2 };
    let mut b = a.clone();
    b.x = 5;
    println!("{a:?}");
    println!("{}", a == b);
}
~~~

| Derive | Gives you | Needed for |
| --- | --- | --- |
| ~Debug~ | ~{:?}~ | ~assert_eq!~, logging |
| ~Clone~ | ~.clone()~ | independent duplicates |
| ~Copy~ | copy on assignment | small values without heap data |
| ~PartialEq~ | ~==~ and ~!=~ | comparisons, tests |

A derive works only if every field has that ability. A struct with a ~String~ field can derive ~Clone~ but not ~Copy~. When you add a field later, the derived code picks it up without any edit.

Java compares identity until you write ~equals~ yourself, and JavaScript ~===~ also asks whether two objects are the same one. Rust has no default at all. You can leave an ability out on purpose, so a type that holds a password may skip ~Debug~ and never reach a log.

> Remember: a struct gets an ability only when you derive or write it.`,
question: 'What does this print?',
code: '#[derive(Clone, PartialEq)]\nstruct Tag { name: String }\nlet a = Tag { name: String::from("v1") };\nlet mut b = a.clone();\nb.name.push(\'0\');\nprintln!("{} {}", a == b, a == a.clone());',
options: ['`true true`', '`false true`', 'A compile error', '`false false`'],
answer: 1,
explain: '`b` now holds `v10`. A new clone of `a` still holds `v1`.',
why: ['`b` was changed after the clone, so it differs from `a`.', null, 'Both `Clone` and `PartialEq` are derived.', 'A fresh clone of `a` is equal to `a`.'],
more: [
{ question: '`assert_eq!(left, right)` on your struct fails to compile. Which derives does it need?', options: ['`Clone` and `PartialEq`', '`Debug` alone', '`PartialEq` and `Debug`', '`Copy` and `Debug`'], answer: 2, explain: 'The macro compares with `==` and prints both sides with `{:?}` when they differ.', why: ['`assert_eq!` never clones, but it must be able to print.', 'It also has to compare the two values.', null, '`Copy` is about assignment, not comparison.'] }],
snippets: [
{ compiles: true, stdout: 'Point { x: 1, y: 2 }\nfalse', code: String.raw`#[derive(Debug, Clone, PartialEq)]
struct Point {
    x: i32,
    y: i32,
}

fn main() {
    let a = Point { x: 1, y: 2 };
    let mut b = a.clone();
    b.x = 5;
    println!("{a:?}");
    println!("{}", a == b);
}` },
{ compiles: true, stdout: 'false true', code: String.raw`fn main() {
    #[derive(Clone, PartialEq)]
    struct Tag { name: String }
    let a = Tag { name: String::from("v1") };
    let mut b = a.clone();
    b.name.push('0');
    println!("{} {}", a == b, a == a.clone());
}` },
{ compiles: false, errorCode: 'E0204', code: String.raw`#[derive(Clone, Copy)]
struct User {
    name: String,
}
fn main() {}` }] },

{ id: 'compare-structs', bin: 'ch05_13_compare_structs', title: 'Comparing without PartialEq', type: 'code', kind: 'step', difficulty: 4,
body: String.raw`Two structs with equal fields still cannot be compared until you ask for it:

~~~rust
struct Point {
    x: i32,
}

fn main() {
    let a = Point { x: 1 };
    let b = Point { x: 1 };
    println!("{}", a == b);
}
~~~

~~~text
error[E0369]: binary operation ${'`'}==${'`'} cannot be applied to type ${'`'}Point${'`'}
 --> src/main.rs:8:22
  |
8 |     println!("{}", a == b);
  |                    - ^^ - Point
  |                    |
  |                    Point
  |
note: an implementation of ${'`'}PartialEq${'`'} might be missing for ${'`'}Point${'`'}
...
~~~

~==~ is provided by the trait ~PartialEq~, and ~Point~ does not have it. The ~note~ further down shows the line to add.

- Add ~#[derive(PartialEq)]~: choose this when equal means that every field is equal.
- Compare one field, such as ~a.x == b.x~: choose this when only an identifier should count.

A missing ~Debug~ produces E0277 in the same way, when you write ~{:?}~. Most data types in a service start with all of ~#[derive(Debug, Clone, PartialEq)]~. The Traits and generics chapter explains how to write an ability by hand when the derived one is wrong.

The message also lists both sides of the comparison, so you can see which type lacks the ability.

> Remember: decide what equal means before you compare.`,
task: ['Pim finds duplicate customer records', 'Two records are the same person when their `id` matches, even if the name is spelled differently', 'Fix `same_person` and leave the struct without `PartialEq`'],
starterError: 'E0369',
starter: String.raw`struct Customer {
    id: u32,
    name: String,
}

fn same_person(a: &Customer, b: &Customer) -> bool {
    a == b
}

fn main() {
    let a = Customer { id: 1, name: String::from("Bo") };
    let b = Customer { id: 1, name: String::from("Bo L") };
    println!("{} {} {}", same_person(&a, &b), a.name, b.name);
}
`,
tests: String.raw`fn customer(id: u32, name: &str) -> Customer {
    Customer { id, name: name.to_string() }
}

#[test]
fn the_same_id_is_the_same_person() {
    assert!(same_person(&customer(1, "Bo"), &customer(1, "Bo L")));
}

#[test]
fn a_different_id_is_not() {
    assert!(!same_person(&customer(1, "Bo"), &customer(2, "Bo")));
}`,
solution: String.raw`struct Customer {
    id: u32,
    name: String,
}

fn same_person(a: &Customer, b: &Customer) -> bool {
    a.id == b.id
}

fn main() {
    let a = Customer { id: 1, name: String::from("Bo") };
    let b = Customer { id: 1, name: String::from("Bo L") };
    println!("{} {} {}", same_person(&a, &b), a.name, b.name);
}
`,
hint: 'The ticket says which single field identifies a customer.',
wrong: [['a.id == b.id', 'a.name == b.name']],
snippets: [
{ compiles: false, errorCode: 'E0369', code: String.raw`struct Point {
    x: i32,
}

fn main() {
    let a = Point { x: 1 };
    let b = Point { x: 1 };
    println!("{}", a == b);
}` },
{ compiles: false, errorCode: 'E0277', code: String.raw`struct P;
fn main() {
    println!("{:?}", P);
}` }] },

{ id: 'vec-field', bin: 'ch05_14_vec_field', title: 'A struct that owns a list', type: 'code', kind: 'step', difficulty: 4,
body: String.raw`A field can be a ~Vec~, and then the struct owns the list and everything in it. Three operations are enough for now: create it, ~push~, and walk over it with a ~for~ loop.

~~~rust
struct Route {
    stops: Vec<String>,
}

fn main() {
    let mut r = Route { stops: Vec::new() };
    r.stops.push(String::from("Elm St"));
    r.stops.push(String::from("Pier 4"));
    for stop in &r.stops {
        println!("{stop}");
    }
    println!("{}", r.stops.len());
}
~~~

~for stop in &r.stops~ lends each item and leaves the list intact. Without the ~&~, the loop would try to consume the list, and ~r.stops~ could not be used afterwards.

A method that adds to the list takes ~&mut self~, and one that only walks over it takes ~&self~. If a method receives text as ~&str~, it stores its own ~String~ with ~to_string()~. The caller can then pass a literal, and the struct owns its text for as long as it lives.

When the struct is dropped, the list and each ~String~ inside it are dropped with it.

> Remember: loop over ~&self.list~ to read it and keep it.`,
task: ['Noor’s app holds the stops of one route', '`add` stores a stop', '`letters` returns the total number of bytes in all stop names', 'Keep the route usable after counting'],
starter: String.raw`struct Route {
    stops: Vec<String>,
}

impl Route {
    fn add(&mut self, stop: &str) {}

    fn letters(&self) -> usize {
        0
    }
}

fn main() {
    let mut r = Route { stops: Vec::new() };
    r.add("Elm St");
    println!("{} {}", r.letters(), r.stops.len());
}
`,
tests: String.raw`#[test]
fn adds_and_counts() {
    let mut r = Route { stops: Vec::new() };
    r.add("Elm");
    r.add("Pier 4");
    assert_eq!(r.stops, ["Elm", "Pier 4"]);
    assert_eq!(r.letters(), 9);
}

#[test]
fn an_empty_route() {
    let r = Route { stops: Vec::new() };
    assert_eq!(r.letters(), 0);
}`,
solution: String.raw`struct Route {
    stops: Vec<String>,
}

impl Route {
    fn add(&mut self, stop: &str) {
        self.stops.push(stop.to_string());
    }

    fn letters(&self) -> usize {
        let mut total = 0;
        for stop in &self.stops {
            total += stop.len();
        }
        total
    }
}

fn main() {
    let mut r = Route { stops: Vec::new() };
    r.add("Elm St");
    println!("{} {}", r.letters(), r.stops.len());
}
`,
hint: 'Start a sum at zero and walk over a borrowed list.',
wrong: [['total += stop.len();', 'total += 1;']],
snippets: [
{ compiles: true, stdout: 'Elm St\nPier 4\n2', code: String.raw`struct Route {
    stops: Vec<String>,
}

fn main() {
    let mut r = Route { stops: Vec::new() };
    r.stops.push(String::from("Elm St"));
    r.stops.push(String::from("Pier 4"));
    for stop in &r.stops {
        println!("{stop}");
    }
    println!("{}", r.stops.len());
}` },
{ compiles: false, errorCode: 'E0382', code: String.raw`fn main() {
    let names = vec![String::new()];
    for _name in names {}
    println!("{}", names.len());
}` }] },

{ id: 'money-integers', bin: 'ch05_15_money', title: 'Money in integers', type: 'quiz', kind: 'step', difficulty: 4,
tip: "Give a unit its own type, such as `struct Cents(u64)` and `struct Grams(u64)`. The compiler then stops you from adding a weight to a price. Source: Rust API Guidelines, C-NEWTYPE.",
body: String.raw`Store prices as whole cents. Floating point cannot hold 0.10 exactly, and the small errors show up in totals:

~~~rust
fn main() {
    let sum: f64 = 0.1 + 0.2;
    println!("{} {sum}", sum == 0.3);
}
~~~

This prints ~false 0.30000000000000004~. A customer who is billed one cent wrong will write to support, and a report that sums thousands of rows drifts further.

Integers have no such drift. Keep the amount as ~cents: u64~ and turn it into euros only when you print it. Division gives the whole euros and the remainder gives the cents:

~~~rust
fn main() {
    let cents: u64 = 1405;
    println!("{}.{:02}", cents / 100, cents % 100);
}
~~~

The ~02~ matters. Without it, 1405 cents would print as ~14.5~, which a reader takes to be fifty cents.

A total over many lines multiplies the price by the quantity for each line and adds the result to a sum that starts at zero. An empty list then gives 0 without any special case.

> Remember: count money in cents, and format it at the edge.`,
question: 'Which field type should hold a price?',
options: ['`f64` in euros', '`u64` in cents', '`String`', '`f32` in cents'],
answer: 1,
explain: 'Integer cents add up exactly.',
why: ['Values such as 0.10 are not exact in floating point.', null, 'Text cannot be added up.', 'A float still rounds, and `f32` rounds sooner.'],
more: [
{ question: 'What does `format!("{}.{:02}", 705 / 100, 705 % 100)` give?', options: ['`7.5`', '`705.00`', '`7.05`', '`7.50`'], answer: 2, explain: 'The quotient is 7 and the remainder is 5, padded to `05`.', why: ['The `02` pads the remainder with a zero.', 'The amount is divided by 100 first.', null, 'The zero goes in front of the 5.'] }],
snippets: [
{ compiles: true, stdout: 'false 0.30000000000000004', code: String.raw`fn main() {
    let sum: f64 = 0.1 + 0.2;
    println!("{} {sum}", sum == 0.3);
}` },
{ compiles: true, stdout: '14.05', code: String.raw`fn main() {
    let cents: u64 = 1405;
    println!("{}.{:02}", cents / 100, cents % 100);
}` }] },

{ id: 'task-cart', bin: 'ch05_16_invoice_cart', title: 'Put it together: an invoice', type: 'code', kind: 'step', difficulty: 5,
body: String.raw`A first version of a billing screen often passes a list of rows and a separate total around, and the two drift apart. Put the data and the rules in one type.

A ~Line~ is one row, and a ~Bill~ owns a ~Vec~ of lines. ~new~ has no receiver. ~add~ changes the bill, so it takes ~&mut self~. ~total~ only reads, so it takes ~&self~.

A derive on the outer type needs it on every field's type. Deriving ~PartialEq~ on a struct that holds a ~Vec<Line>~ fails until ~Line~ has it too:

~~~rust
struct Line;

#[derive(PartialEq)]
struct Bill {
    lines: Vec<Line>,
}
~~~

The compiler reports E0369 and names the field. ~Vec~ itself can be compared, but only when its items can.

Write ~new~ and ~add~ first, so that the program can build a bill before the total exists. Then run the tests and let each error tell you which derive is missing. Start with one derive on ~Bill~, and see what the compiler asks for next.

> Remember: the type owns its data, and its methods decide who may change it.`,
task: ['Idris needs a bill that can be copied and compared', '`add(name, cents, qty)` adds a line', '`total` returns the sum of cents × qty', 'Derive what the tests need'],
starterError: 'E0369',
starter: String.raw`struct Line {
    name: String,
    cents: u32,
    qty: u32,
}

struct Bill {
    lines: Vec<Line>,
}

impl Bill {
    fn new() -> Self {
        Self { lines: Vec::new() }
    }

    fn add(&mut self, name: &str, cents: u32, qty: u32) {}

    fn total(&self) -> u32 {
        0
    }
}

fn main() {
    let mut bill = Bill::new();
    bill.add("pickup", 250, 2);
    println!("{}", bill.total());
}
`,
tests: String.raw`#[test]
fn new_bill_is_empty() {
    assert_eq!(Bill::new().total(), 0);
}

#[test]
fn multiplies_by_quantity() {
    let mut b = Bill::new();
    b.add("pickup", 250, 2);
    b.add("insurance", 900, 1);
    assert_eq!(b.total(), 1400);
}

#[test]
fn bills_can_be_cloned_and_compared() {
    let mut a = Bill::new();
    a.add("pickup", 1, 1);
    let b = a.clone();
    assert_eq!(a, b);
    assert_ne!(a, Bill::new());
}`,
solution: String.raw`#[derive(Debug, Clone, PartialEq)]
struct Line {
    name: String,
    cents: u32,
    qty: u32,
}

#[derive(Debug, Clone, PartialEq)]
struct Bill {
    lines: Vec<Line>,
}

impl Bill {
    fn new() -> Self {
        Self { lines: Vec::new() }
    }

    fn add(&mut self, name: &str, cents: u32, qty: u32) {
        self.lines.push(Line { name: name.to_string(), cents, qty });
    }

    fn total(&self) -> u32 {
        let mut sum = 0;
        for line in &self.lines {
            sum += line.cents * line.qty;
        }
        sum
    }
}

fn main() {
    let mut bill = Bill::new();
    bill.add("pickup", 250, 2);
    println!("{}", bill.total());
}
`,
hint: 'Both structs need the same three derives.',
wrong: [['line.cents * line.qty', 'line.cents']],
snippets: [
{ compiles: false, errorCode: 'E0369', code: String.raw`struct Line;

#[derive(PartialEq)]
struct Bill {
    lines: Vec<Line>,
}

fn main() {}` }] }
],

challenges: [
{ id: 'locker-bank', bin: 'ch05_17_locker_bank', title: 'The locker bank', type: 'code', kind: 'challenge', difficulty: 6,
body: String.raw`Noor’s courier app manages a bank of lockers, numbered from 1. Each holds at most one parcel.

~LockerBank::new(size)~ makes empty lockers. ~store~ puts a code into the free locker with the lowest number and returns that number, or 0 when the bank is full. A code that is already stored is refused with 0. ~collect~ empties the locker that holds the code and returns true, or false when no locker has it. ~free~ counts the empty lockers.

~~~rust
fn new(size: u32) -> Self
fn store(&mut self, code: &str) -> u32
fn collect(&mut self, code: &str) -> bool
fn free(&self) -> usize
~~~

An empty locker holds ~None~. Compare a slot with ~*slot == Some(code.to_string())~.`,
starter: String.raw`struct LockerBank {
    slots: Vec<Option<String>>,
}

impl LockerBank {
    fn new(size: u32) -> Self {
        todo!()
    }

    fn store(&mut self, code: &str) -> u32 {
        todo!()
    }

    fn collect(&mut self, code: &str) -> bool {
        todo!()
    }

    fn free(&self) -> usize {
        todo!()
    }
}

fn main() {
    let mut bank = LockerBank::new(3);
    let number = bank.store("CL-1");
    println!("{number} {} {}", bank.collect("CL-1"), bank.free());
}
`,
tests: String.raw`#[test]
fn starts_empty() {
    assert_eq!(LockerBank::new(4).free(), 4);
}

#[test]
fn stores_in_order() {
    let mut b = LockerBank::new(3);
    assert_eq!(b.store("a"), 1);
    assert_eq!(b.store("b"), 2);
    assert_eq!(b.free(), 1);
}

#[test]
fn says_when_full() {
    let mut b = LockerBank::new(1);
    b.store("a");
    assert_eq!(b.store("b"), 0);
}

#[test]
fn refuses_a_duplicate() {
    let mut b = LockerBank::new(3);
    b.store("a");
    assert_eq!(b.store("a"), 0);
    assert_eq!(b.free(), 2);
}

#[test]
fn reuses_the_lowest_free_locker() {
    let mut b = LockerBank::new(3);
    b.store("a");
    b.store("b");
    assert!(b.collect("a"));
    assert_eq!(b.store("c"), 1);
}

#[test]
fn duplicate_behind_a_free_locker() {
    let mut b = LockerBank::new(3);
    b.store("a");
    b.store("b");
    b.collect("a");
    assert_eq!(b.store("b"), 0);
}

#[test]
fn cannot_collect_twice() {
    let mut b = LockerBank::new(2);
    b.store("a");
    assert!(b.collect("a"));
    assert!(!b.collect("a"));
}`,
solution: String.raw`struct LockerBank {
    slots: Vec<Option<String>>,
}

impl LockerBank {
    fn new(size: u32) -> Self {
        let mut slots = Vec::new();
        for _ in 0..size {
            slots.push(None);
        }
        Self { slots }
    }

    fn store(&mut self, code: &str) -> u32 {
        let wanted = Some(code.to_string());
        let mut target = 0;
        let mut number = 0;
        for slot in &self.slots {
            number += 1;
            if *slot == wanted {
                return 0;
            }
            if target == 0 && slot.is_none() {
                target = number;
            }
        }
        if target != 0 {
            self.slots[target as usize - 1] = wanted;
        }
        target
    }

    fn collect(&mut self, code: &str) -> bool {
        let wanted = Some(code.to_string());
        for slot in &mut self.slots {
            if *slot == wanted {
                *slot = None;
                return true;
            }
        }
        false
    }

    fn free(&self) -> usize {
        let mut count = 0;
        for slot in &self.slots {
            if slot.is_none() {
                count += 1;
            }
        }
        count
    }
}

fn main() {
    let mut bank = LockerBank::new(3);
    let number = bank.store("CL-1");
    println!("{number} {} {}", bank.collect("CL-1"), bank.free());
}
`,
hint: 'In `store`, walk the whole bank before you write, so that a duplicate behind a free locker is still found. `for slot in &mut self.slots` lets you change a slot.',
wrong: [['if target == 0 && slot.is_none() {', 'if slot.is_none() {']] },

{ id: 'day-route', bin: 'ch05_18_day_route', title: 'One courier, one day', type: 'code', kind: 'challenge', difficulty: 6,
body: String.raw`A route keeps the stops still to visit, in order, and counts the deliveries made.

~Route::new()~ starts empty. ~add~ appends a stop, unless that stop is already waiting, and returns whether it was added. ~deliver~ removes a named stop, counts it and returns true, or returns false. ~next~ gives the first waiting stop, or ~""~. ~report~ consumes the route and returns ~done 2, left 1~.

~~~rust
fn new() -> Self
fn add(&mut self, stop: &str) -> bool
fn deliver(&mut self, stop: &str) -> bool
fn next(&self) -> &str
fn report(self) -> String
~~~

~list.remove(i)~ takes out the item at position ~i~ and shifts the rest forward.`,
starter: String.raw`struct Route {
    waiting: Vec<String>,
    done: u32,
}

impl Route {
    fn new() -> Self {
        todo!()
    }

    fn add(&mut self, stop: &str) -> bool {
        todo!()
    }

    fn deliver(&mut self, stop: &str) -> bool {
        todo!()
    }

    fn next(&self) -> &str {
        todo!()
    }

    fn report(self) -> String {
        todo!()
    }
}

fn main() {
    let mut route = Route::new();
    route.add("Elm");
    println!("{}", route.next());
    println!("{}", route.deliver("Elm"));
    println!("{}", route.report());
}
`,
tests: String.raw`#[test]
fn starts_empty() {
    let r = Route::new();
    assert_eq!(r.next(), "");
    assert_eq!(r.report(), "done 0, left 0");
}

#[test]
fn keeps_the_order() {
    let mut r = Route::new();
    assert!(r.add("A"));
    assert!(r.add("B"));
    assert_eq!(r.next(), "A");
}

#[test]
fn refuses_a_waiting_stop() {
    let mut r = Route::new();
    r.add("A");
    assert!(!r.add("A"));
    assert_eq!(r.report(), "done 0, left 1");
}

#[test]
fn delivers_from_the_middle() {
    let mut r = Route::new();
    r.add("A");
    r.add("B");
    r.add("C");
    assert!(r.deliver("B"));
    assert_eq!(r.next(), "A");
    assert_eq!(r.report(), "done 1, left 2");
}

#[test]
fn unknown_stop_changes_nothing() {
    let mut r = Route::new();
    r.add("A");
    assert!(!r.deliver("Z"));
    assert_eq!(r.report(), "done 0, left 1");
}

#[test]
fn a_delivered_stop_may_return() {
    let mut r = Route::new();
    r.add("A");
    r.deliver("A");
    assert!(r.add("A"));
}`,
solution: String.raw`struct Route {
    waiting: Vec<String>,
    done: u32,
}

impl Route {
    fn new() -> Self {
        Self { waiting: Vec::new(), done: 0 }
    }

    fn add(&mut self, stop: &str) -> bool {
        for waiting in &self.waiting {
            if waiting == stop {
                return false;
            }
        }
        self.waiting.push(stop.to_string());
        true
    }

    fn deliver(&mut self, stop: &str) -> bool {
        for i in 0..self.waiting.len() {
            if self.waiting[i] == stop {
                self.waiting.remove(i);
                self.done += 1;
                return true;
            }
        }
        false
    }

    fn next(&self) -> &str {
        if self.waiting.is_empty() {
            ""
        } else {
            &self.waiting[0]
        }
    }

    fn report(self) -> String {
        format!("done {}, left {}", self.done, self.waiting.len())
    }
}

fn main() {
    let mut route = Route::new();
    route.add("Elm");
    println!("{}", route.next());
    println!("{}", route.deliver("Elm"));
    println!("{}", route.report());
}
`,
hint: 'Find the position first, then remove it and leave the loop at once. `next` can lend a `&str` view of the first item.',
wrong: [['self.done += 1;', '']] }
]
} satisfies Chapter;
