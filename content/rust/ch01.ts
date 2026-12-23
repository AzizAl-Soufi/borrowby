import type { Chapter } from '../../src/lib/course/types.ts';

export default {
id: 'ch01', title: 'First steps', summary: 'Cargo, bindings, number types and printing.',
lessons: [

{ id: 'first-run', bin: 'ch01_01_first_run', title: 'Your first run at Crateline', type: 'code', kind: 'step', difficulty: 1,
body: String.raw`Welcome to **Crateline**, a small parcel delivery company that is moving its backend to Rust. You have just joined the team that does the moving.

You will take tickets from four colleagues. **Mara** runs the depot, **Idris** owns billing, **Noor** leads the courier app and **Pim** works in support.

A Rust program starts in a function called ~main~. This one prints a single line:

~~~rust
fn main() {
    println!("Depot open");
}
~~~

~fn~ begins a function, and the braces hold its body. ~println!~ prints the text between the quotes and then starts a new line. Each instruction ends with a semicolon.

**Cargo** is the tool that builds and runs Rust code. In a terminal, ~cargo new hello~ makes a project, and ~cargo run~ inside its folder compiles the program and starts it.

In the editor you work the same way. Press Run to see what a program prints, then change it and run it again. The code runs on the public Rust Playground, so you can start before you install anything.

A function can also hand a value back. In the task, ~greeting~ returns fixed text, which its first line writes as ~-> &'static str~. You only need to change the words between the quotes.

> Remember: execution starts at ~main~, and ~println!~ prints a line.`,
task: ['Mara wants the depot screen to greet the morning shift', 'Make `greeting` return exactly `Good morning, Crateline!`', 'Run the program and check the printed line'],
starter: String.raw`fn greeting() -> &'static str {
    "Hello, world!"
}

fn main() {
    println!("{}", greeting());
}
`,
expected: 'Good morning, Crateline!',
tests: String.raw`#[test]
fn greets_the_shift() {
    assert_eq!(greeting(), "Good morning, Crateline!");
}`,
solution: String.raw`fn greeting() -> &'static str {
    "Good morning, Crateline!"
}

fn main() {
    println!("{}", greeting());
}
`,
hint: 'The comma and the exclamation mark are part of the text.',
snippets: [
{ compiles: true, stdout: 'Depot open', code: String.raw`fn main() {
    println!("Depot open");
}` }] },

{ id: 'cargo', bin: 'ch01_02_project_layout', title: 'Cargo and project layout', type: 'quiz', kind: 'step', difficulty: 1,
body: String.raw`You clone a Rust project that you have never seen. There is no build script and no list of commands in the README. You type ~cargo test~, and it works.

Cargo is Rust's build tool, package manager and test runner in one. Think of npm, a bundler and a test framework, shipped with the language. Because nearly every project uses it, projects share one shape.

~~~sh
cargo new hello
cd hello
cargo run
~~~

~cargo new~ writes a small program that prints ~Hello, world!~. ~cargo run~ compiles it and then starts it.

![A new project after its first build. You edit the files in the middle, and Cargo writes the rest.](fig:layout)

- ~Cargo.toml~ is the file you write. It holds the name, the version, the edition and the dependencies, which are other people's libraries that you use.
- ~Cargo.lock~ is written by Cargo. It records the exact version of every dependency.
- ~src/main.rs~ holds ~fn main~, where the program starts.
- ~target/~ holds everything the compiler produces. It is large, and it stays out of git.

The **edition** names a set of language rules. It lets the language change without breaking older projects. A newly created project names edition 2024. The programs in this course use 2021, and what you learn carries over.

On your own machine, ~rustup~ installs Rust and Cargo, and ~rustup update~ brings them up to date. In your editor, the rust-analyzer extension shows types and errors while you type.

> Remember: you write ~Cargo.toml~ and ~src/~, and Cargo writes the lock file and ~target/~.`,
question: 'Which of these does Cargo write for you, so that you do not edit it by hand?',
options: ['`Cargo.toml`', '`Cargo.lock`', '`src/main.rs`', 'The dependency list in the manifest'],
answer: 1,
explain: '`Cargo.lock` records the exact versions that Cargo chose.',
why: ['You write this file: name, version, edition and dependencies.', null, 'This is your source code.', 'You declare dependencies yourself in `Cargo.toml`.'],
more: [
{ question: 'Which folder should stay out of git?', options: ['`src/`', '`target/`', '`src/bin/`', 'The whole project'], answer: 1, explain: '`target/` holds compiler output. It is large and can be rebuilt at any time.', why: ['`src/` is your code.', null, '`src/bin/` holds source files that you write.', 'Your source belongs in git.'] }] },

{ id: 'first-error', bin: 'ch01_03_first_error', title: 'Reading your first error', type: 'code', kind: 'step', difficulty: 1,
body: String.raw`Forget one character and Cargo shows a compiler error instead of running your program:

~~~rust
fn main() {
    println("Hello");
}
~~~

~~~text
error[E0423]: cannot find function ${'`'}println${'`'} in this scope
 --> src/main.rs:2:5
  |
2 |     println("Hello");
  |     ^^^^^^^ not found in this scope
  |
  = note: a macro named ${'`'}println${'`'} exists in another namespace
help: use ${'`'}!${'`'} to invoke the macro
  |
2 |     println!("Hello");
  |            +
~~~

Read it from the top. The first line names the problem and gives it a code. The arrow gives the file, the line and the column, so this mistake is on line 2 at column 5. The carets sit under the exact words the compiler means.

~println!~ is a **macro**, a kind of command that the compiler expands into more code. The ~!~ is part of how you call it. Without the ~!~, Rust looks for an ordinary function with that name and finds none.

The last part is ~help~. It shows an edit, and here that edit is exactly right.

Nothing runs until the whole file compiles. That means a mistake on the last line also stops the first line from printing. It can feel strict, but you find the problem before a customer does.

> Remember: read the first line, then the line number, then the ~help~.`,
task: ['Noor copied a startup message into the courier app, and it does not build', 'Run it, read the error and fix both lines'],
starterError: 'E0423',
starter: String.raw`fn main() {
    println("Courier app starting");
    println("Scanner ready");
}
`,
expected: 'Courier app starting\nScanner ready',
tests: String.raw`#[test]
fn starts_without_errors() {
    main();
}`,
solution: String.raw`fn main() {
    println!("Courier app starting");
    println!("Scanner ready");
}
`,
hint: 'The `help` part of the message shows the character that is missing.',
snippets: [
{ compiles: false, errorCode: 'E0423', code: String.raw`fn main() {
    println("Hello");
}` }] },

{ id: 'builds', bin: 'ch01_04_builds', title: 'Debug, release and other commands', type: 'quiz', kind: 'step', difficulty: 2,
tip: "Clippy can teach you. Copy the lint name from a warning and run `cargo clippy --explain` with it to read why the line is a problem and what to write instead. Source: Clippy documentation.",
body: String.raw`A plain ~cargo build~ makes a **debug** build at ~target/debug/hello~. It compiles fast and keeps information for debuggers. It also checks for mistakes such as a number growing too large.

~cargo build --release~ writes to ~target/release/hello~. The compiler spends longer optimizing, and the program runs faster. Use it when you ship or when you measure speed.

Node runs your source files, and Java produces bytecode for a virtual machine. Rust produces a native executable, as Go and C do. You can copy that one file to a machine with the same platform and run it without installing Rust.

| Command | What it does | Use it |
| --- | --- | --- |
| ~cargo check~ | finds errors, builds no executable | while you write |
| ~cargo build~ | compiles a debug executable | when another tool will run it |
| ~cargo run~ | builds, then runs | to see behaviour |
| ~cargo test~ | builds and runs the tests | before you commit |
| ~cargo fmt~ | rewrites your code in the standard style | before you commit |
| ~cargo clippy~ | points out likely mistakes and clearer ways to write a line | when the code works |

~check~ exists because producing machine code takes most of the time. Skipping that step gives you the errors sooner.

Each file in ~src/bin/~ is its own program with its own ~main~. The exercises of this course work that way, so ~cargo run --bin ch01_01_first_run~ picks one of them.

Try it in a terminal: build ~hello~ both ways, then compare the two folders under ~target/~.

> Remember: ~check~ while you write, ~run~ to see behaviour, ~--release~ to ship.`,
question: 'You changed many files and only want to know if the code compiles, as fast as possible. Which command should you run?',
options: ['`cargo build`', '`cargo check`', '`cargo run`', '`cargo test`'],
answer: 1,
explain: '`cargo check` does the analysis but skips code generation. The other three also produce executables.',
why: ['`build` also produces an executable, which takes extra time.', null, '`run` builds the program and then starts it.', '`test` builds test programs and runs them.'],
more: [
{ question: 'You ran `cargo build --release`. Where is the executable of the package `hello`?', options: ['`target/hello`', '`target/debug/hello`', '`target/release/hello`', '`src/bin/hello`'], answer: 2, explain: 'Release builds have their own folder, so they never overwrite debug builds.', why: ['Each kind of build has its own folder under `target/`.', 'That is where a build without `--release` goes.', null, '`src/bin/` holds source files that you write.'] }] },

{ id: 'let-mut', bin: 'ch01_05_let_mut', title: 'let and mut', type: 'code', kind: 'step', difficulty: 2,
body: String.raw`In your first file you may write ~let x = 5;~ and later give ~x~ a new value. Python and Go allow that. Rust stops the build:

~~~rust
fn main() {
    let x = 5;
    println!("{x}");
    x = 6;
    println!("{x}");
}
~~~

~~~text
error[E0384]: cannot assign twice to immutable variable ${'`'}x${'`'}
 --> src/main.rs:4:5
  |
2 |     let x = 5;
  |         - first assignment to ${'`'}x${'`'}
3 |     println!("{x}");
4 |     x = 6;
  |     ^^^^^ cannot assign twice to immutable variable
...
~~~

~let~ creates a **binding**, which is a name for a value. A binding is **immutable**, meaning it cannot change, unless you write ~mut~. In JavaScript terms, ~let~ is close to ~const~, and ~let mut~ is close to ~let~. Inside the quotes, ~{x}~ prints the value of ~x~.

The dashes mark the first assignment, and the carets mark the second. Below these lines the compiler suggests ~let mut x~.

- Add ~mut~: choose this when the variable is a counter, a total or a buffer that grows.
- Make a new binding, such as ~let y = x + 1;~: choose this when the new value means something else.

The compiler suggests ~mut~ because it is the smallest edit, which is not always what you meant. ~rustc --explain E0384~ prints a longer description.

> Remember: a binding keeps its value unless you write ~mut~.`,
task: ['Mara counts vans as they arrive, and the counter does not compile', 'Run the code, read the error and make `vans_in_yard` return 3'],
starterError: 'E0384',
starter: String.raw`fn vans_in_yard() -> u32 {
    let vans = 1;
    vans = vans + 1;
    vans = vans + 1;
    vans
}

fn main() {
    println!("{}", vans_in_yard());
}
`,
tests: String.raw`#[test]
fn counts_three_vans() {
    assert_eq!(vans_in_yard(), 3);
}`,
solution: String.raw`fn vans_in_yard() -> u32 {
    let mut vans = 1;
    vans = vans + 1;
    vans = vans + 1;
    vans
}

fn main() {
    println!("{}", vans_in_yard());
}
`,
hint: 'This variable is a counter. A line without a semicolon at the end of a function is what it hands back.',
snippets: [
{ compiles: false, errorCode: 'E0384', code: String.raw`fn main() {
    let x = 5;
    println!("{x}");
    x = 6;
    println!("{x}");
}` }] },

{ id: 'unused-mut', bin: 'ch01_06_unused_mut', title: 'A mut you never use', type: 'code', kind: 'step', difficulty: 2,
body: String.raw`The opposite mistake does not stop the build. A ~mut~ that you never use only produces a **warning**:

~~~rust
fn main() {
    let mut y = 1;
    println!("{y}");
}
~~~

~~~text
warning: variable does not need to be mutable
 --> src/main.rs:2:9
  |
2 |     let mut y = 1;
  |         ----^
  |         |
  |         help: remove this ${'`'}mut${'`'}
  |
  = note: ${'`'}#[warn(unused_mut)]${'`'} (part of ${'`'}#[warn(unused)]${'`'}) on by default
~~~

An error means there is no program. A warning means the program is built, and the compiler thinks you should look again.

Remove the word. A spare ~mut~ misleads the next reader, who will look for a change that never happens.

The strict default pays off when you review a long function. Each mutable variable is something you must follow from line to line. An immutable one needs a single look, at the line that creates it. So ~mut~ works as a sign that the value depends on where you are in the code.

The short form ~total += price;~ means the same as ~total = total + price;~. It changes the variable, so it needs ~mut~.

> Remember: write ~mut~ only where a value changes.`,
task: ['Idris finds that the delivery bill does not build', 'Make `bill` return items × price plus shipping', 'Also remove the warning, so that `mut` marks only what changes'],
extra: ['Rewrite `bill` with no `mut` at all, using one more `let`'],
starterError: 'E0384',
starter: String.raw`fn bill(items: u32, price: u32) -> u32 {
    let total = items * price;
    let mut shipping = 5;
    total += shipping;
    total
}

fn main() {
    println!("{}", bill(3, 10));
}
`,
tests: String.raw`#[test]
fn adds_shipping() {
    assert_eq!(bill(3, 10), 35);
}

#[test]
fn zero_items_still_ships() {
    assert_eq!(bill(0, 10), 5);
}`,
solution: String.raw`fn bill(items: u32, price: u32) -> u32 {
    let mut total = items * price;
    let shipping = 5;
    total += shipping;
    total
}

fn main() {
    println!("{}", bill(3, 10));
}
`,
hint: 'Which of the two bindings changes after it is created?',
snippets: [
{ compiles: true, warning: 'variable does not need to be mutable', code: String.raw`fn main() {
    let mut y = 1;
    println!("{y}");
}` }] },

{ id: 'const', bin: 'ch01_07_const', title: 'Running totals and constants', type: 'code', kind: 'step', difficulty: 2,
body: String.raw`Most values in everyday code are computed once. A running total is the typical thing that changes:

~~~rust
const SHIPPING: u32 = 6;

fn main() {
    let prices = [10, 20];
    let mut total = SHIPPING;
    for price in prices {
        total += price;
    }
    println!("total {total}");
}
~~~

~[10, 20]~ is a list of two numbers. The ~for~ loop takes them one at a time, names each one ~price~ and runs the block between the braces.

~const~ makes a **constant**. It needs a type, here ~u32~, a whole number that is never negative. Its value is fixed while compiling, and it can live outside any function. Use ~const~ for a fixed setting that has a name, and ~let~ for everything computed while the program runs.

Java has ~final~ and JavaScript has ~const~, but you have to ask for them. Both can also hold an object whose fields still change. In Rust, an immutable binding protects the fields inside too.

~~~predict
~let limit = 10;~ is followed by ~let total = limit * 3;~. Does either line need ~mut~?
---
Neither of them needs it. ~total~ is a new binding computed from ~limit~, and nothing is assigned twice.
~~~

> Remember: ~const~ names a setting, and ~let mut~ collects over time.`,
task: ['Noor wants the total weight of a courier bag', 'Complete `bag_weight`: start from the empty bag, `BAG_GRAMS`, and add every parcel'],
starter: String.raw`const BAG_GRAMS: u32 = 800;

fn bag_weight(parcels: [u32; 3]) -> u32 {
    let total = BAG_GRAMS;
    // add each parcel here
    total
}

fn main() {
    println!("{}", bag_weight([100, 250, 50]));
}
`,
tests: String.raw`#[test]
fn adds_every_parcel() {
    assert_eq!(bag_weight([100, 250, 50]), 1200);
}

#[test]
fn an_empty_bag_still_weighs_something() {
    assert_eq!(bag_weight([0, 0, 0]), 800);
}`,
solution: String.raw`const BAG_GRAMS: u32 = 800;

fn bag_weight(parcels: [u32; 3]) -> u32 {
    let mut total = BAG_GRAMS;
    for grams in parcels {
        total += grams;
    }
    total
}

fn main() {
    println!("{}", bag_weight([100, 250, 50]));
}
`,
hint: 'Use a `for` loop over `parcels`, and think about which binding changes.',
wrong: [['= BAG_GRAMS;', '= 0;']],
snippets: [
{ compiles: true, stdout: 'total 36', code: String.raw`const SHIPPING: u32 = 6;

fn main() {
    let prices = [10, 20];
    let mut total = SHIPPING;
    for price in prices {
        total += price;
    }
    println!("total {total}");
}` },
{ compiles: true, stdout: '30', code: String.raw`fn main() {
    let limit = 10;
    let total = limit * 3;
    println!("{total}");
}` }] },

{ id: 'shadowing', bin: 'ch01_08_shadowing', title: 'The same name again', type: 'code', kind: 'step', difficulty: 2,
tip: "Some values change only while you prepare them. When you are done, write `let total = total;` and the compiler refuses any later change. Source: Rust Design Patterns, Temporary mutability.",
body: String.raw`A user types ~"  21 "~ into a form. To use it you must trim the spaces, turn the text into a number and then calculate. What do you call the value at each step?

In Rust you may declare a name a second time. The new binding **shadows**, or hides, the old one.

~~~rust
fn main() {
    let amount = "  21 ";
    let amount = amount.trim();
    let amount: u32 = amount.parse().expect("not a number");
    println!("{}", amount * 2);
}
~~~

Line 2 holds the raw text. Line 3 reads the old ~amount~, removes the spaces at both ends and binds the result to a new ~amount~. Line 4 does the same with ~parse()~, which turns text into another type. Line 5 sees only the number, and prints it where the empty ~{}~ stands.

~parse()~ can fail, so it gives back a result that you must open. ~expect("...")~ takes the number, or stops the program with your message. The annotation ~: u32~ tells ~parse~ what to produce.

The older bindings cannot be named any more. You cannot use the untrimmed text by accident, and each new binding is immutable again.

Python and JavaScript let you assign a number to a variable that held text. Every later reader then has to work out which type it is at each line. Java and Go make you invent ~amountText~ and ~amountNumber~.

> Remember: a second ~let~ makes a new variable with the same name.`,
task: ['Customers type the number of parcels with stray spaces', 'Complete `parcel_count` so that `"  4 "` becomes the number 4', 'Reuse the name `value` with `let`, and use no `mut`'],
starter: String.raw`fn parcel_count(value: &str) -> u32 {
    // trim, then parse
    0
}

fn main() {
    println!("{}", parcel_count("  4 "));
}
`,
tests: String.raw`#[test]
fn trims_and_parses() {
    assert_eq!(parcel_count("  4 "), 4);
}

#[test]
fn works_without_spaces() {
    assert_eq!(parcel_count("500"), 500);
}`,
solution: String.raw`fn parcel_count(value: &str) -> u32 {
    let value = value.trim();
    let value: u32 = value.parse().expect("not a number");
    value
}

fn main() {
    println!("{}", parcel_count("  4 "));
}
`,
hint: '`&str` is the type of the text that comes in. The second `value` needs `: u32`.',
wrong: [['value.trim()', 'value']],
snippets: [
{ compiles: true, stdout: '42', code: String.raw`fn main() {
    let amount = "  21 ";
    let amount = amount.trim();
    let amount: u32 = amount.parse().expect("not a number");
    println!("{}", amount * 2);
}` }] },

{ id: 'shadow-scope', bin: 'ch01_09_shadow_scope', title: 'Shadowing inside a block', type: 'quiz', kind: 'step', difficulty: 2,
body: String.raw`A pair of braces inside a function makes a smaller block. A name declared there disappears at the closing brace.

~~~rust
fn main() {
    let size = 10;
    {
        let size = 2;
        println!("inside {size}");
    }
    println!("outside {size}");
}
~~~

The part of the code where a name can be used is called its **scope**. The inner ~let~ did not change the outer variable. It made a second one that lived only inside the braces.

That is the difference from ~mut~. Changing a ~mut~ variable alters the value in one variable, and its type is fixed. Shadowing creates another variable, so the type may be different.

| You want | Write |
| --- | --- |
| to transform a value step by step | ~let~ with the same name |
| to count or collect over time | ~let mut~ |
| to keep both forms | two names |

Do not shadow across a long function for unrelated things. A name should keep its meaning even when its type changes.

Each shadowed value still exists until the end of its scope, and only the name has moved on. The Ownership chapter shows what that means for cleanup.

> Remember: a second ~let~ makes a new variable, while ~mut~ changes the same one.`,
question: 'What does this print?',
code: 'let stop = 3;\n{\n    let stop = stop + 1;\n    print!("{stop} ");\n}\nprintln!("{stop}");',
options: ['`4 4`', '`4 3`', '`3 3`', 'A compile error'],
answer: 1,
explain: 'The inner `stop` is a new variable made from the outer one. It ends at the closing brace.',
why: ['The outer `stop` was never changed.', null, 'Inside the block the new `stop` is 4.', 'Declaring a name again is allowed.'],
more: [
{ question: 'You read a price as text and later need both the text and the number. What should you write?', options: ['`let mut` and assign the number to it', 'Shadow the text with the number', 'Two different names', 'A `const` for the text'], answer: 2, explain: 'Once a name is shadowed you cannot reach the older value, so keep two names.', why: ['A variable cannot change its type.', 'The text could no longer be named.', null, 'The text arrives while the program runs.'] }],
snippets: [
{ compiles: true, stdout: 'inside 2\noutside 10', code: String.raw`fn main() {
    let size = 10;
    {
        let size = 2;
        println!("inside {size}");
    }
    println!("outside {size}");
}` },
{ compiles: true, stdout: '4 3', code: String.raw`fn main() {
    let stop = 3;
    {
        let stop = stop + 1;
        print!("{stop} ");
    }
    println!("{stop}");
}` }] },

{ id: 'shadow-type', bin: 'ch01_10_shadow_type', title: 'mut cannot change a type', type: 'code', kind: 'step', difficulty: 2,
body: String.raw`It is tempting to reuse a ~mut~ variable for a value of another kind:

~~~rust
fn main() {
    let mut spaces = "   ";
    spaces = spaces.len();
    println!("{spaces}");
}
~~~

~~~text
error[E0308]: mismatched types
 --> src/main.rs:3:14
  |
2 |     let mut spaces = "   ";
  |                      ----- expected due to this value
3 |     spaces = spaces.len();
  |              ^^^^^^^^^^^^ expected ${'`'}&str${'`'}, found ${'`'}usize${'`'}
...
~~~

The type of a variable is fixed by its first value, and no later line can change it. Here ~&str~ is the type of the text, and ~usize~ is the type of a length, which ~len()~ returns.

The compiler points at three things: the value that fixed the type, the assignment that broke it, and the words ~expected~ and ~found~. You will read that pair in many messages.

- Write ~let spaces = spaces.len();~: choose this when the old value is finished with.
- Use a second name such as ~count~: choose this when you still need the text later.

~mut~ helps only when the new value has the same type.

> Remember: ~mut~ changes a value, and only a new ~let~ can change a type.`,
task: ['Support wants twice the customer number from a form, and the code does not build', 'Fix `doubled` with shadowing, without `mut`'],
starterError: 'E0308',
starter: String.raw`fn doubled(input: &str) -> u32 {
    let mut value = input.trim();
    value = value.parse::<u32>().expect("not a number");
    value * 2
}

fn main() {
    println!("{}", doubled("  21 "));
}
`,
tests: String.raw`#[test]
fn trims_and_doubles() {
    assert_eq!(doubled("  21 "), 42);
}

#[test]
fn doubles_a_larger_number() {
    assert_eq!(doubled("500"), 1000);
}`,
solution: String.raw`fn doubled(input: &str) -> u32 {
    let value = input.trim();
    let value: u32 = value.parse().expect("not a number");
    value * 2
}

fn main() {
    println!("{}", doubled("  21 "));
}
`,
hint: 'The parsed number needs a `let` of its own. `parse::<u32>()` is another way to name the type you want.',
wrong: [['value * 2', 'value']],
snippets: [
{ compiles: false, errorCode: 'E0308', code: String.raw`fn main() {
    let mut spaces = "   ";
    spaces = spaces.len();
    println!("{spaces}");
}` },
{ compiles: true, stdout: '3', code: String.raw`fn main() {
    let spaces = "   ";
    let spaces = spaces.len();
    println!("{spaces}");
}` }] },

{ id: 'number-types', bin: 'ch01_11_number_types', title: 'You choose the size', type: 'code', kind: 'step', difficulty: 2,
body: String.raw`Rust makes you say how large a number can be. The number in the type name is its width in bits.

| Kind | Types | Default |
| --- | --- | --- |
| signed integer | ~i8~ to ~i128~, ~isize~ | ~i32~ |
| unsigned integer | ~u8~ to ~u128~, ~usize~ | none |
| float | ~f32~, ~f64~ | ~f64~ |
| other | ~bool~, ~char~ | none |

A **signed** type can be negative, and an **unsigned** one cannot. A ~u8~ holds 0 to 255. ~usize~ is as wide as a pointer, and it is the type of lengths and indexes. A ~char~ is one Unicode value, such as ~'é'~, and takes 4 bytes. A ~bool~ is ~true~ or ~false~.

Python integers grow as needed, and JavaScript uses floating point for ordinary numbers. Rust integers have a fixed width, as in C, Java and Go.

~~~rust
fn main() {
    let shelf: u8 = 200;
    let parcels = 1_000_000;
    let id = 10u64;
    println!("{shelf} {parcels} {id} {}", 7 / 2);
}
~~~

You can write large numbers with underscores, and add a type as a suffix, as in ~10u64~. Integer division drops the remainder, so ~7 / 2~ is 3. The ~%~ operator gives that remainder, here 1.

> Remember: pick a type wide enough for the largest value you expect.`,
task: ['Mara packs parcels into sacks of equal size', 'Complete `pack`: return the number of full sacks and the parcels left over', 'The brackets in `(u32, u32)` mean that two numbers come back together'],
starter: String.raw`fn pack(parcels: u32, per_sack: u32) -> (u32, u32) {
    (0, 0)
}

fn main() {
    println!("{:?}", pack(47, 10));
}
`,
tests: String.raw`#[test]
fn counts_sacks_and_leftovers() {
    assert_eq!(pack(47, 10), (4, 7));
}

#[test]
fn can_fit_exactly() {
    assert_eq!(pack(30, 6), (5, 0));
}

#[test]
fn can_fill_no_sack() {
    assert_eq!(pack(3, 8), (0, 3));
}`,
solution: String.raw`fn pack(parcels: u32, per_sack: u32) -> (u32, u32) {
    (parcels / per_sack, parcels % per_sack)
}

fn main() {
    println!("{:?}", pack(47, 10));
}
`,
hint: 'One operator counts how often the sack size fits, and another gives what remains.',
wrong: [['parcels % per_sack', 'parcels - per_sack']],
snippets: [
{ compiles: true, stdout: '200 1000000 10 3', code: String.raw`fn main() {
    let shelf: u8 = 200;
    let parcels = 1_000_000;
    let id = 10u64;
    println!("{shelf} {parcels} {id} {}", 7 / 2);
}` }] },

{ id: 'conversions', bin: 'ch01_12_conversions', title: 'No silent conversion', type: 'code', kind: 'step', difficulty: 2,
body: String.raw`Rust never widens a number for you, even when nothing could be lost:

~~~rust
fn main() {
    let small: i32 = 1;
    let big: i64 = 2;
    println!("{}", big + small);
}
~~~

~~~text
error[E0308]: mismatched types
 --> src/main.rs:4:26
  |
4 |     println!("{}", big + small);
  |                          ^^^^^ expected ${'`'}i64${'`'}, found ${'`'}i32${'`'}
...
~~~

Here ~big~ is an ~i64~ and ~small~ is an ~i32~, and Rust adds only two numbers of the same type. The fix is to write ~big + i64::from(small)~. ~from~ exists only where no value can be lost.

Languages such as C convert silently, and a large value can be cut short without anyone noticing.

To go from a large type to a small one, use ~u8::try_from(n)~. It can fail, because the value may not fit, so you open its result with ~expect~.

~~~rust
fn main() {
    let count: i32 = 7;
    let narrow = u8::try_from(count).expect("too large");
    println!("{narrow} {}", 7.0 / 2.0);
}
~~~

Floating point numbers follow the same rule. ~2.0 * 3~ does not compile and ~2.0 * 3.0~ does. Unlike integer division, ~7.0 / 2.0~ is 3.5.

To turn a whole number into a float, write ~f64::from(n)~.

> Remember: ~from~ widens safely, and ~try_from~ narrows with a check.`,
task: ['Idris adds a small fee to a large yearly total, in cents', 'Run the code, then fix `yearly_total` without changing its signature'],
starterError: 'E0308',
starter: String.raw`fn yearly_total(total: u64, fee: u32) -> u64 {
    total + fee
}

fn main() {
    println!("{}", yearly_total(5_000_000_000, 250));
}
`,
tests: String.raw`#[test]
fn adds_the_fee() {
    assert_eq!(yearly_total(100, 25), 125);
}

#[test]
fn keeps_large_totals() {
    assert_eq!(yearly_total(5_000_000_000, 250), 5_000_000_250);
}`,
solution: String.raw`fn yearly_total(total: u64, fee: u32) -> u64 {
    total + u64::from(fee)
}

fn main() {
    println!("{}", yearly_total(5_000_000_000, 250));
}
`,
hint: 'Widen the smaller value. Cutting the large one down would lose money.',
snippets: [
{ compiles: false, errorCode: 'E0308', code: String.raw`fn main() {
    let small: i32 = 1;
    let big: i64 = 2;
    println!("{}", big + small);
}` },
{ compiles: true, stdout: '7 3.5', code: String.raw`fn main() {
    let count: i32 = 7;
    let narrow = u8::try_from(count).expect("too large");
    println!("{narrow} {}", 7.0 / 2.0);
}` },
{ compiles: false, errorCode: 'E0277', code: String.raw`fn main() {
    println!("{}", 2.0 * 3);
}` }] },

{ id: 'scalars', bin: 'ch01_13_overflow', title: 'Past the maximum', type: 'quiz', kind: 'step', difficulty: 2,
body: String.raw`A function that turns minutes into seconds has worked for a year with small inputs. Then someone calls it with 5 minutes, and 300 does not fit in a ~u8~. This is an **overflow**.

![The range of a u8 and of an i8. Going past one end is an overflow.](fig:range)

In a **debug** build, overflow stops the program with a **panic**, which is a controlled crash with a message:

~~~rust
fn main() {
    let minutes: u8 = "5".parse().expect("not a number");
    println!("{}", minutes * 60);
}
~~~

~~~text
thread 'main' panicked at src/main.rs:3:20:
attempt to multiply with overflow
~~~

In a **release** build the check is off by default, and the value **wraps** around to the start of the range. The same program prints 44, which is 300 minus 256. The wrong number then travels on into your data.

The two behaviours are a trade. Checks catch bugs while you develop, and leaving them out saves time in production. Never write code that depends on either one.

The simplest fix here is a wider type, such as ~u32~. Run the example with ~cargo run~ and then with ~cargo run --release~ to see that only one of them tells you something went wrong.

> Remember: a debug build panics on overflow, and a release build wraps.`,
question: 'The text "255" arrives while the program runs, is parsed into a `u8`, and 1 is added. What happens in a default release build?',
options: ['It prints 256', 'It prints 255', 'It prints 0', 'It panics'],
answer: 2,
explain: 'Release builds do not check overflow by default, so 255 + 1 wraps to 0.',
why: ['A `u8` cannot hold 256.', 'The value wraps around. It does not stop at the maximum.', null, 'A debug build panics. Release builds skip the check by default.'],
more: [
{ question: 'Which change makes `minutes * 60` safe for 5 minutes?', options: ['Build with `--release`', 'Give `minutes` the type `u32`', 'Give `minutes` the type `i8`', 'Write `mut` before `minutes`'], answer: 1, explain: 'A `u32` has plenty of room for 300.', why: ['Release builds still give the wrong number.', null, 'An `i8` stops at 127, which is even smaller.', '`mut` allows changes and does not change the range.'] }],
snippets: [
{ compiles: true, panics: 'attempt to multiply with overflow', code: String.raw`fn main() {
    let minutes: u8 = "5".parse().expect("not a number");
    println!("{}", minutes * 60);
}` },
{ compiles: true, release: true, stdout: '44', code: String.raw`fn main() {
    let minutes: u8 = "5".parse().expect("not a number");
    println!("{}", minutes * 60);
}` },
{ compiles: true, release: true, stdout: '0', code: String.raw`fn main() {
    let x: u8 = "255".parse().expect("not a number");
    println!("{}", x + 1);
}` }] },

{ id: 'number-literals', bin: 'ch01_20_number_literals', title: 'Numbers as the manual writes them', type: 'code', kind: 'step', difficulty: 2,
body: String.raw`The manual of a scanner lists a mask as hex ${'`'}FF${'`'}, a flag as binary ${'`'}1010${'`'} and a marker as the letter A. You can copy each into your code in the form that the manual uses, so a reviewer can compare them at a glance.

| You write | Read as | Value |
| --- | --- | --- |
| ~0xFF~ | hexadecimal, base 16 | 255 |
| ~0o17~ | octal, base 8 | 15 |
| ~0b1010~ | binary, base 2 | 10 |
| ~b'A'~ | the byte of an ASCII character, a ~u8~ | 65 |

These are only notations. ~0xFF~ and ~255~ are the same number, so you can compare them, add them and store them in any integer type that is wide enough. You may put ~_~ between digits to group them, as in ~0b1111_0000~ or ~40_000~.

The prefix is what changes the reading. Without it, ~1010~ is one thousand and ten, and the compiler cannot know that you meant bits. A leading zero alone changes nothing either: ~010~ is ten, although C reads it as eight.

A number does not remember how you wrote it. ~{}~ prints it in decimal, and you ask for another base inside the braces:

~~~rust
fn main() {
    let mask = 0b0000_0101;
    println!("{mask} {mask:x} {mask:#010b} {}", b'A'); // 5 5 0b00000101 65
}
~~~

~x~ means hex and ~b~ means binary. In ~#010b~, the ~#~ adds the prefix, and ~010~ pads with zeros to a width of 10, prefix included.

> Remember: the prefix changes how you read a number, never what the number is.`,
task: ['Noor copied three values from the scanner manual, and all three are wrong', 'The manual says: `READY` is hex 20, `LOW_BATTERY` is binary 101, and `ACK` is the byte of the letter A', 'Write each value in the notation of the manual'],
starter: String.raw`const READY: u8 = 20;
const LOW_BATTERY: u8 = 101;
const ACK: u8 = 0;

fn main() {
    println!("{READY} {LOW_BATTERY} {ACK}");
}
`,
expected: '32 5 65',
tests: String.raw`#[test]
fn ready_is_read_as_hex() {
    assert_eq!(READY, 32);
}

#[test]
fn low_battery_is_read_as_binary() {
    assert_eq!(LOW_BATTERY, 5);
}

#[test]
fn ack_is_the_byte_of_a_capital_a() {
    assert_eq!(ACK, 65);
}`,
solution: String.raw`const READY: u8 = 0x20;
const LOW_BATTERY: u8 = 0b101;
const ACK: u8 = b'A';

fn main() {
    println!("{READY} {LOW_BATTERY} {ACK}");
}
`,
hint: 'Two values need a prefix, and the third is written as a character with one letter in front.',
wrong: [['0x20', '20'], ['0b101', '101'], ["b'A'", "b'a'"]],
snippets: [
{ compiles: true, stdout: '5 5 0b00000101 65', code: String.raw`fn main() {
    let mask = 0b0000_0101;
    println!("{mask} {mask:x} {mask:#010b} {}", b'A');
}` },
{ compiles: true, stdout: '255 15 10 65 10 true', code: String.raw`fn main() {
    println!("{} {} {} {} {} {}", 0xFF, 0o17, 0b1010, b'A', 010, 0b1111_0000 == 240);
}` }] },

{ id: 'overflow-methods', bin: 'ch01_14_say_what_you_mean', title: 'Say what you mean', type: 'code', kind: 'step', difficulty: 2,
body: String.raw`When a value can leave its range, pick the behaviour yourself. Then debug and release builds do the same thing.

~~~rust
fn main() {
    let x: u8 = 250;
    println!("{:?}", x.checked_add(10));
    println!("{}", x.wrapping_add(10));
    println!("{}", x.saturating_add(10));
}
~~~

This prints ~None~, 4 and 255.

~checked_add~ returns ~Some~ with the sum when it fits, and ~None~ when it does not, so your code can react. ~{:?}~ can print such a value. ~wrapping_add~ goes round on purpose. ~saturating_add~ stops at the largest value. The same three prefixes exist for ~sub~ and ~mul~.

| Situation | Choose |
| --- | --- |
| money, sizes from a user | ~checked_~ and handle ~None~ |
| hashes, ring counters | ~wrapping_~ |
| volume, progress, scores with a cap | ~saturating_~ |

~~~predict
~let left: u32 = 3;~ What does ~left.saturating_sub(5)~ give?
---
It gives 0. An unsigned number cannot go below zero, so the result stops there.
~~~

A wider type is the simplest answer. Use these methods when even the wide type can be exceeded, or when the limit is part of the rule.

> Remember: if overflow is possible, choose ~checked_~, ~wrapping_~ or ~saturating_~.`,
task: ['Noor shows the free slots of a locker wall and a scan counter on a three-digit screen', '`free_slots` must never go below 0', '`next_screen` adds one and returns to 0 after 255'],
starter: String.raw`fn free_slots(slots: u32, parcels: u32) -> u32 {
    slots - parcels
}

fn next_screen(number: u8) -> u8 {
    number + 1
}

fn main() {
    println!("{} {}", free_slots(12, 5), next_screen(7));
}
`,
tests: String.raw`#[test]
fn counts_free_slots() {
    assert_eq!(free_slots(12, 5), 7);
}

#[test]
fn never_goes_below_zero() {
    assert_eq!(free_slots(12, 15), 0);
}

#[test]
fn counts_up() {
    assert_eq!(next_screen(7), 8);
}

#[test]
fn starts_again_after_the_maximum() {
    assert_eq!(next_screen(255), 0);
}`,
solution: String.raw`fn free_slots(slots: u32, parcels: u32) -> u32 {
    slots.saturating_sub(parcels)
}

fn next_screen(number: u8) -> u8 {
    number.wrapping_add(1)
}

fn main() {
    println!("{} {}", free_slots(12, 5), next_screen(7));
}
`,
hint: 'One function needs a floor and the other needs to go round.',
wrong: [['number.wrapping_add(1)', 'number.saturating_add(1)']],
snippets: [
{ compiles: true, stdout: 'None\n4\n255', code: String.raw`fn main() {
    let x: u8 = 250;
    println!("{:?}", x.checked_add(10));
    println!("{}", x.wrapping_add(10));
    println!("{}", x.saturating_add(10));
}` },
{ compiles: true, stdout: '0', code: String.raw`fn main() {
    let left: u32 = 3;
    println!("{}", left.saturating_sub(5));
}` }] },

{ id: 'format-args', bin: 'ch01_15_format_args', title: 'Filling the braces', type: 'code', kind: 'step', difficulty: 2,
body: String.raw`The ~!~ in ~println!~ marks a macro. It reads the format string while compiling, so it knows how many values the string asks for.

~~~rust
fn main() {
    let name = "Ada";
    let jobs = 3;
    println!("{name} has {jobs} jobs");
    println!("{} + {} = {}", jobs, 4, jobs + 4);
}
~~~

A plain variable name may go inside the braces. An expression such as ~jobs + 4~ may not, so you leave ~{}~ empty and pass it after the string. Empty braces take the values in order.

If the count is wrong, the program does not build:

~~~rust
fn main() {
    println!("{} {}", 1);
}
~~~

~~~text
error: 2 positional arguments in format string, but there is 1 argument
 --> src/main.rs:2:15
  |
2 |     println!("{} {}", 1);
  |               ^^ ^^   -
~~~

The carets under each ~{}~ show what the string expects, and the last marker shows what you passed. In C, ~printf~ with a missing argument compiles and prints garbage.

- Pass the missing value: choose this when you forgot it.
- Remove the spare ~{}~: choose this when the string is out of date.

~format!~ follows the same rules but returns the text instead of printing it. Its type is ~String~, which is text that your program builds. A test can then check it.

> Remember: ~println!~ prints, and ~format!~ builds a ~String~.`,
task: ['Pim needs one sentence for the tracking page', 'Make `status_line` return `Parcel CL-4821 is 3 stops away`, using the two parameters'],
starterError: '2 positional arguments',
starter: String.raw`fn status_line(code: &str, stops: u32) -> String {
    format!("Parcel {} is {} stops away", code)
}

fn main() {
    println!("{}", status_line("CL-4821", 3));
}
`,
tests: String.raw`#[test]
fn describes_the_parcel() {
    assert_eq!(status_line("CL-4821", 3), "Parcel CL-4821 is 3 stops away");
}

#[test]
fn uses_both_values() {
    assert_eq!(status_line("LOC-17", 12), "Parcel LOC-17 is 12 stops away");
}`,
solution: String.raw`fn status_line(code: &str, stops: u32) -> String {
    format!("Parcel {code} is {stops} stops away")
}

fn main() {
    println!("{}", status_line("CL-4821", 3));
}
`,
hint: 'Each pair of braces needs its own value.',
snippets: [
{ compiles: true, stdout: 'Ada has 3 jobs\n3 + 4 = 7', code: String.raw`fn main() {
    let name = "Ada";
    let jobs = 3;
    println!("{name} has {jobs} jobs");
    println!("{} + {} = {}", jobs, 4, jobs + 4);
}` },
{ compiles: false, stderr: '2 positional arguments', code: String.raw`fn main() {
    println!("{} {}", 1);
}` }] },

{ id: 'println', bin: 'ch01_16_columns', title: 'Width, alignment and decimals', type: 'code', kind: 'step', difficulty: 2,
body: String.raw`You need a report where the numbers line up in columns. In many languages you reach for ~padStart~ and ~toFixed~. In Rust it all goes inside the format string.

Everything after a ~:~ describes the shape of the output.

~~~rust
fn main() {
    let name = "Ada";
    println!("[{name:<6}][{name:>6}][{name:^6}]");
    println!("[{:7.2}]", 3.14159);
    println!("[{:03}]", 7);
}
~~~

~~~text
[Ada   ][   Ada][ Ada  ]
[   3.14]
[007]
~~~

~<~, ~>~ and ~^~ align left, right and centre within the width 6. In ~7.2~, the value takes 7 columns with 2 decimals, and the extra digits are rounded away. In ~03~, the leading zero means: pad with zeros up to 3 digits.

Width is a minimum. A longer value is printed in full and pushes the rest of the line along. Text aligns to the left by default and numbers to the right, but writing the sign shows the reader what you meant.

A named value takes the same options after the colon, as in ~{score:>6.1}~. Try the same number with ~{:5}~, ~{:<5}~ and ~{:05}~ between square brackets.

> Remember: after the colon come alignment, width and decimals.`,
task: ['Mara wants one table row per courier from `report`', 'Name: left aligned, width 8', 'Score: right aligned, width 6, 1 decimal', 'Rank: after `#`, 3 digits with zeros', 'Separate the parts with `|`, with no extra spaces'],
extra: ['Print a header row above it that uses the same widths'],
starter: String.raw`fn report(name: &str, score: f64, rank: u32) -> String {
    format!("{name} {score} {rank}")
}

fn main() {
    println!("{}", report("Ada", 93.5, 7));
}
`,
expected: 'Ada     |  93.5|#007',
tests: String.raw`#[test]
fn formats_ada() {
    assert_eq!(report("Ada", 93.5, 7), "Ada     |  93.5|#007");
}

#[test]
fn rounds_to_one_decimal() {
    assert_eq!(report("Linus", 100.0 / 3.0, 42), "Linus   |  33.3|#042");
}`,
solution: String.raw`fn report(name: &str, score: f64, rank: u32) -> String {
    format!("{name:<8}|{score:>6.1}|#{rank:03}")
}

fn main() {
    println!("{}", report("Ada", 93.5, 7));
}
`,
hint: 'Shape the three parts one at a time, and run after each.',
snippets: [
{ compiles: true, stdout: '[Ada   ][   Ada][ Ada  ]\n[   3.14]\n[007]', code: String.raw`fn main() {
    let name = "Ada";
    println!("[{name:<6}][{name:>6}][{name:^6}]");
    println!("[{:7.2}]", 3.14159);
    println!("[{:03}]", 7);
}` }] },

{ id: 'debug-format', bin: 'ch01_17_debug_format', title: 'Display and Debug', type: 'code', kind: 'step', difficulty: 2,
body: String.raw`~{}~ uses the **Display** form, meant for people. ~{:?}~ uses the **Debug** form, meant for programmers.

~~~rust
fn main() {
    println!("{} | {:?}", "hi", "hi");
    println!("{:?} {:?}", (1, "a"), [1, 2]);
    println!("{{ok}}");
    eprintln!("scanner offline");
}
~~~

Debug puts quotes around text, which makes a stray space visible. It also works for tuples such as ~(1, "a")~ and lists such as ~[1, 2]~, which have no Display form. ~{:#?}~ spreads the same output over several lines.

A doubled brace prints a literal brace, which you need when you write JSON by hand. ~eprintln!~ works like ~println!~ but writes to the error stream, so messages for people stay out of piped data.

Server logs often print one record per line. Put the shape in one function and reuse it:

~~~rust
fn row(method: &str, status: u32, millis: f64) -> String {
    format!("{method:<8}{status:>5}{millis:>8.1} ms")
}

fn main() {
    println!("{}", row("GET", 200, 12.5));
    println!("{}", row("DELETE", 404, 0.8));
}
~~~

The text ~ ms~ outside the braces is printed as it is. ~row~ returns the line and prints nothing, so ~main~ decides where it goes.

> Remember: ~{}~ is for the customer, and ~{:?}~ is for you.`,
task: ['Pim cannot see why some typed codes are not found', 'Make `log_line` show the typed text in Debug form inside braces', 'For `CL-9 ` it returns `{typed: "CL-9 "}`'],
starter: String.raw`fn log_line(typed: &str) -> String {
    format!("typed: {typed}")
}

fn main() {
    println!("{}", log_line("CL-9 "));
}
`,
tests: String.raw`#[test]
fn shows_the_stray_space() {
    assert_eq!(log_line("CL-9 "), "{typed: \"CL-9 \"}");
}

#[test]
fn shows_an_empty_text() {
    assert_eq!(log_line(""), "{typed: \"\"}");
}`,
solution: String.raw`fn log_line(typed: &str) -> String {
    format!("{{typed: {typed:?}}}")
}

fn main() {
    println!("{}", log_line("CL-9 "));
}
`,
hint: 'Three braces in a row at the end are one placeholder closing and one literal brace.',
snippets: [
{ compiles: true, stdout: 'hi | "hi"\n(1, "a") [1, 2]\n{ok}', code: String.raw`fn main() {
    println!("{} | {:?}", "hi", "hi");
    println!("{:?} {:?}", (1, "a"), [1, 2]);
    println!("{{ok}}");
    eprintln!("scanner offline");
}` },
{ compiles: true, stdout: 'GET       200    12.5 ms\nDELETE    404     0.8 ms', code: String.raw`fn row(method: &str, status: u32, millis: f64) -> String {
    format!("{method:<8}{status:>5}{millis:>8.1} ms")
}

fn main() {
    println!("{}", row("GET", 200, 12.5));
    println!("{}", row("DELETE", 404, 0.8));
}` }] }
],

challenges: [
{ id: 'van-load', bin: 'ch01_18_van_load', title: 'Will it fit the van', type: 'code', kind: 'challenge', difficulty: 3,
body: String.raw`Mara types two numbers into a form before loading: how many crates, and how many parcels each crate holds. Both arrive as text, possibly with spaces around them. Each fits in a ~u16~.

Your function ~van_report~ works out the total number of parcels and the free places left in the van. An overfull van has 0 free places. Large inputs must not overflow.

~~~rust
fn van_report(crates: &str, per_crate: &str, capacity: u32) -> String
~~~

~~~text
(" 4 ", "25", 120)  ->  "load   100 | free    20"
("10", "60", 500)   ->  "load   600 | free     0"
~~~

Both numbers are right aligned with width 5.`,
starter: String.raw`fn van_report(crates: &str, per_crate: &str, capacity: u32) -> String {
    todo!()
}

fn main() {
    println!("{}", van_report(" 4 ", "25", 120));
}
`,
tests: String.raw`#[test]
fn reports_a_load_that_fits() {
    assert_eq!(van_report("4", "25", 120), "load   100 | free    20");
}

#[test]
fn accepts_spaces() {
    assert_eq!(van_report(" 4 ", " 25 ", 120), "load   100 | free    20");
}

#[test]
fn an_overfull_van_has_no_room() {
    assert_eq!(van_report("10", "60", 500), "load   600 | free     0");
}

#[test]
fn an_exact_fit() {
    assert_eq!(van_report("5", "10", 50), "load    50 | free     0");
}

#[test]
fn large_inputs_do_not_overflow() {
    assert_eq!(van_report("1000", "1000", 2000000), "load 1000000 | free 1000000");
}

#[test]
fn an_empty_van() {
    assert_eq!(van_report("0", "30", 90), "load     0 | free    90");
}`,
solution: String.raw`fn van_report(crates: &str, per_crate: &str, capacity: u32) -> String {
    let crates: u32 = crates.trim().parse().expect("crates");
    let per_crate: u32 = per_crate.trim().parse().expect("per crate");
    let load = crates * per_crate;
    let free = capacity.saturating_sub(load);
    format!("load {load:>5} | free {free:>5}")
}

fn main() {
    println!("{}", van_report(" 4 ", "25", 120));
}
`,
hint: 'Choose a type for the parsed numbers that is wide enough for their product. The free places need a floor at zero.',
wrong: [['capacity.saturating_sub(load)', 'capacity.wrapping_sub(load)']] },

{ id: 'shelf-label', bin: 'ch01_19_shelf_label', title: 'Print the shelf label', type: 'code', kind: 'challenge', difficulty: 3,
body: String.raw`Mara wants a printed label for every parcel on a shelf. The weight arrives in grams and is printed in kilograms. A parcel is billed in whole kilograms, rounded up, so 2001 grams bills as 3.

The function has this shape:

~~~rust
fn shelf_label(code: &str, shelf: u8, grams: u32) -> String
~~~

~~~text
("CL-4821", 7, 2500)  ->  "CL-4821   |S007|  2.50 kg|bill 3"
~~~

The code is left aligned with width 10. The shelf has 3 digits with zeros. The weight is right aligned with width 6 and 2 decimals. ~n.div_ceil(1000)~ divides and rounds up.`,
starter: String.raw`fn shelf_label(code: &str, shelf: u8, grams: u32) -> String {
    todo!()
}

fn main() {
    println!("{}", shelf_label("CL-4821", 7, 2500));
}
`,
tests: String.raw`#[test]
fn prints_a_label() {
    assert_eq!(shelf_label("CL-4821", 7, 2500), "CL-4821   |S007|  2.50 kg|bill 3");
}

#[test]
fn pads_a_short_code() {
    assert_eq!(shelf_label("LOC-17", 12, 1000), "LOC-17    |S012|  1.00 kg|bill 1");
}

#[test]
fn rounds_the_bill_up() {
    assert_eq!(shelf_label("A", 1, 2001), "A         |S001|  2.00 kg|bill 3");
}

#[test]
fn takes_the_highest_shelf() {
    assert_eq!(shelf_label("A", 255, 12340), "A         |S255| 12.34 kg|bill 13");
}

#[test]
fn a_light_parcel() {
    assert_eq!(shelf_label("A", 2, 90), "A         |S002|  0.09 kg|bill 1");
}

#[test]
fn an_empty_parcel_bills_nothing() {
    assert_eq!(shelf_label("A", 2, 0), "A         |S002|  0.00 kg|bill 0");
}`,
solution: String.raw`fn shelf_label(code: &str, shelf: u8, grams: u32) -> String {
    let kilos = f64::from(grams) / 1000.0;
    let billed = grams.div_ceil(1000);
    format!("{code:<10}|S{shelf:03}|{kilos:>6.2} kg|bill {billed}")
}

fn main() {
    println!("{}", shelf_label("CL-4821", 7, 2500));
}
`,
hint: 'Turn the grams into a float before you divide by 1000.0, and keep the whole grams for the bill.',
wrong: [['grams.div_ceil(1000)', 'grams / 1000']] }
]
} satisfies Chapter;
