import type { Chapter } from '../../src/lib/course/types.ts';

export default {
id: 'ch07', title: 'Errors', summary: 'Failures as values: Result, ?, your own error types and finding a bug.',
lessons: [

{ id: 'panic-result', bin: 'ch07_01_panic_or_result', title: 'panic or Result', type: 'quiz', kind: 'step', difficulty: 3,
tip: "Andrew Gallant, author of ripgrep, sums up the rule: when a Rust program panics, the program has a bug. So never let bad input cause one. In tests and short examples, `unwrap` is fine. Source: Andrew Gallant, Using unwrap() in Rust is Okay.",
body: String.raw`Idris's import script reads an amount that a person typed. Most of the time it works. One day somebody types ${'`'}12x${'`'}:

~~~rust
fn main() {
    let typed = "12x";
    let amount: u32 = typed.parse().unwrap();
    println!("{amount}");
}
~~~

~~~text
thread 'main' panicked at src/main.rs:3:37:
called ${'`'}Result::unwrap()${'`'} on an ${'`'}Err${'`'} value: ParseIntError { kind: InvalidDigit }
~~~

The program stops, and the person sees a message meant for programmers. Nothing in the code was broken. The input was wrong, and that was always going to happen sooner or later.

Rust has no exceptions. It gives you two tools for two kinds of failure.

A **panic** stops the current thread. It says that the program reached a state that should be impossible, such as an index you computed wrongly. ~unwrap~ and ~expect~ panic too.

A **Result** is for failures that can happen in a correct program, such as a missing file, bad input or a lost network. The function returns it like any other value.

| Situation | Use |
| --- | --- |
| bad input, missing file, network | ~Result~ |
| a value that may simply be absent | ~Option~ |
| a broken rule inside your own code | ~panic!~ |
| tests and throwaway experiments | ~unwrap~ |

> Remember: ~Result~ is for expected failures, and ~panic!~ is for bugs.`,
question: 'A customer types a parcel weight into a form and writes "ten". How should the parsing function report this?',
options: ['Call `panic!`', 'Return `Err`', 'Return zero', 'Use `unwrap`'],
answer: 1,
explain: 'Bad input is expected. The caller should receive the error and decide what to do.',
why: ['A wrong weight is normal input, not a bug in the program.', null, 'Zero is a number, so the caller cannot tell that parsing failed.', '`unwrap` panics on the first bad input.'],
more: [
{ question: 'Your own code computed a shelf index, and it is out of range. What fits best?', options: ['Return zero and carry on', 'Return `Err` so the customer can retry', 'Panic with a clear message', 'Ignore the call'], answer: 2, explain: 'This is a bug in the program, and stopping close to the cause is the most useful reaction.', why: ['The wrong number would hide the bug.', 'The customer cannot fix a mistake in your calculation.', null, 'The caller would believe that the work was done.'] }],
snippets: [
{ compiles: true, panics: 'InvalidDigit', code: String.raw`fn main() {
    let typed = "12x";
    let amount: u32 = typed.parse().unwrap();
    println!("{amount}");
}` }] },

{ id: 'match-result', bin: 'ch07_02_match_result', title: 'Ok or Err', type: 'code', kind: 'step', difficulty: 3,
body: String.raw`~Result~ is an ordinary enum, like the ~Option~ you met in the Enums and matching chapter:

~~~rust
enum Result<T, E> {
    Ok(T),
    Err(E),
}
~~~

~Ok~ holds the value. ~Err~ holds a description of what went wrong. Where ~Option~ can only say "nothing", ~Result~ also says why. You open one with ~match~:

~~~rust
fn main() {
    match "12x".parse::<u32>() {
        Ok(n) => println!("{n}"),
        Err(e) => println!("bad input: {e}"),
    }
}
~~~

~parse~ returns ~Result<u32, ParseIntError>~. The ~::<u32>~ part tells it which number type you want. For ~12x~ the value is ~Err~, so the second arm runs, ~e~ is bound to the error and its message is printed. The program then carries on.

There is no way to get at the number without going past the error case first.

In Java or Python, any call may throw, and the signature does not have to say so. You learn about a failure when it happens. In Rust the possibility is written in the return type. Go also returns errors as values, but lets you drop them without a word.

~~~predict
A function returns ~Result<u32, String>~. Can you write ~let n: u32 = load();~ and use it directly?
---
That does not compile. The types differ, so you must open the ~Result~ first, for example with ~match~.
~~~`,
task: ['Pim types a parcel weight in grams into the support page', 'Write `describe`: return `"<n> g"` for a good number and `"not a weight: <text>"` otherwise'],
starter: String.raw`fn describe(typed: &str) -> String {
    let grams: u32 = typed.parse().unwrap_or(0);
    format!("{grams} g")
}

fn main() {
    println!("{}", describe("12x"));
}
`,
tests: String.raw`#[test]
fn reads_a_number() {
    assert_eq!(describe("250"), "250 g");
    assert_eq!(describe("0"), "0 g");
}

#[test]
fn names_the_bad_text() {
    assert_eq!(describe("12x"), "not a weight: 12x");
    assert_eq!(describe("-4"), "not a weight: -4");
}`,
solution: String.raw`fn describe(typed: &str) -> String {
    match typed.parse::<u32>() {
        Ok(grams) => format!("{grams} g"),
        Err(_) => format!("not a weight: {typed}"),
    }
}

fn main() {
    println!("{}", describe("12x"));
}
`,
hint: 'Match on what `parse` returns, with one arm for each variant.',
wrong: [['not a weight: {typed}', 'not a weight']],
snippets: [
{ compiles: true, stdout: 'bad input: invalid digit found in string', code: String.raw`fn main() {
    match "12x".parse::<u32>() {
        Ok(n) => println!("{n}"),
        Err(e) => println!("bad input: {e}"),
    }
}` },
{ compiles: false, errorCode: 'E0308', code: String.raw`fn load() -> Result<u32, String> {
    Ok(1)
}
fn main() {
    let n: u32 = load();
}` }] },

{ id: 'open-short', bin: 'ch07_03_short_ways', title: 'Short ways to open one', type: 'code', kind: 'step', difficulty: 3,
tip: "The argument of `unwrap_or` is built even when it is not needed. If building it costs something, pass a closure to `unwrap_or_else`, which runs only on failure. Source: Clippy documentation, or_fun_call.",
body: String.raw`A full ~match~ is often more than you need. A ~Result~ has methods for the common cases.

~~~rust
fn main() {
    let port: u16 = "eighty".parse().unwrap_or(8080);
    let ok = "81".parse::<u16>().is_ok();
    println!("{port} {ok}"); // 8080 true
}
~~~

~unwrap_or~ uses a fallback for any error. It is right when the default is a sensible answer, and wrong when the user should be told. ~is_ok~ and ~is_err~ only answer yes or no, and leave the value alone.

~expect("reason")~ panics with your own words added:

~~~rust
fn main() {
    let max: u32 = "30".parse().expect("the limit is written in our code");
    println!("{max}");
}
~~~

Write the reason why you believed it could not fail. The person who reads the crash report then knows which assumption broke.

| Method | On ~Ok~ | On ~Err~ |
| --- | --- | --- |
| ~unwrap_or(x)~ | the value | ~x~ |
| ~is_ok()~ | ~true~ | ~false~ |
| ~expect("why")~ | the value | panics with your text |
| ~unwrap()~ | the value | panics |

~~~predict
~Ok(7).unwrap_or(0)~ and an ~Err~ with the text "no", followed by ~unwrap_or(0)~. What are the two values?
---
They are 7 and 0. ~Ok~ gives its value, and ~Err~ gives the fallback, so the text of the error is lost.
~~~`,
task: ['The courier app reads a retry count and a list of parcel weights from text', '`retries` falls back to 3 for bad text', '`all_numbers` says whether every entry of the array parses as a `u32`'],
starter: String.raw`fn retries(text: &str) -> u32 {
    text.parse().expect("a number")
}

fn all_numbers(entries: [&str; 3]) -> bool {
    entries[0].parse::<u32>().is_ok()
}

fn main() {
    println!("{} {}", retries("5"), all_numbers(["1", "2", "3"]));
}
`,
tests: String.raw`#[test]
fn uses_the_typed_count() {
    assert_eq!(retries("5"), 5);
    assert_eq!(retries("0"), 0);
}

#[test]
fn falls_back_to_three() {
    assert_eq!(retries("often"), 3);
    assert_eq!(retries(""), 3);
}

#[test]
fn checks_every_entry() {
    assert!(all_numbers(["1", "2", "3"]));
    assert!(!all_numbers(["1", "2", "x"]));
    assert!(!all_numbers(["1", "", "3"]));
}`,
solution: String.raw`fn retries(text: &str) -> u32 {
    text.parse().unwrap_or(3)
}

fn all_numbers(entries: [&str; 3]) -> bool {
    for entry in entries {
        if entry.parse::<u32>().is_err() {
            return false;
        }
    }
    true
}

fn main() {
    println!("{} {}", retries("5"), all_numbers(["1", "2", "3"]));
}
`,
hint: 'One function needs a fallback, the other needs only a yes or no for each entry.',
wrong: [['unwrap_or(3)', 'unwrap_or(0)']],
snippets: [
{ compiles: true, stdout: '8080 true', code: String.raw`fn main() {
    let port: u16 = "eighty".parse().unwrap_or(8080);
    let ok = "81".parse::<u16>().is_ok();
    println!("{port} {ok}");
}` },
{ compiles: true, stdout: '30', code: String.raw`fn main() {
    let max: u32 = "30".parse().expect("the limit is written in our code");
    println!("{max}");
}` },
{ compiles: true, stdout: '7 0', code: String.raw`fn main() {
    let a: Result<u8, String> = Ok(7);
    let b: Result<u8, String> = Err(String::from("no"));
    println!("{} {}", a.unwrap_or(0), b.unwrap_or(0));
}` }] },

{ id: 'ignored-result', bin: 'ch07_04_ignored_result', title: 'A Result you ignore', type: 'code', kind: 'step', difficulty: 3,
body: String.raw`Calling a function for its effect and dropping the outcome compiles, but the compiler objects:

~~~rust
fn save() -> Result<(), String> {
    Err(String::from("disk full"))
}

fn main() {
    save();
}
~~~

~~~text
warning: unused ${'`'}Result${'`'} that must be used
 --> src/main.rs:6:5
  |
6 |     save();
  |     ^^^^^^
  |
  = note: this ${'`'}Result${'`'} may be an ${'`'}Err${'`'} variant, which should be handled
  = note: ${'`'}#[warn(unused_must_use)]${'`'} (part of ${'`'}#[warn(unused)]${'`'}) on by default
help: use ${'`'}let _ = ...${'`'} to ignore the resulting value
  |
6 |     let _ = save();
  |     +++++++
~~~

The data was never saved, and without this warning nobody would notice. The ~()~ in ~Result<(), String>~ is the unit type: success carries no value here, only the news that it worked.

You have two answers to the warning.

- Handle it with ~if let Err(e) = save()~: choose this when you can report or recover.
- Write ~let _ = save();~: choose this only when failure truly does not matter, and say why in a comment.

The help text offers the second one first, because it silences the message with the fewest keys. It is seldom what you want.

Go lets you drop a returned error in silence, and the program carries on as if all went well. Rust still allows it, but it tells you first. Treat the warning as a question about your program: what should happen when the disk is full? If you have no answer yet, pass the failure to your caller by returning the ~Result~ yourself.`,
task: ['Mara saves each shelf number, but a failed save goes unnoticed and is counted as done', 'Change `record` so that it returns `"saved"` or `"failed: <reason>"`'],
starter: String.raw`fn save(shelf: u32) -> Result<(), String> {
    if shelf > 40 {
        return Err(format!("no shelf {shelf}"));
    }
    Ok(())
}

fn record(shelf: u32) -> String {
    let _ = save(shelf);
    String::from("saved")
}

fn main() {
    println!("{}", record(99));
}
`,
tests: String.raw`#[test]
fn reports_success() {
    assert_eq!(record(3), "saved");
    assert_eq!(record(40), "saved");
}

#[test]
fn reports_the_reason() {
    assert_eq!(record(41), "failed: no shelf 41");
}`,
solution: String.raw`fn save(shelf: u32) -> Result<(), String> {
    if shelf > 40 {
        return Err(format!("no shelf {shelf}"));
    }
    Ok(())
}

fn record(shelf: u32) -> String {
    if let Err(reason) = save(shelf) {
        return format!("failed: {reason}");
    }
    String::from("saved")
}

fn main() {
    println!("{}", record(99));
}
`,
hint: '`if let Err(...)` gives you the reason when there is one.',
wrong: [['failed: {reason}', 'failed']],
snippets: [
{ compiles: true, warning: 'that must be used', code: String.raw`fn save() -> Result<(), String> {
    Err(String::from("disk full"))
}

fn main() {
    save();
}` },
{ compiles: true, stdout: 'handled disk full', code: String.raw`fn save() -> Result<(), String> {
    Err(String::from("disk full"))
}
fn main() {
    let _ = save();
    if let Err(e) = save() {
        println!("handled {e}");
    }
}` }] },

{ id: 'question-mark', bin: 'ch07_05_question_mark', title: 'The ? operator', type: 'code', kind: 'step', difficulty: 4,
body: String.raw`Often a function cannot fix a failure and only passes it upwards. With ~match~ that looks like this:

~~~rust
use std::num::ParseIntError;

fn double(text: &str) -> Result<i32, ParseIntError> {
    let n: i32 = match text.parse() {
        Ok(value) => value,
        Err(e) => return Err(e),
    };
    Ok(n * 2)
}

fn main() {
    println!("{:?}", double("21")); // Ok(42)
}
~~~

Four of the lines only pass an error on. The ~?~ operator does the same work. On ~Ok~ it gives you the value and carries on. On ~Err~ it **returns** that error from the current function at once.

~~~rust
use std::num::ParseIntError;

fn double(text: &str) -> Result<i32, ParseIntError> {
    let n: i32 = text.parse()?;
    Ok(n * 2)
}

fn main() {
    println!("{:?}", double("21")); // Ok(42)
}
~~~

Read the first line of the body as: parse the text, and if that failed, leave with the error. After it, ~n~ is a plain ~i32~.

![Each question mark is an exit. The value continues downwards, and an error leaves the function.](fig:question-flow)

The last line needs ~Ok(...)~. The function returns a ~Result~, so a successful answer has to be wrapped as one.

> Remember: ~?~ means give me the value, or return the error.

~?~ is not a way to ignore a failure. The error still has to be handled, only one level higher, by the code that called you. Your signature promises that, so the caller cannot forget it.`,
task: ['Each sack label carries its parcel count and the weight of one parcel as text', '`sack_grams` returns count times weight', 'Return the parse error if either text is bad, without `unwrap`'],
starter: String.raw`use std::num::ParseIntError;

fn sack_grams(count: &str, grams: &str) -> Result<u32, ParseIntError> {
    let count: u32 = count.parse().unwrap_or(0);
    let grams: u32 = grams.parse().unwrap_or(0);
    Ok(count * grams)
}

fn main() {
    println!("{:?}", sack_grams("3", "250"));
}
`,
tests: String.raw`#[test]
fn multiplies() {
    assert_eq!(sack_grams("3", "250"), Ok(750));
}

#[test]
fn bad_count_is_an_error() {
    assert!(sack_grams("three", "250").is_err());
}

#[test]
fn bad_weight_is_an_error() {
    assert!(sack_grams("3", "").is_err());
}`,
solution: String.raw`use std::num::ParseIntError;

fn sack_grams(count: &str, grams: &str) -> Result<u32, ParseIntError> {
    let count: u32 = count.parse()?;
    let grams: u32 = grams.parse()?;
    Ok(count * grams)
}

fn main() {
    println!("{:?}", sack_grams("3", "250"));
}
`,
hint: 'A fallback hides the failure. You want it to leave the function.',
wrong: [['count * grams', 'count + grams']],
snippets: [
{ compiles: true, stdout: 'Ok(42)', code: String.raw`use std::num::ParseIntError;

fn double(text: &str) -> Result<i32, ParseIntError> {
    let n: i32 = match text.parse() {
        Ok(value) => value,
        Err(e) => return Err(e),
    };
    Ok(n * 2)
}

fn main() {
    println!("{:?}", double("21"));
}` },
{ compiles: true, stdout: 'Ok(42)', code: String.raw`use std::num::ParseIntError;

fn double(text: &str) -> Result<i32, ParseIntError> {
    let n: i32 = text.parse()?;
    Ok(n * 2)
}

fn main() {
    println!("{:?}", double("21"));
}` }] },

{ id: 'first-failure', bin: 'ch07_06_first_failure', title: 'The first failure wins', type: 'quiz', kind: 'step', difficulty: 4,
body: String.raw`With several ~?~ in a row, each step can fail on its own. The first failure ends the function, and later lines do not run.

~~~rust
use std::num::ParseIntError;

fn area(w: &str, h: &str) -> Result<u32, ParseIntError> {
    let w: u32 = w.parse()?;
    let h: u32 = h.parse()?;
    Ok(w * h)
}

fn main() {
    println!("{:?}", area("3", "5"));
    println!("{:?}", area("3", "tall"));
}
~~~

In the second call, ~w~ parses to 3. The next line fails, so the function returns the error and never multiplies.

With exceptions, control can jump out of any line. Here every place that can leave early carries a ~?~, so you see the exits while reading. In Go the same idea takes an ~if err != nil~ block after each call.

~?~ also works on an ~Option~ inside a function that returns ~Option~, where it returns ~None~ early.

The error that ~?~ returns must fit the error type in your signature. Both ~parse~ calls fail with ~ParseIntError~, and the signature names that type, so nothing needs converting.

Your callers can use ~?~ as well. An error then travels up until some function can act on it, for example by asking the customer again or by writing a log line. That function uses ~match~. Low functions report, and the code that knows the user decides.`,
question: 'Both texts in `area("x", "y")` are bad. How many errors does the caller receive?',
options: ['One, for `"x"`', 'One, for `"y"`', 'Two errors', 'None, and the result is `Ok(0)`'],
answer: 0,
explain: 'The first `?` returns at once, so the second text is never parsed.',
why: [null, '`w` is parsed first, so the function has already left.', 'A `Result` holds a single error.', '`?` never invents a value for a failure.'],
more: [
{ question: 'What does this print?', code: 'fn twice_first(a: [&str; 0]) -> Option<usize> {\n    let first = a.first()?;\n    Some(first.len() * 2)\n}\nprintln!("{:?}", twice_first([]));', options: ['`Some(0)`', 'A panic', '`None`', 'A compile error'], answer: 2, explain: '`first` returns `None` for an empty array, and `?` returns it at once.', why: ['The last line never runs.', '`first` does not panic on an empty array.', null, '`?` is allowed because the function returns an `Option`.'] }],
snippets: [
{ compiles: true, stdout: 'Ok(15)\nErr(ParseIntError { kind: InvalidDigit })', code: String.raw`use std::num::ParseIntError;

fn area(w: &str, h: &str) -> Result<u32, ParseIntError> {
    let w: u32 = w.parse()?;
    let h: u32 = h.parse()?;
    Ok(w * h)
}

fn main() {
    println!("{:?}", area("3", "5"));
    println!("{:?}", area("3", "tall"));
}` },
{ compiles: true, stdout: 'None', code: String.raw`fn main() {
    fn twice_first(a: [&str; 0]) -> Option<usize> {
        let first = a.first()?;
        Some(first.len() * 2)
    }
    println!("{:?}", twice_first([]));
}` }] },

{ id: 'question-needs-result', bin: 'ch07_07_question_return', title: '? needs a way out', type: 'code', kind: 'step', difficulty: 4,
body: String.raw`The ~?~ operator sends the error to your caller. Watch what happens when the return type has no room for one:

~~~rust
fn double(text: &str) -> i32 {
    let n: i32 = text.parse()?;
    n * 2
}

fn main() {
    println!("{}", double("21"));
}
~~~

~~~text
error[E0277]: the ${'`'}?${'`'} operator can only be used in a function that returns ${'`'}Result${'`'} or ${'`'}Option${'`'} (or another type that implements ${'`'}FromResidual${'`'})
 --> src/main.rs:2:30
  |
1 | fn double(text: &str) -> i32 {
  | ---------------------------- this function should return ${'`'}Result${'`'} or ${'`'}Option${'`'} to accept ${'`'}?${'`'}
2 |     let n: i32 = text.parse()?;
  |                              ^ cannot use the ${'`'}?${'`'} operator in a function that returns ${'`'}i32${'`'}
~~~

The first note names the types that do have room. You have two fixes.

- Change the return type to ~Result~ and wrap the answer in ~Ok~: choose this when the caller should decide what to do.
- Replace ~?~ with ~unwrap_or(0)~: choose this when a default is truly correct for your program.

| In a function returning | ~?~ works on |
| --- | --- |
| ~Result~ | ~Result~ |
| ~Option~ | ~Option~ |
| a plain value | nothing |

~main~ may return a ~Result~ too, which lets you use ~?~ in small programs and examples:

~~~rust
use std::num::ParseIntError;

fn main() -> Result<(), ParseIntError> {
    let port: u16 = "80".parse()?;
    println!("{port}");
    Ok(())
}
~~~

Read such an error from the top. The message names the rule, the first label points at your signature, and the carets mark the ~?~ that broke the rule. Here the signature is the thing to change, because a scan or a setting that cannot be read is news that the caller needs.`,
task: ['Noor reads locker numbers from a scanner, and a bad scan must reach the caller', 'Fix `locker_after` so that it compiles and reports the parse error'],
starterError: 'E0277',
starter: String.raw`use std::num::ParseIntError;

fn locker_after(scan: &str) -> u32 {
    let number: u32 = scan.parse()?;
    number + 1
}

fn main() {
    println!("{:?}", locker_after("7"));
}
`,
tests: String.raw`#[test]
fn gives_the_next_locker() {
    assert_eq!(locker_after("7"), Ok(8));
}

#[test]
fn reports_a_bad_scan() {
    assert!(locker_after("7a").is_err());
}`,
solution: String.raw`use std::num::ParseIntError;

fn locker_after(scan: &str) -> Result<u32, ParseIntError> {
    let number: u32 = scan.parse()?;
    Ok(number + 1)
}

fn main() {
    println!("{:?}", locker_after("7"));
}
`,
hint: 'Both the signature and the last line have to change.',
wrong: [['number + 1', 'number']],
snippets: [
{ compiles: false, errorCode: 'E0277', code: String.raw`fn double(text: &str) -> i32 {
    let n: i32 = text.parse()?;
    n * 2
}

fn main() {
    println!("{}", double("21"));
}` },
{ compiles: true, stdout: '80', code: String.raw`use std::num::ParseIntError;

fn main() -> Result<(), ParseIntError> {
    let port: u16 = "80".parse()?;
    println!("{port}");
    Ok(())
}` }] },

{ id: 'custom-error', bin: 'ch07_08_error_enum', title: 'Your own error enum', type: 'code', kind: 'step', difficulty: 4,
body: String.raw`A login fails. The screen must offer registration if the user does not exist, and show a timer if the account is locked. An error that is only a line of text cannot drive that choice safely.

Model the failures as an enum, with one variant for each. A variant can carry the details that the caller needs:

~~~rust
enum LoginError {
    NoUser,
    Locked(u32),
}

fn login(name: &str) -> Result<(), LoginError> {
    match name {
        "ada" => Ok(()),
        "bob" => Err(LoginError::Locked(5)),
        _ => Err(LoginError::NoUser),
    }
}

fn main() {
    match login("bob") {
        Ok(()) => println!("welcome"),
        Err(LoginError::Locked(minutes)) => println!("wait {minutes}"),
        Err(LoginError::NoUser) => println!("register first"),
    }
}
~~~

~login~ returns ~Ok(())~ for success, because there is no value to hand back. The ~match~ in ~main~ reaches inside the ~Result~ and the error in one pattern. The number of minutes arrives as a number, so nobody has to cut it out of a sentence.

Because ~match~ must be complete, adding a ~Banned~ variant later shows every screen that needs a decision.

Keep the variants about causes that a caller can act on. A separate variant for every line that can fail gives long ~match~ statements and helps nobody.`,
task: ['Noor opens lockers from the courier app, and the app reacts differently to each failure', '`open` returns `NoSuchLocker` for numbers above 24, `InUse(courier)` for locker 7, and `Ok(())` otherwise', 'Courier 31 holds locker 7'],
starter: String.raw`#[derive(Debug, PartialEq)]
enum LockerError {
    NoSuchLocker,
    InUse(u32),
}

fn open(number: u32) -> Result<(), LockerError> {
    Ok(())
}

fn main() {
    match open(7) {
        Ok(()) => println!("open"),
        Err(LockerError::InUse(courier)) => println!("held by {courier}"),
        Err(LockerError::NoSuchLocker) => println!("check the number"),
    }
}
`,
tests: String.raw`#[test]
fn opens_a_free_locker() {
    assert_eq!(open(3), Ok(()));
    assert_eq!(open(24), Ok(()));
}

#[test]
fn says_who_holds_it() {
    assert_eq!(open(7), Err(LockerError::InUse(31)));
}

#[test]
fn rejects_unknown_numbers() {
    assert_eq!(open(25), Err(LockerError::NoSuchLocker));
}`,
solution: String.raw`#[derive(Debug, PartialEq)]
enum LockerError {
    NoSuchLocker,
    InUse(u32),
}

fn open(number: u32) -> Result<(), LockerError> {
    match number {
        7 => Err(LockerError::InUse(31)),
        25.. => Err(LockerError::NoSuchLocker),
        _ => Ok(()),
    }
}

fn main() {
    match open(7) {
        Ok(()) => println!("open"),
        Err(LockerError::InUse(courier)) => println!("held by {courier}"),
        Err(LockerError::NoSuchLocker) => println!("check the number"),
    }
}
`,
hint: 'A `match` on the number can use a range pattern for the unknown lockers.',
wrong: [['25..', '24..']],
snippets: [
{ compiles: true, stdout: 'wait 5', code: String.raw`enum LoginError {
    NoUser,
    Locked(u32),
}

fn login(name: &str) -> Result<(), LoginError> {
    match name {
        "ada" => Ok(()),
        "bob" => Err(LoginError::Locked(5)),
        _ => Err(LoginError::NoUser),
    }
}

fn main() {
    match login("bob") {
        Ok(()) => println!("welcome"),
        Err(LoginError::Locked(minutes)) => println!("wait {minutes}"),
        Err(LoginError::NoUser) => println!("register first"),
    }
}` }] },

{ id: 'error-display', bin: 'ch07_09_display', title: 'A message for people', type: 'code', kind: 'step', difficulty: 4,
body: String.raw`~{:?}~ prints the developer view that ~Debug~ provides. For users you write the ~Display~ form yourself, which ~{}~ uses:

~~~rust
use std::fmt;

#[derive(Debug)]
enum LoginError {
    Locked(u32),
}

impl fmt::Display for LoginError {
    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
        match self {
            LoginError::Locked(m) => write!(f, "locked for {m} min"),
        }
    }
}

fn main() {
    let e = LoginError::Locked(5);
    println!("{e}");
    println!("{e:?}");
}
~~~

~impl fmt::Display for LoginError~ adds a shared ability to your type, and the Traits and generics chapter explains the form. ~f~ is where the text goes. ~write!~ works like ~format!~, but writes into ~f~. Once ~Display~ exists, ~to_string()~ works on the error as well.

Without it, ~println!("{e}")~ fails:

~~~text
error[E0277]: ${'`'}LoginError${'`'} doesn't implement ${'`'}std::fmt::Display${'`'}
 --> src/main.rs:7:15
  |
7 |     println!("{e}");
  |               ^^^ ${'`'}LoginError${'`'} cannot be formatted with the default formatter
...
~~~

The compiler cannot derive it, because only you know the wording.

- Implement ~Display~: choose this when a person will read the message.
- Derive ~Debug~ and print ~{e:?}~: choose this for logs and while developing.

The ~match~ on ~self~ picks the sentence for the variant, and binds any data the variant carries so that the sentence can include it. You can reword a sentence at any time without touching the code that matches on variants.`,
task: ['Pim wants readable text for two tracking page failures', 'Write `Display`: `Unknown` reads `unknown tracking code` and `Delayed(2)` reads `delayed by 2 days`'],
starterError: 'E0277',
starter: String.raw`use std::fmt;

#[derive(Debug)]
enum TrackError {
    Unknown,
    Delayed(u32),
}

fn banner(error: TrackError) -> String {
    format!("Sorry: {error}")
}

fn main() {
    println!("{}", banner(TrackError::Delayed(2)));
    println!("{}", banner(TrackError::Unknown));
}
`,
tests: String.raw`#[test]
fn explains_an_unknown_code() {
    assert_eq!(banner(TrackError::Unknown), "Sorry: unknown tracking code");
}

#[test]
fn includes_the_days() {
    assert_eq!(banner(TrackError::Delayed(2)), "Sorry: delayed by 2 days");
    assert_eq!(TrackError::Delayed(9).to_string(), "delayed by 9 days");
}`,
solution: String.raw`use std::fmt;

#[derive(Debug)]
enum TrackError {
    Unknown,
    Delayed(u32),
}

impl fmt::Display for TrackError {
    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
        match self {
            TrackError::Unknown => write!(f, "unknown tracking code"),
            TrackError::Delayed(days) => write!(f, "delayed by {days} days"),
        }
    }
}

fn banner(error: TrackError) -> String {
    format!("Sorry: {error}")
}

fn main() {
    println!("{}", banner(TrackError::Delayed(2)));
    println!("{}", banner(TrackError::Unknown));
}
`,
hint: 'Match on `self` and `write!` one sentence in each arm.',
wrong: [['{days} days', '{days}']],
snippets: [
{ compiles: true, stdout: 'locked for 5 min\nLocked(5)', code: String.raw`use std::fmt;

#[derive(Debug)]
enum LoginError {
    Locked(u32),
}

impl fmt::Display for LoginError {
    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
        match self {
            LoginError::Locked(m) => write!(f, "locked for {m} min"),
        }
    }
}

fn main() {
    let e = LoginError::Locked(5);
    println!("{e}");
    println!("{e:?}");
}` },
{ compiles: false, errorCode: 'E0277', code: String.raw`enum LoginError {
    NoUser,
}

fn main() {
    let e = LoginError::NoUser;
    println!("{e}");
}` }] },

{ id: 'error-shape', bin: 'ch07_10_error_shape', title: 'Why not return a String', type: 'quiz', kind: 'step', difficulty: 4,
body: String.raw`~Result<u8, String>~ is quick to write. The caller can then only show the text or compare it letter by letter. Rewording a message would break their logic. In JavaScript you often inspect ~error.message~ for this reason, and it is fragile there too.

An enum gives two readers what each one needs. The person at the screen gets the ~Display~ sentence, which you can reword or translate at any time. The developer gets the ~Debug~ form in logs and in failed tests, with the variant name and its data. Because code matches on the variant and not on the sentence, changing the wording breaks nothing.

Carry details as data, such as the minutes, the field name or the rejected value. Let ~Display~ turn them into words at the last moment.

Go code often compares errors with ~errors.Is~ against named values, and Java uses a class for each exception. An enum gives you the same distinction in one short list that you can read at a glance.

| Return | When |
| --- | --- |
| an enum | the caller may react differently per case |
| a ~String~ | a small script where errors are only printed |
| ~Option~ | there is one obvious way to fail |

~~~predict
You have ~Display~ for your error. Does ~assert_eq!~ on two errors also need it?
---
No ~Display~ is needed. ~assert_eq!~ needs ~PartialEq~ to compare and ~Debug~ to print, both of which you can derive.
~~~`,
question: 'Looking up a van by its number can only fail because there is no such van. What should the function return?',
options: ['`Option`', 'An error enum with one variant', '`Result<Van, String>`', 'Nothing, it should panic'],
answer: 0,
explain: 'There is one obvious way to fail, so `None` says everything there is to say.',
why: [null, 'A single variant adds a type and tells the caller nothing more.', 'The text would only repeat what `None` already means.', 'A wrong number can come from a person, so it is expected.'],
more: [
{ question: 'Billing must retry a declined card but not an unknown customer. Which return type fits?', options: ['`Result<(), String>`', '`Option<()>`', '`bool`', '`Result<(), PayError>` with an enum'], answer: 3, explain: 'The caller reacts differently per case, so the cases must be variants it can match.', why: ['The caller would have to compare sentences.', '`None` cannot say which of the two happened.', '`false` cannot say which of the two happened.', null] }] },

{ id: 'from-box', bin: 'ch07_11_from', title: 'Converting with From', type: 'code', kind: 'step', difficulty: 5,
tip: "Implement `From` and never `Into`. The standard library gives you the matching `into()` for free. Source: Rust API Guidelines, C-CONV-TRAITS.",
body: String.raw`Your function parses a number and also has rules of its own. The two fail with different types, and a function returns only one. Without help, ~?~ gives up:

~~~rust
#[derive(Debug)]
enum ConfigError {
    Missing,
}

fn port(text: &str) -> Result<u16, ConfigError> {
    let n = text.parse::<u16>()?;
    Ok(n)
}

fn main() {
    println!("{:?}", port("80"));
}
~~~

~~~text
error[E0277]: ${'`'}?${'`'} couldn't convert the error to ${'`'}ConfigError${'`'}
 --> src/main.rs:7:32
  |
6 | fn port(text: &str) -> Result<u16, ConfigError> {
  |                        ------------------------ expected ${'`'}ConfigError${'`'} because of this
7 |     let n = text.parse::<u16>()?;
  |                  --------------^ the trait ${'`'}From<ParseIntError>${'`'} is not implemented for ${'`'}ConfigError${'`'}
...
~~~

Before returning an error, ~?~ passes it through the ~From~ trait of your error type. Say how to build your error from theirs, and the conversion happens by itself:

~~~rust
impl From<ParseIntError> for ConfigError {
    fn from(e: ParseIntError) -> Self {
        ConfigError::BadPort(e)
    }
}
~~~

The original error stays inside the variant, so nothing is lost. One block serves every function that returns this enum. The conversion only happens at a ~?~. If you build an ~Err~ by hand, convert with ~e.into()~. Each wrapped type gets exactly one ~From~ block.

The label in the error says that ~?~ could not convert, and names the missing implementation. The line numbers point at the ~?~ and at the return type, not at your enum. When a new source of failure appears, you add a variant and one more block, and each function body keeps its plain ~?~.`,
task: ['Idris reads an amount in cents, and zero is not allowed', 'Add the `From` block so that `?` compiles and a parse failure becomes `BadNumber`'],
starterError: 'E0277',
starter: String.raw`use std::num::ParseIntError;

#[derive(Debug, PartialEq)]
enum BillError {
    BadNumber(ParseIntError),
    Zero,
}

fn cents(text: &str) -> Result<u64, BillError> {
    let n = text.parse::<u64>()?;
    if n == 0 {
        return Err(BillError::Zero);
    }
    Ok(n)
}

fn main() {
    println!("{:?}", cents("250"));
    println!("{:?}", cents("x"));
}
`,
tests: String.raw`#[test]
fn reads_cents() {
    assert_eq!(cents("250"), Ok(250));
}

#[test]
fn rejects_zero() {
    assert_eq!(cents("0"), Err(BillError::Zero));
}

#[test]
fn keeps_the_parse_error() {
    let cause = "x".parse::<u64>().unwrap_err();
    assert_eq!(cents("x"), Err(BillError::BadNumber(cause)));
}`,
solution: String.raw`use std::num::ParseIntError;

#[derive(Debug, PartialEq)]
enum BillError {
    BadNumber(ParseIntError),
    Zero,
}

impl From<ParseIntError> for BillError {
    fn from(e: ParseIntError) -> Self {
        BillError::BadNumber(e)
    }
}

fn cents(text: &str) -> Result<u64, BillError> {
    let n = text.parse::<u64>()?;
    if n == 0 {
        return Err(BillError::Zero);
    }
    Ok(n)
}

fn main() {
    println!("{:?}", cents("250"));
    println!("{:?}", cents("x"));
}
`,
hint: 'The block reads `impl From<TheirType> for YourType`, with one function called `from`.',
wrong: [['BillError::BadNumber(e)', 'BillError::Zero']],
snippets: [
{ compiles: false, errorCode: 'E0277', code: String.raw`#[derive(Debug)]
enum ConfigError {
    Missing,
}

fn port(text: &str) -> Result<u16, ConfigError> {
    let n = text.parse::<u16>()?;
    Ok(n)
}

fn main() {
    println!("{:?}", port("80"));
}` },
{ compiles: true, stdout: 'bad port: invalid digit found in string', code: String.raw`use std::num::ParseIntError;

#[derive(Debug)]
enum ConfigError {
    BadPort(ParseIntError),
}

impl From<ParseIntError> for ConfigError {
    fn from(e: ParseIntError) -> Self {
        ConfigError::BadPort(e)
    }
}

fn port(text: &str) -> Result<u16, ConfigError> {
    let n = text.parse::<u16>()?;
    Ok(n)
}

fn main() {
    match port("x") {
        Ok(n) => println!("{n}"),
        Err(ConfigError::BadPort(e)) => println!("bad port: {e}"),
    }
}` }] },

{ id: 'box-error', bin: 'ch07_12_box_error', title: 'Any error at all', type: 'code', kind: 'step', difficulty: 5,
body: String.raw`Application code often only needs to report a failure. ~Box<dyn std::error::Error>~ means "some error type, stored on the heap". Standard library errors convert into it automatically.

~~~rust
use std::error::Error;

fn port(text: &str) -> Result<u16, Box<dyn Error>> {
    let n: u16 = text.parse()?;
    if n == 0 {
        return Err("port 0 is reserved".into());
    }
    Ok(n)
}

fn main() {
    for text in ["x", "0"] {
        if let Err(e) = port(text) {
            println!("{e}");
        }
    }
}
~~~

Two different failures leave through one return type. The first is a ~ParseIntError~ that ~?~ boxed. The second is built from plain text with ~.into()~, which is another use of ~From~.

~dyn~ means that the exact type is chosen while the program runs. The Traits and generics chapter shows how that works.

Your own enum fits into the box too, once it has ~Debug~, ~Display~ and an ~impl std::error::Error~ block, which can be empty.

| | your enum | ~Box<dyn Error>~ |
| --- | --- | --- |
| effort | a variant and a ~From~ per source | almost none |
| caller can ~match~ cases | yes | not directly |
| fits | libraries, rules that matter | applications, tools, scripts |

Many projects start with the box and move to an enum once a caller needs to branch. The crate anyhow offers a more convenient type for the same job, and you will meet it in many applications. In Java terms, the box is close to ~throws Exception~.

> Remember: an enum for libraries, and ~Box<dyn Error>~ for applications.`,
task: ['Mara runs a small script that reads a van number, where the valid vans are 1 to 9', 'Change `van` to return `Box<dyn Error>`, keep the parse failure and report `no such van` for other numbers'],
starter: String.raw`fn van(text: &str) -> Result<u8, String> {
    let n: u8 = text.parse().map_err(|_| String::from("bad"))?;
    Ok(n)
}

fn main() {
    match van("12") {
        Ok(n) => println!("van {n}"),
        Err(e) => println!("{e}"),
    }
}
`,
tests: String.raw`fn message(text: &str) -> String {
    match van(text) {
        Ok(n) => format!("van {n}"),
        Err(e) => e.to_string(),
    }
}

#[test]
fn accepts_known_vans() {
    assert_eq!(message("1"), "van 1");
    assert_eq!(message("9"), "van 9");
}

#[test]
fn rejects_other_numbers() {
    assert_eq!(message("0"), "no such van");
    assert_eq!(message("12"), "no such van");
}

#[test]
fn keeps_the_parse_message() {
    assert_eq!(message("x"), "invalid digit found in string");
}`,
solution: String.raw`use std::error::Error;

fn van(text: &str) -> Result<u8, Box<dyn Error>> {
    let n: u8 = text.parse()?;
    if n < 1 || n > 9 {
        return Err("no such van".into());
    }
    Ok(n)
}

fn main() {
    match van("12") {
        Ok(n) => println!("van {n}"),
        Err(e) => println!("{e}"),
    }
}
`,
hint: 'With the box as the error type, `?` needs no `map_err`, and `.into()` turns text into an error.',
wrong: [['n > 9', 'n > 12']],
snippets: [
{ compiles: true, stdout: 'invalid digit found in string\nport 0 is reserved', code: String.raw`use std::error::Error;

fn port(text: &str) -> Result<u16, Box<dyn Error>> {
    let n: u16 = text.parse()?;
    if n == 0 {
        return Err("port 0 is reserved".into());
    }
    Ok(n)
}

fn main() {
    for text in ["x", "0"] {
        if let Err(e) = port(text) {
            println!("{e}");
        }
    }
}` },
{ compiles: true, stdout: 'true', code: String.raw`#[derive(Debug)]
struct Missing;
impl std::fmt::Display for Missing {
    fn fmt(&self, f: &mut std::fmt::Formatter) -> std::fmt::Result {
        write!(f, "missing")
    }
}
impl std::error::Error for Missing {}
fn run() -> Result<(), Box<dyn std::error::Error>> {
    Err(Missing)?;
    Ok(())
}
fn main() {
    println!("{}", run().is_err());
}` }] },

{ id: 'ok-or', bin: 'ch07_13_ok_or', title: 'ok_or and map_err', type: 'code', kind: 'step', difficulty: 5,
body: String.raw`Not every failure arrives as the ~Result~ you need. ~split_once~ cuts text at the first match and returns an ~Option~ with both sides:

~~~rust
fn main() {
    println!("{:?}", "a=b=c".split_once('=')); // Some(("a", "b=c"))
    println!("{:?}", "abc".split_once('=')); // None
}
~~~

In a function that returns ~Result~, a ~?~ straight after it is refused:

~~~rust
fn key(line: &str) -> Result<&str, String> {
    let (key, _) = line.split_once('=')?;
    Ok(key)
}

fn main() {
    println!("{:?}", key("a=1"));
}
~~~

~~~text
error[E0277]: the ${'`'}?${'`'} operator can only be used on ${'`'}Result${'`'}s, not ${'`'}Option${'`'}s, in a function that returns ${'`'}Result${'`'}
 --> src/main.rs:2:40
  |
1 | fn key(line: &str) -> Result<&str, String> {
  | ------------------------------------------ this function returns a ${'`'}Result${'`'}
2 |     let (key, _) = line.split_once('=')?;
  |                                        ^ use ${'`'}.ok_or(...)?${'`'} to provide an error compatible with ${'`'}Result<&str, String>${'`'}
~~~

~?~ does not invent an error for ~None~. The method ~ok_or~ supplies one. For an error of the wrong type, ~map_err~ replaces only the ~Err~ side:

~~~rust
let n = text.parse().map_err(|_| RateError::BadNumber)?;
~~~

The ~|_|~ part is a small inline function that ignores its argument. The Collections and iterators chapter covers closures. Choose ~map_err~ over ~From~ when this one call deserves its own variant.

Both methods leave a success untouched. Only the failure changes, so the ~?~ that follows can return an error of your own type. That keeps the signature honest about what can go wrong.

Read the chain from left to right. The call that can fail comes first, then the translation, then the ~?~ that leaves the function.`,
task: ['A rate line from billing looks like `EAST:450`', '`rate` returns the cents', 'Report `NoColon` or `BadCents`'],
starter: String.raw`#[derive(Debug, PartialEq)]
enum RateError {
    NoColon,
    BadCents,
}

fn rate(line: &str) -> Result<u32, RateError> {
    Ok(0)
}

fn main() {
    println!("{:?}", rate("EAST:450"));
    println!("{:?} {:?}", rate("EAST"), rate("EAST:x"));
}
`,
tests: String.raw`#[test]
fn reads_the_cents() {
    assert_eq!(rate("EAST:450"), Ok(450));
}

#[test]
fn needs_a_colon() {
    assert_eq!(rate("EAST 450"), Err(RateError::NoColon));
}

#[test]
fn needs_a_number() {
    assert_eq!(rate("EAST:"), Err(RateError::BadCents));
    assert_eq!(rate("EAST:4.50"), Err(RateError::BadCents));
}`,
solution: String.raw`#[derive(Debug, PartialEq)]
enum RateError {
    NoColon,
    BadCents,
}

fn rate(line: &str) -> Result<u32, RateError> {
    let (_, text) = line.split_once(':').ok_or(RateError::NoColon)?;
    let cents = text.parse().map_err(|_| RateError::BadCents)?;
    Ok(cents)
}

fn main() {
    println!("{:?}", rate("EAST:450"));
    println!("{:?} {:?}", rate("EAST"), rate("EAST:x"));
}
`,
hint: 'Two calls can fail, one with an `Option` and one with a `Result`. Each needs its own translation.',
wrong: [['ok_or(RateError::NoColon)', 'ok_or(RateError::BadCents)']],
snippets: [
{ compiles: true, stdout: 'Some(("a", "b=c"))\nNone', code: String.raw`fn main() {
    println!("{:?}", "a=b=c".split_once('='));
    println!("{:?}", "abc".split_once('='));
}` },
{ compiles: false, errorCode: 'E0277', code: String.raw`fn key(line: &str) -> Result<&str, String> {
    let (key, _) = line.split_once('=')?;
    Ok(key)
}

fn main() {
    println!("{:?}", key("a=1"));
}` },
{ compiles: true, stdout: 'true', code: String.raw`#[derive(Debug)]
enum RateError {
    BadNumber,
}
fn rate(text: &str) -> Result<u32, RateError> {
    let n = text.parse().map_err(|_| RateError::BadNumber)?;
    Ok(n)
}
fn main() {
    println!("{}", rate("x").is_err());
}` }] },

{ id: 'find-the-panic', bin: 'ch07_17_find_the_bug', title: 'Finding where it broke', type: 'code', kind: 'step', difficulty: 5,
body: String.raw`When a program misbehaves, first narrow down the place, and only then fix the cause. Guessing at a fix often hides the symptom and leaves the bug.

A panic does part of the work, because its message names the file, line and column:

~~~rust
fn shelf(n: usize) -> u32 {
    [4, 9][n]
}

fn main() {
    println!("{}", shelf(2));
}
~~~

~~~text
thread 'main' panicked at src/main.rs:2:5:
index out of bounds: the len is 2 but the index is 2
~~~

That line is where the program stopped, and the mistake may be in the caller. Run ~RUST_BACKTRACE=1 cargo run~ to see the chain of calls that led there.

A wrong answer gives no message. Wrap a value in ~dbg!~ to watch it. It prints the file, line, expression and value to standard error, then hands the value back, so your code keeps working:

~~~rust
fn main() {
    let grams = 1500;
    let kilos = dbg!(grams / 1000);
    println!("{kilos}");
}
~~~

~~~text
[src/main.rs:3:17] grams / 1000 = 1
~~~

~dbg!~ takes ownership of what you give it. For a value that is not ~Copy~, such as a ~String~, pass a reference with ~dbg!(&name)~. Remove these calls before you share the code.

On your own machine, ~rust-gdb~ or ~rust-lldb~ can pause a debug build and let you step through it.`,
task: ['Idris says some sack fees are too high: each parcel costs 200 cents, plus 50 for every started kilogram', 'Use `dbg!` to find the value that goes wrong, then fix its cause'],
starter: String.raw`fn started_kilos(grams: u32) -> u32 {
    grams / 1000 + 1
}

fn sack_fee(parcels: [u32; 3]) -> u32 {
    let mut total = 0;
    for grams in parcels {
        total += 200 + started_kilos(grams) * 50;
    }
    total
}

fn main() {
    println!("{}", sack_fee([400, 2000, 2500]));
}
`,
expected: '900',
tests: String.raw`#[test]
fn counts_a_started_kilogram() {
    assert_eq!(sack_fee([1, 1001, 2500]), 900);
}

#[test]
fn a_full_kilogram_starts_no_new_one() {
    assert_eq!(sack_fee([1000, 2000, 3000]), 900);
}`,
solution: String.raw`fn started_kilos(grams: u32) -> u32 {
    (grams + 999) / 1000
}

fn sack_fee(parcels: [u32; 3]) -> u32 {
    let mut total = 0;
    for grams in parcels {
        total += 200 + started_kilos(grams) * 50;
    }
    total
}

fn main() {
    println!("{}", sack_fee([400, 2000, 2500]));
}
`,
hint: 'Print the kilograms of each parcel and compare them with what you would count by hand. Try a weight that is a round number.',
wrong: [['(grams + 999) / 1000', 'grams / 1000'], ['(grams + 999) / 1000', '(grams + 1000) / 1000'], ['total += 200', 'total = 200']],
snippets: [
{ compiles: true, panics: 'index out of bounds', code: String.raw`fn shelf(n: usize) -> u32 {
    [4, 9][n]
}

fn main() {
    println!("{}", shelf(2));
}` },
{ compiles: true, stdout: '1', code: String.raw`fn main() {
    let grams = 1500;
    let kilos = dbg!(grams / 1000);
    println!("{kilos}");
}` }] },

{ id: 'never-returns', bin: 'ch07_18_never_returns', title: 'Functions that never return', type: 'code', kind: 'step', difficulty: 5,
body: String.raw`The arms of a ~match~ must all give the same type. Yet one arm may hold a ~u32~ and another ~continue~:

~~~rust
fn main() {
    let mut total = 0;
    for text in ["4", "x", "5"] {
        let n: u32 = match text.parse() {
            Ok(n) => n,
            Err(_) => continue,
        };
        total += n;
    }
    println!("{total}"); // 9
}
~~~

~continue~ never produces a value, because control goes elsewhere. Its type is ~!~, called **never**, and it fits wherever any type is expected. ~return~, ~break~, ~panic!~ and ~std::process::exit~ have it too.

The same rule explains the ~else~ block of ~let ... else~. Nothing is bound there, so the block must not reach its end:

~~~rust
fn main() {
    let row = "NORTH 40";
    let Some((hub, count)) = row.split_once('=') else {
        println!("bad row: {row}");
    };
    println!("{hub} {count}");
}
~~~

~~~text
error[E0308]: ${'`'}else${'`'} clause of ${'`'}let...else${'`'} does not diverge
...
  = note: expected type ${'`'}!${'`'}
          found unit type ${'`'}()${'`'}
...
~~~

To **diverge** is to never reach the end. Your own function can promise that with ~-> !~, and the compiler checks the promise:

~~~rust
fn quit(reason: &str) -> ! {
    eprintln!("{reason}");
    std::process::exit(2)
}
~~~

~exit~ ends the whole process at once and runs no destructors, so keep it near ~main~.

Two more macros have this type. ~unreachable!()~ tells a reader that this point can never run, and reaching it is a bug. ~todo!()~ says that the code is not written yet.`,
task: ['Mara keeps a shelf table inside the program, so a bad row is a bug and must panic', 'The code does not build: fix the helper `bad_row` so that both places can use it', 'Keep the row in the panic message'],
starterError: 'E0308',
starter: String.raw`fn bad_row(row: &str) {
    panic!("bad shelf row: {row}");
}

fn shelves(row: &str) -> u32 {
    let Some((_, count)) = row.split_once('=') else {
        bad_row(row)
    };
    match count.parse() {
        Ok(n) => n,
        Err(_) => bad_row(row),
    }
}

fn main() {
    println!("{}", shelves("NORTH=40"));
}
`,
tests: String.raw`#[test]
fn reads_a_good_row() {
    assert_eq!(shelves("NORTH=40"), 40);
}

#[test]
#[should_panic(expected = "bad shelf row: NORTH 40")]
fn names_a_row_without_a_sign() {
    shelves("NORTH 40");
}

#[test]
#[should_panic(expected = "bad shelf row: EAST=many")]
fn names_a_row_with_a_bad_count() {
    shelves("EAST=many");
}`,
solution: String.raw`fn bad_row(row: &str) -> ! {
    panic!("bad shelf row: {row}");
}

fn shelves(row: &str) -> u32 {
    let Some((_, count)) = row.split_once('=') else {
        bad_row(row)
    };
    match count.parse() {
        Ok(n) => n,
        Err(_) => bad_row(row),
    }
}

fn main() {
    println!("{}", shelves("NORTH=40"));
}
`,
hint: 'The signature does not yet say what the body does: control never comes back.',
wrong: [['-> !', '-> u32'], ['bad shelf row: {row}', 'bad shelf row']],
snippets: [
{ compiles: true, stdout: '9', code: String.raw`fn main() {
    let mut total = 0;
    for text in ["4", "x", "5"] {
        let n: u32 = match text.parse() {
            Ok(n) => n,
            Err(_) => continue,
        };
        total += n;
    }
    println!("{total}");
}` },
{ compiles: false, errorCode: 'E0308', code: String.raw`fn main() {
    let row = "NORTH 40";
    let Some((hub, count)) = row.split_once('=') else {
        println!("bad row: {row}");
    };
    println!("{hub} {count}");
}` },
{ compiles: true, stdout: 'ok', code: String.raw`fn quit(reason: &str) -> ! {
    eprintln!("{reason}");
    std::process::exit(2)
}

fn main() {
    if "ok".is_empty() {
        quit("empty");
    }
    println!("ok");
}` }] },

{ id: 'task-config', bin: 'ch07_14_config_line', title: 'Parse a config line', type: 'code', kind: 'step', difficulty: 5,
body: String.raw`A config file has lines such as ~timeout = 30~. People will mistype them, and "invalid config" is a poor answer. A good parser says which rule the line broke.

Check from the outside in: first the sign, then the key, then the value. Each early return means that later lines can trust what came before. It also makes the error for a doubly wrong line predictable.

Three tools from earlier steps do the work.

- ~split_once~ cuts the line, and ~ok_or~ names the error for a missing sign. A second ~=~ stays in the right side.
- ~trim~ removes spaces around each part.
- ~map_err~ translates the failure from ~parse~.

The sides are slices of the input, as in the Borrowing chapter, so nothing is copied. A returned key of type ~&str~ borrows from the line. The caller has to keep the line alive while using the key, and the compiler holds them to it.

The errors are data. A test can compare a whole result, such as ~Err(ParseError::EmptyKey)~, because the enum derives ~Debug~ and ~PartialEq~. A caller could turn each variant into its own message, or skip bad lines and count them by kind, without reading any text.

~~~predict
Which error should the line ~"=x"~ give, under this order of checks?
---
It gives the empty key error. The sign is present, and the key is checked before the value.
~~~`,
task: ['The depot software reads settings such as `vans = 4`', '`parse("vans = 4")` returns `("vans", 4)`, with spaces trimmed around both parts', 'Return `NoEquals`, `EmptyKey` or `BadValue` for broken lines'],
starter: String.raw`#[derive(Debug, PartialEq)]
enum ParseError {
    NoEquals,
    EmptyKey,
    BadValue,
}

fn parse(line: &str) -> Result<(&str, u32), ParseError> {
    Ok(("", 0))
}

fn main() {
    println!("{:?}", parse("vans = 4"));
    println!("{:?} {:?} {:?}", parse("x"), parse("=1"), parse("a=b"));
}
`,
tests: String.raw`#[test]
fn parses_a_good_line() {
    assert_eq!(parse("vans=4"), Ok(("vans", 4)));
}

#[test]
fn trims_spaces() {
    assert_eq!(parse("  retries = 3 "), Ok(("retries", 3)));
}

#[test]
fn needs_an_equals_sign() {
    assert_eq!(parse("vans"), Err(ParseError::NoEquals));
}

#[test]
fn needs_a_key() {
    assert_eq!(parse(" =5"), Err(ParseError::EmptyKey));
    assert_eq!(parse("=x"), Err(ParseError::EmptyKey));
}

#[test]
fn needs_a_number() {
    assert_eq!(parse("a="), Err(ParseError::BadValue));
    assert_eq!(parse("a=1=2"), Err(ParseError::BadValue));
}`,
solution: String.raw`#[derive(Debug, PartialEq)]
enum ParseError {
    NoEquals,
    EmptyKey,
    BadValue,
}

fn parse(line: &str) -> Result<(&str, u32), ParseError> {
    let (key, value) = line.split_once('=').ok_or(ParseError::NoEquals)?;
    let key = key.trim();
    if key.is_empty() {
        return Err(ParseError::EmptyKey);
    }
    let value = value.trim().parse().map_err(|_| ParseError::BadValue)?;
    Ok((key, value))
}

fn main() {
    println!("{:?}", parse("vans = 4"));
    println!("{:?} {:?} {:?}", parse("x"), parse("=1"), parse("a=b"));
}
`,
hint: 'Start with `split_once`, then trim, then check the key.',
wrong: [['key.trim()', 'key']] }
],

challenges: [
{ id: 'scan-batch', bin: 'ch07_15_scan_batch', title: 'Check a scan batch', type: 'code', kind: 'challenge', difficulty: 6,
body: String.raw`Noor's scanners upload a batch as one text, one scan per line, such as ~CL-4821@NORTH~. The whole batch is refused at the first bad line, and the courier needs to know which one.

Your job is to write ~check~. It returns the number of scans. A line needs an ~@~, a code that starts with ~CL-~ or ~LOC-~, and the hub ~NORTH~ or ~EAST~, tested in that order. Lines are numbered from 1, and ~text.lines()~ yields them.

~~~rust
fn check(batch: &str) -> Result<usize, ScanError>
~~~

~~~text
"CL-1@NORTH\nLOC-2@EAST"  Ok(2)
"CL-1@NORTH\nCL-2"        Err(NoAt(2))
"XY-1@EAST"               Err(BadCode(1))
"CL-1@WEST"               Err(BadHub(1, "WEST"))
~~~`,
starter: String.raw`#[derive(Debug, PartialEq)]
enum ScanError {
    NoAt(usize),
    BadCode(usize),
    BadHub(usize, String),
}

fn check(batch: &str) -> Result<usize, ScanError> {
    todo!()
}

fn main() {
    println!("{:?}", check("CL-1@NORTH"));
}
`,
tests: String.raw`#[test]
fn counts_good_scans() {
    assert_eq!(check("CL-1@NORTH\nLOC-2@EAST"), Ok(2));
}

#[test]
fn an_empty_batch_has_none() {
    assert_eq!(check(""), Ok(0));
}

#[test]
fn needs_an_at_sign() {
    assert_eq!(check("CL-1@NORTH\nCL-2"), Err(ScanError::NoAt(2)));
}

#[test]
fn checks_the_code_prefix() {
    assert_eq!(check("XY-1@EAST"), Err(ScanError::BadCode(1)));
    assert_eq!(check("CL1@EAST"), Err(ScanError::BadCode(1)));
}

#[test]
fn names_the_unknown_hub() {
    assert_eq!(check("CL-1@WEST"), Err(ScanError::BadHub(1, String::from("WEST"))));
}

#[test]
fn checks_the_code_before_the_hub() {
    assert_eq!(check("XY-1@WEST"), Err(ScanError::BadCode(1)));
}

#[test]
fn stops_at_the_first_bad_line() {
    assert_eq!(check("CL-1@EAST\nbad\nXY@EAST"), Err(ScanError::NoAt(2)));
}`,
solution: String.raw`#[derive(Debug, PartialEq)]
enum ScanError {
    NoAt(usize),
    BadCode(usize),
    BadHub(usize, String),
}

fn check_line(line: &str, number: usize) -> Result<(), ScanError> {
    let (code, hub) = line.split_once('@').ok_or(ScanError::NoAt(number))?;
    if !code.starts_with("CL-") && !code.starts_with("LOC-") {
        return Err(ScanError::BadCode(number));
    }
    match hub {
        "NORTH" | "EAST" => Ok(()),
        _ => Err(ScanError::BadHub(number, hub.to_string())),
    }
}

fn check(batch: &str) -> Result<usize, ScanError> {
    let mut count = 0;
    for line in batch.lines() {
        count += 1;
        check_line(line, count)?;
    }
    Ok(count)
}

fn main() {
    println!("{:?}", check("CL-1@NORTH"));
}
`,
hint: 'A helper that checks one line and returns a `Result` lets the loop use `?`.',
wrong: [['code.starts_with("CL-")', 'code.starts_with("CL")'], ['"NORTH" | "EAST" => Ok(()),', '"NORTH" | "EAST" | "WEST" => Ok(()),']] },

{ id: 'refund-line', bin: 'ch07_16_refund_line', title: 'Read a refund request', type: 'code', kind: 'challenge', difficulty: 6,
body: String.raw`Idris receives refunds as lines such as ~ada;1500;2000~: customer, cents to refund, and cents the customer paid.

Your job is to write ~refund~ and the ~Display~ text of its errors. It returns the customer and the refund. A line needs exactly three parts, a customer that is not empty, two whole numbers, and a refund no larger than the payment. Check in that order. Use ~From~ so that ~?~ converts number errors.

~~~text
"ada;1500;2000"  Ok(("ada", 1500))
"ada;1500"       Err(Shape)      "need three parts"
";1;2"           Err(NoName)     "no customer"
"ada;x;2"        Err(Number(_))  "bad amount"
"ada;30;20"      Err(TooMuch(10)) "over by 10 cents"
~~~

~line.split(';').count()~ gives the number of parts.`,
starter: String.raw`use std::fmt;
use std::num::ParseIntError;

#[derive(Debug, PartialEq)]
enum RefundError {
    Shape,
    NoName,
    Number(ParseIntError),
    TooMuch(u64),
}

impl fmt::Display for RefundError {
    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
        todo!()
    }
}

fn refund(line: &str) -> Result<(&str, u64), RefundError> {
    todo!()
}

fn main() {
    println!("{:?}", refund("ada;1500;2000"));
}
`,
tests: String.raw`fn text(line: &str) -> String {
    match refund(line) {
        Ok((name, cents)) => format!("{name} {cents}"),
        Err(e) => e.to_string(),
    }
}

#[test]
fn accepts_a_good_line() {
    assert_eq!(refund("ada;1500;2000"), Ok(("ada", 1500)));
}

#[test]
fn allows_a_full_refund() {
    assert_eq!(refund("bo;20;20"), Ok(("bo", 20)));
}

#[test]
fn needs_three_parts() {
    assert_eq!(text("ada;1500"), "need three parts");
    assert_eq!(text("ada;1;2;3"), "need three parts");
}

#[test]
fn needs_a_name() {
    assert_eq!(text(";1;2"), "no customer");
}

#[test]
fn reports_bad_amounts() {
    assert_eq!(text("ada;x;2"), "bad amount");
    assert_eq!(text("ada;1;"), "bad amount");
    assert!(matches!(refund("ada;x;2"), Err(RefundError::Number(_))));
}

#[test]
fn says_how_much_is_too_much() {
    assert_eq!(refund("ada;30;20"), Err(RefundError::TooMuch(10)));
    assert_eq!(text("ada;30;20"), "over by 10 cents");
}`,
solution: String.raw`use std::fmt;
use std::num::ParseIntError;

#[derive(Debug, PartialEq)]
enum RefundError {
    Shape,
    NoName,
    Number(ParseIntError),
    TooMuch(u64),
}

impl From<ParseIntError> for RefundError {
    fn from(e: ParseIntError) -> Self {
        RefundError::Number(e)
    }
}

impl fmt::Display for RefundError {
    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
        match self {
            RefundError::Shape => write!(f, "need three parts"),
            RefundError::NoName => write!(f, "no customer"),
            RefundError::Number(_) => write!(f, "bad amount"),
            RefundError::TooMuch(extra) => write!(f, "over by {extra} cents"),
        }
    }
}

fn refund(line: &str) -> Result<(&str, u64), RefundError> {
    if line.split(';').count() != 3 {
        return Err(RefundError::Shape);
    }
    let (name, rest) = line.split_once(';').ok_or(RefundError::Shape)?;
    let (back, paid) = rest.split_once(';').ok_or(RefundError::Shape)?;
    if name.is_empty() {
        return Err(RefundError::NoName);
    }
    let back: u64 = back.parse()?;
    let paid: u64 = paid.parse()?;
    if back > paid {
        return Err(RefundError::TooMuch(back - paid));
    }
    Ok((name, back))
}

fn main() {
    println!("{:?}", refund("ada;1500;2000"));
}
`,
hint: 'Count the parts first. After that, two calls of `split_once` give you all three.',
wrong: [['back > paid', 'back >= paid'], ['!= 3', '< 3']] }
]
} satisfies Chapter;
