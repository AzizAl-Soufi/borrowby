import type { Chapter } from '../../src/lib/course/types.ts';

export default {
id: 'ch19', title: 'Performance and API design', summary: 'Measure before you change, allocate with care, and design and publish a library.',
lessons: [

{ id: 'measuring', bin: 'ch19_01_measuring', title: 'Timing that lies', type: 'quiz', kind: 'step', difficulty: 6,
body: String.raw`Pim reports a slow tracking page, and someone times a loop that adds ten million numbers. It takes no measurable time at all:

~~~rust
use std::time::Instant;

fn main() {
    let start = Instant::now();
    let mut total = 0u64;
    for i in 0..10_000_000u64 {
        total = total.wrapping_add(i);
    }
    println!("{:?}", start.elapsed());
    let _ = total;
}
~~~

In an optimised build the compiler sees that nobody uses ~total~, and removes the loop. You timed nothing. The number looks like a result, and it describes a program that no longer does what you wrote. Before you trust a timing, ask what the compiler was allowed to remove.

~cargo run~ builds with few optimisations and with overflow checks. It compiles fast and runs slowly. Adding ~--release~ turns the optimiser on. Timings from a debug build say little about the program you ship, and the two builds do not even rank alternatives the same way.

The release profile can be adjusted in ~Cargo.toml~:

~~~toml
[profile.release]
lto = true
codegen-units = 1
debug = true
~~~

The first two let the optimiser see more of the program at once, at the price of slower builds. ~debug = true~ keeps function names, which a profiler needs.

In VS Code, run the program with and without ~--release~ and compare.`,
question: 'Which build should you time?',
options: ['A debug build, because it is closer to the source', 'A release build', 'Either, since they rank code the same way', 'A test build'],
answer: 1,
explain: 'Measure the program as you ship it.',
why: ['Its speed differs greatly from what users run.', null, 'They may not.', 'Tests are built without optimisation by default.'],
more: [
{ question: 'A timed loop reports almost no time in a release build. What is the likely reason?', options: ['The processor is very fast', 'The optimiser removed work whose result is unused', '`Instant` stops in release builds', 'The loop ran on another thread'], answer: 1, explain: 'Work with no visible effect may be deleted.', why: ['Ten million steps still take measurable time when they run.', null, '`Instant` works in every build.', 'Nothing starts a thread here.'] }],
snippets: [
{ compiles: true, code: String.raw`use std::time::Instant;

fn main() {
    let start = Instant::now();
    let mut total = 0u64;
    for i in 0..10_000_000u64 {
        total = total.wrapping_add(i);
    }
    println!("{:?}", start.elapsed());
    let _ = total;
}` }] },

{ id: 'overflow', bin: 'ch19_02_overflow', title: 'Saying what overflow means', type: 'code', kind: 'step', difficulty: 6,
body: String.raw`The two build profiles also differ in what a program does. In a debug build an addition that overflows panics. In a release build it wraps around, unless you ask for checks. Do not rely on either. Say what you mean in the code:

| Method | On overflow |
| --- | --- |
| ~wrapping_add~ | wraps around to the other end |
| ~checked_add~ | returns ~None~ |
| ~saturating_add~ | stays at the largest value |

~~~rust
fn main() {
    let n = 250u8;
    println!("{}", n.wrapping_add(10)); // 4
    println!("{:?}", n.checked_add(10)); // None
    println!("{}", n.saturating_add(10)); // 255
}
~~~

The same three forms exist for subtraction and multiplication, such as ~checked_mul~ and ~saturating_sub~.

The right choice depends on the meaning of the number. A hash or a sequence number may wrap, because only the bit pattern matters. Money must not wrap or saturate, since a wrong total would be saved as if it were correct, so use the checked form and report the failure. A gauge on a dashboard can saturate, because "at least this much" is still a useful reading.

A method call behaves the same in every build. A test that passes on your machine then means the same thing in production.`,
task: ['Idris sums invoice amounts in cents, and a corrupt record must not wrap the total', 'Write `total_cents` so that it returns `None` on overflow'],
starter: String.raw`fn total_cents(amounts: &[u64]) -> Option<u64> {
    Some(amounts.iter().sum())
}

fn main() {
    println!("{:?}", total_cents(&[500, 250]));
}
`,
tests: String.raw`#[test]
fn adds_normal_amounts() {
    assert_eq!(total_cents(&[500, 250, 1]), Some(751));
    assert_eq!(total_cents(&[]), Some(0));
}

#[test]
fn reports_overflow() {
    assert_eq!(total_cents(&[u64::MAX, 1]), None);
    assert_eq!(total_cents(&[u64::MAX]), Some(u64::MAX));
}`,
solution: String.raw`fn total_cents(amounts: &[u64]) -> Option<u64> {
    let mut total = 0u64;
    for &a in amounts {
        total = total.checked_add(a)?;
    }
    Some(total)
}

fn main() {
    println!("{:?}", total_cents(&[500, 250]));
}
`,
hint: 'Add one amount at a time with the method that returns an `Option`.',
wrong: [['total.checked_add(a)?', 'total.saturating_add(a)']],
snippets: [
{ compiles: true, stdout: '4\nNone\n255', code: String.raw`fn main() {
    let n = 250u8;
    println!("{}", n.wrapping_add(10));
    println!("{:?}", n.checked_add(10));
    println!("{}", n.saturating_add(10));
}` }] },

{ id: 'black-box', bin: 'ch19_03_black_box', title: 'Hiding values from the optimiser', type: 'code', kind: 'step', difficulty: 6,
body: String.raw`~std::hint::black_box~ returns its argument while telling the optimiser to assume the value may be used in any way. It keeps a measurement from being removed or worked out in advance.

~~~rust
use std::hint::black_box;

fn sum(limit: u64) -> u64 {
    (0..limit).sum()
}

fn main() {
    let result = sum(black_box(1000));
    println!("{}", black_box(result)); // 499500
}
~~~

Wrap the **input**, so the answer cannot be computed while compiling. Wrap the **output**, so the work cannot be dropped as unused. It is a strong hint, not a guarantee. The value itself never changes.

It takes its argument by value, like any function:

~~~rust
use std::hint::black_box;

fn main() {
    let data = vec![1, 2, 3];
    black_box(data);
    println!("{}", data.len());
}
~~~

~~~text
error[E0382]: borrow of moved value: ${'`'}data${'`'}
 --> src/main.rs:6:20
  |
4 |     let data = vec![1, 2, 3];
  |         ---- move occurs because ${'`'}data${'`'} has type ${'`'}Vec<i32>${'`'}, which does not implement the ${'`'}Copy${'`'} trait
5 |     black_box(data);
  |               ---- value moved here
6 |     println!("{}", data.len());
  |                    ^^^^ value borrowed here after move
...
~~~

- Pass a reference, ~black_box(&data)~: choose this when you need the value afterwards, which is the usual case.
- Use what ~black_box~ returns: choose this to measure a move.

Read the message from the top. The vector is not ~Copy~, so passing it by value moves it into the call, and the later ~len~ finds nothing there.

The compiler suggests a clone, which would add an allocation to the thing you are measuring.`,
task: ['A benchmark helper for route lengths does not compile', 'Fix `measure` without cloning, so that it returns the total and the number of stops'],
starterError: 'E0382',
starter: String.raw`use std::hint::black_box;

fn measure(stops: Vec<u32>) -> (u32, usize) {
    let total = black_box(stops).iter().sum();
    (black_box(total), stops.len())
}

fn main() {
    println!("{:?}", measure(vec![4, 6]));
}
`,
tests: String.raw`#[test]
fn gives_total_and_count() {
    assert_eq!(measure(vec![1, 2, 3]), (6, 3));
    assert_eq!(measure(vec![]), (0, 0));
}`,
solution: String.raw`use std::hint::black_box;

fn measure(stops: Vec<u32>) -> (u32, usize) {
    let total = black_box(&stops).iter().sum();
    (black_box(total), stops.len())
}

fn main() {
    println!("{:?}", measure(vec![4, 6]));
}
`,
hint: 'The hint function does not need to own what it looks at.',
wrong: [['stops.len()', '1']],
snippets: [
{ compiles: true, stdout: '499500', code: String.raw`use std::hint::black_box;

fn sum(limit: u64) -> u64 {
    (0..limit).sum()
}

fn main() {
    let result = sum(black_box(1000));
    println!("{}", black_box(result));
}` },
{ compiles: false, errorCode: 'E0382', code: String.raw`use std::hint::black_box;

fn main() {
    let data = vec![1, 2, 3];
    black_box(data);
    println!("{}", data.len());
}` }] },

{ id: 'how-to-measure', bin: 'ch19_04_how_to_measure', title: 'Finding what is slow', type: 'quiz', kind: 'step', difficulty: 6,
tip: "To compare two versions of a whole program, the tool Hyperfine is a good start. Feed it the kind of input that your users have. Source: The Rust Performance Book, by Nicholas Nethercote and others.",
body: String.raw`Guesses about speed are often wrong. A function that looks costly may take a tiny share of the total, and making it faster changes nothing a user can see. So work in this order:

- Start with a profiler on a release build, such as ~perf~ on Linux or Instruments on macOS. It shows where the time goes.
- For a small function, use a benchmark tool such as the crate Criterion. It repeats the run and reports the spread.
- Change one thing, then measure again with the same input.

~~~predict
A program spends a twentieth of its time in ~parse~. You make ~parse~ ten times faster. Is the program ten times faster?
---
It is not. The other nineteen twentieths stay as they were, so the whole gains less than a twentieth.
~~~

Keep the measurement fair in small ways too. Use input of the size you expect in production, since a list of ten items behaves unlike a list of a million. Close other heavy programs, run several times, and compare the typical result, not the best one.

A test tells you that the answer is right, and a timing tells you how long it took. You need the first before the second means anything.

> Remember: measure first, then keep the simplest code that is fast enough, and write down the input you used.`,
question: 'What does a profiler tell you?',
options: ['Whether the code is correct', 'How to rewrite a function', 'Where the running program spends its time', 'How long the build takes'],
answer: 2,
explain: 'It points at the part worth changing.',
why: ['That is the job of tests.', 'It only measures.', null, 'It watches the running program.'],
more: [
{ question: 'What does this print?', code: 'let x = black_box(20);\nprintln!("{}", x + 1);', options: ['`20`', '`21`', 'A random number', 'Nothing, since the value is hidden'], answer: 1, explain: '`black_box` never changes a value.', why: ['One is added after the call.', null, '`black_box` returns its argument unchanged.', 'It is only hidden from the optimiser.'] }],
snippets: [
{ compiles: true, stdout: '21', code: String.raw`use std::hint::black_box;

fn main() {
    let x = black_box(20);
    println!("{}", x + 1);
}` }] },

{ id: 'vec-growth', bin: 'ch19_05_vec_growth', title: 'How a Vec grows', type: 'code', kind: 'step', difficulty: 6,
body: String.raw`A ~Vec~ that runs out of room takes a larger block, copies every item over and frees the old one. A loop of pushes does this several times:

~~~rust
fn main() {
    let mut v = Vec::new();
    let mut moves = 0;
    let mut cap = v.capacity();
    for i in 0..100 {
        v.push(i);
        if v.capacity() != cap {
            cap = v.capacity();
            moves += 1;
        }
    }
    println!("{}", moves > 1); // true
}
~~~

The loop only shows that growth happened, because the exact steps are not promised by the language. Doubling is the usual strategy, so a long list moves rarely. A short list built millions of times pays the cost millions of times.

When you know the size, say so. ~Vec::with_capacity(n)~ and ~String::with_capacity(n)~ allocate once, and pushes up to ~n~ do not allocate again. The items never move.

![A growing Vec copies its items into larger blocks. A sized one allocates a single time.](fig:growth)

~with_capacity~ is a reservation, not a limit. Push more and the vector grows as before. Reserving far too much wastes memory, so use a bound you can justify. ~shrink_to_fit~ returns the spare room if the list will live for a long time.`,
task: ['Mara wants to know how often the scan list moves while it fills', 'Write `count_moves`: push `n` numbers into the given list and count how often its capacity changes'],
starter: String.raw`fn count_moves(mut list: Vec<u32>, n: u32) -> u32 {
    0
}

fn main() {
    println!("{}", count_moves(Vec::new(), 100));
}
`,
tests: String.raw`#[test]
fn a_sized_list_never_moves() {
    assert_eq!(count_moves(Vec::with_capacity(500), 500), 0);
}

#[test]
fn a_small_list_must_grow() {
    assert!(count_moves(Vec::new(), 500) > 1);
    assert!(count_moves(Vec::with_capacity(10), 11) == 1);
}

#[test]
fn no_pushes_no_moves() {
    assert_eq!(count_moves(Vec::new(), 0), 0);
}`,
solution: String.raw`fn count_moves(mut list: Vec<u32>, n: u32) -> u32 {
    let mut moves = 0;
    let mut cap = list.capacity();
    for i in 0..n {
        list.push(i);
        if list.capacity() != cap {
            cap = list.capacity();
            moves += 1;
        }
    }
    moves
}

fn main() {
    println!("{}", count_moves(Vec::new(), 100));
}
`,
hint: 'Remember the capacity from before each push and compare.',
wrong: [['moves += 1;', 'moves += 2;']],
snippets: [
{ compiles: true, stdout: 'true', code: String.raw`fn main() {
    let mut v = Vec::new();
    let mut moves = 0;
    let mut cap = v.capacity();
    for i in 0..100 {
        v.push(i);
        if v.capacity() != cap {
            cap = v.capacity();
            moves += 1;
        }
    }
    println!("{}", moves > 1);
}` }] },

{ id: 'hidden-allocations', bin: 'ch19_06_hidden_allocations', title: 'Where allocations hide', type: 'code', kind: 'step', difficulty: 6,
body: String.raw`Many allocations hide in short expressions. ~to_string~, ~format!~, ~clone~ and ~collect~ each create a new owned value. That is fine once, and costly inside a loop that runs often.

Iterator chains are not the problem. ~filter~ and ~map~ allocate nothing, and the compiler usually turns a chain into the same machine code as a loop written by hand. The cost is in the ~collect~ at the end, or worse, in one in the middle.

~~~rust
fn main() {
    let grams = [200, 900, 1500];
    let heavy = grams.iter().filter(|&&g| g > 500).count();
    let total: u32 = grams.iter().map(|g| g + 50).sum();
    println!("{heavy} {total}"); // 2 2750
}
~~~

A common slip is to collect only in order to loop again, as in ~.collect::<Vec<_>>().iter()~. Keep the chain going. Collect when you need to index, sort or walk the items twice. When you only need a count or a total, ~count~ and ~sum~ consume the chain without any list at all.

~~~predict
~collect()~ is called on a chain over a ~Vec~ of known length. Does it grow step by step?
---
Usually it does not. Iterators report a size hint, and ~collect~ reserves from it. After ~filter~, the final count is unknown.
~~~

Do not chase every allocation. Fix those that a profile shows, or that sit inside the busiest loop.`,
task: ['The sorter totals the weight of heavy parcels on every scan', 'Refactor `heavy_grams` so that it allocates nothing', 'A heavy parcel weighs more than 1000 grams'],
starter: String.raw`fn heavy_grams(weights: &[u32]) -> u32 {
    let heavy: Vec<u32> = weights.iter().copied().filter(|&g| g > 1000).collect();
    heavy.iter().sum()
}

fn main() {
    println!("{}", heavy_grams(&[500, 1500]));
}
`,
tests: String.raw`use std::alloc::{GlobalAlloc, Layout, System};
use std::cell::Cell;

thread_local! {
    static COUNT: Cell<usize> = const { Cell::new(0) };
}

struct Counting;

// SAFETY: every call is passed on to the system allocator unchanged.
unsafe impl GlobalAlloc for Counting {
    unsafe fn alloc(&self, layout: Layout) -> *mut u8 {
        let _ = COUNT.try_with(|c| c.set(c.get() + 1));
        unsafe { System.alloc(layout) }
    }
    unsafe fn dealloc(&self, ptr: *mut u8, layout: Layout) {
        unsafe { System.dealloc(ptr, layout) }
    }
}

#[global_allocator]
static GLOBAL: Counting = Counting;

#[test]
fn sums_only_heavy_ones() {
    assert_eq!(heavy_grams(&[1000, 1001, 30, 4000]), 5001);
}

#[test]
fn allocates_nothing() {
    let weights = vec![2000; 64];
    let before = COUNT.with(Cell::get);
    let total = heavy_grams(&weights);
    let used = COUNT.with(Cell::get) - before;
    assert_eq!(total, 128_000);
    assert_eq!(used, 0, "allocated {used} times");
}`,
solution: String.raw`fn heavy_grams(weights: &[u32]) -> u32 {
    weights.iter().copied().filter(|&g| g > 1000).sum()
}

fn main() {
    println!("{}", heavy_grams(&[500, 1500]));
}
`,
hint: 'A chain can be summed without ever becoming a list.',
wrong: [['g > 1000', 'g >= 1000']],
snippets: [
{ compiles: true, stdout: '2 2750', code: String.raw`fn main() {
    let grams = [200, 900, 1500];
    let heavy = grams.iter().filter(|&&g| g > 500).count();
    let total: u32 = grams.iter().map(|g| g + 50).sum();
    println!("{heavy} {total}");
}` }] },

{ id: 'reuse-buffer', bin: 'ch19_07_reuse_buffer', title: 'Reusing one buffer', type: 'code', kind: 'step', difficulty: 6,
tip: "To overwrite one `String` or `Vec` with a copy of another, `a.clone_from(&b)` can reuse the memory of `a`. Writing `a = b.clone()` allocates again. Source: The Rust Performance Book, by Nicholas Nethercote and others.",
body: String.raw`A loop that builds a line of text for each item does not need a new ~String~ each time:

~~~rust
use std::fmt::Write;

fn main() {
    let mut line = String::new();
    for id in [3, 1, 4] {
        line.clear();
        write!(line, "user-{id}").unwrap();
        println!("{line}");
    }
}
~~~

This pattern suits a hot loop: a log writer, a label printer or a protocol encoder. The buffer grows to the longest line once and then stays at that size.

One buffer serves every turn. ~clear~ sets the length to zero and keeps the block. ~write!~ formats straight into it, where ~format!~ would make a new string each time.

Leave out the import and the macro has nothing to call:

~~~rust
fn main() {
    let mut line = String::new();
    write!(line, "id {}", 7).unwrap();
}
~~~

~~~text
error[E0599]: cannot write into ${'`'}String${'`'}
 --> src/main.rs:3:12
  |
3 |     write!(line, "id {}", 7).unwrap();
  |            ^^^^
  |
...
~~~

~write!~ calls a method named ~write_fmt~. For a ~String~ it comes from a trait that must be in scope.

- Add ~use std::fmt::Write;~: choose this to write text into a ~String~.
- Add ~use std::io::Write;~: choose this for files and sockets. It will not work on a ~String~.

Writing into a ~String~ cannot fail, so an ~unwrap~ or ~expect~ on the result is acceptable here.`,
task: ['The label printer reuses one buffer for every label', 'Fix `label` so that it compiles and replaces the old content of the buffer'],
starterError: 'E0599',
starter: String.raw`fn label(buf: &mut String, code: &str, grams: u32) {
    write!(buf, "{code} {grams}g").unwrap();
}

fn main() {
    let mut buf = String::new();
    label(&mut buf, "CL-1", 250);
    println!("{buf}");
}
`,
tests: String.raw`#[test]
fn replaces_the_old_label() {
    let mut buf = String::with_capacity(64);
    let first = buf.as_ptr();
    label(&mut buf, "CL-4821", 900);
    label(&mut buf, "LOC-1", 5);
    assert_eq!(buf, "LOC-1 5g");
    assert_eq!(buf.as_ptr(), first);
}`,
solution: String.raw`use std::fmt::Write;

fn label(buf: &mut String, code: &str, grams: u32) {
    buf.clear();
    write!(buf, "{code} {grams}g").unwrap();
}

fn main() {
    let mut buf = String::new();
    label(&mut buf, "CL-1", 250);
    println!("{buf}");
}
`,
hint: 'You need the trait for text, and one call that empties the buffer but keeps its block.',
wrong: [['buf.clear();', '']],
snippets: [
{ compiles: true, stdout: 'user-3\nuser-1\nuser-4', code: String.raw`use std::fmt::Write;

fn main() {
    let mut line = String::new();
    for id in [3, 1, 4] {
        line.clear();
        write!(line, "user-{id}").unwrap();
        println!("{line}");
    }
}` },
{ compiles: false, errorCode: 'E0599', code: String.raw`fn main() {
    let mut line = String::new();
    write!(line, "id {}", 7).unwrap();
}` }] },

{ id: 'allocations', bin: 'ch19_08_one_allocation', title: 'One allocation for a list', type: 'code', kind: 'step', difficulty: 7,
body: String.raw`Claims about allocations can be tested. A program may install its own **global allocator**, a type that receives every request for heap memory. The tests here pass each request on to the system allocator and count it:

~~~text
#[global_allocator]
static GLOBAL: Counting = Counting;
~~~

The trait behind it is ~GlobalAlloc~. It is an ~unsafe~ trait, so the ~impl~ is a promise that the methods hand out valid memory. Passing every call to ~System~ unchanged keeps that promise.

The task joins numbers with commas. The short version maps each number to a ~String~, collects those into a ~Vec~ and joins them. That is one allocation per number, one for the vector and one for the result.

To get down to one, reserve the result first and write into it. You then need an upper bound for its length. A ~u32~ has at most ten digits, and each number needs at most one comma:

~~~rust
fn main() {
    println!("{}", u32::MAX.to_string().len()); // 10
}
~~~

A bound that is a little too large wastes a few bytes. A bound that is too small makes the string grow, and the test sees the second request.

> Remember: reserve when you know the size, and reuse buffers in hot loops.`,
task: ['The manifest export joins thousands of parcel ids', '`render(ids)` returns the numbers joined with commas', 'It may allocate at most once'],
extra: ['Change the signature to write into a `&mut String` that the caller reuses'],
starter: String.raw`fn render(ids: &[u32]) -> String {
    ids.iter()
        .map(|id| id.to_string())
        .collect::<Vec<_>>()
        .join(",")
}

fn main() {
    println!("{}", render(&[7, 42, 9]));
}
`,
expected: '7,42,9',
tests: String.raw`use std::alloc::{GlobalAlloc, Layout, System};
use std::cell::Cell;

thread_local! {
    static COUNT: Cell<usize> = const { Cell::new(0) };
}

struct Counting;

// SAFETY: every call is passed on to the system allocator unchanged.
unsafe impl GlobalAlloc for Counting {
    unsafe fn alloc(&self, layout: Layout) -> *mut u8 {
        let _ = COUNT.try_with(|c| c.set(c.get() + 1));
        unsafe { System.alloc(layout) }
    }
    unsafe fn dealloc(&self, ptr: *mut u8, layout: Layout) {
        unsafe { System.dealloc(ptr, layout) }
    }
}

#[global_allocator]
static GLOBAL: Counting = Counting;

#[test]
fn joins_with_commas() {
    assert_eq!(render(&[1, 2, 3]), "1,2,3");
    assert_eq!(render(&[5]), "5");
    assert_eq!(render(&[]), "");
}

#[test]
fn allocates_at_most_once() {
    let ids = vec![u32::MAX; 200];
    let before = COUNT.with(Cell::get);
    let out = render(&ids);
    let used = COUNT.with(Cell::get) - before;
    assert_eq!(out.len(), 200 * 11 - 1);
    assert!(used <= 1, "allocated {used} times");
}`,
solution: String.raw`use std::fmt::Write;

fn render(ids: &[u32]) -> String {
    // At most ten digits and one comma for each number.
    let mut out = String::with_capacity(ids.len() * 11);
    for (i, id) in ids.iter().enumerate() {
        if i > 0 {
            out.push(',');
        }
        write!(out, "{id}").expect("writing to a String cannot fail");
    }
    out
}

fn main() {
    println!("{}", render(&[7, 42, 9]));
}
`,
hint: 'Work out the longest possible result before the loop, then format straight into it.',
wrong: [['ids.len() * 11', 'ids.len() * 2']],
snippets: [
{ compiles: true, stdout: '10', code: String.raw`fn main() {
    println!("{}", u32::MAX.to_string().len());
}` }] },

{ id: 'const-generics', bin: 'ch19_09_const_generics', title: 'A number in the type', type: 'code', kind: 'step', difficulty: 7,
body: String.raw`Two buffers of different sizes are two different types, and the compiler will not let you mix them up:

~~~rust
struct Buffer<const N: usize> {
    data: [u8; N],
}

fn send(packet: Buffer<64>) {
    println!("{}", packet.data.len());
}

fn main() {
    send(Buffer { data: [0; 32] });
}
~~~

~~~text
error[E0308]: mismatched types
  --> src/main.rs:10:25
   |
10 |     send(Buffer { data: [0; 32] });
   |                         ^^^^^^^ expected an array with a size of 64, found one with a size of 32
...
~~~

~const N: usize~ is a **const generic** parameter. It stands for a value that is known while compiling. ~Buffer<32>~ and ~Buffer<64>~ are separate types, as ~Vec<u8>~ and ~Vec<u16>~ are. The data sits inline, with no allocation and no length stored beside it.

- Create the buffer with 64 bytes: choose this when the protocol fixes the size.
- Make the function generic, ~fn send<const N: usize>(packet: Buffer<N>)~: choose this when any size is fine.
- Take a slice, ~&[u8]~: choose this when the size is only known while running.

Use const generics when the size is part of the meaning. For most lists a ~Vec~ is simpler, and each new size adds no extra compiled code.`,
task: ['Noor averages the last few GPS readings of a van', '`Window<N>` keeps the last `N` readings, `push` replaces the oldest when full and `sum` adds them up'],
extra: ['Decide what `Window::<0>` should do'],
starter: String.raw`struct Window<const N: usize> {
    data: [u32; N],
    next: usize,
}

impl<const N: usize> Window<N> {
    const fn new() -> Self {
        Window { data: [0; N], next: 0 }
    }

    fn push(&mut self, value: u32) {
        self.data[self.next] = value;
        self.next += 1;
    }

    fn sum(&self) -> u32 {
        self.data.iter().sum()
    }
}

fn main() {
    let mut w: Window<3> = Window::new();
    for v in [1, 2, 3, 4] {
        w.push(v);
    }
    println!("{}", w.sum());
}
`,
expected: '9',
tests: String.raw`#[test]
fn partial_window() {
    let mut w: Window<4> = Window::new();
    w.push(5);
    w.push(6);
    assert_eq!(w.sum(), 11);
}

#[test]
fn oldest_is_replaced() {
    let mut w: Window<2> = Window::new();
    for v in 1..=5 {
        w.push(v);
    }
    assert_eq!(w.sum(), 9);
}

#[test]
fn can_be_a_constant() {
    const EMPTY: Window<8> = Window::new();
    assert_eq!(EMPTY.sum(), 0);
}`,
solution: String.raw`struct Window<const N: usize> {
    data: [u32; N],
    next: usize,
}

impl<const N: usize> Window<N> {
    const fn new() -> Self {
        Window { data: [0; N], next: 0 }
    }

    fn push(&mut self, value: u32) {
        self.data[self.next] = value;
        self.next = (self.next + 1) % N;
    }

    fn sum(&self) -> u32 {
        self.data.iter().sum()
    }
}

fn main() {
    let mut w: Window<3> = Window::new();
    for v in [1, 2, 3, 4] {
        w.push(v);
    }
    println!("{}", w.sum());
}
`,
hint: 'The write position has to come back to the start after the last slot.',
wrong: [['(self.next + 1) % N', '(self.next + 1).min(N - 1)']],
snippets: [
{ compiles: false, errorCode: 'E0308', code: String.raw`struct Buffer<const N: usize> {
    data: [u8; N],
}

fn send(packet: Buffer<64>) {
    println!("{}", packet.data.len());
}

fn main() {
    send(Buffer { data: [0; 32] });
}` }] },

{ id: 'const-impl', bin: 'ch19_10_const_impl', title: 'One impl for every size', type: 'code', kind: 'step', difficulty: 7,
body: String.raw`A type may take several const parameters, and one ~impl~ block serves every size:

~~~rust
struct Matrix<const R: usize, const C: usize> {
    cells: [[i32; C]; R],
}

impl<const R: usize, const C: usize> Matrix<R, C> {
    fn transpose(&self) -> Matrix<C, R> {
        Matrix { cells: std::array::from_fn(|c| std::array::from_fn(|r| self.cells[r][c])) }
    }
}

fn main() {
    let m = Matrix { cells: [[1, 2, 3], [4, 5, 6]] };
    let t = m.transpose();
    println!("{:?}", t.cells); // [[1, 4], [2, 5], [3, 6]]
}
~~~

The return type ~Matrix<C, R>~ states that rows and columns change places. A caller that expected the old shape would not compile. ~from_fn~ builds each array by calling a closure with the index.

The compiler generates code for each size that your program uses, as it does for type parameters. Because ~R~ and ~C~ are constants in that code, loops over them can often be unrolled.

Arrays in the standard library use this feature. ~[u8; 4]~ and ~[u8; 8]~ both have ~Debug~ and comparison because those traits are written once, over ~const N~.

A type such as ~Matrix<2, 3>~ also documents itself. A reader learns the shape from the signature, with no comment and no check inside the function body.`,
task: ['A shelf rack is a grid of parcel counts, and Mara wants one total per row', 'Write `row_totals` so that it returns an array with one sum for each row'],
starter: String.raw`struct Rack<const R: usize, const C: usize> {
    cells: [[u32; C]; R],
}

impl<const R: usize, const C: usize> Rack<R, C> {
    fn row_totals(&self) -> [u32; R] {
        [0; R]
    }
}

fn main() {
    let rack = Rack { cells: [[1, 2], [3, 4]] };
    println!("{:?}", rack.row_totals());
}
`,
tests: String.raw`#[test]
fn one_total_per_row() {
    let rack = Rack { cells: [[1, 2, 3], [4, 5, 6]] };
    assert_eq!(rack.row_totals(), [6, 15]);
}

#[test]
fn empty_rows_total_zero() {
    let rack: Rack<2, 0> = Rack { cells: [[], []] };
    assert_eq!(rack.row_totals(), [0, 0]);
}`,
solution: String.raw`struct Rack<const R: usize, const C: usize> {
    cells: [[u32; C]; R],
}

impl<const R: usize, const C: usize> Rack<R, C> {
    fn row_totals(&self) -> [u32; R] {
        std::array::from_fn(|r| self.cells[r].iter().sum())
    }
}

fn main() {
    let rack = Rack { cells: [[1, 2], [3, 4]] };
    println!("{:?}", rack.row_totals());
}
`,
hint: '`std::array::from_fn` hands your closure the row index.',
wrong: [['self.cells[r].iter()', 'self.cells[0].iter()']],
snippets: [
{ compiles: true, stdout: '[[1, 4], [2, 5], [3, 6]]', code: String.raw`struct Matrix<const R: usize, const C: usize> {
    cells: [[i32; C]; R],
}

impl<const R: usize, const C: usize> Matrix<R, C> {
    fn transpose(&self) -> Matrix<C, R> {
        Matrix { cells: std::array::from_fn(|c| std::array::from_fn(|r| self.cells[r][c])) }
    }
}

fn main() {
    let m = Matrix { cells: [[1, 2, 3], [4, 5, 6]] };
    let t = m.transpose();
    println!("{:?}", t.cells);
}` }] },

{ id: 'const-fn', bin: 'ch19_11_const_fn', title: 'Work done by the compiler', type: 'code', kind: 'step', difficulty: 7,
body: String.raw`A ~const fn~ may be run while compiling, when it is used in a place that needs a constant, such as an array length:

~~~rust
const fn kib(n: usize) -> usize {
    n * 1024
}

const LIMIT: usize = kib(4);

fn main() {
    let block = [0u8; kib(1)];
    println!("{LIMIT} {}", block.len()); // 4096 1024
}
~~~

The same function can also be called while running. Not everything is allowed inside: you cannot call an ordinary function there. A ~const~ block can check a rule at build time, as in ~const { assert!(N > 0) }~.

Constants are useful for protocol limits, table sizes and lookup tables. A table computed in a ~const fn~ costs nothing at start-up, and the value lives in the program file.

~const~ differs from ~static~. A constant is copied into each place that uses it, while a static has one address. Reach for ~static~ only when that address matters, as with a shared atomic counter.

~~~predict
~const BAD: u8 = 200 + 100;~ is never used. Does the program compile?
---
It does not. Constants are worked out while compiling, and the overflow is reported as an error.
~~~`,
task: ['The locker wall has a fixed layout, so its slot count belongs in the type of an array', 'Fix `slot_count` so that `empty_wall` compiles'],
starterError: 'E0015',
starter: String.raw`fn slot_count(columns: usize, rows: usize) -> usize {
    columns * rows
}

const SLOTS: usize = slot_count(6, 4);

fn empty_wall() -> [bool; SLOTS] {
    [false; SLOTS]
}

fn main() {
    println!("{}", empty_wall().len());
}
`,
tests: String.raw`#[test]
fn the_wall_has_every_slot() {
    assert_eq!(empty_wall().len(), 24);
}

#[test]
fn works_while_running_too() {
    let columns = std::hint::black_box(3);
    assert_eq!(slot_count(columns, 5), 15);
}`,
solution: String.raw`const fn slot_count(columns: usize, rows: usize) -> usize {
    columns * rows
}

const SLOTS: usize = slot_count(6, 4);

fn empty_wall() -> [bool; SLOTS] {
    [false; SLOTS]
}

fn main() {
    println!("{}", empty_wall().len());
}
`,
hint: 'One keyword lets the compiler run the function.',
wrong: [['columns * rows', 'columns + rows']],
snippets: [
{ compiles: true, stdout: '4096 1024', code: String.raw`const fn kib(n: usize) -> usize {
    n * 1024
}

const LIMIT: usize = kib(4);

fn main() {
    let block = [0u8; kib(1)];
    println!("{LIMIT} {}", block.len());
}` }] },

{ id: 'borrowed-params', bin: 'ch19_12_borrowed_params', title: 'Ask for little, give ownership', type: 'code', kind: 'step', difficulty: 6,
body: String.raw`What you make public is a promise. Parameters should ask for as little as possible. ~&str~ accepts a literal, a ~String~ and a part of either. ~&[T]~ accepts arrays and vectors. Return values usually give ownership, so the caller has no lifetime to manage.

~~~rust
fn slug(title: &str) -> String {
    title.to_lowercase().replace(' ', "-")
}

fn main() {
    let owned = String::from("Hello World");
    println!("{} {}", slug(&owned), slug("A B"));
}
~~~

Take a ~String~ by value only when you will keep it. Then a caller who already owns one can hand it over without a copy.

A ~&String~ parameter works for a ~String~ and refuses a literal, so it promises less than ~&str~ for no gain.

The same thinking applies to generics. ~impl AsRef<Path>~ accepts more caller types for a file name, and ~impl IntoIterator~ accepts vectors, arrays and chains. Use them where callers gain, and remember that each one makes the signature harder to read.

A good check is to write the calls you expect before you write the function. Include a literal, an owned value and a part of a longer string. A signature that makes one of them awkward asks for too much.`,
task: ['Pim builds tracking page addresses from text of every kind', 'Change `page_path` so that callers can pass a literal or a `&String`, and keep the returned value owned'],
starterError: 'E0308',
starter: String.raw`fn page_path(code: String) -> String {
    format!("/track/{}", code.to_lowercase())
}

fn main() {
    println!("{}", page_path(String::from("CL-1")));
}
`,
tests: String.raw`#[test]
fn accepts_literals_and_strings() {
    let owned = String::from("CL-4821");
    assert_eq!(page_path("LOC-17"), "/track/loc-17");
    assert_eq!(page_path(&owned), "/track/cl-4821");
    assert_eq!(page_path(&owned[3..]), "/track/4821");
    assert_eq!(owned.len(), 7);
}`,
solution: String.raw`fn page_path(code: &str) -> String {
    format!("/track/{}", code.to_lowercase())
}

fn main() {
    println!("{}", page_path("CL-1"));
}
`,
hint: 'The function only reads the text, so it does not need to own it.',
wrong: [['/track/', 'track/']],
snippets: [
{ compiles: true, stdout: 'hello-world a-b', code: String.raw`fn slug(title: &str) -> String {
    title.to_lowercase().replace(' ', "-")
}

fn main() {
    let owned = String::from("Hello World");
    println!("{} {}", slug(&owned), slug("A B"));
}` }] },

{ id: 'api-design', bin: 'ch19_13_room_to_grow', title: 'Leaving room to grow', type: 'quiz', kind: 'step', difficulty: 6,
body: String.raw`A library adds one variant to an enum in a small release, and code that used it stops compiling:

~~~rust
enum Error {
    NotFound,
    Denied,
    Timeout,
}

fn explain(e: Error) -> &'static str {
    match e {
        Error::NotFound => "missing",
        Error::Denied => "no access",
    }
}

fn main() {
    println!("{}", explain(Error::Timeout));
}
~~~

~~~text
error[E0004]: non-exhaustive patterns: ${'`'}Error::Timeout${'`'} not covered
  --> src/main.rs:8:11
   |
 8 |     match e {
   |           ^ pattern ${'`'}Error::Timeout${'`'} not covered
...
~~~

- Add an arm for the new variant: choose this inside your own crate, where the error is a helpful list of places to update.
- Publish the enum with ~#[non_exhaustive]~ from the start: choose this for errors and kinds that are likely to grow.

The attribute tells users of your crate that more variants may come. Their ~match~ must have a ~_~ arm. On a struct, it stops them from building it field by field. It has no effect inside the defining crate, so you keep the check for yourself.

Private fields do the same job: add a constructor and accessor methods, and you may change the inside later. Derive ~Debug~ on public data, and ~Clone~ and ~PartialEq~ when they make sense. Users cannot add them, because of the orphan rule.

Make public as little as you can. Adding is easy later, and removing is not.`,
question: 'What does `#[non_exhaustive]` force on other crates?',
options: ['To handle every variant by name', 'To add a fallback arm when they match', 'To clone the value', 'To use an unsafe block'],
answer: 1,
explain: 'The `_` arm covers variants that do not exist yet.',
why: ['They cannot, because the list may grow.', null, 'It has nothing to do with ownership.', 'It is a compile time rule only.'],
more: [
{ question: 'Which parameter type accepts the most callers for text you only read?', options: ['`String`', '`&String`', '`&str`', '`&mut String`'], answer: 2, explain: '`&String` coerces to `&str`, and literals are `&str` already.', why: ['Callers would have to give up or clone their value.', 'A literal does not fit.', null, 'It demands a mutable `String`.'] }],
snippets: [
{ compiles: false, errorCode: 'E0004', code: String.raw`enum Error {
    NotFound,
    Denied,
    Timeout,
}

fn explain(e: Error) -> &'static str {
    match e {
        Error::NotFound => "missing",
        Error::Denied => "no access",
    }
}

fn main() {
    println!("{}", explain(Error::Timeout));
}` }] },

{ id: 'must-use', bin: 'ch19_20_must_use', title: 'Warnings that guide callers', type: 'code', kind: 'step', difficulty: 5,
body: String.raw`A caller expects ~add_tape~ to change the weight. It returns a new number instead, and the call below throws that number away:

~~~rust
fn seal(sack: u32) -> Result<u32, String> {
    Ok(sack)
}

#[must_use = "the new weight is returned, the old one is unchanged"]
fn add_tape(grams: u32) -> u32 {
    grams + 5
}

fn main() {
    let grams = 200;
    add_tape(grams);
    seal(7);
    println!("{grams}");
}
~~~

~~~text
warning: unused return value of ${'`'}add_tape${'`'} that must be used
...
   = note: the new weight is returned, the old one is unchanged
...
warning: unused ${'`'}Result${'`'} that must be used
...
~~~

~#[must_use]~ goes on a function or a type, and the text after ~=~ appears in the warning. ~Result~ already carries it, which is why ignoring an error is noticed. When you do mean to drop a value, write ~let _ = seal(7);~ so that a reader sees the choice.

Renaming a public function breaks its callers. Keep the old name for a while, mark it ~#[deprecated(since = "2.0.0", note = "...")]~, and let the note name the replacement. Each use then warns and the code still builds.

A lint can be silenced where you have a reason. ~#[allow(deprecated)]~ hides the warning for good. ~#[expect(deprecated)]~ hides it too, and warns you once there is nothing left to hide, so stale exceptions do not pile up.`,
task: ['Callers of `add_fee` drop the total, and `surcharge` is its old name from before version 2.0.0', 'Make an ignored `add_fee` result warn, and mark `surcharge` as deprecated with a note that names `add_fee`', 'The tests turn a missing warning into a compile error'],
starterError: 'this lint expectation is unfulfilled',
starter: String.raw`pub fn add_fee(cents: u64) -> u64 {
    cents + 99
}

pub fn surcharge(cents: u64) -> u64 {
    add_fee(cents)
}

fn main() {
    println!("{}", add_fee(250));
}
`,
expected: '349',
tests: String.raw`#[test]
fn both_names_give_the_total() {
    assert_eq!(add_fee(100), 199);
    #[allow(deprecated)]
    let old = surcharge(1);
    assert_eq!(old, 100);
}

#[test]
#[deny(unfulfilled_lint_expectations)]
fn dropping_the_total_warns() {
    #[expect(unused_must_use)]
    {
        add_fee(100);
    }
}

#[test]
#[deny(unfulfilled_lint_expectations)]
fn the_old_name_warns() {
    #[expect(deprecated)]
    let _ = surcharge(100);
}`,
solution: String.raw`#[must_use = "the total is returned, the argument is unchanged"]
pub fn add_fee(cents: u64) -> u64 {
    cents + 99
}

#[deprecated(since = "2.0.0", note = "use add_fee")]
pub fn surcharge(cents: u64) -> u64 {
    add_fee(cents)
}

fn main() {
    println!("{}", add_fee(250));
}
`,
hint: 'Each of the two functions needs one attribute on the line above it.',
wrong: [['#[must_use = "the total is returned, the argument is unchanged"]\n', ''], ['#[deprecated(since = "2.0.0", note = "use add_fee")]\n', ''], ['    add_fee(cents)\n}', '    cents\n}']],
snippets: [
{ compiles: true, warning: 'unused return value of `add_tape` that must be used', stdout: '200', code: String.raw`fn seal(sack: u32) -> Result<u32, String> {
    Ok(sack)
}

#[must_use = "the new weight is returned, the old one is unchanged"]
fn add_tape(grams: u32) -> u32 {
    grams + 5
}

fn main() {
    let grams = 200;
    add_tape(grams);
    seal(7);
    println!("{grams}");
}` }] },

{ id: 'library-error', bin: 'ch19_14_library_error', title: 'An error callers can match', type: 'code', kind: 'step', difficulty: 7,
body: String.raw`A library error should be an enum or struct that implements ~Display~, ~Debug~ and ~std::error::Error~. Callers can then use ~?~ and still tell the cases apart. Returning ~String~ or ~Box<dyn Error>~ hides the cases.

~~~rust
use std::fmt;

#[derive(Debug, PartialEq)]
#[non_exhaustive]
enum LoadError {
    TooBig(usize),
}

impl fmt::Display for LoadError {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            LoadError::TooBig(n) => write!(f, "file has {n} bytes"),
        }
    }
}

impl std::error::Error for LoadError {}

fn check(len: usize) -> Result<(), Box<dyn std::error::Error>> {
    if len > 10 {
        return Err(LoadError::TooBig(len).into());
    }
    Ok(())
}

fn main() {
    println!("{}", check(99).unwrap_err()); // file has 99 bytes
}
~~~

The attribute ~#[non_exhaustive]~ leaves you free to add cases later, such as a second limit, without breaking the programs that match on this enum.

Carry data in the variant when the caller can act on it: a size, a line number or the name of a missing key. A message alone forces them to read text to learn what happened, and text is not a stable interface.

~Display~ gives the message for people. The empty ~Error~ impl connects your type to ~?~ and to ~Box<dyn Error>~. With many variants this gets repetitive, and the crate thiserror can generate these impls from attributes on the enum.

A caller can match on ~LoadError::TooBig(n)~ and act on the number, and another can simply print it. Keep the message in lower case with no full stop, the usual style, so that it reads well after a prefix.`,
task: ['The settings library reports a bad line with its number', 'Write `Display` so that the two cases read `line 3: missing =` and `line 3: empty key`'],
starter: String.raw`use std::fmt;

#[derive(Debug, PartialEq)]
#[non_exhaustive]
enum ParseError {
    NoEquals(usize),
    EmptyKey(usize),
}

impl fmt::Display for ParseError {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        Ok(())
    }
}

impl std::error::Error for ParseError {}

fn main() {
    println!("{}", ParseError::NoEquals(3));
    println!("{}", ParseError::EmptyKey(3));
}
`,
tests: String.raw`#[test]
fn names_the_line() {
    assert_eq!(ParseError::NoEquals(3).to_string(), "line 3: missing =");
    assert_eq!(ParseError::EmptyKey(12).to_string(), "line 12: empty key");
}

#[test]
fn works_as_a_boxed_error() {
    let e: Box<dyn std::error::Error> = ParseError::EmptyKey(1).into();
    assert_eq!(e.to_string(), "line 1: empty key");
}`,
solution: String.raw`use std::fmt;

#[derive(Debug, PartialEq)]
#[non_exhaustive]
enum ParseError {
    NoEquals(usize),
    EmptyKey(usize),
}

impl fmt::Display for ParseError {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            ParseError::NoEquals(n) => write!(f, "line {n}: missing ="),
            ParseError::EmptyKey(n) => write!(f, "line {n}: empty key"),
        }
    }
}

impl std::error::Error for ParseError {}

fn main() {
    println!("{}", ParseError::NoEquals(3));
    println!("{}", ParseError::EmptyKey(3));
}
`,
hint: 'Match on `self`, and give each arm its own `write!`.',
wrong: [['"line {n}: empty key"', '"line {n}: missing ="']],
snippets: [
{ compiles: true, stdout: 'file has 99 bytes', code: String.raw`use std::fmt;

#[derive(Debug, PartialEq)]
#[non_exhaustive]
enum LoadError {
    TooBig(usize),
}

impl fmt::Display for LoadError {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            LoadError::TooBig(n) => write!(f, "file has {n} bytes"),
        }
    }
}

impl std::error::Error for LoadError {}

fn check(len: usize) -> Result<(), Box<dyn std::error::Error>> {
    if len > 10 {
        return Err(LoadError::TooBig(len).into());
    }
    Ok(())
}

fn main() {
    println!("{}", check(99).unwrap_err());
}` }] },

{ id: 'versions', bin: 'ch19_15_versions', title: 'Version numbers as promises', type: 'quiz', kind: 'step', difficulty: 6,
body: String.raw`**Semantic versioning** reads a version as ~major.minor.patch~, and each part tells users what to expect from an upgrade.

| Change | Example | Number |
| --- | --- | --- |
| Fix that keeps the same interface | correct a rounding bug | patch |
| Addition that old code ignores | a new public function | minor |
| Something that can break a user | remove a public item | major |

From 1.0 on, a breaking change needs a new major version. Below 1.0, Cargo treats a change of the minor number as breaking.

Some breaking changes look harmless. Removing a public item is obvious. Adding a variant to an exhaustive enum breaks every ~match~ on it. Adding a required method to a public trait breaks every type that implements the trait.

~~~predict
You add a new public function to a library. Which number should change?
---
The minor one. Old code still compiles, and there is something new.
~~~

Cargo relies on these rules. When a project asks for version 1.4, a later 1.x release can be picked up by an update with no change to the manifest. A library that breaks its users in a minor release breaks their builds without warning.

Before you publish, list what ~pub~ exposes and decide which items you could still hide.`,
question: 'Which change to a library at version 1.4.0 needs version 2.0.0?',
options: ['Fixing a bug', 'Adding a new function', 'Removing a public function', 'Making a private helper faster'],
answer: 2,
explain: 'Code that called the function would stop compiling.',
why: ['That is a patch.', 'That is a minor change.', null, 'Users cannot tell, apart from speed.'],
more: [
{ question: 'A public trait at version 2.1.0 gains a method with no default body. What is the next version?', options: ['2.1.1', '2.2.0', '3.0.0', 'It may stay 2.1.0'], answer: 2, explain: 'Every existing implementation is now incomplete.', why: ['A patch may not break anyone.', 'A minor release must keep old code compiling.', null, 'A published change needs a new number.'] }] },

{ id: 'publishing', bin: 'ch19_19_publishing', title: 'Publishing a crate', type: 'quiz', kind: 'step', difficulty: 6,
body: String.raw`You want other teams to use the settings parser, so you publish it to crates.io. You need an account and an API token, which ~cargo login~ stores on your machine. The name must be free, and names go to whoever takes them first. The registry also requires a description and a license:

~~~toml
[package]
name = "crateline-settings"
version = "0.1.0"
edition = "2021"
description = "Reads key=value settings files"
license = "MIT OR Apache-2.0"
~~~

Use ~license-file~ in place of ~license~ when your terms are in a file of their own. Two commands let you look before you leap:

| Command | What it shows |
| --- | --- |
| ~cargo package --list~ | every file that would be uploaded |
| ~cargo publish --dry-run~ | whether the package builds, with nothing uploaded |

Treat a published version as **permanent**. You can never overwrite it, so you fix a mistake by publishing a higher version number. The registry lets an owner delete a whole crate in its first 72 hours, and later only if it is hardly used. By then others may have a copy.

~cargo yank --version 0.1.0~ marks a broken version. New lock files no longer pick it, while projects whose lock file already names it keep building. Yanking removes nothing, so anyone can still get the code.

That is why you read the file list every time. A stray key file or a password in a test is public once it is uploaded. Revoke a leaked secret at once, because no Cargo command can take it back.

> Remember: list the files, do a dry run, then publish.`,
question: 'You published a version that contains an API token. What do you do first?',
options: ['Yank the version', 'Publish the same version again without the token', 'Revoke the token', 'Delete the version from crates.io'],
answer: 2,
explain: 'Others may already have the code, so the token has to stop working.',
why: ['A yanked version can still be downloaded.', 'A version number can be used only once.', null, 'Even where a deletion is allowed, someone may already have a copy.'],
more: [
{ question: 'A project has 1.0.1 of your crate in its `Cargo.lock`. You yank 1.0.1. What happens when the project builds?',
options: ['The build fails', 'It builds with 1.0.1 as before', 'Cargo moves it to 1.0.0', 'Cargo removes the dependency'],
answer: 1,
explain: 'A yank keeps existing lock files working.',
why: ['Only new choices of this version are blocked.', null, 'The lock file is followed as written.', 'A yank never edits a project.'] }] },

{ id: 'task-config', bin: 'ch19_16_settings_parser', title: 'A small library surface', type: 'code', kind: 'step', difficulty: 7,
body: String.raw`You are publishing the settings parser. The input has one ~key=value~ pair per line, and other people will call it, so the shape of the types matters as much as the parsing.

Three items are public in spirit:

- ~Settings::parse(text: &str)~ returns a ~Result~
- ~get(key: &str)~ returns ~Option<&str>~
- ~ParseError~ says what went wrong and on which line

The fields stay private. You could later change a ~Vec~ into a ~HashMap~ and no caller would notice. ~get~ returns a borrowed value, an exception to "return owned". The settings already hold the text, so lending it costs nothing.

Start from the caller. Write the three lines that would use your library, then make types that allow exactly those lines: parse, handle the error and get a value.

The rules: lines are counted from 1, blank lines are skipped, spaces around key and value are removed, a line without ~=~ or with an empty key is an error, and a later value wins.

~line.split('=')~ cuts ~url=a?x=1~ into three pieces, and a parser that takes the first two loses data. ~split_once('=')~ cuts at the first one only, and returns ~None~ when there is none. Once a format has quoting, sections or escapes, use a parsing crate.

> Remember: hide the fields, name the errors, and test the public surface.`,
task: ['`Settings::parse` follows the rules above', '`ParseError::NoEquals(line)` and `ParseError::EmptyKey(line)` report the line'],
extra: ['Add `keys()` that returns an iterator over the keys without exposing the list'],
starter: String.raw`use std::fmt;

#[derive(Debug, PartialEq)]
#[non_exhaustive]
enum ParseError {
    NoEquals(usize),
    EmptyKey(usize),
}

impl fmt::Display for ParseError {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        Ok(())
    }
}

impl std::error::Error for ParseError {}

#[derive(Debug)]
struct Settings {
    pairs: Vec<(String, String)>,
}

impl Settings {
    fn parse(text: &str) -> Result<Self, ParseError> {
        Ok(Settings { pairs: Vec::new() })
    }

    fn get(&self, key: &str) -> Option<&str> {
        None
    }
}

fn main() {
    let s = Settings::parse("port = 80\nurl=a?x=1").unwrap();
    println!("{:?} {:?}", s.get("port"), s.get("url"));
}
`,
expected: 'Some("80") Some("a?x=1")',
tests: String.raw`#[test]
fn reads_and_trims() {
    let s = Settings::parse(" a = 1 \n\nb=x=y\n").unwrap();
    assert_eq!(s.get("a"), Some("1"));
    assert_eq!(s.get("b"), Some("x=y"));
    assert_eq!(s.get("c"), None);
}

#[test]
fn later_value_wins() {
    let s = Settings::parse("a=1\na=2").unwrap();
    assert_eq!(s.get("a"), Some("2"));
}

#[test]
fn errors_name_the_line() {
    assert_eq!(Settings::parse("a=1\n\nbad").unwrap_err(), ParseError::NoEquals(3));
    assert_eq!(Settings::parse(" =5").unwrap_err(), ParseError::EmptyKey(1));
    assert_eq!(ParseError::NoEquals(3).to_string(), "line 3: missing =");
    assert_eq!(ParseError::EmptyKey(2).to_string(), "line 2: empty key");
}`,
solution: String.raw`use std::fmt;

#[derive(Debug, PartialEq)]
#[non_exhaustive]
enum ParseError {
    NoEquals(usize),
    EmptyKey(usize),
}

impl fmt::Display for ParseError {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            ParseError::NoEquals(n) => write!(f, "line {n}: missing ="),
            ParseError::EmptyKey(n) => write!(f, "line {n}: empty key"),
        }
    }
}

impl std::error::Error for ParseError {}

#[derive(Debug)]
struct Settings {
    pairs: Vec<(String, String)>,
}

impl Settings {
    fn parse(text: &str) -> Result<Self, ParseError> {
        let mut pairs = Vec::new();
        for (i, line) in text.lines().enumerate() {
            if line.trim().is_empty() {
                continue;
            }
            let (key, value) = line.split_once('=').ok_or(ParseError::NoEquals(i + 1))?;
            if key.trim().is_empty() {
                return Err(ParseError::EmptyKey(i + 1));
            }
            pairs.push((key.trim().to_string(), value.trim().to_string()));
        }
        Ok(Settings { pairs })
    }

    fn get(&self, key: &str) -> Option<&str> {
        self.pairs.iter().rev().find(|(k, _)| k == key).map(|(_, v)| v.as_str())
    }
}

fn main() {
    let s = Settings::parse("port = 80\nurl=a?x=1").unwrap();
    println!("{:?} {:?}", s.get("port"), s.get("url"));
}
`,
hint: 'Number the lines as you walk them, cut each at the first `=`, and think about which duplicate `get` should find.',
wrong: [['self.pairs.iter().rev()', 'self.pairs.iter()']] }
],

challenges: [
{ id: 'top-n', bin: 'ch19_17_top_n', title: 'The heaviest few', type: 'code', kind: 'challenge', difficulty: 8,
body: String.raw`The depot display shows the heaviest parcels of the day with no heap allocation. Build ~Heaviest<N>~, which keeps the ~N~ largest weights seen so far, largest first.

~~~rust
fn add(&mut self, grams: u32) -> Option<u32>
fn top(&self) -> &[u32]
~~~

~add~ returns the weight that does **not** stay: ~None~ while there is room, else the smallest of the old weights and the new one. ~top~ returns only the weights held. ~N~ may be 0, and then every weight is returned.

~~~text
N = 2: add 5 gives None, add 9 gives None
add 7 gives Some(5), top is [9, 7]
~~~`,
starter: String.raw`struct Heaviest<const N: usize> {
    data: [u32; N],
    len: usize,
}

impl<const N: usize> Heaviest<N> {
    const fn new() -> Self {
        Heaviest { data: [0; N], len: 0 }
    }

    fn add(&mut self, grams: u32) -> Option<u32> {
        todo!()
    }

    fn top(&self) -> &[u32] {
        todo!()
    }
}

fn main() {
    let mut h: Heaviest<2> = Heaviest::new();
    println!("{:?} {:?}", h.add(5), h.top());
}
`,
tests: String.raw`#[test]
fn keeps_largest_first() {
    let mut h: Heaviest<3> = Heaviest::new();
    for g in [4, 9, 1] {
        assert_eq!(h.add(g), None);
    }
    assert_eq!(h.top(), [9, 4, 1]);
}

#[test]
fn evicts_the_smallest() {
    let mut h: Heaviest<2> = Heaviest::new();
    h.add(5);
    h.add(9);
    assert_eq!(h.add(7), Some(5));
    assert_eq!(h.top(), [9, 7]);
}

#[test]
fn a_light_one_bounces_off() {
    let mut h: Heaviest<2> = Heaviest::new();
    h.add(5);
    h.add(9);
    assert_eq!(h.add(1), Some(1));
    assert_eq!(h.top(), [9, 5]);
}

#[test]
fn partly_filled_shows_only_held() {
    let mut h: Heaviest<8> = Heaviest::new();
    h.add(0);
    assert_eq!(h.top(), [0]);
}

#[test]
fn duplicates_are_kept() {
    let mut h: Heaviest<3> = Heaviest::new();
    for g in [5, 5, 5] {
        h.add(g);
    }
    assert_eq!(h.add(5), Some(5));
    assert_eq!(h.top(), [5, 5, 5]);
}

#[test]
fn size_zero_returns_everything() {
    let mut h: Heaviest<0> = Heaviest::new();
    assert_eq!(h.add(3), Some(3));
    assert!(h.top().is_empty());
}`,
solution: String.raw`struct Heaviest<const N: usize> {
    data: [u32; N],
    len: usize,
}

impl<const N: usize> Heaviest<N> {
    const fn new() -> Self {
        Heaviest { data: [0; N], len: 0 }
    }

    fn add(&mut self, grams: u32) -> Option<u32> {
        let mut carry = grams;
        for slot in &mut self.data[..self.len] {
            if carry > *slot {
                std::mem::swap(slot, &mut carry);
            }
        }
        if self.len < N {
            self.data[self.len] = carry;
            self.len += 1;
            None
        } else {
            Some(carry)
        }
    }

    fn top(&self) -> &[u32] {
        &self.data[..self.len]
    }
}

fn main() {
    let mut h: Heaviest<2> = Heaviest::new();
    println!("{:?} {:?}", h.add(5), h.top());
}
`,
hint: 'Walk the held weights and swap whenever the one in your hand is larger. What is left in your hand goes to the end or back to the caller.',
wrong: [['if self.len < N {', 'if self.len + 1 < N {']] },

{ id: 'grouped-report', bin: 'ch19_18_grouped_report', title: 'A report with no allocations', type: 'code', kind: 'challenge', difficulty: 8,
body: String.raw`The scale sends the day's parcels every second, so the report must reuse its buffer. Your job is to write ~report(out, parcels)~. It replaces the content of ~out~ with one line per parcel, ~CODE GRAMS~, then a last line ~total N~. Lines end with a newline. A parcel over 1000 grams gets ~ heavy~ after the number. The total is a ~u64~.

~~~rust
fn report(out: &mut String, parcels: &[(&str, u32)])
~~~

~~~text
[("CL-1", 250), ("CL-2", 1200)] gives
CL-1 250
CL-2 1200 heavy
total 1450
~~~

When ~out~ already has enough capacity, ~report~ must not allocate at all.`,
starter: String.raw`fn report(out: &mut String, parcels: &[(&str, u32)]) {
    todo!()
}

fn main() {
    let mut out = String::new();
    report(&mut out, &[("CL-1", 250)]);
    print!("{out}");
}
`,
tests: String.raw`use std::alloc::{GlobalAlloc, Layout, System};
use std::cell::Cell;

thread_local! {
    static COUNT: Cell<usize> = const { Cell::new(0) };
}

struct Counting;

// SAFETY: every call is passed on to the system allocator unchanged.
unsafe impl GlobalAlloc for Counting {
    unsafe fn alloc(&self, layout: Layout) -> *mut u8 {
        let _ = COUNT.try_with(|c| c.set(c.get() + 1));
        unsafe { System.alloc(layout) }
    }
    unsafe fn dealloc(&self, ptr: *mut u8, layout: Layout) {
        unsafe { System.dealloc(ptr, layout) }
    }
}

#[global_allocator]
static GLOBAL: Counting = Counting;

fn run(parcels: &[(&str, u32)]) -> String {
    let mut out = String::new();
    report(&mut out, parcels);
    out
}

#[test]
fn lists_each_parcel_and_the_total() {
    assert_eq!(run(&[("CL-1", 250), ("CL-2", 300)]), "CL-1 250\nCL-2 300\ntotal 550\n");
}

#[test]
fn marks_heavy_parcels() {
    assert_eq!(run(&[("a", 1001)]), "a 1001 heavy\ntotal 1001\n");
}

#[test]
fn a_thousand_grams_is_not_heavy() {
    assert_eq!(run(&[("a", 1000)]), "a 1000\ntotal 1000\n");
}

#[test]
fn an_empty_day_has_only_the_total() {
    assert_eq!(run(&[]), "total 0\n");
}

#[test]
fn replaces_old_content() {
    let mut out = String::from("stale");
    report(&mut out, &[]);
    assert_eq!(out, "total 0\n");
}

#[test]
fn large_totals_do_not_overflow() {
    assert!(run(&[("a", u32::MAX), ("b", u32::MAX)]).ends_with("total 8589934590\n"));
}

#[test]
fn does_not_allocate_with_enough_room() {
    let parcels = [("CL-4821", 1500), ("LOC-17", 20)];
    let mut out = String::with_capacity(200);
    let before = COUNT.with(Cell::get);
    report(&mut out, &parcels);
    let used = COUNT.with(Cell::get) - before;
    assert_eq!(used, 0, "allocated {used} times");
}`,
solution: String.raw`use std::fmt::Write;

fn report(out: &mut String, parcels: &[(&str, u32)]) {
    out.clear();
    let mut total = 0u64;
    for &(code, grams) in parcels {
        let mark = if grams > 1000 { " heavy" } else { "" };
        writeln!(out, "{code} {grams}{mark}").expect("writing to a String cannot fail");
        total += u64::from(grams);
    }
    writeln!(out, "total {total}").expect("writing to a String cannot fail");
}

fn main() {
    let mut out = String::new();
    report(&mut out, &[("CL-1", 250)]);
    print!("{out}");
}
`,
hint: 'Format straight into the buffer. `writeln!` works like `write!` and adds the newline.',
wrong: [['out.clear();', '']] }
]
} satisfies Chapter;
