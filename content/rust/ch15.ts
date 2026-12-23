import type { Chapter } from '../../src/lib/course/types.ts';

export default {
id: 'ch15', title: 'Macros', summary: 'Write code that writes code, build a small language, and know what derive does.',
lessons: [

{ id: 'macro-rules', bin: 'ch15_01_macro_rules', title: 'Write your first macro', type: 'code', kind: 'step', difficulty: 6,
body: String.raw`~println!~ takes one argument or ten, of any types, and checks them all while compiling. No Rust function can do that. The ~!~ marks a **macro**: code that runs inside the compiler and produces more code.

~~~rust
macro_rules! show {
    ($value:expr) => {
        println!("{} = {:?}", stringify!($value), $value)
    };
}

fn main() {
    let count = 3;
    show!(count * 2 + 1); // count * 2 + 1 = 7
}
~~~

A function only receives the value 7. The macro received the source text of the expression too.

~macro_rules!~ defines a list of rules. Each has a **pattern** on the left of ~=>~ and the **expansion** on the right. The compiler takes the first pattern that fits the tokens you wrote and puts the expansion in place of the call.

~$value:expr~ captures any expression under the name ~$value~. The part after the colon says what kind of syntax is allowed.

| Specifier | Matches |
| --- | --- |
| ~expr~ | an expression |
| ~ident~ | a name, such as a variable or function |
| ~ty~ | a type |
| ~literal~ | a written value, such as ~5~ or ~"a"~ |
| ~tt~ | any single token or bracketed group |

![The call is matched against the pattern, and the captured tokens are placed into the expansion.](fig:expansion)`,
task: ['Idris wants debug lines for billing that name the expression they show', 'Write `describe!(expr)`: it returns a `String` such as `price * 2 is 500`'],
starter: String.raw`macro_rules! describe {
    ($value:expr) => {
        format!("{}", $value)
    };
}

fn main() {
    let price = 250;
    println!("{}", describe!(price * 2));
}
`,
expected: 'price * 2 is 500',
tests: String.raw`#[test]
fn names_the_expression() {
    let price = 250;
    assert_eq!(describe!(price * 2), "price * 2 is 500");
    assert_eq!(describe!(7), "7 is 7");
}`,
solution: String.raw`macro_rules! describe {
    ($value:expr) => {
        format!("{} is {}", stringify!($value), $value)
    };
}

fn main() {
    let price = 250;
    println!("{}", describe!(price * 2));
}
`,
hint: '`stringify!` turns the captured tokens into a string without running them.',
wrong: [['{} is {}', '{}={}']],
snippets: [
{ compiles: true, stdout: 'count * 2 + 1 = 7', code: String.raw`macro_rules! show {
    ($value:expr) => {
        println!("{} = {:?}", stringify!($value), $value)
    };
}

fn main() {
    let count = 3;
    show!(count * 2 + 1);
}` }] },

{ id: 'macro-items', bin: 'ch15_02_generate_items', title: 'Generate whole items', type: 'code', kind: 'step', difficulty: 6,
body: String.raw`A macro can produce whole functions, which a generic function cannot:

~~~rust
macro_rules! getter {
    ($name:ident, $value:expr) => {
        fn $name() -> u32 {
            $value
        }
    };
}

getter!(default_port, 8080);
getter!(max_retries, 3);

fn main() {
    println!("{} {}", default_port(), max_retries()); // 8080 3
}
~~~

Each call writes one function. The specifier ~ident~ is needed for ~$name~, because the name of a function is not an expression.

You have used macros since the first chapter: ~println!~, ~vec!~, ~assert_eq!~ and ~format!~. Now you write your own. ~macro_rules!~ is the simpler of the two macro systems in Rust, and the one you can use in any file. The other kind is covered later in this chapter.

A call to an item-producing macro stands where an item may stand, such as at the top of a file. It ends with a semicolon when you use round brackets.

Think of the result as ordinary code. The compiler checks each generated function exactly as it checks one that you typed, so a wrong type in ~$value~ is still an error.`,
task: ['Several places need a named constant for a hub, and each is written by hand', 'Write `hub!(name, "TEXT")` that creates a function returning the text', 'Make the two calls work'],
starterError: 'E0425',
starter: String.raw`macro_rules! hub {
    ($name:ident, $code:expr) => {};
}

hub!(north, "NORTH");
hub!(east, "EAST");

fn main() {
    println!("{} {}", north(), east());
}
`,
tests: String.raw`#[test]
fn creates_named_functions() {
    hub!(west, "WEST");
    assert_eq!(north(), "NORTH");
    assert_eq!(east(), "EAST");
    assert_eq!(west(), "WEST");
}`,
solution: String.raw`macro_rules! hub {
    ($name:ident, $code:expr) => {
        fn $name() -> &'static str {
            $code
        }
    };
}

hub!(north, "NORTH");
hub!(east, "EAST");

fn main() {
    println!("{} {}", north(), east());
}
`,
hint: 'The expansion is a complete `fn` item, with `$name` where the name goes.',
wrong: [['$code\n        }', '"NORTH"\n        }']],
snippets: [
{ compiles: true, stdout: '8080 3', code: String.raw`macro_rules! getter {
    ($name:ident, $value:expr) => {
        fn $name() -> u32 {
            $value
        }
    };
}

getter!(default_port, 8080);
getter!(max_retries, 3);

fn main() {
    println!("{} {}", default_port(), max_retries());
}` }] },

{ id: 'macro-no-rule', bin: 'ch15_03_no_rule', title: 'A call that fits no rule', type: 'code', kind: 'step', difficulty: 6,
body: String.raw`The pattern decides which calls exist. Here a name is expected and a string arrives:

~~~rust
macro_rules! getter {
    ($name:ident, $value:expr) => {
        fn $name() -> u32 {
            $value
        }
    };
}

getter!("port", 8080);

fn main() {}
~~~

~~~text
error: no rules expected ${'`'}"port"${'`'}
 --> src/main.rs:9:9
  |
1 | macro_rules! getter {
  | ------------------- when calling this macro
...
9 | getter!("port", 8080);
  |         ^^^^^^ no rules expected this token in macro call
  |
note: while trying to match meta-variable ${'`'}$name:ident${'`'}
...
~~~

~"port"~ is a literal, and the pattern wants an identifier. The labels show the call and the rule that was tried. Read the note last, because it names the capture that failed.

- Write ~getter!(port, 8080);~: choose this when the call was wrong.
- Add a second rule with ~literal~: choose this when both forms should be accepted.

Rules are separated by semicolons, and they are tried from the top. So a macro can offer several shapes of call, each with its own expansion. Put the most specific rule first, because a broad one such as ~$x:expr~ would swallow calls meant for a later rule.

The error for a call that fits nothing always names the first token that could not be matched.`,
task: ['Mara calls `bay!` with a number and also with a name in quotes', 'Add a second rule so that `bay!("cold")` gives `bay cold`, and leave the first rule as it is'],
starterError: 'unexpected end of macro invocation',
starter: String.raw`macro_rules! bay {
    ($number:literal, $side:ident) => {
        format!("bay {} {}", $number, stringify!($side))
    };
}

fn main() {
    println!("{}", bay!(3, left));
    println!("{}", bay!("cold"));
}
`,
tests: String.raw`#[test]
fn both_shapes_work() {
    assert_eq!(bay!(3, left), "bay 3 left");
    assert_eq!(bay!("cold"), "bay cold");
}`,
solution: String.raw`macro_rules! bay {
    ($number:literal, $side:ident) => {
        format!("bay {} {}", $number, stringify!($side))
    };
    ($name:literal) => {
        format!("bay {}", $name)
    };
}

fn main() {
    println!("{}", bay!(3, left));
    println!("{}", bay!("cold"));
}
`,
hint: 'The new rule takes one capture and no comma.',
wrong: [['format!("bay {}", $name)', 'format!("{}", $name)']],
snippets: [
{ compiles: false, stderr: 'no rules expected', code: String.raw`macro_rules! getter {
    ($name:ident, $value:expr) => {
        fn $name() -> u32 {
            $value
        }
    };
}

getter!("port", 8080);

fn main() {}` }] },

{ id: 'macro-once', bin: 'ch15_04_evaluate_once', title: 'Not text replacement', type: 'code', kind: 'step', difficulty: 7,
body: String.raw`A C macro pastes text, so ~SQUARE(1 + 2)~ can turn into ~1 + 2 * 1 + 2~. A Rust macro works on parsed pieces. A captured ~expr~ stays one unit, as if it had brackets around it:

~~~rust
macro_rules! double {
    ($x:expr) => {
        $x * 2
    };
}

fn main() {
    println!("{}", double!(1 + 2)); // 6
}
~~~

What a macro does not protect you from is repeating work. Every time ~$x~ appears in the expansion, the whole expression is placed there again, and it runs again.

~~~predict
A macro expands to ~$x + $x~, and you call it with ~v.pop().unwrap()~. How many items leave the vector?
---
Two items leave it. The call is pasted in two places, so it runs twice.
~~~

The cure is to bind the argument with ~let~ and then use the variable. That needs a block, so the rule gets a second pair of braces. The outer pair belongs to the rule, and the inner pair makes the whole expansion one expression with a value.

> Remember: capture once, run once, then reuse the result.`,
task: ['`min_of!` takes a parcel from the queue twice when you ask for the smaller value', 'Fix it so that each argument is evaluated exactly once'],
starter: String.raw`macro_rules! min_of {
    ($a:expr, $b:expr) => {
        if $a < $b {
            $a
        } else {
            $b
        }
    };
}

fn main() {
    let mut queue = vec![5, 9];
    let m = min_of!(queue.pop().unwrap_or(0), 7);
    println!("{m} {}", queue.len());
}
`,
expected: '7 1',
tests: String.raw`#[test]
fn picks_the_smaller() {
    assert_eq!(min_of!(2, 3), 2);
    assert_eq!(min_of!(3, 2), 2);
    assert_eq!(min_of!(4, 4), 4);
}

#[test]
fn evaluates_each_argument_once() {
    let mut calls = 0;
    let mut next = |v| {
        calls += 1;
        v
    };
    assert_eq!(min_of!(next(1), next(2)), 1);
    assert_eq!(calls, 2);
}`,
solution: String.raw`macro_rules! min_of {
    ($a:expr, $b:expr) => {{
        let a = $a;
        let b = $b;
        if a < b {
            a
        } else {
            b
        }
    }};
}

fn main() {
    let mut queue = vec![5, 9];
    let m = min_of!(queue.pop().unwrap_or(0), 7);
    println!("{m} {}", queue.len());
}
`,
hint: 'Bind both arguments inside an extra pair of braces, then compare the two variables.',
wrong: [['if a < b {', 'if a > b {']],
snippets: [
{ compiles: true, stdout: '6', code: String.raw`macro_rules! double {
    ($x:expr) => {
        $x * 2
    };
}

fn main() {
    println!("{}", double!(1 + 2));
}` }] },

{ id: 'macro-or-function', bin: 'ch15_05_macro_or_function', title: 'Macro or function', type: 'quiz', kind: 'step', difficulty: 6,
body: String.raw`Expansion happens early, before the compiler knows any types. That is why one macro can serve integers, strings and your own structs:

~~~rust
macro_rules! larger {
    ($a:expr, $b:expr) => {{
        let a = $a;
        let b = $b;
        if a > b { a } else { b }
    }};
}

fn main() {
    println!("{} {}", larger!(3, 9), larger!("east", "north")); // 9 north
}
~~~

It is also why a type error inside an expansion is reported after expanding, against code you did not type. The message can point into the macro while the mistake is in your call.

A generic function does the same job here, and it states its needs in the signature, as in ~fn larger<T: PartialOrd>(a: T, b: T) -> T~. A reader learns what is accepted without reading the body. Editors and error messages handle functions better too.

Reach for a function or a generic first. Use a macro when you need one of the things a function cannot do:

- a variable number of arguments
- new names, such as functions, types or variants
- the source text of an expression

> Remember: a macro matches syntax and writes syntax, before types are checked.`,
question: 'Which job needs a macro, not a function?',
options: ['Adding two delivery fees', 'Creating a struct whose name the caller chooses', 'Sorting a list of any ordered type', 'Returning the longer of two strings'],
answer: 1,
explain: 'Only a macro can introduce a new name into the program.',
why: ['A plain function or `Add` covers it.', null, 'A generic function with a bound covers it.', 'A function with a lifetime covers it.'],
more: [
{ question: 'When does `larger!(1, "a")` fail?', options: ['While the program runs', 'When the pattern is matched', 'After expansion, when types are checked', 'It never fails'], answer: 2, why: ['Types are checked before the program runs.', 'Both arguments are valid expressions.', null, 'A number and a string cannot be compared.'], explain: 'The pattern only asks for two expressions. The generated comparison is then type checked.' }],
snippets: [
{ compiles: true, stdout: '9 north', code: String.raw`macro_rules! larger {
    ($a:expr, $b:expr) => {{
        let a = $a;
        let b = $b;
        if a > b { a } else { b }
    }};
}

fn main() {
    println!("{} {}", larger!(3, 9), larger!("east", "north"));
}` }] },

{ id: 'repetition', bin: 'ch15_06_repetition', title: 'Patterns that repeat', type: 'code', kind: 'step', difficulty: 7,
body: String.raw`~vec![1, 2, 3]~ accepts any number of items. You can write the same kind of macro with a pattern that repeats:

~~~rust
use std::collections::BTreeSet;

macro_rules! set {
    ($($item:expr),*) => {{
        let mut s = BTreeSet::new();
        $( s.insert($item); )*
        s
    }};
}

fn main() {
    let tags = set!("web", "db", "web");
    println!("{tags:?}"); // {"db", "web"}
}
~~~

~set!~ takes three arguments here, and it would take thirty. The standard ~vec!~ is built the same way. The set keeps one copy of ~web~ and prints in sorted order.

~$( ... ),*~ has three parts.

- ~$( ... )~ marks the group that repeats
- ~,~ is the separator written between two items
- ~*~ means zero or more times, while ~+~ means one or more and ~?~ means zero or one

In the expansion, ~$( s.insert($item); )*~ writes its contents once for each captured item. So the call becomes three ~insert~ statements.

The separator in the pattern is what the **caller** writes. The expansion has its own punctuation: here each repeated statement ends with ~;~ inside the group. To separate the outputs with commas instead, write ~$( ... ),*~ on the right side.

The double braces matter too, because they turn the whole expansion into one block with a value.`,
task: ['Courier rounds are typed as a list of stops', 'Write `route!` that takes any number of string literals, separated by `;`, and returns a `Vec<String>`'],
starterError: 'no rules expected',
starter: String.raw`macro_rules! route {
    ($stop:literal) => {
        vec![$stop.to_string()]
    };
}

fn main() {
    println!("{:?}", route!("Elm St"; "Oak Rd"));
}
`,
tests: String.raw`#[test]
fn keeps_every_stop_in_order() {
    assert_eq!(route!("a"; "b"; "c"), ["a", "b", "c"]);
    assert_eq!(route!("a"), ["a"]);
}

#[test]
fn an_empty_route_works() {
    let none: Vec<String> = route!();
    assert!(none.is_empty());
}`,
solution: String.raw`macro_rules! route {
    ($($stop:literal);*) => {
        vec![$($stop.to_string()),*]
    };
}

fn main() {
    println!("{:?}", route!("Elm St"; "Oak Rd"));
}
`,
hint: 'The separator goes between `)` and `*`. The expansion may use a different one.',
wrong: [['($($stop:literal);*)', '($($stop:literal);+)']],
snippets: [
{ compiles: true, stdout: '{"db", "web"}', code: String.raw`use std::collections::BTreeSet;

macro_rules! set {
    ($($item:expr),*) => {{
        let mut s = BTreeSet::new();
        $( s.insert($item); )*
        s
    }};
}

fn main() {
    let tags = set!("web", "db", "web");
    println!("{tags:?}");
}` }] },

{ id: 'macro-pairs', bin: 'ch15_07_pairs', title: 'Trailing commas and pairs', type: 'code', kind: 'step', difficulty: 7,
body: String.raw`Code that is split over many lines usually ends with a comma. The pattern ~$(,)?~ accepts it. A group can also capture several pieces at once:

~~~rust
macro_rules! sum_fields {
    ($($name:ident : $value:expr),* $(,)?) => {{
        let mut total = 0;
        $(
            println!("{} {}", stringify!($name), $value);
            total += $value;
        )*
        total
    }};
}

fn main() {
    let total = sum_fields!(
        api: 3,
        worker: 4,
    );
    println!("total {total}");
}
~~~

The ~:~ in the pattern is an ordinary token that the caller must write. You can use ~=>~ or words of your own in the same way, which gives small macros a readable form.

~total~ is created by the macro and used only inside its block, so the caller cannot see it. Its name never collides with yours, and the reason is a property called hygiene, covered soon.

Each captured piece repeats together: the first ~$name~ goes with the first ~$value~. You may use one of them alone inside the group, or both, but both must sit inside ~$( )*~.

Put ~$(,)?~ after the closing ~)*~ of the group, so that it is matched once at the very end and not once for each item.`,
task: ['The price list is written as `zone => cents` pairs', 'Fix `map!` so that it builds a `BTreeMap`', 'Accept an empty call and a trailing comma'],
extra: ['Add a variant of `map!` that panics on a repeated key'],
starterError: 'unexpected end of macro invocation',
starter: String.raw`use std::collections::BTreeMap;

macro_rules! map {
    ($($key:expr => $value:expr),*) => {{
        let m = BTreeMap::new();
        $( m.add($key, $value); )*
        m
    }};
}

fn main() {
    let fees: BTreeMap<&str, u64> = map!("city" => 250, "remote" => 500);
    println!("{fees:?}");
}
`,
expected: '{"city": 250, "remote": 500}',
tests: String.raw`#[test]
fn builds_from_pairs() {
    let m = map!("b" => 2, "a" => 1);
    assert_eq!(m.len(), 2);
    assert_eq!(m["a"], 1);
}

#[test]
fn accepts_a_trailing_comma() {
    let m = map!(1 => 'x',);
    assert_eq!(m[&1], 'x');
}

#[test]
fn accepts_no_pairs() {
    let m: BTreeMap<u8, u8> = map!();
    assert!(m.is_empty());
}`,
solution: String.raw`use std::collections::BTreeMap;

macro_rules! map {
    ($($key:expr => $value:expr),* $(,)?) => {{
        #[allow(unused_mut)]
        let mut m = BTreeMap::new();
        $( m.insert($key, $value); )*
        m
    }};
}

fn main() {
    let fees: BTreeMap<&str, u64> = map!("city" => 250, "remote" => 500);
    println!("{fees:?}");
}
`,
hint: 'Check the method name and whether the map can change. The attribute `#[allow(unused_mut)]` silences the warning for an empty call.',
wrong: [['),* $(,)?) =>', '),+ $(,)?) =>']],
snippets: [
{ compiles: true, stdout: 'api 3\nworker 4\ntotal 7', code: String.raw`macro_rules! sum_fields {
    ($($name:ident : $value:expr),* $(,)?) => {{
        let mut total = 0;
        $(
            println!("{} {}", stringify!($name), $value);
            total += $value;
        )*
        total
    }};
}

fn main() {
    let total = sum_fields!(
        api: 3,
        worker: 4,
    );
    println!("total {total}");
}` }] },

{ id: 'macro-recursion', bin: 'ch15_08_recursion', title: 'A macro that calls itself', type: 'code', kind: 'step', difficulty: 7,
tip: "A macro that eats its input token by token reads the rest again at every step, so the work grows with the square of the length. Prefer many small calls to one very long one. Source: The Little Book of Rust Macros, by Daniel Keep and Lukas Wirth.",
body: String.raw`A rule may call its own macro. This handles "first item, then the rest":

~~~rust
macro_rules! count {
    () => { 0 };
    ($first:tt $($rest:tt)*) => { 1 + count!($($rest)*) };
}

fn main() {
    println!("{}", count!(a b c)); // 3
}
~~~

The first rule stops the recursion. Put special cases first, because rules are tried from the top.

The count is built as ~1 + (1 + (1 + 0))~. Each step is a new expansion, and the compiler limits how deep they may go. Recursion is fine for a handful of items. For long lists, a repetition without recursion is faster to compile.

Note the specifier ~tt~. It matches any single token or bracketed group, so ~count!~ does not care what the items are. They are never turned into values.

~~~predict
With the pattern ~$($item:expr),+~, what does ~set!()~ do?
---
It fails to compile. The sign ~+~ needs at least one item, and no rule matches an empty call.
~~~

> Remember: a recursive macro needs one rule that ends the chain.`,
task: ['Pim wants the heaviest of several parcel weights', 'Write `heaviest!(a, b, ...)` with two rules: one item, and a first item followed by the rest'],
starterError: 'no rules expected',
starter: String.raw`macro_rules! heaviest {
    ($only:expr) => {
        $only
    };
}

fn main() {
    println!("{}", heaviest!(250u32, 900, 40));
}
`,
tests: String.raw`#[test]
fn finds_the_largest_anywhere() {
    assert_eq!(heaviest!(5u32), 5);
    assert_eq!(heaviest!(9u32, 2, 3), 9);
    assert_eq!(heaviest!(1u32, 8, 3), 8);
    assert_eq!(heaviest!(1u32, 2, 7), 7);
}`,
solution: String.raw`macro_rules! heaviest {
    ($only:expr) => {
        $only
    };
    ($first:expr, $($rest:expr),+) => {
        std::cmp::max($first, heaviest!($($rest),+))
    };
}

fn main() {
    println!("{}", heaviest!(250u32, 900, 40));
}
`,
hint: 'The larger of the first item and the heaviest of the rest is the answer. `std::cmp::max` compares two values.',
wrong: [['std::cmp::max(', 'std::cmp::min(']],
snippets: [
{ compiles: true, stdout: '3', code: String.raw`macro_rules! count {
    () => { 0 };
    ($first:tt $($rest:tt)*) => { 1 + count!($($rest)*) };
}

fn main() {
    println!("{}", count!(a b c));
}` }] },

{ id: 'macro-depth', bin: 'ch15_09_repeat_depth', title: 'A list is not one value', type: 'code', kind: 'step', difficulty: 7,
body: String.raw`A capture made inside a repetition stands for a whole list. Using it once, outside any repetition, is refused:

~~~rust
macro_rules! total {
    ($($n:expr),*) => {
        0 + $n
    };
}

fn main() {
    println!("{}", total!(1, 2));
}
~~~

~~~text
error: variable ${'`'}n${'`'} is still repeating at this depth
 --> src/main.rs:3:13
  |
3 |         0 + $n
  |             ^^
...
~~~

~$n~ was captured at one level of repetition, so it must be expanded at the same level.

- Write ~0 $( + $n )*~: choose this to combine all items.
- Remove ~$( ),*~ from the pattern: choose this when exactly one value was intended.

The group on the right may hold any tokens, including an operator placed before each item. That is how a sum, a chain of method calls or a list of match arms is written.

With zero items the group writes nothing, and only the ~0~ remains. So the empty call has a sensible value without a second rule.

A captured list must always be expanded at the same depth where it was captured, however deep the pattern goes.

> Remember: capture with ~$( ),*~ and expand with ~$( )*~.`,
task: ['Billing adds up any number of line amounts', 'Fix `total!` so that it sums all of them'],
starterError: 'still repeating',
starter: String.raw`macro_rules! total {
    ($($n:expr),*) => {
        0 + $n
    };
}

fn main() {
    println!("{}", total!(250, 99));
}
`,
tests: String.raw`#[test]
fn sums_every_amount() {
    assert_eq!(total!(250, 99), 349);
    assert_eq!(total!(1, 2, 3, 4), 10);
    assert_eq!(total!(2 * 3, 1), 7);
    assert_eq!(total!(), 0);
}`,
solution: String.raw`macro_rules! total {
    ($($n:expr),*) => {
        0 $( + $n )*
    };
}

fn main() {
    println!("{}", total!(250, 99));
}
`,
hint: 'Put the capture inside a repeating group on the right side, together with the operator.',
wrong: [['0 $( + $n )*', '{ let all = [0, $($n),*]; all[all.len() - 1] }']],
snippets: [
{ compiles: false, stderr: 'still repeating', code: String.raw`macro_rules! total {
    ($($n:expr),*) => {
        0 + $n
    };
}

fn main() {
    println!("{}", total!(1, 2));
}` }] },

{ id: 'hygiene', bin: 'ch15_10_hygiene', title: 'Names do not leak', type: 'quiz', kind: 'step', difficulty: 7,
body: String.raw`The macro declares ~x~, and the next line prints ~x~. It does not compile:

~~~rust
macro_rules! setup {
    () => {
        let x = 42;
    };
}

fn main() {
    setup!();
    println!("{x}");
}
~~~

~~~text
error[E0425]: cannot find value ${'`'}x${'`'} in this scope
 --> src/main.rs:9:16
...
help: an identifier with the same name is defined here, but is not accessible due to macro hygiene
...
~~~

Rust macros are **hygienic** for local variables. A name written inside the macro and a name written by the caller are different names, even when they are spelled alike. ~setup!~ creates its own ~x~, which your code cannot mention.

This protects both sides. A helper variable inside ~min_of!~ cannot collide with a variable of yours. In C, a helper in a macro can silently capture one of your names.

Hygiene covers local variables and loop labels. Functions, structs and other items made by a macro are visible as usual, which is why ~getter!~ worked.

The error message is the ordinary one for an unknown name, which is confusing while the ~let~ is right there in the macro. Read the ~help~ lines, which point at the hidden definition.`,
question: '`add_one!(v)` expands to `{ let n = 1; v + n }`. What does this print?',
code: 'let n = 10;\nprintln!("{}", add_one!(n * 2));',
options: ['`21`', '`2`', '`22`', 'A compile error'],
answer: 0,
explain: '`$v` uses the caller\'s `n` and gives 20. The macro\'s own `n` is 1.',
why: [null, 'The `n` in `$v` is the caller\'s, which is 10.', 'The caller\'s `n` is doubled, and then the macro\'s `n` is added.', 'The two names are kept apart, so there is no clash.'],
more: [
{ question: 'A macro creates a function `port()`. Can the code after the call use it?', options: ['No, hygiene hides it', 'Yes, items are visible as usual', 'Only inside the same macro', 'Only with `#[macro_export]`'], answer: 1, why: ['Hygiene covers local variables and labels.', null, 'The function is placed where the call stands.', 'That attribute shares the macro itself.'], explain: 'Items are not local variables, so the caller can name them.' }],
snippets: [
{ compiles: false, errorCode: 'E0425', code: String.raw`macro_rules! setup {
    () => {
        let x = 42;
    };
}

fn main() {
    setup!();
    println!("{x}");
}` },
{ compiles: true, stdout: '21', code: String.raw`macro_rules! add_one {
    ($v:expr) => {{
        let n = 1;
        $v + n
    }};
}

fn main() {
    let n = 10;
    println!("{}", add_one!(n * 2));
}` }] },

{ id: 'macro-names', bin: 'ch15_11_pass_the_name', title: 'Pass the name in', type: 'code', kind: 'step', difficulty: 7,
body: String.raw`When a macro should create something for you, pass the name in:

~~~rust
macro_rules! setup {
    ($name:ident) => {
        let $name = 42;
    };
}

fn main() {
    setup!(x);
    println!("{x}"); // 42
}
~~~

Now the identifier comes from the caller, so both lines talk about the same variable.

The same holds for a macro that reads a variable it did not create. A rule that expands to ~total += 1~ does not find the caller's ~total~. Take it as ~$total:ident~. The call then shows which variable changes, which a reader of your code will thank you for.

You can satisfy the failing ~setup!()~ program in two ways.

- Take an ~ident~ from the caller: choose this when the caller needs the variable afterwards.
- Make the macro expand to a value, and write ~let x = setup!();~: choose this whenever one value is enough. It reads like ordinary code.

Prefer the second form. A reader can see where ~x~ comes from.

> Remember: locals made inside a macro stay inside it unless the caller names them.`,
task: ['`scanned!` should add one to a counter that the caller owns', 'Change the macro and its call so that the counter is passed in by name'],
starterError: 'no rules expected',
starter: String.raw`macro_rules! scanned {
    () => {
        scans += 1
    };
}

fn run_shift() -> u32 {
    let mut scans = 0;
    scanned!();
    scanned!();
    scans
}

fn main() {
    println!("{}", run_shift());
}
`,
tests: String.raw`#[test]
fn counts_both_scans() {
    assert_eq!(run_shift(), 2);
}

#[test]
fn works_with_any_counter() {
    let mut lockers = 5;
    scanned!(lockers);
    assert_eq!(lockers, 6);
}`,
solution: String.raw`macro_rules! scanned {
    ($counter:ident) => {
        $counter += 1
    };
}

fn run_shift() -> u32 {
    let mut scans = 0;
    scanned!(scans);
    scanned!(scans);
    scans
}

fn main() {
    println!("{}", run_shift());
}
`,
hint: 'The pattern captures an `ident`, and the expansion uses it in place of the fixed name.',
wrong: [['$counter += 1', '$counter += 2']],
snippets: [
{ compiles: true, stdout: '42', code: String.raw`macro_rules! setup {
    ($name:ident) => {
        let $name = 42;
    };
}

fn main() {
    setup!(x);
    println!("{x}");
}` }] },

{ id: 'macro-scope', bin: 'ch15_12_where_visible', title: 'Where a macro is visible', type: 'quiz', kind: 'step', difficulty: 6,
body: String.raw`A ~macro_rules!~ macro can be used only **after** its definition in the source. Functions have no such rule.

~~~rust
macro_rules! depot {
    () => {
        "NORTH"
    };
}

fn label() -> &'static str {
    depot!()
}

fn main() {
    println!("{}", label()); // NORTH
}
~~~

Move the definition below ~label~ and the program no longer builds. Put macros at the top of the file, or in a module declared early with ~#[macro_use]~.

To share a macro from a library, mark it ~#[macro_export]~. Users of your crate can then import it by name.

An exported macro often calls helpers of its own crate. Write ~$crate::helper()~ for them. ~$crate~ expands to the path of the defining crate, so the call works wherever the macro is used. A bare ~helper()~ would be looked up in the caller's code, where it may not exist or may mean something else.

The helper itself must be public, because the expansion lands in the caller's crate and follows the usual visibility rules.`,
question: 'Where must a `macro_rules!` macro be defined, within one file?',
options: ['Anywhere, as with functions', 'Above the code that uses it', 'Inside `main`', 'In a separate crate'],
answer: 1,
explain: 'The compiler knows a macro only from its definition onwards.',
why: ['Macros are read in source order.', null, 'It can be at the top level.', 'That is needed for procedural macros.'],
more: [
{ question: 'What is `$crate` for?', options: ['It names the caller\'s crate', 'It imports a crate from the registry', 'It refers to the crate that defines the macro', 'It makes the macro public'], answer: 2, why: ['It points the other way.', 'Macros do not add dependencies.', null, '`#[macro_export]` does that.'], explain: 'Paths that start with `$crate` keep working in other crates.' }],
snippets: [
{ compiles: true, stdout: 'NORTH', code: String.raw`macro_rules! depot {
    () => {
        "NORTH"
    };
}

fn label() -> &'static str {
    depot!()
}

fn main() {
    println!("{}", label());
}` }] },

{ id: 'macro-debugging', bin: 'ch15_13_debugging', title: 'Debugging an expansion', type: 'code', kind: 'step', difficulty: 7,
body: String.raw`The compiler points at expanded code, which you cannot see. Three habits help.

- Shrink the call until the error disappears, then add one piece back.
- Print the pieces with ~stringify!~, which turns tokens into a string without running them.
- Run ~cargo expand~, a tool you install once, to read the whole expanded file.

~~~rust
macro_rules! trace {
    ($($t:tt)*) => {
        println!("got: {}", stringify!($($t)*))
    };
}

fn main() {
    trace!(a => b, 1 + 2); // got: a => b, 1 + 2
}
~~~

This macro accepts any tokens, so it is a useful stand-in while you work out what a caller passes. The text is rebuilt from tokens, so its spacing may differ from yours.

~~~predict
Does ~stringify!(panic!("boom"))~ panic?
---
It does not. ~stringify!~ only produces text, and nothing inside it is run.
~~~

The same tool makes good error messages. A check macro can report the condition that failed exactly as the author wrote it, which is what ~assert!~ does for you.`,
task: ['Intake rules should report which rule a parcel broke', 'Write `rule!(condition)`: it gives `Ok(())`, or `Err` with `failed: ` and the condition text'],
starter: String.raw`macro_rules! rule {
    ($cond:expr) => {
        if $cond {
            Ok(())
        } else {
            Err(String::from("failed"))
        }
    };
}

fn main() {
    let grams = 900;
    println!("{:?}", rule!(grams < 500));
}
`,
tests: String.raw`#[test]
fn passes_and_reports() {
    let grams = 900;
    assert_eq!(rule!(grams > 0), Ok::<(), String>(()));
    assert_eq!(rule!(grams < 500), Err("failed: grams < 500".to_string()));
}

#[test]
fn the_condition_runs_once() {
    let mut calls = 0;
    let _ = rule!({
        calls += 1;
        false
    });
    assert_eq!(calls, 1);
}`,
solution: String.raw`macro_rules! rule {
    ($cond:expr) => {
        if $cond {
            Ok(())
        } else {
            Err(format!("failed: {}", stringify!($cond)))
        }
    };
}

fn main() {
    let grams = 900;
    println!("{:?}", rule!(grams < 500));
}
`,
hint: 'Use `format!` with `stringify!` in the failing branch.',
wrong: [['"failed: {}"', '"{}"']],
snippets: [
{ compiles: true, stdout: 'got: a => b, 1 + 2', code: String.raw`macro_rules! trace {
    ($($t:tt)*) => {
        println!("got: {}", stringify!($($t)*))
    };
}

fn main() {
    trace!(a => b, 1 + 2);
}` }] },

{ id: 'procedural', bin: 'ch15_14_procedural', title: 'Procedural macros', type: 'quiz', kind: 'step', difficulty: 7,
body: String.raw`A **procedural macro** is a Rust function that runs during compilation. It receives your code as a stream of tokens and returns a new stream. It lives in its own crate of a special type, so this course reads about them rather than writing one.

| Kind | Looks like | Example |
| --- | --- | --- |
| derive | ~#[derive(Name)]~ | ~Debug~, serde's ~Serialize~ |
| attribute | ~#[name]~ on an item | ~#[tokio::main]~ |
| function-like | ~name!(...)~ | ~sqlx::query!~ |

Most are built with two crates, ~syn~ to parse the tokens and ~quote~ to produce them.

A **derive** only adds code next to your item and cannot change it. The other two kinds have more power. An attribute macro receives the whole item and returns what should take its place, so ~#[tokio::main]~ can turn an ~async fn main~ into an ordinary one. A function-like macro accepts its own small language between the brackets, and can reject a mistake in it while you compile.

You pay for this power in build time. The macro crate and the parser it uses must be compiled for your own machine before your code can be, and every use runs again when that code changes.

A procedural macro runs arbitrary code on the machine that compiles. Remember that before you add a dependency, as with install scripts in npm.`,
question: 'What can a derive macro do to the struct it is placed on?',
options: ['Add fields to it', 'Rename its methods', 'Add new code beside it, such as impl blocks', 'Change its visibility'],
answer: 2,
explain: 'Derives are additive. An attribute macro is the kind that can rewrite an item.',
why: ['A derive cannot change the item.', 'It cannot edit existing code.', null, 'The item stays as you wrote it.'],
more: [
{ question: 'Which kind can replace an `async fn main` with another function?', options: ['A derive', 'An attribute macro', 'A `macro_rules!` rule inside `main`', 'None, functions cannot be changed'], answer: 1, why: ['A derive only adds code.', null, 'A call inside a function cannot rewrite its signature.', 'Attribute macros do exactly this.'], explain: 'An attribute macro receives the item and returns its replacement.' }] },

{ id: 'derive-writes', bin: 'ch15_15_derive_by_hand', title: 'What derive writes', type: 'code', kind: 'step', difficulty: 7,
body: String.raw`For ~Clone~, a derive writes an impl that clones each field. By hand it looks like this:

~~~rust
struct Point {
    x: i32,
    y: i32,
}

impl Clone for Point {
    fn clone(&self) -> Self {
        Point { x: self.x.clone(), y: self.y.clone() }
    }
}

fn main() {
    let p = Point { x: 1, y: 2 };
    let q = p.clone();
    println!("{} {}", q.x, q.y);
}
~~~

The generated impl is ordinary Rust. It follows the same rules as yours, and you can replace it with your own whenever it does the wrong thing.

~~~predict
Can ~#[derive(Debug)]~ be used on a struct whose field type has no ~Debug~?
---
No, it cannot. The generated code formats each field, so that line fails to compile.
~~~

Derive by default, because a hand-written impl can fall behind when a field is added. Write one when equality or hashing should ignore a field, or when the generated one asks for more than you mean. A hand-written impl of ten lines can also be the better choice in a small program that would otherwise pull in a macro crate.`,
task: ['Two scans are the same event when code and hub match, whatever the time', 'Replace the derived `PartialEq` of `Scan` with an impl that ignores `minute`'],
starter: String.raw`#[derive(Debug, PartialEq)]
struct Scan {
    code: String,
    hub: String,
    minute: u32,
}

fn main() {
    let a = Scan { code: "CL-4821".into(), hub: "NORTH".into(), minute: 5 };
    let b = Scan { code: "CL-4821".into(), hub: "NORTH".into(), minute: 9 };
    println!("{} {} {}", a == b, a.minute, b.minute);
}
`,
expected: 'true 5 9',
tests: String.raw`fn scan(code: &str, hub: &str, minute: u32) -> Scan {
    Scan { code: code.into(), hub: hub.into(), minute }
}

#[test]
fn time_is_ignored() {
    assert_eq!(scan("a", "N", 1), scan("a", "N", 2));
}

#[test]
fn code_and_hub_still_count() {
    assert_ne!(scan("a", "N", 1), scan("b", "N", 1));
    assert_ne!(scan("a", "N", 1), scan("a", "E", 1));
}`,
solution: String.raw`#[derive(Debug)]
struct Scan {
    code: String,
    hub: String,
    minute: u32,
}

impl PartialEq for Scan {
    fn eq(&self, other: &Self) -> bool {
        self.code == other.code && self.hub == other.hub
    }
}

fn main() {
    let a = Scan { code: "CL-4821".into(), hub: "NORTH".into(), minute: 5 };
    let b = Scan { code: "CL-4821".into(), hub: "NORTH".into(), minute: 9 };
    println!("{} {} {}", a == b, a.minute, b.minute);
}
`,
hint: 'The trait has one required method, `fn eq(&self, other: &Self) -> bool`. Remove it from the derive list.',
wrong: [['&& self.hub == other.hub', '']],
snippets: [
{ compiles: true, stdout: '1 2', code: String.raw`struct Point {
    x: i32,
    y: i32,
}

impl Clone for Point {
    fn clone(&self) -> Self {
        Point { x: self.x.clone(), y: self.y.clone() }
    }
}

fn main() {
    let p = Point { x: 1, y: 2 };
    let q = p.clone();
    println!("{} {}", q.x, q.y);
}` }] },

{ id: 'derive-bounds', bin: 'ch15_16_hidden_bound', title: 'The hidden bound', type: 'code', kind: 'step', difficulty: 8,
body: String.raw`~#[derive(Clone)]~ works on this struct. Yet calling ~clone~ fails:

~~~rust
struct Token;

#[derive(Clone)]
struct Wrapper<T> {
    inner: std::rc::Rc<T>,
}

fn main() {
    let a = Wrapper { inner: std::rc::Rc::new(Token) };
    let b = a.clone();
    println!("{}", std::rc::Rc::strong_count(&b.inner));
}
~~~

~~~text
error[E0599]: the method ${'`'}clone${'`'} exists for struct ${'`'}Wrapper<Token>${'`'}, but its trait bounds were not satisfied
  --> src/main.rs:10:15
...
   = help: consider manually implementing the trait to avoid undesired bounds
...
~~~

For a generic struct, the built-in derive writes ~impl<T: Clone> Clone for Wrapper<T>~. It demands ~Clone~ of every type parameter, because it sees only syntax. It does not work out that ~Rc<T>~ needs nothing from ~T~. ~Token~ is not ~Clone~, so the impl does not apply.

Because procedural macros see tokens and not types, the same limit appears in many derives. Some offer an attribute to adjust the bounds.

- Write the impl by hand: choose this when the parameter only sits behind a pointer.
- Derive ~Clone~ on ~Token~ too: choose this when copying the inner type makes sense anyway.

The first fix is usually right for shared handles, caches and wrappers around ~Rc~ or ~Arc~, where a clone only raises a count.`,
task: ['A shared handle to the depot lock must be cloneable, but the lock itself must never be copied', 'Make `Handle<Lock>` cloneable without adding anything to `Lock`'],
starterError: 'E0599',
starter: String.raw`use std::rc::Rc;

struct Lock;

#[derive(Clone)]
struct Handle<T> {
    inner: Rc<T>,
}

fn main() {
    let a = Handle { inner: Rc::new(Lock) };
    let b = a.clone();
    println!("{}", Rc::strong_count(&b.inner));
}
`,
expected: '2',
tests: String.raw`#[test]
fn clones_share_one_value() {
    let a = Handle { inner: Rc::new(Lock) };
    let b = a.clone();
    assert!(Rc::ptr_eq(&a.inner, &b.inner));
    assert_eq!(Rc::strong_count(&a.inner), 2);
}`,
solution: String.raw`use std::rc::Rc;

struct Lock;

struct Handle<T> {
    inner: Rc<T>,
}

impl<T> Clone for Handle<T> {
    fn clone(&self) -> Self {
        Handle { inner: self.inner.clone() }
    }
}

fn main() {
    let a = Handle { inner: Rc::new(Lock) };
    let b = a.clone();
    println!("{}", Rc::strong_count(&b.inner));
}
`,
hint: 'Drop the derive and write the impl yourself, with no bound on `T`.',
snippets: [
{ compiles: false, errorCode: 'E0599', code: String.raw`struct Token;

#[derive(Clone)]
struct Wrapper<T> {
    inner: std::rc::Rc<T>,
}

fn main() {
    let a = Wrapper { inner: std::rc::Rc::new(Token) };
    let b = a.clone();
    println!("{}", std::rc::Rc::strong_count(&b.inner));
}` }] },

{ id: 'macro-enum', bin: 'ch15_17_enum_from_a_list', title: 'An enum from one list', type: 'code', kind: 'step', difficulty: 8,
body: String.raw`A list of choices often needs an enum, a text for each variant and a way to parse it. Written by hand, those are lists that must stay in step, and one day someone updates only some of them. A macro can take one list and write every part. A derive cannot do this job, because the value for each variant is something you choose.

~~~rust
macro_rules! sizes {
    ($name:ident { $($variant:ident => $bytes:literal),* $(,)? }) => {
        #[derive(Debug, Clone, Copy)]
        enum $name {
            $($variant),*
        }

        impl $name {
            fn bytes(self) -> u32 {
                match self {
                    $($name::$variant => $bytes),*
                }
            }
        }
    };
}

sizes!(Unit { Kilo => 1024, Byte => 1 });

fn main() {
    println!("{} {}", Unit::Kilo.bytes(), Unit::Byte.bytes()); // 1024 1
}
~~~

Read the pattern from the outside in: a name, then braces, then pairs. ~$($variant),*~ writes the variant names with commas. Inside ~match~, the same group writes one arm for each variant.

The captured ~$name~ is used outside the repetition, because there is only one of it.

Adding a variant now means adding one line to the call, and every generated match stays complete without further edits.`,
task: ['Van types each carry a capacity in parcels', 'Finish `vans!` so that it also writes `capacity(self) -> u32`'],
starterError: 'E0599',
starter: String.raw`macro_rules! vans {
    ($name:ident { $($variant:ident => $cap:literal),* $(,)? }) => {
        #[derive(Debug, Clone, Copy)]
        enum $name {
            $($variant),*
        }
    };
}

vans!(Van { Small => 40, Large => 120 });

fn main() {
    println!("{} {}", Van::Small.capacity(), Van::Large.capacity());
}
`,
tests: String.raw`#[test]
fn each_variant_has_its_capacity() {
    assert_eq!(Van::Small.capacity(), 40);
    assert_eq!(Van::Large.capacity(), 120);
}

vans!(Bike { Cargo => 8 });

#[test]
fn works_for_another_list() {
    assert_eq!(Bike::Cargo.capacity(), 8);
}`,
solution: String.raw`macro_rules! vans {
    ($name:ident { $($variant:ident => $cap:literal),* $(,)? }) => {
        #[derive(Debug, Clone, Copy)]
        enum $name {
            $($variant),*
        }

        impl $name {
            fn capacity(self) -> u32 {
                match self {
                    $($name::$variant => $cap),*
                }
            }
        }
    };
}

vans!(Van { Small => 40, Large => 120 });

fn main() {
    println!("{} {}", Van::Small.capacity(), Van::Large.capacity());
}
`,
hint: 'Write an `impl` block in the expansion, with one repeated match arm.',
wrong: [['$($name::$variant => $cap),*', '_ => 40']],
snippets: [
{ compiles: true, stdout: '1024 1', code: String.raw`macro_rules! sizes {
    ($name:ident { $($variant:ident => $bytes:literal),* $(,)? }) => {
        #[derive(Debug, Clone, Copy)]
        enum $name {
            $($variant),*
        }

        impl $name {
            fn bytes(self) -> u32 {
                match self {
                    $($name::$variant => $bytes),*
                }
            }
        }
    };
}

sizes!(Unit { Kilo => 1024, Byte => 1 });

fn main() {
    println!("{} {}", Unit::Kilo.bytes(), Unit::Byte.bytes());
}` }] },

{ id: 'macro-dsl', bin: 'ch15_21_macro_dsl', title: 'A small language of your own', type: 'code', kind: 'step', difficulty: 8,
tip: "Let the input look like what it produces. If the macro creates a struct, have the caller write the word `struct`. Familiar keywords save your readers a trip to the documentation. Source: Rust API Guidelines, C-EVOCATIVE.",
body: String.raw`A pattern may contain plain words. The caller must write them exactly, so a macro can read lines that look unlike Rust. This is a **domain-specific language**, or DSL.

~~~rust
macro_rules! lights {
    () => {};
    (on $room:ident; $($rest:tt)*) => {
        println!("{} on", stringify!($room));
        lights!($($rest)*);
    };
    (off $room:ident after $secs:literal; $($rest:tt)*) => {
        println!("{} off in {}", stringify!($room), $secs);
        lights!($($rest)*);
    };
}

fn main() {
    lights! {
        on porch;
        off yard after 30;
    }
}
~~~

Each rule handles **one statement** and passes ~$($rest:tt)*~, everything after it, to the macro again. The empty rule ends the chain. A new statement form is one more rule.

The compiler limits which tokens may follow some captures, so your grammar is not free. A word cannot come directly after an ~expr~:

~~~text
error: ${'`'}$minutes:expr${'`'} is followed by ${'`'}min${'`'}, which is not allowed for ${'`'}expr${'`'} fragments
...
~~~

Capture a ~literal~ or a ~tt~ there, or put ~;~ or ~,~ after the expression.

A DSL earns its place when many similar lines are written and read by people who care about the content, such as routes or test tables. Otherwise call plain functions. They are easier to read, search and debug, and the editor can help you with them.`,
task: ["Mara writes a van's round in the words of the depot, and the macro returns `(hub, stops)` pairs", '`route HUB stops N;` already works', 'Add `pickup at HUB;`, which adds the hub with 1 stop', 'Add `cancel HUB;`, which removes every earlier entry for that hub'],
starterError: 'no rules expected',
starter: String.raw`macro_rules! round_step {
    ($plan:ident;) => {};
    ($plan:ident; route $hub:ident stops $stops:literal; $($rest:tt)*) => {
        $plan.push((stringify!($hub), $stops));
        round_step!($plan; $($rest)*);
    };
}

macro_rules! round {
    ($($body:tt)*) => {{
        #[allow(unused_mut)]
        let mut plan: Vec<(&str, u32)> = Vec::new();
        round_step!(plan; $($body)*);
        plan
    }};
}

fn main() {
    let plan = round! {
        route NORTH stops 4;
        pickup at EAST;
    };
    println!("{plan:?}");
}
`,
expected: '[("NORTH", 4), ("EAST", 1)]',
tests: String.raw`#[test]
fn keeps_routes_and_pickups_in_order() {
    let plan = round! {
        pickup at EAST;
        route NORTH stops 4;
        pickup at WEST;
    };
    assert_eq!(plan, [("EAST", 1), ("NORTH", 4), ("WEST", 1)]);
}

#[test]
fn cancel_removes_earlier_entries_only() {
    let plan = round! {
        route NORTH stops 4;
        route EAST stops 2;
        pickup at NORTH;
        cancel NORTH;
        pickup at NORTH;
    };
    assert_eq!(plan, [("EAST", 2), ("NORTH", 1)]);
}

#[test]
fn statements_after_a_cancel_still_count() {
    let plan = round! {
        cancel WEST;
        route WEST stops 3;
    };
    assert_eq!(plan, [("WEST", 3)]);
}

#[test]
fn an_empty_round_works() {
    assert!(round!().is_empty());
}`,
solution: String.raw`macro_rules! round_step {
    ($plan:ident;) => {};
    ($plan:ident; route $hub:ident stops $stops:literal; $($rest:tt)*) => {
        $plan.push((stringify!($hub), $stops));
        round_step!($plan; $($rest)*);
    };
    ($plan:ident; pickup at $hub:ident; $($rest:tt)*) => {
        $plan.push((stringify!($hub), 1));
        round_step!($plan; $($rest)*);
    };
    ($plan:ident; cancel $hub:ident; $($rest:tt)*) => {
        $plan.retain(|&(name, _)| name != stringify!($hub));
        round_step!($plan; $($rest)*);
    };
}

macro_rules! round {
    ($($body:tt)*) => {{
        #[allow(unused_mut)]
        let mut plan: Vec<(&str, u32)> = Vec::new();
        round_step!(plan; $($body)*);
        plan
    }};
}

fn main() {
    let plan = round! {
        route NORTH stops 4;
        pickup at EAST;
    };
    println!("{plan:?}");
}
`,
hint: 'Each new form is a rule of `round_step!` with its own words. Every rule must hand the rest of the lines on.',
wrong: [['($hub), 1));', '($hub), 0));'], ['name != stringify!($hub));\n        round_step!($plan; $($rest)*);', 'name != stringify!($hub));'], ['name != stringify!($hub)', 'name == stringify!($hub)']],
snippets: [
{ compiles: true, stdout: 'porch on\nyard off in 30', code: String.raw`macro_rules! lights {
    () => {};
    (on $room:ident; $($rest:tt)*) => {
        println!("{} on", stringify!($room));
        lights!($($rest)*);
    };
    (off $room:ident after $secs:literal; $($rest:tt)*) => {
        println!("{} off in {}", stringify!($room), $secs);
        lights!($($rest)*);
    };
}

fn main() {
    lights! {
        on porch;
        off yard after 30;
    }
}` },
{ compiles: false, stderr: 'not allowed for `expr` fragments', code: String.raw`macro_rules! wait {
    ($minutes:expr min) => {
        $minutes * 60
    };
}

fn main() {
    println!("{}", wait!(5 min));
}` }] },

{ id: 'task-commands', bin: 'ch15_18_command_table', title: 'A command table', type: 'code', kind: 'step', difficulty: 8,
body: String.raw`The courier app has a set of commands. Each needs an enum variant, a text name and a way to parse it. The call should look like this:

~~~text
commands!(Command {
    Get => "get",
    Set => "set",
});
~~~

Parsing matches on text, and text has endless values. Without a last arm the compiler objects:

~~~rust
fn parse(s: &str) -> Option<u8> {
    match s {
        "get" => Some(0),
    }
}

fn main() {}
~~~

~~~text
error[E0004]: non-exhaustive patterns: ${'`'}&_${'`'} not covered
 --> src/main.rs:2:11
...
~~~

- Add ~_ => None~ after the repeated arms: choose this here, since an unknown word is a normal answer.
- Return a ~Result~ with an error that holds the word: choose this when the caller should report it.

The pattern fits status codes, event names and configuration keys. Keep such macros small and near their use. A macro that generates a whole module is hard for your colleagues to search, because the names do not appear in the source.

> Remember: one list in, every part that depends on it out.`,
task: ['`commands!` creates the enum, deriving `Debug`, `Clone`, `Copy` and `PartialEq`', '`name()` gives the text of a variant, and `parse(text)` gives `Some(variant)` or `None`', '`ALL` is a constant slice of every variant, in order'],
extra: ['Let each command also carry a help text, and add a `help()` method'],
starterError: 'E0599',
starter: String.raw`macro_rules! commands {
    ($enum_name:ident { $($variant:ident => $text:literal),* $(,)? }) => {
        #[derive(Debug, Clone, Copy, PartialEq)]
        enum $enum_name {
            $($variant),*
        }

        // add an impl with ALL, name and parse
    };
}

commands!(Command {
    Get => "get",
    Set => "set",
    Delete => "del",
});

fn main() {
    println!("{:?} {}", Command::parse("del"), Command::Get.name());
}
`,
expected: 'Some(Delete) get',
tests: String.raw`#[test]
fn parses_known_words() {
    assert_eq!(Command::parse("set"), Some(Command::Set));
    assert_eq!(Command::parse("delete"), None);
    assert_eq!(Command::parse(""), None);
}

#[test]
fn names_round_trip() {
    for &c in Command::ALL {
        assert_eq!(Command::parse(c.name()), Some(c));
    }
}

#[test]
fn all_is_complete_and_ordered() {
    assert_eq!(Command::ALL, &[Command::Get, Command::Set, Command::Delete]);
}

commands!(Other { On => "on", });

#[test]
fn works_for_a_second_enum() {
    assert_eq!(Other::parse("on"), Some(Other::On));
}`,
solution: String.raw`macro_rules! commands {
    ($enum_name:ident { $($variant:ident => $text:literal),* $(,)? }) => {
        #[derive(Debug, Clone, Copy, PartialEq)]
        enum $enum_name {
            $($variant),*
        }

        #[allow(dead_code)]
        impl $enum_name {
            const ALL: &'static [$enum_name] = &[$($enum_name::$variant),*];

            fn name(self) -> &'static str {
                match self {
                    $($enum_name::$variant => $text),*
                }
            }

            fn parse(text: &str) -> Option<Self> {
                match text {
                    $($text => Some($enum_name::$variant),)*
                    _ => None,
                }
            }
        }
    };
}

commands!(Command {
    Get => "get",
    Set => "set",
    Delete => "del",
});

fn main() {
    println!("{:?} {}", Command::parse("del"), Command::Get.name());
}
`,
hint: 'A constant slice can expand the variant list between square brackets. In `parse`, the fallback arm comes after the repetition.',
wrong: [['_ => None,', '_ => Self::ALL.first().copied(),']],
snippets: [
{ compiles: false, errorCode: 'E0004', code: String.raw`fn parse(s: &str) -> Option<u8> {
    match s {
        "get" => Some(0),
    }
}

fn main() {}` }] }
],

challenges: [
{ id: 'sheet-macro', bin: 'ch15_19_sorting_sheet', title: 'The sorting sheet', type: 'code', kind: 'challenge', difficulty: 9,
body: String.raw`Mara writes the morning sorting sheet by hub and wants it to be code.

Your job is to write ~sheet!~. It takes groups of the form ~hub: [code, ...]~, separated by ~;~, and returns a ~BTreeMap<String, Vec<String>>~. A hub is a literal, a name or a call such as ~pick("N")~. A code is any expression, and both kinds have ~to_string~. A hub named twice gets both lists, in the order written. A hub with ~[]~ is still present. An empty call, a trailing ~;~ and a trailing comma inside the brackets are all allowed. Each expression is evaluated once.

~~~text
sheet!("NORTH": ["CL-1", "CL-2"]; "EAST": [])
  {"EAST": [], "NORTH": ["CL-1", "CL-2"]}
~~~

A repetition may sit inside another repetition. The call ~map.entry(key).or_insert_with(Vec::new)~ gives the list to push into.`,
starter: String.raw`use std::collections::BTreeMap;

macro_rules! sheet {
    ($($t:tt)*) => {{
        let map: BTreeMap<String, Vec<String>> = todo!();
        map
    }};
}

fn main() {
    println!("{:?}", sheet!("NORTH": ["CL-1"]));
}
`,
tests: String.raw`#[test]
fn builds_one_group() {
    let m = sheet!("NORTH": ["CL-1", "CL-2"]);
    assert_eq!(m["NORTH"], ["CL-1", "CL-2"]);
    assert_eq!(m.len(), 1);
}

#[test]
fn builds_several_groups() {
    let m = sheet!("N": ["a"]; "E": ["b"]);
    assert_eq!(m["N"], ["a"]);
    assert_eq!(m["E"], ["b"]);
}

#[test]
fn keeps_an_empty_hub() {
    let m = sheet!("EAST": []);
    assert!(m["EAST"].is_empty());
}

#[test]
fn merges_a_repeated_hub() {
    let m = sheet!("N": ["a"]; "N": ["b"]);
    assert_eq!(m["N"], ["a", "b"]);
}

#[test]
fn allows_trailing_separators() {
    let m = sheet!("N": ["a", "b",]; "E": ["c"];);
    assert_eq!(m.len(), 2);
    assert_eq!(m["N"], ["a", "b"]);
}

#[test]
fn allows_an_empty_call() {
    assert!(sheet!().is_empty());
}

#[test]
fn evaluates_each_expression_once() {
    let mut calls = 0;
    let mut next = |text: &str| {
        calls += 1;
        text.to_string()
    };
    let m = sheet!(next("N"): [next("a"), next("b")]);
    assert_eq!(m["N"], ["a", "b"]);
    assert_eq!(calls, 3);
}`,
solution: String.raw`use std::collections::BTreeMap;

macro_rules! sheet {
    ($($hub:tt $(($($args:tt)*))? : [$($code:expr),* $(,)?]);* $(;)?) => {{
        #[allow(unused_mut)]
        let mut map: BTreeMap<String, Vec<String>> = BTreeMap::new();
        $(
            #[allow(unused_variables, unused_mut)]
            let list = map.entry($hub $(($($args)*))?.to_string()).or_insert_with(Vec::new);
            $( list.push($code.to_string()); )*
        )*
        map
    }};
}

fn main() {
    println!("{:?}", sheet!("NORTH": ["CL-1"]));
}
`,
hint: 'A `:` may not follow an `expr` capture, so capture the hub as a `tt`, and allow an optional bracketed argument list after it for calls. Inside each group, fetch the list once and push each code.',
wrong: [['.or_insert_with(Vec::new);', '.or_insert_with(Vec::new);\n            list.clear();'], ['),* $(,)?]);* $(;)?) => {{', '),*]);* $(;)?) => {{']] },

{ id: 'status-table', bin: 'ch15_20_status_table', title: 'The status table', type: 'code', kind: 'challenge', difficulty: 9,
body: String.raw`The courier app sends parcel statuses as numbers, and support reads them as words.

Your job is to write ~statuses!~. From ~statuses!(Status { Received = 1, "received"; Sorted = 2, "sorted"; });~ it creates an enum deriving ~Debug~, ~Clone~, ~Copy~ and ~PartialEq~, with these members:

~~~rust
const COUNT: usize;
fn code(self) -> u8;
fn label(self) -> &'static str;
fn from_code(code: u8) -> Option<Self>;
fn next(self) -> Option<Self>;
~~~

~next~ gives the variant listed after this one, or ~None~ for the last. Codes need not be in order. The final ~;~ is optional. ~COUNT~ must follow from the list alone.`,
starterError: 'E0599',
starter: String.raw`macro_rules! statuses {
    ($name:ident { $($variant:ident = $code:literal, $label:literal);* $(;)? }) => {
        #[derive(Debug, Clone, Copy, PartialEq)]
        enum $name {
            $($variant),*
        }
    };
}

statuses!(Status { Received = 1, "received"; Sorted = 2, "sorted"; });

fn main() {
    println!("{:?}", Status::from_code(2));
}
`,
tests: String.raw`statuses!(Trip { Booked = 10, "booked"; Moving = 30, "moving"; Done = 20, "done" });

#[test]
fn counts_the_variants() {
    assert_eq!(Status::COUNT, 2);
    assert_eq!(Trip::COUNT, 3);
}

#[test]
fn gives_codes() {
    assert_eq!(Status::Sorted.code(), 2);
    assert_eq!(Trip::Moving.code(), 30);
}

#[test]
fn gives_labels() {
    assert_eq!(Status::Received.label(), "received");
    assert_eq!(Trip::Done.label(), "done");
}

#[test]
fn reads_a_code() {
    assert_eq!(Trip::from_code(20), Some(Trip::Done));
    assert_eq!(Status::from_code(1), Some(Status::Received));
}

#[test]
fn unknown_codes_give_none() {
    assert_eq!(Trip::from_code(0), None);
    assert_eq!(Status::from_code(3), None);
}

#[test]
fn next_follows_the_list_order() {
    assert_eq!(Trip::Booked.next(), Some(Trip::Moving));
    assert_eq!(Trip::Moving.next(), Some(Trip::Done));
}

#[test]
fn the_last_has_no_next() {
    assert_eq!(Trip::Done.next(), None);
    assert_eq!(Status::Sorted.next(), None);
}`,
solution: String.raw`macro_rules! statuses {
    ($name:ident { $($variant:ident = $code:literal, $label:literal);* $(;)? }) => {
        #[derive(Debug, Clone, Copy, PartialEq)]
        enum $name {
            $($variant),*
        }

        #[allow(dead_code)]
        impl $name {
            const ALL: &'static [$name] = &[$($name::$variant),*];
            const COUNT: usize = Self::ALL.len();

            fn code(self) -> u8 {
                match self {
                    $($name::$variant => $code),*
                }
            }

            fn label(self) -> &'static str {
                match self {
                    $($name::$variant => $label),*
                }
            }

            fn from_code(code: u8) -> Option<Self> {
                Self::ALL.iter().copied().find(|s| s.code() == code)
            }

            fn next(self) -> Option<Self> {
                Self::ALL.get(self as usize + 1).copied()
            }
        }
    };
}

statuses!(Status { Received = 1, "received"; Sorted = 2, "sorted"; });

fn main() {
    println!("{:?}", Status::from_code(2));
}
`,
hint: 'A private constant slice of all variants gives you `COUNT`, the search and the neighbour. A variant without data casts to its position with `as usize`.',
wrong: [['self as usize + 1', 'self.code() as usize'], ['s.code() == code', 's.code() >= code']] }
]
} satisfies Chapter;
