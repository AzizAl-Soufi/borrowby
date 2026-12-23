import type { Chapter } from '../../src/lib/course/types.ts';

export default {
id: 'ch02', title: 'Functions and control flow', summary: 'Expressions, branches, loops and compound values.',
lessons: [

{ id: 'functions', bin: 'ch02_01_functions', title: 'What a signature promises', type: 'code', kind: 'step', difficulty: 1,
body: String.raw`A function starts with ~fn~, then its name, its parameters and the return type after ~->~. Every parameter needs a type, and so does the result.

~~~rust
fn add(a: i32, b: i32) -> i32 {
    a + b
}

fn main() {
    println!("{}", add(2, 3));
}
~~~

This first line is the **signature**. It says that ~add~ takes two ~i32~ numbers and hands one back. A function without ~->~ returns nothing useful.

Inside a body the compiler works out most types for you. At the border you write them. A mistake is then reported near its cause and does not travel through five callers. TypeScript lets you leave types out and Python treats hints as comments. Go and Java require them, as Rust does.

For numbers, the function receives its own copy. To change a parameter inside the body, write ~mut~ in front of its name, and the caller does not see the change. The Ownership chapter shows what happens with other values.

The order of functions in a file does not matter. ~main~ may call a function that is written below it, so you can put the important code first.

> Remember: parameters and results always have written types.`,
task: ['Idris bills each parcel a base fee plus a price per kilogram, in cents', 'Write the function `price` so that `main` compiles: it takes `base`, `per_kg` and `kilos`, all `u32`, and returns a `u32`'],
starterError: 'cannot find function',
starter: String.raw`// write fn price here

fn main() {
    println!("{}", price(300, 50, 4));
}
`,
tests: String.raw`#[test]
fn adds_base_and_weight() {
    assert_eq!(price(300, 50, 4), 500);
}

#[test]
fn weightless_costs_the_base() {
    assert_eq!(price(120, 50, 0), 120);
}`,
solution: String.raw`fn price(base: u32, per_kg: u32, kilos: u32) -> u32 {
    base + per_kg * kilos
}

fn main() {
    println!("{}", price(300, 50, 4));
}
`,
hint: 'Copy the shape of `add`. The last line is the result, with no semicolon.',
wrong: [['base + per_kg * kilos', '(base + per_kg) * kilos']],
snippets: [
{ compiles: true, stdout: '5', code: String.raw`fn add(a: i32, b: i32) -> i32 {
    a + b
}

fn main() {
    println!("{}", add(2, 3));
}` }] },

{ id: 'semicolon', bin: 'ch02_02_semicolon', title: 'The semicolon that loses a value', type: 'code', kind: 'step', difficulty: 2,
tip: "Keep `return` for leaving early. On the last line, experienced Rust programmers write the bare expression, and Clippy suggests the same. Source: Clippy documentation, needless_return.",
body: String.raw`The function ~add~ has no ~return~. The value of a block is its **last expression written without a semicolon**.

- An **expression** produces a value: ~a + b~, a function call or a ~{ }~ block.
- A **statement** does a step and hands back nothing, such as ~let x = 1;~

A semicolon turns an expression into a statement. What is left has the value ~()~, called the **unit** type. It plays the part of ~void~. Add one character to ~add~ and it stops compiling:

~~~rust
fn add(a: i32, b: i32) -> i32 {
    a + b;
}

fn main() {
    println!("{}", add(2, 3));
}
~~~

~~~text
error[E0308]: mismatched types
 --> src/main.rs:1:27
  |
1 | fn add(a: i32, b: i32) -> i32 {
  |    ---                    ^^^ expected ${'`'}i32${'`'}, found ${'`'}()${'`'}
  |    |
  |    implicitly returns ${'`'}()${'`'} as its body has no tail or ${'`'}return${'`'} expression
2 |     a + b;
  |          - help: remove this semicolon to return this value
~~~

Read it as a broken contract. The signature says ~i32~, and the body gives ~()~. The compiler even marks the character to delete.

This is a common slip for people coming from C or Java, where every line ends in a semicolon. In Rust the missing one on the last line carries meaning.

> Remember: leave the semicolon off the value you want to hand back.`,
task: ['Mara computes the floor space of a shelf bay, and the build fails', 'Fix `area`, then finish `two_bays` by calling `area` twice'],
extra: ['Put the semicolon back on the last line of `two_bays` and compare the two messages'],
starterError: 'E0308',
starter: String.raw`fn area(width: u32, depth: u32) -> u32 {
    width * depth;
}

fn two_bays(w1: u32, w2: u32, depth: u32) -> u32 {
    0
}

fn main() {
    println!("{}", two_bays(3, 4, 2));
}
`,
tests: String.raw`#[test]
fn one_bay() {
    assert_eq!(area(5, 2), 10);
}

#[test]
fn two_of_them() {
    assert_eq!(two_bays(3, 4, 2), 14);
}`,
solution: String.raw`fn area(width: u32, depth: u32) -> u32 {
    width * depth
}

fn two_bays(w1: u32, w2: u32, depth: u32) -> u32 {
    area(w1, depth) + area(w2, depth)
}

fn main() {
    println!("{}", two_bays(3, 4, 2));
}
`,
hint: 'The error points at the character to remove.',
wrong: [['area(w2, depth)', 'area(w1, depth)']],
snippets: [
{ compiles: false, errorCode: 'E0308', stderr: 'remove this semicolon', code: String.raw`fn add(a: i32, b: i32) -> i32 {
    a + b;
}

fn main() {
    println!("{}", add(2, 3));
}` }] },

{ id: 'block-values', bin: 'ch02_03_block_values', title: 'A block has a value', type: 'code', kind: 'step', difficulty: 2,
body: String.raw`The last-expression rule is not only for functions. Any pair of braces can produce a value, so you can build a result in a small private workspace.

~~~rust
fn main() {
    let total = {
        let price = 30;
        let tax = price / 5;
        price + tax
    };
    println!("total {total}");
}
~~~

Line 2 opens a block that will become the value of ~total~. Lines 3 and 4 make two helper bindings. Line 5 has no semicolon, so 36 leaves the block, and ~price~ and ~tax~ end there. The semicolon after the closing brace ends the ~let~ statement.

The benefit is tidiness. A reader knows that the helpers matter for this one value and nowhere else. The names are free again afterwards, and ~total~ needs no ~mut~.

~~~predict
In the block above, you add a semicolon after ~price + tax~. What is ~total~ then?
---
It is ~()~, the unit value. The line that prints it would then fail to compile, because ~()~ has no Display form.
~~~

Languages such as JavaScript need a function that you call at once to get the same effect. In Rust the braces alone are enough.

> Remember: a block hands out its last expression and keeps its helpers to itself.`,
task: ['Noor works out a courier’s pay for one day', 'In `day_pay`, set `bonus` with a block: it holds `extra` as the stops above 20, using `saturating_sub`, and gives 3 per extra stop', 'Remove `mut` and the two loose helper lines'],
starter: String.raw`fn day_pay(stops: u32) -> u32 {
    let mut extra = stops;
    extra = extra - 20;
    let bonus = extra * 3;
    100 + bonus
}

fn main() {
    println!("{}", day_pay(24));
}
`,
tests: String.raw`#[test]
fn pays_a_bonus() {
    assert_eq!(day_pay(24), 112);
}

#[test]
fn a_short_day_has_no_bonus() {
    assert_eq!(day_pay(5), 100);
}`,
solution: String.raw`fn day_pay(stops: u32) -> u32 {
    let bonus = {
        let extra = stops.saturating_sub(20);
        extra * 3
    };
    100 + bonus
}

fn main() {
    println!("{}", day_pay(24));
}
`,
hint: 'The last line inside the braces is the bonus, and `saturating_sub` stops at zero.',
wrong: [['saturating_sub(20)', 'saturating_sub(21)']],
snippets: [
{ compiles: true, stdout: 'total 36', code: String.raw`fn main() {
    let total = {
        let price = 30;
        let tax = price / 5;
        price + tax
    };
    println!("total {total}");
}` }] },

{ id: 'bool-conditions', bin: 'ch02_04_bool_conditions', title: 'A condition is a bool', type: 'code', kind: 'step', difficulty: 2,
tip: "A `bool` is already a condition. Write `if ready` and `if !ready`, not `if ready == true`. Source: Clippy documentation, bool_comparison.",
body: String.raw`In JavaScript this is normal: ~if (items.length) { ... }~. A count of zero means false. Rust refuses the same idea:

~~~rust
fn main() {
    let count = 3;
    if count {
        println!("there is work");
    }
}
~~~

~~~text
error[E0308]: mismatched types
 --> src/main.rs:3:8
  |
3 |     if count {
  |        ^^^^^ expected ${'`'}bool${'`'}, found integer
~~~

The condition of an ~if~ must have the type ~bool~. There is no "truthy" and no "falsy". You write the question you mean, such as ~if count != 0~. Braces are always required, and parentheses around the condition are not needed.

This stops a class of bugs where ~0~, an empty string or an empty list silently counts as false. It is the same code, E0308, that you met with the lost semicolon: one type was required and another arrived.

- Write ~count != 0~: choose this to ask "is there any?".
- Write ~count > 0~: choose this for signed numbers, where negative values should not pass.

Python and C accept the number. Go rejects it, as Rust does.

> Remember: compare to get a ~bool~, because numbers never count as true.`,
task: ['Pim’s tracking page warns about late parcels, and it does not build', 'Fix `warning`: it returns 1 when `days_late` is above zero, otherwise 0', '`days_late` can be negative when a parcel is early'],
starterError: 'E0308',
starter: String.raw`fn warning(days_late: i32) -> u32 {
    let mut flags = 0;
    if days_late {
        flags += 1;
    }
    flags
}

fn main() {
    println!("{}", warning(2));
}
`,
tests: String.raw`#[test]
fn flags_a_late_parcel() {
    assert_eq!(warning(2), 1);
}

#[test]
fn on_time_is_fine() {
    assert_eq!(warning(0), 0);
}

#[test]
fn early_is_fine_too() {
    assert_eq!(warning(-3), 0);
}`,
solution: String.raw`fn warning(days_late: i32) -> u32 {
    let mut flags = 0;
    if days_late > 0 {
        flags += 1;
    }
    flags
}

fn main() {
    println!("{}", warning(2));
}
`,
hint: 'Two comparisons compile here, but only one treats an early parcel correctly.',
wrong: [['> 0', '!= 0']],
snippets: [
{ compiles: false, errorCode: 'E0308', code: String.raw`fn main() {
    let count = 3;
    if count {
        println!("there is work");
    }
}` }] },

{ id: 'early-return', bin: 'ch02_05_early_return', title: 'Leaving early with return', type: 'code', kind: 'step', difficulty: 2,
body: String.raw`The last expression is the normal way out of a function. When you want to leave **early**, before the end, write ~return value;~.

~~~rust
fn percent(part: u32, whole: u32) -> u32 {
    if whole == 0 {
        return 0;
    }
    part * 100 / whole
}

fn main() {
    println!("{} {}", percent(3, 0), percent(1, 4));
}
~~~

The ~if~ at the top is a **guard**. It handles the special case and leaves, so the rest of the function can assume that ~whole~ is not zero. The normal result stays on the last line without ~return~.

This shape is common in work code, because it keeps the main path unindented. Several guards can follow each other, one for each special case.

| Body ends with | The caller gets |
| --- | --- |
| an expression without ~;~ | its value |
| a statement with ~;~ | ~()~ |
| ~return value;~ | that value, at once |

A small function with a clear signature is easy to test. Compare two designs: one prints a price, and one returns it. The second can also feed a web page, a log line or another calculation.

> Remember: guard the special cases first, then let the last line answer.`,
task: ['Idris splits a delivery fee between the parcels in one order', 'Add a guard to `share`: an order with 0 parcels returns 0 and must not crash'],
starter: String.raw`fn share(fee: u32, parcels: u32) -> u32 {
    fee / parcels
}

fn main() {
    println!("{}", share(900, 3));
}
`,
tests: String.raw`#[test]
fn splits_the_fee() {
    assert_eq!(share(900, 3), 300);
}

#[test]
fn an_empty_order_pays_nothing() {
    assert_eq!(share(900, 0), 0);
}`,
solution: String.raw`fn share(fee: u32, parcels: u32) -> u32 {
    if parcels == 0 {
        return 0;
    }
    fee / parcels
}

fn main() {
    println!("{}", share(900, 3));
}
`,
hint: 'Handle the zero before the division runs.',
wrong: [['return 0;', 'return fee;']],
snippets: [
{ compiles: true, stdout: '0 25', code: String.raw`fn percent(part: u32, whole: u32) -> u32 {
    if whole == 0 {
        return 0;
    }
    part * 100 / whole
}

fn main() {
    println!("{} {}", percent(3, 0), percent(1, 4));
}` }] },

{ id: 'if', bin: 'ch02_06_if_value', title: 'if is an expression', type: 'quiz', kind: 'step', difficulty: 2,
body: String.raw`~if~ produces a value, so it can stand on the right of a ~let~. Rust has no ~?:~ operator because it does not need one.

~~~rust
fn main() {
    let score = 72;
    let grade = if score >= 60 { "pass" } else { "fail" };
    println!("{grade}");
}
~~~

Line 3 asks the question once. Each branch is a block, and the last expression of the chosen block becomes the value. ~grade~ is assigned in exactly one place and does not need ~mut~.

The compiler must know the type of ~grade~ before the program runs. So every branch has to produce the same type. It does not matter which branch would be taken. If you change ~"fail"~ to ~0~, the program does not build.

Without ~else~, the missing branch gives ~()~. An ~if~ without ~else~ is therefore only good for actions, such as printing a warning.

~~~predict
~let bonus = if score > 90 { 10 };~ has no ~else~. Does it compile?
---
It does not. The missing branch gives ~()~, and ~()~ does not match the number 10.
~~~

A ~String~ is not a ~bool~ either. To ask whether it has text, use the method ~is_empty~, which returns one. The ~!~ in front of a ~bool~ turns it round, so ~!name.is_empty()~ means "has text".

> Remember: all branches of an ~if~ give one type.`,
question: 'What happens with `let n = if ready { 1 } else { "no" };` when `ready` is `true`?',
options: ['Compile error E0308', '`n` is the integer 1', '`n` is the text "1"', 'Panic at run time'],
answer: 0,
explain: 'Types are checked for both branches at compile time. It does not matter which one would run.',
why: [null, 'The compiler checks both branches, so the program never starts.', 'No value is converted to text for you, and the program never starts.', 'A type mismatch is found while compiling, not while running.'],
more: [
{ question: 'What does this print?', code: 'let level = 7;\nlet points = if level > 5 { level + 3 } else { level };\nprintln!("{points}");', options: ['`7`', '`3`', '`10`', '`true`'], answer: 2, explain: '7 is greater than 5, so the value of the first block is 10.', why: ['The condition is true, so the first branch is used.', 'The branch evaluates `level + 3`, not 3 alone.', null, '`if` gives the value of a branch, not the result of the condition.'] }],
snippets: [
{ compiles: true, stdout: 'pass', code: String.raw`fn main() {
    let score = 72;
    let grade = if score >= 60 { "pass" } else { "fail" };
    println!("{grade}");
}` },
{ compiles: false, errorCode: 'E0308', code: String.raw`fn main() {
    let ready = true;
    let n = if ready { 1 } else { "no" };
}` },
{ compiles: false, errorCode: 'E0317', code: String.raw`fn main() {
    let score = 95;
    let bonus = if score > 90 { 10 };
}` },
{ compiles: true, stdout: '10', code: String.raw`fn main() {
    let level = 7;
    let points = if level > 5 { level + 3 } else { level };
    println!("{points}");
}` }] },

{ id: 'else-if', bin: 'ch02_07_else_if', title: 'The first true branch wins', type: 'code', kind: 'step', difficulty: 2,
body: String.raw`A chain of ~else if~ tests conditions from top to bottom. The first true one wins, and the rest are skipped.

~~~rust
fn main() {
    let status = 503;
    let kind = if status >= 500 {
        "server error"
    } else if status >= 400 {
        "client error"
    } else {
        "ok"
    };
    println!("{kind}");
}
~~~

Order the tests from the narrowest to the widest. If ~status >= 400~ came first, 503 would be reported as a client error. The program would compile and run, and the answer would be wrong. No compiler message warns you here, so tests have to.

Test the values at each edge. For this chain, 399, 400, 499 and 500 show whether every border sits in the right branch. A mix-up between ~>~ and ~>=~ only appears at those points.

An ~if~ chain suits tests on ranges and unrelated conditions. When you compare one value against a list of exact cases, ~match~ reads better and the compiler checks that no case is missing. The Enums and matching chapter covers it.

> Remember: put the narrowest test first.`,
task: ['Mara’s shelf assigner sends heavy parcels to the wrong place', '`shelf_row` must return 3 from 20000 grams up, 2 from 5000 up, and 1 below that', 'Find the bug and fix it'],
starter: String.raw`fn shelf_row(grams: u32) -> u32 {
    if grams >= 5000 {
        2
    } else if grams >= 20000 {
        3
    } else {
        1
    }
}

fn main() {
    println!("{}", shelf_row(25000));
}
`,
tests: String.raw`#[test]
fn heavy_goes_to_row_three() {
    assert_eq!(shelf_row(25000), 3);
    assert_eq!(shelf_row(20000), 3);
}

#[test]
fn medium_goes_to_row_two() {
    assert_eq!(shelf_row(19999), 2);
    assert_eq!(shelf_row(5000), 2);
}

#[test]
fn light_goes_to_row_one() {
    assert_eq!(shelf_row(4999), 1);
}`,
solution: String.raw`fn shelf_row(grams: u32) -> u32 {
    if grams >= 20000 {
        3
    } else if grams >= 5000 {
        2
    } else {
        1
    }
}

fn main() {
    println!("{}", shelf_row(25000));
}
`,
hint: 'Ask which condition a parcel of 25000 grams meets first.',
wrong: [['>= 20000', '> 20000']],
snippets: [
{ compiles: true, stdout: 'server error', code: String.raw`fn main() {
    let status = 503;
    let kind = if status >= 500 {
        "server error"
    } else if status >= 400 {
        "client error"
    } else {
        "ok"
    };
    println!("{kind}");
}` }] },

{ id: 'and-or', bin: 'ch02_08_and_or', title: 'and, or, and their order', type: 'code', kind: 'step', difficulty: 2,
body: String.raw`Two logical operators join conditions. ~a && b~ is true when both sides are true, and ~a || b~ is true when at least one is. ~!a~ turns a ~bool~ round.

The right side is only evaluated when it can still change the answer. After a ~false~ left side, ~&&~ stops. After a ~true~ left side, ~||~ stops. This is called **short-circuiting**, and it works the same way in C, Java, Go and JavaScript.

~~~rust
fn main() {
    let list = [4, 5, 6];
    let index = 9;
    let found = index < 3 && list[index] > 0;
    println!("{found}");
}
~~~

Line 2 makes an **array**, a fixed row of values, and ~list[index]~ reads one of them, counting from 0. Line 3 picks a position outside the array. Line 4 asks the cheap question first, gets ~false~ and never reaches the read that would have crashed the program.

The order of the two sides therefore matters. Put the check that protects on the left and the risky part on the right. The same trick guards a division: ~count != 0 && total / count > 10~ never divides by zero.

> Remember: the left side of ~&&~ can protect the right side.`,
task: ['Noor’s app decides whether a courier may take another parcel', '`can_take` is true when the bag holds fewer than 10 parcels, and either the courier is on shift or the parcel is urgent', 'Also make `heavy_average` safe when `count` is 0'],
starter: String.raw`fn can_take(in_bag: u32, on_shift: bool, urgent: bool) -> bool {
    false
}

fn heavy_average(total: u32, count: u32) -> bool {
    total / count > 1000 && count != 0
}

fn main() {
    println!("{} {}", can_take(3, true, false), heavy_average(9000, 3));
}
`,
tests: String.raw`#[test]
fn on_shift_with_room() {
    assert!(can_take(3, true, false));
}

#[test]
fn urgent_off_shift() {
    assert!(can_take(3, false, true));
    assert!(!can_take(3, false, false));
}

#[test]
fn a_full_bag_takes_nothing() {
    assert!(!can_take(10, true, true));
    assert!(!can_take(10, false, true));
}

#[test]
fn no_parcels_is_not_heavy() {
    assert!(!heavy_average(0, 0));
    assert!(heavy_average(9000, 3));
}`,
solution: String.raw`fn can_take(in_bag: u32, on_shift: bool, urgent: bool) -> bool {
    in_bag < 10 && (on_shift || urgent)
}

fn heavy_average(total: u32, count: u32) -> bool {
    count != 0 && total / count > 1000
}

fn main() {
    println!("{} {}", can_take(3, true, false), heavy_average(9000, 3));
}
`,
hint: 'Brackets group the "either" part. In the second function, think about which side runs first.',
wrong: [['in_bag < 10 && (on_shift || urgent)', 'in_bag < 10 && on_shift || urgent']],
snippets: [
{ compiles: true, stdout: 'false', code: String.raw`fn main() {
    let list = [4, 5, 6];
    let index = 9;
    let found = index < 3 && list[index] > 0;
    println!("{found}");
}` }] },

{ id: 'loops', bin: 'ch02_09_for_ranges', title: 'for loops and ranges', type: 'code', kind: 'step', difficulty: 2,
body: String.raw`~for~ walks over a range or a collection, one item at a time. It is the loop you will write most.

A **range** is a run of numbers. ~a..b~ stops before ~b~, and ~a..=b~ includes it. ~.rev()~ goes backwards, and ~.step_by(n)~ skips. ~print!~ is like ~println!~ without the new line.

~~~rust
fn main() {
    for i in 1..4 { print!("{i}"); }
    println!();
    for i in 1..=4 { print!("{i}"); }
    println!();
    for i in (1..=4).rev() { print!("{i}"); }
    println!();
    for i in (0..8).step_by(3) { print!("{i}"); }
}
~~~

The four lines printed are ~123~, ~1234~, ~4321~ and ~036~.

~~~predict
How many times does ~for i in 5..5~ run its body?
---
It never runs, because the range starts at 5 and stops before 5.
~~~

There is no ~for (i = 0; i < n; i++)~ as in C, Java or Go. With a range you cannot type ~<=~ where you meant ~<~, and you cannot forget ~i++~.

The variable after ~for~ is a fresh name for each item, and it exists only inside the braces of the loop.

> Remember: ~..~ stops before the end, and ~..=~ includes it.`,
task: ['Mara numbers the loading bays, and even bays take vans', '`even_bays(last)` adds the even numbers from 1 to `last`, inclusive', 'Use a `for` loop'],
extra: ['Rewrite it with `(2..=last).step_by(2)` and no `if`'],
starter: String.raw`fn even_bays(last: u32) -> u32 {
    let mut sum = 0;
    // use for
    sum
}

fn main() {
    println!("{}", even_bays(10));
}
`,
tests: String.raw`#[test]
fn includes_the_last_bay() {
    assert_eq!(even_bays(10), 30);
}

#[test]
fn odd_last_bay() {
    assert_eq!(even_bays(7), 12);
}

#[test]
fn no_even_bays() {
    assert_eq!(even_bays(1), 0);
}`,
solution: String.raw`fn even_bays(last: u32) -> u32 {
    let mut sum = 0;
    for bay in 1..=last {
        if bay % 2 == 0 {
            sum += bay;
        }
    }
    sum
}

fn main() {
    println!("{}", even_bays(10));
}
`,
hint: 'A number is even when `% 2` leaves 0.',
wrong: [['1..=last', '1..last']],
snippets: [
{ compiles: true, stdout: '123\n1234\n4321\n036', code: String.raw`fn main() {
    for i in 1..4 { print!("{i}"); }
    println!();
    for i in 1..=4 { print!("{i}"); }
    println!();
    for i in (1..=4).rev() { print!("{i}"); }
    println!();
    for i in (0..8).step_by(3) { print!("{i}"); }
}` },
{ compiles: true, stdout: '', code: String.raw`fn main() {
    for i in 5..5 { print!("{i}"); }
}` }] },

{ id: 'while', bin: 'ch02_10_while', title: 'while a condition holds', type: 'code', kind: 'step', difficulty: 2,
body: String.raw`~while~ runs its body as long as its condition, a ~bool~, is true. Use it when you cannot know the number of passes in advance.

~~~rust
fn main() {
    let mut size = 100;
    while size > 0 {
        print!("{size} ");
        size /= 2;
    }
}
~~~

This prints ~100 50 25 12 6 3 1~. The short form ~size /= 2~ halves the variable, and integer division drops the remainder each time. That is why the value reaches 0 and the loop ends.

The condition is checked before every pass, including the first. If it is false at the start, the body does not run at all.

Something inside the body has to move the condition towards ~false~. If nothing does, the loop never ends. When that happens in your own tests, press Ctrl+C in the terminal, and then look for the variable that should be changing.

A parameter that the loop changes needs ~mut~ in front of its name in the signature.

> Remember: ~while~ checks first, so it may run zero times.`,
task: ['Noor needs to know how many runs a courier makes to empty a pile', '`runs(parcels, per_run)` counts the trips needed, where each takes up to `per_run`', '`per_run` is at least 1'],
starter: String.raw`fn runs(mut parcels: u32, per_run: u32) -> u32 {
    let mut count = 0;
    // use while
    count
}

fn main() {
    println!("{}", runs(23, 10));
}
`,
tests: String.raw`#[test]
fn a_partial_run_counts() {
    assert_eq!(runs(23, 10), 3);
}

#[test]
fn an_exact_fit() {
    assert_eq!(runs(20, 10), 2);
}

#[test]
fn nothing_to_carry() {
    assert_eq!(runs(0, 10), 0);
}`,
solution: String.raw`fn runs(mut parcels: u32, per_run: u32) -> u32 {
    let mut count = 0;
    while parcels > 0 {
        parcels = parcels.saturating_sub(per_run);
        count += 1;
    }
    count
}

fn main() {
    println!("{}", runs(23, 10));
}
`,
hint: 'Take one load off the pile on each pass, and do not let the unsigned number go below zero.',
wrong: [['parcels > 0', 'parcels >= per_run']],
snippets: [
{ compiles: true, stdout: '100 50 25 12 6 3 1 ', code: String.raw`fn main() {
    let mut size = 100;
    while size > 0 {
        print!("{size} ");
        size /= 2;
    }
}` }] },

{ id: 'loop-break', bin: 'ch02_11_loop_break', title: 'loop can hand back a value', type: 'code', kind: 'step', difficulty: 2,
body: String.raw`A retry has three jobs: try again, stop on success and remember what succeeded. In most languages the third job needs a variable declared before the loop.

~loop~ repeats until something leaves it, and ~break~ can carry a value out:

~~~rust
fn main() {
    let mut attempt = 0;
    let tries = loop {
        attempt += 1;
        if attempt == 3 {
            break attempt;
        }
    };
    println!("ok after {tries}");
}
~~~

Line 3 makes the loop the value of ~tries~. Line 4 counts. Line 6 leaves the loop, and ~attempt~ becomes that value. No variable has to start with a dummy value.

A ~loop~ always runs its body at least once before a ~break~ inside it can stop it.

| You have | Use |
| --- | --- |
| a range or a collection | ~for~ |
| a condition that changes | ~while~ |
| a result to get out, or no clear end | ~loop~ |

Plain ~break;~ with no value also works, and then the loop has the value ~()~.

> Remember: ~break value;~ ends a ~loop~ and gives it that value.`,
task: ['Noor’s locker numbers for one courier must be a multiple of 7', 'Complete `next_locker`: return the first multiple of 7 that is greater than `after`', 'Use `loop` and let `break` carry the answer'],
starter: String.raw`fn next_locker(after: u32) -> u32 {
    let mut number = after;
    // use loop and break
    number
}

fn main() {
    println!("{}", next_locker(20));
}
`,
tests: String.raw`#[test]
fn finds_the_next_one() {
    assert_eq!(next_locker(20), 21);
    assert_eq!(next_locker(0), 7);
}

#[test]
fn skips_the_number_itself() {
    assert_eq!(next_locker(21), 28);
}`,
solution: String.raw`fn next_locker(after: u32) -> u32 {
    let mut number = after;
    loop {
        number += 1;
        if number % 7 == 0 {
            break number;
        }
    }
}

fn main() {
    println!("{}", next_locker(20));
}
`,
hint: 'Step the number up first, then test it. The loop itself can be the last expression.',
wrong: [['% 7', '% 2']],
snippets: [
{ compiles: true, stdout: 'ok after 3', code: String.raw`fn main() {
    let mut attempt = 0;
    let tries = loop {
        attempt += 1;
        if attempt == 3 {
            break attempt;
        }
    };
    println!("ok after {tries}");
}` }] },

{ id: 'labels', bin: 'ch02_12_labels', title: 'Leaving two loops at once', type: 'code', kind: 'step', difficulty: 3,
body: String.raw`A plain ~break~ leaves only the closest loop. To leave an outer loop, give it a **label**, which starts with ~'~, and name it:

~~~rust
fn main() {
    let grid = [[1, 2, 3], [4, 5, 6]];
    'rows: for (r, row) in grid.iter().enumerate() {
        for (c, value) in row.iter().enumerate() {
            if *value == 6 {
                println!("found at {r},{c}");
                break 'rows;
            }
        }
    }
}
~~~

~grid~ is an array of two rows, and each row is an array of three numbers. ~iter().enumerate()~ gives each item together with its position, counting from 0. ~value~ only points at the number, so ~*value~ reads it. The Borrowing chapter explains the ~*~.

~break 'rows;~ ends both loops. ~continue~ skips to the next pass of the closest loop, and ~continue 'rows;~ jumps to the next row.

Without a label you would need a flag variable that the outer loop checks after each row. The label says the same thing in one word.

Choose a label that names what the loop walks over, so that the ~break~ line reads well.

> Remember: a label lets ~break~ and ~continue~ choose which loop they mean.`,
task: ['Mara looks for an empty slot: `true` means a slot is taken', '`first_free` returns `(row, column)` of the first free slot, reading row by row', 'It returns `(9, 9)` when all are taken. Fix the bug, because now it returns the wrong slot'],
starter: String.raw`fn first_free(racks: [[bool; 3]; 2]) -> (usize, usize) {
    let mut found = (9, 9);
    for (r, row) in racks.iter().enumerate() {
        for (c, taken) in row.iter().enumerate() {
            if !*taken {
                found = (r, c);
                break;
            }
        }
    }
    found
}

fn main() {
    println!("{:?}", first_free([[true, false, true], [false, true, true]]));
}
`,
tests: String.raw`#[test]
fn takes_the_first_free_slot() {
    assert_eq!(first_free([[true, false, true], [false, true, true]]), (0, 1));
}

#[test]
fn looks_in_later_rows() {
    assert_eq!(first_free([[true; 3], [true, true, false]]), (1, 2));
}

#[test]
fn reports_a_full_rack() {
    assert_eq!(first_free([[true; 3]; 2]), (9, 9));
}`,
solution: String.raw`fn first_free(racks: [[bool; 3]; 2]) -> (usize, usize) {
    let mut found = (9, 9);
    'rows: for (r, row) in racks.iter().enumerate() {
        for (c, taken) in row.iter().enumerate() {
            if !*taken {
                found = (r, c);
                break 'rows;
            }
        }
    }
    found
}

fn main() {
    println!("{:?}", first_free([[true, false, true], [false, true, true]]));
}
`,
hint: 'After the first find, a later row can still overwrite it.',
wrong: [["break 'rows;", "continue;"]],
snippets: [
{ compiles: true, stdout: 'found at 1,2', code: String.raw`fn main() {
    let grid = [[1, 2, 3], [4, 5, 6]];
    'rows: for (r, row) in grid.iter().enumerate() {
        for (c, value) in row.iter().enumerate() {
            if *value == 6 {
                println!("found at {r},{c}");
                break 'rows;
            }
        }
    }
}` }] },

{ id: 'loop-data', bin: 'ch02_13_loop_data', title: 'Looping over data', type: 'code', kind: 'step', difficulty: 3,
tip: "Loop over the items themselves unless you need the position. It says what you mean, and it can be faster because no index has to be checked. Source: Clippy documentation, needless_range_loop.",
body: String.raw`To walk over an array, hand it to ~for~. There is no index to get wrong. Each pass gets a new, immutable binding, so this fails:

~~~rust
fn main() {
    for i in 0..10 {
        if i == 2 {
            i += 3;
        }
        println!("{i}");
    }
}
~~~

~~~text
error[E0384]: cannot assign twice to immutable variable ${'`'}i${'`'}
 --> src/main.rs:4:13
  |
2 |     for i in 0..10 {
  |         - first assignment to ${'`'}i${'`'}
3 |         if i == 2 {
4 |             i += 3;
  |             ^^^^^^ cannot assign twice to immutable variable
...
~~~

The compiler suggests ~for mut i~, but changing ~i~ cannot steer the loop, because the next pass takes the next value from the range.

- Use ~continue~ to skip values: choose this for a few exceptions.
- Use ~while~ with your own ~let mut i~: choose this when the step truly varies.

In JavaScript the array form is ~for...of~. When you also need the position, use ~.iter().enumerate()~, so number and item cannot get out of step. An index loop such as ~for i in 0..list.len()~ also works, but a wrong bound can crash the program.

The body can read the variable and update a total that lives outside the loop.

> Remember: the loop variable is new on every pass.`,
task: ['A courier scans parcels, and after a damaged one (weight 0) the next is skipped for a check', '`checked_total` adds the weights in order, leaving out each 0 and the item right after it', 'The starter tries to move the loop counter. Use `while` with your own index'],
starterError: 'E0384',
starter: String.raw`fn checked_total(weights: [u32; 5]) -> u32 {
    let mut total = 0;
    for i in 0..weights.len() {
        if weights[i] == 0 {
            i += 2;
            continue;
        }
        total += weights[i];
    }
    total
}

fn main() {
    println!("{}", checked_total([5, 0, 7, 2, 1]));
}
`,
tests: String.raw`#[test]
fn skips_the_neighbour() {
    assert_eq!(checked_total([5, 0, 7, 2, 1]), 8);
}

#[test]
fn a_damaged_last_parcel() {
    assert_eq!(checked_total([1, 2, 3, 4, 0]), 10);
}

#[test]
fn two_damaged_in_a_row() {
    assert_eq!(checked_total([0, 0, 3, 4, 5]), 12);
}`,
solution: String.raw`fn checked_total(weights: [u32; 5]) -> u32 {
    let mut total = 0;
    let mut i = 0;
    while i < weights.len() {
        if weights[i] == 0 {
            i += 2;
            continue;
        }
        total += weights[i];
        i += 1;
    }
    total
}

fn main() {
    println!("{}", checked_total([5, 0, 7, 2, 1]));
}
`,
hint: 'You decide how far the index moves: two after a damaged parcel, otherwise one.',
wrong: [['i += 2;', 'i += 1;']],
snippets: [
{ compiles: false, errorCode: 'E0384', code: String.raw`fn main() {
    for i in 0..10 {
        if i == 2 {
            i += 3;
        }
        println!("{i}");
    }
}` }] },

{ id: 'tuples', bin: 'ch02_14_tuples', title: 'Two answers at once', type: 'code', kind: 'step', difficulty: 2,
body: String.raw`A function often has two answers, such as a result and a count. In Java you might write a small class for them. In Rust a **tuple** carries both. It holds a fixed number of values, and each position has its own type.

~~~rust
fn main() {
    let user = ("ada", 36);
    let (name, age) = user;
    println!("{name} {age} {}", user.0);
}
~~~

Line 3 is **destructuring**: the pattern on the left takes the tuple apart and makes two bindings. ~user.0~ reads one position by number. Use ~_~ in the pattern for a part you do not need.

A function returns a tuple with the type written in brackets:

~~~rust
fn hours(minutes: u32) -> (u32, u32) {
    (minutes / 60, minutes % 60)
}

fn main() {
    let (h, m) = hours(135);
    println!("{h}h {m}m");
}
~~~

A tuple with more than three parts becomes hard to read, because ~.3~ says nothing about its meaning. Name the parts when you unpack it, or move to a struct, which the Structs and methods chapter covers.

> Remember: a tuple mixes types, and a pattern takes it apart.`,
task: ['Pim wants a summary of one tracking entry: the stop count and whether it is near', '`summary` gets `(code, stops, fragile)` and returns `(stops, near)`, where near means fewer than 3 stops', 'Take the input apart with one `let`, using `_` for what you skip'],
starter: String.raw`fn summary(entry: (&str, u32, bool)) -> (u32, bool) {
    (0, false)
}

fn main() {
    println!("{:?}", summary(("CL-4821", 2, true)));
}
`,
tests: String.raw`#[test]
fn a_near_parcel() {
    assert_eq!(summary(("CL-1", 2, true)), (2, true));
}

#[test]
fn a_far_parcel() {
    assert_eq!(summary(("CL-2", 3, false)), (3, false));
}`,
solution: String.raw`fn summary(entry: (&str, u32, bool)) -> (u32, bool) {
    let (_, stops, _) = entry;
    (stops, stops < 3)
}

fn main() {
    println!("{:?}", summary(("CL-4821", 2, true)));
}
`,
hint: 'The pattern has three positions, and you need only the middle one.',
wrong: [['stops < 3', 'stops <= 3']],
snippets: [
{ compiles: true, stdout: 'ada 36 ada', code: String.raw`fn main() {
    let user = ("ada", 36);
    let (name, age) = user;
    println!("{name} {age} {}", user.0);
}` },
{ compiles: true, stdout: '2h 15m', code: String.raw`fn hours(minutes: u32) -> (u32, u32) {
    (minutes / 60, minutes % 60)
}

fn main() {
    let (h, m) = hours(135);
    println!("{h}h {m}m");
}` }] },

{ id: 'arrays', bin: 'ch02_15_arrays', title: 'Arrays have a fixed length', type: 'code', kind: 'step', difficulty: 3,
body: String.raw`An **array** holds a fixed number of values of **one** type. The length is part of the type, so ~[i32; 3]~ and ~[i32; 4]~ are different types.

~~~rust
fn main() {
    let primes = [2, 3, 5];
    let zeros = [0; 4];
    println!("{} {:?} {}", primes.len(), zeros, zeros.len());
}
~~~

~[0; 4]~ means four copies of 0. Arrays live on the stack. A JavaScript array or a Python list grows, and the Rust type for that is ~Vec~, in the Collections and iterators chapter. You can also write ~let [first, second, third] = primes;~, with one name per item.

An array knows its own length, so you never pass a separate size with it, as you would in C. Arrays and tuples of numbers are copied on assignment. Changing the copy leaves the original alone, which differs from JavaScript and Python lists.

| You have | Use |
| --- | --- |
| a few different things that travel together | a tuple |
| a fixed count of the same thing | an array |
| named fields that you pass around | a struct |
| a count that changes while running | a ~Vec~ |

> Remember: one type and one fixed length make an array.`,
task: ['Mara records the parcels of seven days', '`busiest` returns `(lowest, highest)` of the week', 'Start both from the first day and improve them as you walk'],
starter: String.raw`fn busiest(week: [u32; 7]) -> (u32, u32) {
    let low = 0;
    let high = 0;
    (low, high)
}

fn main() {
    println!("{:?}", busiest([40, 52, 61, 38, 70, 22, 15]));
}
`,
tests: String.raw`#[test]
fn finds_both_ends() {
    assert_eq!(busiest([40, 52, 61, 38, 70, 22, 15]), (15, 70));
}

#[test]
fn a_flat_week() {
    assert_eq!(busiest([9; 7]), (9, 9));
}

#[test]
fn the_first_day_can_win() {
    assert_eq!(busiest([99, 9, 9, 9, 9, 9, 9]), (9, 99));
}`,
solution: String.raw`fn busiest(week: [u32; 7]) -> (u32, u32) {
    let mut low = week[0];
    let mut high = week[0];
    for day in week {
        if day < low {
            low = day;
        }
        if day > high {
            high = day;
        }
    }
    (low, high)
}

fn main() {
    println!("{:?}", busiest([40, 52, 61, 38, 70, 22, 15]));
}
`,
hint: 'A lowest value that starts at 0 can never rise.',
wrong: [['let mut low = week[0];', 'let mut low = 0;']],
snippets: [
{ compiles: true, stdout: '3 [0, 0, 0, 0] 4', code: String.raw`fn main() {
    let primes = [2, 3, 5];
    let zeros = [0; 4];
    println!("{} {:?} {}", primes.len(), zeros, zeros.len());
}` },
{ compiles: true, stdout: '2 3 5', code: String.raw`fn main() {
    let [first, second, third] = [2, 3, 5];
    println!("{first} {second} {third}");
}` }] },

{ id: 'tuples-arrays', bin: 'ch02_16_out_of_bounds', title: 'An index past the end', type: 'quiz', kind: 'step', difficulty: 3,
body: String.raw`With a constant index, the compiler already knows the answer and refuses to build:

~~~rust
fn main() {
    let primes = [2, 3, 5];
    println!("{}", primes[3]);
}
~~~

~~~text
error: this operation will panic at runtime
 --> src/main.rs:3:20
  |
3 |     println!("{}", primes[3]);
  |                    ^^^^^^^^^ index out of bounds: the length is 3 but the index is 3
...
~~~

When the index arrives at run time, the check happens as the line runs:

~~~rust
fn main() {
    let primes = [2, 3, 5];
    let i: usize = "3".parse().expect("not a number");
    println!("{}", primes[i]);
}
~~~

~~~text
thread 'main' panicked at src/main.rs:4:20:
index out of bounds: the len is 3 but the index is 3
~~~

C would read whatever memory follows the array and continue. Rust stops the program with a panic.

- Use ~primes.get(i)~: choose this when a bad index is possible input. It gives ~Some~ with the item, or ~None~.
- Keep ~primes[i]~: choose this when a bad index would be your own bug, and stopping is right.

A **panic** is a controlled stop with a message and a line number. It is better than carrying on with a wrong value, but your user still sees a failure. Try it yourself: make an array of 1000 zeros and index it with 1000.

> Remember: square brackets promise a value, and ~get~ allows for a miss.`,
question: '`a` is `[1, 2, 3]`. The index 5 is typed by the user at run time. What does `a[i]` do?',
options: ['It returns zero', 'It returns `None`', 'It reads random memory', 'It panics: out of bounds'],
answer: 3,
explain: 'Every index is bounds checked. Only `a.get(i)` returns `None`, and square brackets panic.',
why: ['Rust does not invent a value for a missing item.', 'Only `get` returns `None`. Square brackets promise a value.', 'Every index is checked before memory is read.', null],
more: [
{ question: '`totals` expects `[u32; 3]`. You call it with `[1, 2, 3, 4]`. What happens?', code: 'fn totals(a: [u32; 3]) -> u32 { a[0] + a[1] + a[2] }\nprintln!("{}", totals([1, 2, 3, 4]));', options: ['It prints `6`', 'It prints `10`', 'It fails to compile', 'It panics at run time'], answer: 2, explain: '`[u32; 4]` is a different type from `[u32; 3]`.', why: ['Extra items are not dropped silently.', 'The function has room for three items only.', null, 'The length is part of the type, so this is checked earlier.'] }],
snippets: [
{ compiles: false, stderr: 'this operation will panic at runtime', code: String.raw`fn main() {
    let primes = [2, 3, 5];
    println!("{}", primes[3]);
}` },
{ compiles: true, panics: 'index out of bounds', code: String.raw`fn main() {
    let primes = [2, 3, 5];
    let i: usize = "3".parse().expect("not a number");
    println!("{}", primes[i]);
}` },
{ compiles: true, stdout: 'Some(3) None', code: String.raw`fn main() {
    let primes = [2, 3, 5];
    println!("{:?} {:?}", primes.get(1), primes.get(9));
}` },
{ compiles: false, errorCode: 'E0308', code: String.raw`fn main() {
    fn totals(a: [u32; 3]) -> u32 { a[0] + a[1] + a[2] }
    println!("{}", totals([1, 2, 3, 4]));
}` }] },

{ id: 'text-branches', bin: 'ch02_17_text_branches', title: 'Returning text from branches', type: 'code', kind: 'step', difficulty: 3,
body: String.raw`A function that builds text returns a ~String~, which is owned text that can grow. Text in quotes, such as ~"zero"~, has the type ~&str~, a fixed view of text. The Ownership chapter explains the difference.

Two branches must still agree on one type:

~~~rust
fn label(n: u32) -> String {
    if n == 0 {
        "zero"
    } else {
        n.to_string()
    }
}

fn main() {
    println!("{}", label(0));
}
~~~

~~~text
error[E0308]: mismatched types
 --> src/main.rs:3:9
  |
1 | fn label(n: u32) -> String {
  |                     ------ expected ${'`'}String${'`'} because of return type
2 |     if n == 0 {
3 |         "zero"
  |         ^^^^^^ expected ${'`'}String${'`'}, found ${'`'}&str${'`'}
...
~~~

~String::from("zero")~ turns quoted text into a ~String~, and ~to_string~ does the same for a number.

- Wrap the text in ~String::from~: choose this when another branch builds its text while running.
- Return ~&'static str~ from the function: choose this when **every** branch is quoted text. ~'static~ marks text that is built into the program.

The compiler also suggests a conversion in the lines below the ones shown. The message is the familiar one about one type for all branches.

> Remember: quoted text is not yet a ~String~.`,
task: ['Pim’s tracking page shows the stops that are left', '`stops_text` returns `Arriving` for 0, `1 stop` for 1, and otherwise the number followed by ` stops`', 'Fix the type error on the way'],
starterError: 'E0308',
starter: String.raw`fn stops_text(stops: u32) -> String {
    if stops == 0 {
        "Arriving"
    } else {
        format!("{stops} stops")
    }
}

fn main() {
    println!("{}", stops_text(4));
}
`,
tests: String.raw`#[test]
fn arriving() {
    assert_eq!(stops_text(0), "Arriving");
}

#[test]
fn one_stop() {
    assert_eq!(stops_text(1), "1 stop");
}

#[test]
fn many_stops() {
    assert_eq!(stops_text(4), "4 stops");
}`,
solution: String.raw`fn stops_text(stops: u32) -> String {
    if stops == 0 {
        String::from("Arriving")
    } else if stops == 1 {
        String::from("1 stop")
    } else {
        format!("{stops} stops")
    }
}

fn main() {
    println!("{}", stops_text(4));
}
`,
hint: 'All three branches must give a `String`.',
wrong: [['"1 stop"', '"1 stops"']],
snippets: [
{ compiles: false, errorCode: 'E0308', code: String.raw`fn label(n: u32) -> String {
    if n == 0 {
        "zero"
    } else {
        n.to_string()
    }
}

fn main() {
    println!("{}", label(0));
}` }] },

{ id: 'fizzbuzz', bin: 'ch02_18_fizzbuzz', title: 'Scanner beeps: FizzBuzz', type: 'code', kind: 'step', difficulty: 3,
body: String.raw`This classic puzzle is small, yet one version of it is wrong for 15 and looks right:

~~~rust
fn wrong(n: u32) -> &'static str {
    if n % 3 == 0 {
        "Fizz"
    } else if n % 15 == 0 {
        "FizzBuzz"
    } else {
        "other"
    }
}

fn main() {
    println!("{}", wrong(15));
}
~~~

It prints ~Fizz~. The first true condition wins, so the second is never reached. Test the most specific case first.

Your function returns a ~String~ and prints nothing. A returned value can be tested with ~assert_eq!~, joined with other text or sent over a network. Printing belongs in ~main~.

The function handles one number, not the whole run of them. That is easier to test and to reuse, and the loop in ~main~ stays one line long. The remainder ~n % 3 == 0~ means that 3 divides ~n~.

A ~match~ on the two remainders is another correct design. It lists the four cases as a small table, and the Enums and matching chapter shows the syntax. The ~if~ chain is enough here.

Check the edges before you submit: 1, 3, 5, 15 and 30 reach every branch and prove that the order is right.

> Remember: the most specific condition goes first.`,
task: ['Noor’s scanner shows a word for some scan numbers', 'Return `FizzBuzz` for multiples of 3 and 5', 'Return `Fizz` for multiples of 3 and `Buzz` for multiples of 5', 'Otherwise return the number as text'],
extra: ['Add `Bang` for multiples of 7, combined with the others. Which structure still reads well?'],
starter: String.raw`fn fizzbuzz(n: u32) -> String {
    String::new()
}

fn main() {
    for n in 1..=15 {
        println!("{}", fizzbuzz(n));
    }
}
`,
expected: '1\n2\nFizz\n4\nBuzz\nFizz\n7\n8\nFizz\nBuzz\n11\nFizz\n13\n14\nFizzBuzz',
tests: String.raw`#[test]
fn plain_number() {
    assert_eq!(fizzbuzz(1), "1");
    assert_eq!(fizzbuzz(7), "7");
}

#[test]
fn multiples_of_three() {
    assert_eq!(fizzbuzz(9), "Fizz");
}

#[test]
fn multiples_of_five() {
    assert_eq!(fizzbuzz(10), "Buzz");
}

#[test]
fn multiples_of_both() {
    assert_eq!(fizzbuzz(15), "FizzBuzz");
    assert_eq!(fizzbuzz(30), "FizzBuzz");
}`,
solution: String.raw`fn fizzbuzz(n: u32) -> String {
    if n % 15 == 0 {
        String::from("FizzBuzz")
    } else if n % 3 == 0 {
        String::from("Fizz")
    } else if n % 5 == 0 {
        String::from("Buzz")
    } else {
        n.to_string()
    }
}

fn main() {
    for n in 1..=15 {
        println!("{}", fizzbuzz(n));
    }
}
`,
hint: 'Which single condition covers both divisors at once?',
wrong: [['n % 15', 'n % 30']],
snippets: [
{ compiles: true, stdout: 'Fizz', code: String.raw`fn wrong(n: u32) -> &'static str {
    if n % 3 == 0 {
        "Fizz"
    } else if n % 15 == 0 {
        "FizzBuzz"
    } else {
        "other"
    }
}

fn main() {
    println!("{}", wrong(15));
}` }] }
],

challenges: [
{ id: 'van-trips', bin: 'ch02_19_van_trips', title: 'Plan the van trips', type: 'code', kind: 'challenge', difficulty: 4,
body: String.raw`Mara loads parcels in the order they arrive. A van carries at most ~limit~ kilograms per trip. When the next parcel does not fit, the van leaves and a new trip starts with that parcel. A parcel heavier than ~limit~ stays behind, and so does nothing else because of it. A weight of 0 marks an empty slot.

The function ~plan~ returns the number of trips and the number of parcels left behind.

~~~rust
fn plan(weights: [u32; 6], limit: u32) -> (u32, u32)
~~~

~~~text
([4, 5, 3, 9, 20, 1], 10)  ->  (3, 1)
  trips: [4, 5]  [3]  [9, 1]
~~~`,
starter: String.raw`fn plan(weights: [u32; 6], limit: u32) -> (u32, u32) {
    todo!()
}

fn main() {
    println!("{:?}", plan([4, 5, 3, 9, 20, 1], 10));
}
`,
tests: String.raw`#[test]
fn plans_a_mixed_day() {
    assert_eq!(plan([4, 5, 3, 9, 20, 1], 10), (3, 1));
}

#[test]
fn everything_in_one_trip() {
    assert_eq!(plan([1, 2, 3, 0, 0, 0], 10), (1, 0));
}

#[test]
fn an_exact_load_fits() {
    assert_eq!(plan([5, 5, 5, 5, 0, 0], 10), (2, 0));
}

#[test]
fn no_parcels_no_trips() {
    assert_eq!(plan([0; 6], 10), (0, 0));
}

#[test]
fn all_too_heavy() {
    assert_eq!(plan([11; 6], 10), (0, 6));
}

#[test]
fn a_heavy_one_does_not_end_the_trip() {
    assert_eq!(plan([5, 50, 5, 0, 0, 0], 10), (1, 1));
}

#[test]
fn each_needs_its_own_trip() {
    assert_eq!(plan([8, 8, 8, 0, 0, 0], 10), (3, 0));
}`,
solution: String.raw`fn plan(weights: [u32; 6], limit: u32) -> (u32, u32) {
    let mut trips = 0;
    let mut left = 0;
    let mut load = 0;
    for weight in weights {
        if weight == 0 {
            continue;
        }
        if weight > limit {
            left += 1;
            continue;
        }
        if load == 0 || load + weight > limit {
            trips += 1;
            load = 0;
        }
        load += weight;
    }
    (trips, left)
}

fn main() {
    println!("{:?}", plan([4, 5, 3, 9, 20, 1], 10));
}
`,
hint: 'Keep the weight on the current trip in a variable. Count a trip at the moment it starts, not when it ends.',
wrong: [['load + weight > limit', 'load + weight >= limit']] },

{ id: 'free-run', bin: 'ch02_20_free_run', title: 'Lockers side by side', type: 'code', kind: 'challenge', difficulty: 4,
body: String.raw`A large delivery needs several free lockers next to each other. In Noor’s locker wall, ~true~ means taken. There are 8 lockers, numbered from 0.

The function ~free_run~ looks for the first run of ~wanted~ free lockers. It returns ~(true, start)~ with the number of the first locker in that run. When there is no such run, it returns ~(false, 0)~. ~wanted~ is at least 1.

~~~rust
fn free_run(wall: [bool; 8], wanted: u32) -> (bool, usize)
~~~

~~~text
wall  = [true, false, true, false, false, false, true, false]
wanted 3  ->  (true, 3)
wanted 4  ->  (false, 0)
~~~`,
starter: String.raw`fn free_run(wall: [bool; 8], wanted: u32) -> (bool, usize) {
    todo!()
}

fn main() {
    println!("{:?}", free_run([false; 8], 2));
}
`,
tests: String.raw`const WALL: [bool; 8] = [true, false, true, false, false, false, true, false];

#[test]
fn finds_a_run_of_three() {
    assert_eq!(free_run(WALL, 3), (true, 3));
}

#[test]
fn one_locker_is_the_first_free() {
    assert_eq!(free_run(WALL, 1), (true, 1));
}

#[test]
fn no_run_of_four() {
    assert_eq!(free_run(WALL, 4), (false, 0));
}

#[test]
fn an_empty_wall_fits_all() {
    assert_eq!(free_run([false; 8], 8), (true, 0));
}

#[test]
fn more_than_the_wall_holds() {
    assert_eq!(free_run([false; 8], 9), (false, 0));
}

#[test]
fn a_run_at_the_end() {
    assert_eq!(free_run([true, true, true, true, true, true, false, false], 2), (true, 6));
}

#[test]
fn a_full_wall() {
    assert_eq!(free_run([true; 8], 1), (false, 0));
}`,
solution: String.raw`fn free_run(wall: [bool; 8], wanted: u32) -> (bool, usize) {
    let mut length = 0;
    for (number, taken) in wall.iter().enumerate() {
        if *taken {
            length = 0;
            continue;
        }
        length += 1;
        if length == wanted {
            return (true, number + 1 - wanted as usize);
        }
    }
    (false, 0)
}

fn main() {
    println!("{:?}", free_run([false; 8], 2));
}
`,
hint: 'Count how many free lockers you have seen in a row. A taken one resets the count. `wanted as usize` turns the count into an index type.',
wrong: [['length = 0;\n            continue;', 'continue;']] }
]
} satisfies Chapter;
