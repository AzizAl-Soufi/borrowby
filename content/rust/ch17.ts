import type { Chapter } from '../../src/lib/course/types.ts';

export default {
id: 'ch17', title: 'Async from the inside', summary: 'Futures, polling and wakers, built by hand with the standard library.',
lessons: [

{ id: 'lazy-futures', bin: 'ch17_01_lazy_futures', title: 'A future does nothing yet', type: 'quiz', kind: 'step', difficulty: 5,
body: String.raw`The courier app will ask many lockers for their status at once, so Noor wants it written with ~async~. Predict what this prints:

~~~rust
async fn fetch() -> u32 {
    println!("fetching");
    7
}

fn main() {
    let job = fetch();
    println!("end of main");
    drop(job);
}
~~~

Only ~end of main~ appears. The function was called, and its body never ran.

An ~async fn~ does not run when you call it. It returns a **future**: a value that describes work and keeps track of how far the work has come. Here ~fetch()~ gives something that implements ~Future<Output = u32>~.

Nothing happens until someone **polls** the future, which means asking it to make progress. Iterators are lazy in the same way, with a consumer that pulls items. For futures, an **executor**, a loop that polls them, drives them to the end.

In JavaScript, calling an ~async~ function starts it at once and hands you a promise. In Go, ~go f()~ starts a goroutine. A Rust future is closer to a closure that has not been called.

Laziness has a useful side. You can build a future, store it in a list, wrap it in a time limit or throw it away, all before any work starts. Cancelling is the same act as dropping: a dropped future is never polled again, so it stops at its last pause.

~~~predict
~let a = fetch(); let b = fetch();~ and neither is awaited. How many times does ~fetching~ print?
---
It never prints. Two plans were made, and neither was carried out.
~~~

> Remember: calling an async function makes a future, and polling it runs the code.`,
question: 'What does this print?',
code: 'let a = hello();\nprintln!("done");\ndrop(a);',
options: ['`hello`, then `done`', '`done`', '`done`, then `hello`', 'Nothing'],
answer: 1,
explain: 'The future is created and dropped without being polled.',
why: ['The call does not run the body.', null, 'Dropping a future does not run it.', '`done` is printed by ordinary code.'],
snippets: [
{ compiles: true, stdout: 'end of main', code: String.raw`async fn fetch() -> u32 {
    println!("fetching");
    7
}

fn main() {
    let job = fetch();
    println!("end of main");
    drop(job);
}` },
{ compiles: true, stdout: 'done', code: String.raw`async fn hello() {
    println!("hello");
}

fn main() {
    let a = hello();
    println!("done");
    drop(a);
}` }] },

{ id: 'await', bin: 'ch17_02_await', title: 'Running a future with await', type: 'code', kind: 'step', difficulty: 5,
body: String.raw`Inside an async function, ~.await~ runs another future as part of the current one:

~~~rust
async fn price() -> u32 {
    40
}

async fn total() -> u32 {
    let p = price().await;
    p + 2
}

fn main() {
    drop(total());
}
~~~

~total~ still does nothing in this ~main~, because nobody polls it. The ~.await~ inside only takes effect when ~total~ is being polled.

~.await~ is also the point where a function may pause. If ~price~ were waiting for a network reply, ~total~ would step aside and let other futures run on the same thread. That is why async code suits servers with many connections that mostly wait.

Now forget the ~.await~ on a call whose result you ignore:

~~~rust
async fn save() {
    println!("saved");
}

async fn run() {
    save();
}

fn main() {
    drop(run());
}
~~~

~~~text
warning: unused implementer of ${'`'}Future${'`'} that must be used
 --> src/main.rs:6:5
  |
6 |     save();
  |     ^^^^^^
  |
  = note: futures do nothing unless you ${'`'}.await${'`'} or poll them
...
~~~

The call builds a future and throws it away, so nothing is saved. The compiler only warns.

- Write ~save().await;~: choose this when the work must finish before the next line.
- Hand the future to the executor as a separate task, with ~tokio::spawn~ in Tokio: choose this when it should run alongside.

Treat this warning as an error. A missing ~.await~ is a silent loss of work.`,
task: ['Idris adds a fee to the price of a shipment, and a note is written for the audit', 'Fix `total` so that it compiles and the note reaches the log'],
starterError: 'E0369',
starter: String.raw`async fn price() -> u32 {
    40
}

async fn note(log: &mut Vec<String>) {
    log.push(String::from("priced"));
}

async fn total(log: &mut Vec<String>) -> u32 {
    let sum = price() + 2;
    note(log);
    sum
}

fn main() {
    let mut log = Vec::new();
    drop(total(&mut log));
}
`,
tests: String.raw`use std::task::{Context, Poll, Waker};

#[test]
fn adds_the_fee_and_writes_the_note() {
    let mut log = Vec::new();
    {
        let mut job = std::pin::pin!(total(&mut log));
        let mut cx = Context::from_waker(Waker::noop());
        assert_eq!(std::future::Future::poll(job.as_mut(), &mut cx), Poll::Ready(42));
    }
    assert_eq!(log, ["priced"]);
}`,
solution: String.raw`async fn price() -> u32 {
    40
}

async fn note(log: &mut Vec<String>) {
    log.push(String::from("priced"));
}

async fn total(log: &mut Vec<String>) -> u32 {
    let sum = price().await + 2;
    note(log).await;
    sum
}

fn main() {
    let mut log = Vec::new();
    drop(total(&mut log));
}
`,
hint: 'Both calls hand you a future, and only one of the two mistakes stops the compiler.',
wrong: [['note(log).await;', 'drop(note(log));']],
snippets: [
{ compiles: true, code: String.raw`async fn price() -> u32 {
    40
}

async fn total() -> u32 {
    let p = price().await;
    p + 2
}

fn main() {
    drop(total());
}` },
{ compiles: true, warning: 'must be used', code: String.raw`async fn save() {
    println!("saved");
}

async fn run() {
    save();
}

fn main() {
    drop(run());
}` }] },

{ id: 'async-edge', bin: 'ch17_03_async_edge', title: 'Where async meets ordinary code', type: 'quiz', kind: 'step', difficulty: 5,
body: String.raw`You cannot use ~.await~ in a plain function:

~~~rust
async fn pause() {}

fn main() {
    pause().await;
}
~~~

~~~text
error[E0728]: ${'`'}await${'`'} is only allowed inside ${'`'}async${'`'} functions and blocks
 --> src/main.rs:4:13
  |
3 | fn main() {
  | --------- this is not ${'`'}async${'`'}
4 |     pause().await;
  |             ^^^^^ only allowed inside ${'`'}async${'`'} functions and blocks
...
~~~

~.await~ needs something that can pause and be resumed, and a plain function cannot.

- Make the caller ~async~: choose this when its caller can await it too.
- Hand the future to an executor, with a function often named ~block_on~: choose this at the edge of your program, where async code meets ordinary code.

The language gives you ~async~, ~.await~ and the ~Future~ trait. The standard library has **no executor**. Programs usually take one from a library, and **Tokio** is the common choice. Its ~#[tokio::main]~ attribute creates a runtime and polls your ~main~ future on it, so the attribute does the second job for you. A smaller choice is smol. Older articles also use async-std, which is discontinued and names smol as its replacement.

An executor is less mysterious than it sounds. It calls a method on your future until the future reports that it is done. In the steps ahead you write a small executor yourself, so the library holds no mystery.`,
question: 'Which part of the standard library runs futures for you?',
options: ['`std::thread`', 'The `Future` trait', 'The `main` function', 'None, so you need an executor from a library or your own code'],
answer: 3,
explain: 'The language defines futures and leaves the executor to others.',
why: ['Threads run closures, not futures.', 'The trait only describes how to poll.', 'A plain `main` polls nothing.', null],
more: [
{ question: 'What does `.await` do?', options: ['Starts a new thread', 'Blocks the thread until the future is done', 'Drives a future as part of the current one, pausing here if needed', 'Converts a value into a future'], answer: 2, explain: 'It is the only place where an async function can pause.', why: ['No thread is created.', 'It lets the current task step aside.', null, 'It goes the other way, from a future to its output.'] }],
snippets: [
{ compiles: false, errorCode: 'E0728', code: String.raw`async fn pause() {}

fn main() {
    pause().await;
}` }] },

{ id: 'state-machine', bin: 'ch17_04_state_machine', title: 'What a future stores', type: 'quiz', kind: 'step', difficulty: 6,
body: String.raw`Two async functions both return a ~u8~. One keeps a large buffer alive across an ~.await~, and that changes its size:

~~~rust
async fn pause() {}

async fn small() -> u8 {
    let buffer = [1u8; 1000];
    let first = buffer[0];
    pause().await;
    first
}

async fn large() -> u8 {
    let buffer = [1u8; 1000];
    pause().await;
    buffer[0]
}

fn main() {
    println!("{}", size_of_val(&small()) < 100); // true
    println!("{}", size_of_val(&large()) >= 1000); // true
}
~~~

The compiler turns each async function into an enum with one variant for each place where it can stop. The variant stores the variables needed later. This is a **state machine**. For ~large~ the states are: not started, waiting at the ~.await~, and finished. The waiting state must keep ~buffer~, while ~small~ only needs ~first~.

![Each await is a state. The state holds what the code after it still needs.](fig:future-states)

No stack is kept for a paused future. Everything it needs is inside the value, so ten thousand waiting futures cost ten thousand values. A thread, by comparison, reserves a whole stack.

The futures nest. When ~large~ awaits ~pause()~, that future is stored inside the waiting state of ~large~. A chain of ten calls becomes one value that contains the next. Only the outermost future may need an allocation, when a runtime boxes it as a task.

In VS Code, change the buffer to 5000 bytes and print the size.`,
question: 'Where does a paused future keep its local variables?',
options: ['On a stack of its own', 'Inside the future value', 'In thread-local storage', 'In a global table'],
answer: 1,
explain: 'The compiler generates fields for them in the state.',
why: ['Rust futures have no private stack.', null, 'The future may move between threads.', 'There is no such table.'],
more: [
{ question: 'What does this print?', code: 'let f = keep();\nprintln!("{}", size_of_val(&f) >= 64);', options: ['`true`', '`false`', 'A compile error', '`64`'], answer: 0, explain: 'The future is at least as large as what it keeps across `.await`.', why: [null, '`data` is read after the pause, so it is stored.', 'The size of a future is known while compiling.', 'The comparison gives a `bool`.'] }],
snippets: [
{ compiles: true, stdout: 'true\ntrue', code: String.raw`async fn pause() {}

async fn small() -> u8 {
    let buffer = [1u8; 1000];
    let first = buffer[0];
    pause().await;
    first
}

async fn large() -> u8 {
    let buffer = [1u8; 1000];
    pause().await;
    buffer[0]
}

fn main() {
    println!("{}", size_of_val(&small()) < 100);
    println!("{}", size_of_val(&large()) >= 1000);
}` },
{ compiles: true, stdout: 'true', code: String.raw`async fn pause() {}

async fn keep() -> u8 {
    let data = [0u8; 64];
    pause().await;
    data[0]
}

fn main() {
    let f = keep();
    println!("{}", size_of_val(&f) >= 64);
    drop(f);
}` }] },

{ id: 'hand-machine', bin: 'ch17_05_hand_machine', title: 'A state machine by hand', type: 'code', kind: 'step', difficulty: 5,
body: String.raw`Here is what the compiler builds, without the async syntax. Each call to ~step~ runs up to the next pause:

~~~rust
enum Greet {
    Start,
    Waiting { name: String },
    Done,
}

impl Greet {
    fn step(&mut self) -> Option<String> {
        match std::mem::replace(self, Greet::Done) {
            Greet::Start => {
                *self = Greet::Waiting { name: String::from("Ada") };
                None
            }
            Greet::Waiting { name } => Some(format!("hi {name}")),
            Greet::Done => None,
        }
    }
}

fn main() {
    let mut g = Greet::Start;
    println!("{:?}", g.step()); // None
    println!("{:?}", g.step()); // Some("hi Ada")
}
~~~

~name~ lives in the variant between the two calls. ~mem::replace~ takes the old state out and leaves ~Done~ behind, so you own the fields of the old variant. Then you write the next state back, if there is one.

A variable that is created and dropped before the first pause never enters a later variant. Nothing after the pause needs it, so no state has to hold it.

Watch the last arm too. Calling ~step~ on a finished machine must be harmless here, so ~Done~ returns ~None~ and stays ~Done~.

The enum makes wrong states hard to express. A finished machine holds no name, so it cannot greet twice. You get the same safety in async code without writing any of it.`,
task: ['A locker scan has two stages: the first call records the parcel code, the second confirms it', 'Write `step`: from `Start` store the code and return `None`, from `Waiting` return `Some("CL-1 stored")`, and after that always `None`'],
starter: String.raw`enum Scan {
    Start(String),
    Waiting(String),
    Done,
}

impl Scan {
    fn step(&mut self) -> Option<String> {
        match std::mem::replace(self, Scan::Done) {
            Scan::Start(code) => None,
            Scan::Waiting(code) => None,
            Scan::Done => None,
        }
    }
}

fn main() {
    let mut s = Scan::Start(String::from("CL-1"));
    println!("{:?}", s.step());
    println!("{:?}", s.step());
}
`,
tests: String.raw`#[test]
fn confirms_on_the_second_call() {
    let mut s = Scan::Start("CL-7".to_string());
    assert_eq!(s.step(), None);
    assert_eq!(s.step(), Some("CL-7 stored".to_string()));
    assert_eq!(s.step(), None);
    assert!(matches!(s, Scan::Done));
}`,
solution: String.raw`enum Scan {
    Start(String),
    Waiting(String),
    Done,
}

impl Scan {
    fn step(&mut self) -> Option<String> {
        match std::mem::replace(self, Scan::Done) {
            Scan::Start(code) => {
                *self = Scan::Waiting(code);
                None
            }
            Scan::Waiting(code) => Some(format!("{code} stored")),
            Scan::Done => None,
        }
    }
}

fn main() {
    let mut s = Scan::Start(String::from("CL-1"));
    println!("{:?}", s.step());
    println!("{:?}", s.step());
}
`,
hint: 'The arm for the first stage has to write the next state back into `*self`.',
wrong: [['*self = Scan::Waiting(code);', '*self = Scan::Start(code);']],
snippets: [
{ compiles: true, stdout: 'None\nSome("hi Ada")', code: String.raw`enum Greet {
    Start,
    Waiting { name: String },
    Done,
}

impl Greet {
    fn step(&mut self) -> Option<String> {
        match std::mem::replace(self, Greet::Done) {
            Greet::Start => {
                *self = Greet::Waiting { name: String::from("Ada") };
                None
            }
            Greet::Waiting { name } => Some(format!("hi {name}")),
            Greet::Done => None,
        }
    }
}

fn main() {
    let mut g = Greet::Start;
    println!("{:?}", g.step());
    println!("{:?}", g.step());
}` }] },

{ id: 'async-recursion', bin: 'ch17_06_async_recursion', title: 'Recursion and Send', type: 'code', kind: 'step', difficulty: 6,
tip: "Do not hold a guard of `std::sync::Mutex` across an `.await`. Take what you need, let the guard drop, and then pause. Source: Clippy documentation, await_holding_lock.",
body: String.raw`The state machine explains two errors you will meet. The first appears when an async function calls itself:

~~~rust
async fn hops(n: u32) -> u32 {
    if n == 0 {
        return 0;
    }
    hops(n - 1).await + 1
}

fn main() {
    drop(hops(3));
}
~~~

~~~text
error[E0733]: recursion in an async fn requires boxing
 --> src/main.rs:1:1
  |
1 | async fn hops(n: u32) -> u32 {
  | ^^^^^^^^^^^^^^^^^^^^^^^^^^^^
...
5 |     hops(n - 1).await + 1
  |     ----------------- recursive call here
  |
  = note: a recursive ${'`'}async fn${'`'} call must introduce indirection such as ${'`'}Box::pin${'`'} to avoid an infinitely sized future
...
~~~

The waiting state would have to contain the state of the inner call, which contains another one, with no end to the size. Boxing the inner call breaks the loop, as ~Box~ does for recursive types. ~Box::pin(f)~ puts the future on the heap, and you can await the result. The word "pin" gets its own step.

The second error is about threads. A variable held across ~.await~ becomes part of the future. If that variable is not ~Send~, such as an ~Rc~, the whole future is not ~Send~. A runtime with several threads then cannot move the task between them, and the error names the variable held across the pause.

So drop such values before the pause, or use their thread-safe cousins.`,
task: ['A parcel is forwarded through `n` hubs, and each forwarding adds one hop', 'Fix `hops` so that the recursive call compiles'],
starterError: 'E0733',
starter: String.raw`async fn hops(n: u32) -> u32 {
    if n == 0 {
        return 0;
    }
    hops(n - 1).await + 1
}

fn main() {
    drop(hops(3));
}
`,
tests: String.raw`use std::future::Future;
use std::task::{Context, Poll, Waker};

fn run(n: u32) -> Poll<u32> {
    let mut job = std::pin::pin!(hops(n));
    job.as_mut().poll(&mut Context::from_waker(Waker::noop()))
}

#[test]
fn counts_each_hop() {
    assert_eq!(run(0), Poll::Ready(0));
    assert_eq!(run(5), Poll::Ready(5));
}`,
solution: String.raw`async fn hops(n: u32) -> u32 {
    if n == 0 {
        return 0;
    }
    Box::pin(hops(n - 1)).await + 1
}

fn main() {
    drop(hops(3));
}
`,
hint: 'The recursive future needs to live behind a pointer.',
wrong: [['.await + 1', '.await']],
snippets: [
{ compiles: false, errorCode: 'E0733', code: String.raw`async fn hops(n: u32) -> u32 {
    if n == 0 {
        return 0;
    }
    hops(n - 1).await + 1
}

fn main() {
    drop(hops(3));
}` }] },

{ id: 'poll-trait', bin: 'ch17_07_poll_trait', title: 'The Future trait', type: 'code', kind: 'step', difficulty: 6,
body: String.raw`Every ~.await~ you write turns into calls to one method, ~poll~:

~~~rust
pub trait Future {
    type Output;
    fn poll(self: Pin<&mut Self>, cx: &mut Context<'_>) -> Poll<Self::Output>;
}
~~~

~poll~ tries to make progress and answers at once. ~Poll::Ready(value)~ means finished. ~Poll::Pending~ means not yet. It must never sleep or block, because other futures share the thread.

~Pin~ promises that the future will not move in memory. A later step explains why. For a struct with only plain fields you can ignore it and write to the fields as usual. The ~Context~ carries a **Waker**, which the next step uses.

~~~rust
use std::future::Future;
use std::pin::Pin;
use std::task::{Context, Poll, Waker};

struct Answer(u8);

impl Future for Answer {
    type Output = u8;

    fn poll(self: Pin<&mut Self>, _cx: &mut Context) -> Poll<u8> {
        Poll::Ready(self.0)
    }
}

fn main() {
    let mut cx = Context::from_waker(Waker::noop());
    let mut f = Answer(7);
    println!("{:?}", Pin::new(&mut f).poll(&mut cx)); // Ready(7)
}
~~~

The struct holds what the work needs, and ~poll~ reads it. ~Output~ names the type that comes out, just as ~Item~ does for an iterator.

Here ~main~ plays the executor by hand. ~Waker::noop~ is a waker that does nothing, which is fine when you poll in your own code. ~Pin::new~ wraps the reference so that you can call ~poll~.`,
task: ['Pim wants a future that yields the text shown on a tracking page', 'Implement `Future` for `Stamp` so that it is ready at once with `code@hub`, such as `CL-1@NORTH`'],
starter: String.raw`use std::future::Future;
use std::pin::Pin;
use std::task::{Context, Poll, Waker};

struct Stamp {
    code: String,
    hub: String,
}

impl Future for Stamp {
    type Output = String;

    fn poll(self: Pin<&mut Self>, _cx: &mut Context) -> Poll<String> {
        Poll::Pending
    }
}

fn main() {
    let mut f = Stamp { code: "CL-1".into(), hub: "NORTH".into() };
    let mut cx = Context::from_waker(Waker::noop());
    println!("{:?}", Pin::new(&mut f).poll(&mut cx));
}
`,
tests: String.raw`#[test]
fn is_ready_with_the_stamp() {
    let mut f = Stamp { code: "LOC-9".into(), hub: "EAST".into() };
    let mut cx = Context::from_waker(Waker::noop());
    assert_eq!(Pin::new(&mut f).poll(&mut cx), Poll::Ready("LOC-9@EAST".to_string()));
}`,
solution: String.raw`use std::future::Future;
use std::pin::Pin;
use std::task::{Context, Poll, Waker};

struct Stamp {
    code: String,
    hub: String,
}

impl Future for Stamp {
    type Output = String;

    fn poll(self: Pin<&mut Self>, _cx: &mut Context) -> Poll<String> {
        Poll::Ready(format!("{}@{}", self.code, self.hub))
    }
}

fn main() {
    let mut f = Stamp { code: "CL-1".into(), hub: "NORTH".into() };
    let mut cx = Context::from_waker(Waker::noop());
    println!("{:?}", Pin::new(&mut f).poll(&mut cx));
}
`,
hint: 'You can read the fields through `self` directly, and `format!` builds the text.',
wrong: [['"{}@{}"', '"{} {}"']],
snippets: [
{ compiles: true, stdout: 'Ready(7)', code: String.raw`use std::future::Future;
use std::pin::Pin;
use std::task::{Context, Poll, Waker};

struct Answer(u8);

impl Future for Answer {
    type Output = u8;

    fn poll(self: Pin<&mut Self>, _cx: &mut Context) -> Poll<u8> {
        Poll::Ready(self.0)
    }
}

fn main() {
    let mut cx = Context::from_waker(Waker::noop());
    let mut f = Answer(7);
    println!("{:?}", Pin::new(&mut f).poll(&mut cx));
}` }] },

{ id: 'poll-waker', bin: 'ch17_08_poll_waker', title: 'Pending comes with a duty', type: 'code', kind: 'step', difficulty: 6,
body: String.raw`A future that returns ~Pending~ must arrange for ~wake~ to be called when it is worth polling again. This one is ready on the second poll:

~~~rust
use std::future::Future;
use std::pin::Pin;
use std::task::{Context, Poll, Waker};

struct Twice {
    polled: bool,
}

impl Future for Twice {
    type Output = &'static str;

    fn poll(mut self: Pin<&mut Self>, cx: &mut Context) -> Poll<Self::Output> {
        if self.polled {
            Poll::Ready("done")
        } else {
            self.polled = true;
            cx.waker().wake_by_ref();
            Poll::Pending
        }
    }
}

fn main() {
    let mut cx = Context::from_waker(Waker::noop());
    let mut f = Twice { polled: false };
    println!("{:?}", Pin::new(&mut f).poll(&mut cx)); // Pending
    println!("{:?}", Pin::new(&mut f).poll(&mut cx)); // Ready("done")
}
~~~

The call is ~cx.waker().wake_by_ref()~. It signals the waker without giving it away. The future wakes itself at once. That tells the executor "come back after you have given others a turn".

The field ~polled~ is the whole state, a small form of the enum variants you wrote earlier. Each call starts from the top, reads the state and decides what to do.

If ~Twice~ left out ~wake_by_ref~, the code would compile and hand-polling would still work. A proper executor sleeps until it is woken, so the program would hang with no error message.

> Remember: whoever returns ~Pending~ must see to it that someone calls ~wake~.`,
task: ['`Countdown(n)` delays a van departure by `n` polls', 'Return `Pending` `n` times and then `Ready("liftoff")`', 'Wake the waker each time you return `Pending`'],
starter: String.raw`use std::future::Future;
use std::pin::Pin;
use std::task::{Context, Poll, Waker};

struct Countdown(u32);

impl Future for Countdown {
    type Output = &'static str;

    fn poll(self: Pin<&mut Self>, cx: &mut Context) -> Poll<Self::Output> {
        Poll::Ready("liftoff")
    }
}

fn main() {
    let mut cx = Context::from_waker(Waker::noop());
    let mut f = Countdown(2);
    for _ in 0..3 {
        println!("{:?}", Pin::new(&mut f).poll(&mut cx));
    }
}
`,
expected: 'Pending\nPending\nReady("liftoff")',
tests: String.raw`use std::sync::atomic::{AtomicUsize, Ordering};
use std::sync::Arc;
use std::task::Wake;

struct Counter(AtomicUsize);

impl Wake for Counter {
    fn wake(self: Arc<Self>) {
        self.0.fetch_add(1, Ordering::SeqCst);
    }
}

#[test]
fn pends_n_times_and_wakes_each_time() {
    let count = Arc::new(Counter(AtomicUsize::new(0)));
    let waker = Waker::from(count.clone());
    let mut cx = Context::from_waker(&waker);
    let mut f = Countdown(3);
    for woken in 1..=3 {
        assert_eq!(Pin::new(&mut f).poll(&mut cx), Poll::Pending);
        assert_eq!(count.0.load(Ordering::SeqCst), woken);
    }
    assert_eq!(Pin::new(&mut f).poll(&mut cx), Poll::Ready("liftoff"));
}

#[test]
fn zero_is_ready_at_once() {
    let mut cx = Context::from_waker(Waker::noop());
    let mut f = Countdown(0);
    assert_eq!(Pin::new(&mut f).poll(&mut cx), Poll::Ready("liftoff"));
}`,
solution: String.raw`use std::future::Future;
use std::pin::Pin;
use std::task::{Context, Poll, Waker};

struct Countdown(u32);

impl Future for Countdown {
    type Output = &'static str;

    fn poll(mut self: Pin<&mut Self>, cx: &mut Context) -> Poll<Self::Output> {
        if self.0 == 0 {
            Poll::Ready("liftoff")
        } else {
            self.0 -= 1;
            cx.waker().wake_by_ref();
            Poll::Pending
        }
    }
}

fn main() {
    let mut cx = Context::from_waker(Waker::noop());
    let mut f = Countdown(2);
    for _ in 0..3 {
        println!("{:?}", Pin::new(&mut f).poll(&mut cx));
    }
}
`,
hint: 'Make `self` mutable in the signature, and let the number you hold be the state.',
wrong: [['cx.waker().wake_by_ref();', '']],
snippets: [
{ compiles: true, stdout: 'Pending\nReady("done")', code: String.raw`use std::future::Future;
use std::pin::Pin;
use std::task::{Context, Poll, Waker};

struct Twice {
    polled: bool,
}

impl Future for Twice {
    type Output = &'static str;

    fn poll(mut self: Pin<&mut Self>, cx: &mut Context) -> Poll<Self::Output> {
        if self.polled {
            Poll::Ready("done")
        } else {
            self.polled = true;
            cx.waker().wake_by_ref();
            Poll::Pending
        }
    }
}

fn main() {
    let mut cx = Context::from_waker(Waker::noop());
    let mut f = Twice { polled: false };
    println!("{:?}", Pin::new(&mut f).poll(&mut cx));
    println!("{:?}", Pin::new(&mut f).poll(&mut cx));
}` }] },

{ id: 'who-wakes', bin: 'ch17_09_who_wakes', title: 'Waking from outside', type: 'quiz', kind: 'step', difficulty: 6,
body: String.raw`Most futures cannot wake themselves at once, because they wait for something outside. A timer library stores the waker and calls it when the time is up. A socket does so when bytes arrive.

![The executor polls, the future keeps the waker, and the waker tells the executor to poll again.](fig:waker-loop)

This arrangement is why async code is cheap when idle. An executor does not ask ten thousand connections whether anything happened. It sleeps until some waker is called, then polls the few tasks that have a reason to run.

So there are two ways to keep the promise:

- Call ~cx.waker().wake_by_ref()~ before returning ~Pending~: choose this when you can continue at once.
- Store ~cx.waker().clone()~ and call ~wake~ later: choose this when an outside event will finish the work.

If you store a waker, replace it on **every** poll, because the future may have moved to another task since the last one. Waking an old waker reaches the wrong place.

~~~predict
May an executor poll a future that has returned ~Pending~ without any call to ~wake~?
---
Yes, it may do that. An extra poll is allowed, so a future must check its condition each time and never assume that a poll means "ready".
~~~`,
question: 'A future waits for a message from another thread. What should it do before returning `Pending`?',
options: ['Sleep until the message arrives', 'Call `wake_by_ref` in a loop', 'Store a clone of the waker where the sender can call it', 'Nothing, the executor checks the message'],
answer: 2,
explain: 'The side that finishes the work needs a handle to wake the task.',
why: ['`poll` must never block.', 'That keeps the executor busy while nothing changes.', null, 'An executor knows nothing about your condition.'],
more: [
{ question: 'Why replace a stored waker on each poll?', options: ['Wakers expire after one second', 'The task that polls may have changed', 'Cloning is faster than reading', 'The compiler requires it'], answer: 1, explain: 'Only the waker from the latest poll is sure to reach the current task.', why: ['Wakers have no time limit.', null, 'Speed is not the reason.', 'Nothing checks this for you.'] }] },

{ id: 'make-waker', bin: 'ch17_10_make_waker', title: 'Making your own waker', type: 'code', kind: 'step', difficulty: 6,
body: String.raw`The trait ~std::task::Wake~ turns your own type into a waker. It has one required method, ~wake~, and the type must be inside an ~Arc~, because wakers are cloned and sent to other threads.

~~~rust
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::Arc;
use std::task::{Wake, Waker};

struct Flag(AtomicBool);

impl Wake for Flag {
    fn wake(self: Arc<Self>) {
        self.0.store(true, Ordering::SeqCst);
    }
}

fn main() {
    let flag = Arc::new(Flag(AtomicBool::new(false)));
    let waker = Waker::from(flag.clone());
    waker.wake_by_ref();
    println!("{}", flag.0.load(Ordering::SeqCst)); // true
}
~~~

~Waker::from~ accepts an ~Arc~ of any type that implements ~Wake~. Your code keeps one ~Arc~, the waker keeps another, and both see the same data.

An ~AtomicBool~ or ~AtomicUsize~ can be changed through a shared reference from any thread. ~store~ writes it, ~load~ reads it and ~fetch_add~ adds to it. ~Ordering::SeqCst~ is the strictest of the memory orderings, and a safe choice while you learn.

A waker is therefore just a small piece of shared code and data. What ~wake~ does is up to you: set a flag, unpark a thread or push a task onto a queue.`,
task: ['The courier app wants to know how often a task asked to be polled again', 'Implement `Wake` for `Counter` so that every wake adds one'],
starter: String.raw`use std::sync::atomic::{AtomicUsize, Ordering};
use std::sync::Arc;
use std::task::{Wake, Waker};

struct Counter(AtomicUsize);

impl Wake for Counter {
    fn wake(self: Arc<Self>) {}
}

fn main() {
    let c = Arc::new(Counter(AtomicUsize::new(0)));
    Waker::from(c.clone()).wake();
    println!("{}", c.0.load(Ordering::SeqCst));
}
`,
tests: String.raw`#[test]
fn counts_every_wake() {
    let c = Arc::new(Counter(AtomicUsize::new(0)));
    let w = Waker::from(c.clone());
    w.wake_by_ref();
    w.clone().wake();
    w.wake();
    assert_eq!(c.0.load(Ordering::SeqCst), 3);
}`,
solution: String.raw`use std::sync::atomic::{AtomicUsize, Ordering};
use std::sync::Arc;
use std::task::{Wake, Waker};

struct Counter(AtomicUsize);

impl Wake for Counter {
    fn wake(self: Arc<Self>) {
        self.0.fetch_add(1, Ordering::SeqCst);
    }
}

fn main() {
    let c = Arc::new(Counter(AtomicUsize::new(0)));
    Waker::from(c.clone()).wake();
    println!("{}", c.0.load(Ordering::SeqCst));
}
`,
hint: '`fetch_add` takes the amount and an ordering.',
wrong: [['self.0.fetch_add(1, Ordering::SeqCst);', 'self.0.store(1, Ordering::SeqCst);']],
snippets: [
{ compiles: true, stdout: 'true', code: String.raw`use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::Arc;
use std::task::{Wake, Waker};

struct Flag(AtomicBool);

impl Wake for Flag {
    fn wake(self: Arc<Self>) {
        self.0.store(true, Ordering::SeqCst);
    }
}

fn main() {
    let flag = Arc::new(Flag(AtomicBool::new(false)));
    let waker = Waker::from(flag.clone());
    waker.wake_by_ref();
    println!("{}", flag.0.load(Ordering::SeqCst));
}` }] },

{ id: 'block-on', bin: 'ch17_11_block_on', title: 'A tiny block_on', type: 'code', kind: 'step', difficulty: 7,
body: String.raw`An ordinary ~main~ cannot await. You want a function that takes a future, drives it and returns its output, as in ~block_on(async { 6 * 7 })~. The standard library has none, and it is about twenty lines.

After writing it, an async runtime is no longer a box that you have to trust. It is a loop, a queue and a waker.

An executor for one future repeats two steps. Poll the future. If it is not ready, sleep until the waker says otherwise.

To sleep, use ~thread::park~, which stops the current thread until another part of the program calls ~unpark~ on it. If ~unpark~ comes first, the next ~park~ returns at once, so an early wake is not lost. Your waker holds the ~Thread~ to unpark.

~park~ may also return without any ~unpark~. The loop handles that with no extra code: it polls, gets ~Pending~ and parks again. Waiting inside a loop that checks a condition is the usual shape for any kind of sleeping, and you meet it again with ~Condvar~.

~poll~ wants ~Pin<&mut F>~. The macro ~std::pin::pin!~ pins a value where it stands on the stack and gives you that type. Call ~as_mut~ in the loop, so that the pinned value can be polled again.

> Remember: poll, park, and let ~wake~ unpark.`,
task: ['`block_on(future)` polls until the output is ready and returns it', 'Between polls the thread parks, and the waker unparks it'],
extra: ['Add a `println!` before `park` to see how often the thread goes to sleep'],
starter: String.raw`use std::future::Future;
use std::pin::pin;
use std::sync::Arc;
use std::task::{Context, Poll, Wake, Waker};
use std::thread::{self, Thread};

struct Unpark(Thread);

impl Wake for Unpark {
    fn wake(self: Arc<Self>) {
        self.0.unpark();
    }
}

fn block_on<F: Future>(future: F) -> F::Output {
    let waker = Waker::from(Arc::new(Unpark(thread::current())));
    let mut cx = Context::from_waker(&waker);
    let mut future = pin!(future);
    match future.as_mut().poll(&mut cx) {
        Poll::Ready(value) => value,
        Poll::Pending => panic!("not ready"),
    }
}

fn main() {
    println!("{}", block_on(async { 6 * 7 }));
}
`,
expected: '42',
tests: String.raw`use std::pin::Pin;

struct Yield(u32);

impl Future for Yield {
    type Output = u32;
    fn poll(mut self: Pin<&mut Self>, cx: &mut Context) -> Poll<u32> {
        if self.0 == 0 {
            return Poll::Ready(7);
        }
        self.0 -= 1;
        cx.waker().wake_by_ref();
        Poll::Pending
    }
}

struct FromThread {
    started: bool,
    rx: std::sync::mpsc::Receiver<u32>,
    tx: std::sync::mpsc::Sender<u32>,
}

impl Future for FromThread {
    type Output = u32;
    fn poll(mut self: Pin<&mut Self>, cx: &mut Context) -> Poll<u32> {
        if let Ok(v) = self.rx.try_recv() {
            return Poll::Ready(v);
        }
        if !self.started {
            self.started = true;
            let (tx, waker) = (self.tx.clone(), cx.waker().clone());
            thread::spawn(move || {
                tx.send(9).unwrap();
                waker.wake();
            });
        }
        Poll::Pending
    }
}

#[test]
fn polls_again_after_a_wake() {
    assert_eq!(block_on(Yield(5)), 7);
}

#[test]
fn waits_for_another_thread() {
    let (done, result) = std::sync::mpsc::channel();
    thread::spawn(move || {
        let (tx, rx) = std::sync::mpsc::channel();
        done.send(block_on(FromThread { started: false, rx, tx })).unwrap();
    });
    assert_eq!(result.recv_timeout(std::time::Duration::from_secs(2)), Ok(9));
}`,
solution: String.raw`use std::future::Future;
use std::pin::pin;
use std::sync::Arc;
use std::task::{Context, Poll, Wake, Waker};
use std::thread::{self, Thread};

struct Unpark(Thread);

impl Wake for Unpark {
    fn wake(self: Arc<Self>) {
        self.0.unpark();
    }
}

fn block_on<F: Future>(future: F) -> F::Output {
    let waker = Waker::from(Arc::new(Unpark(thread::current())));
    let mut cx = Context::from_waker(&waker);
    let mut future = pin!(future);
    loop {
        match future.as_mut().poll(&mut cx) {
            Poll::Ready(value) => return value,
            Poll::Pending => thread::park(),
        }
    }
}

fn main() {
    println!("{}", block_on(async { 6 * 7 }));
}
`,
hint: 'The `match` that is there already belongs inside something that repeats it.',
wrong: [['self.0.unpark();', '']] },

{ id: 'runtime-rules', bin: 'ch17_12_runtime_rules', title: 'From your loop to Tokio', type: 'quiz', kind: 'step', difficulty: 6,
tip: "Alice Ryhl, a maintainer of Tokio, gives a rule of thumb: let no more than 10 to 100 microseconds pass between two `.await` points. Move blocking file work to `spawn_blocking`. Source: Alice Ryhl, Async: What is blocking?",
body: String.raw`Why not poll in a loop with no ~park~ at all? It would work and waste a whole processor core, asking again and again while nothing has changed.

The opposite mistake is a waker that wakes nobody. If ~wake~ is empty, a future that waits for another thread is polled once, ~park~ sleeps and nothing calls ~unpark~. The program hangs. The same happens with ~Waker::noop()~ and ~park~ together.

What ~wake~ should do depends on the executor:

- Unpark the thread that runs ~block_on~: choose this for a single future.
- Push the task onto a queue of ready tasks: choose this when one executor runs many futures.

The second design is what **Tokio** does, at a larger scale. Its runtime keeps queues of tasks on a pool of threads, waits for the operating system to report which sockets are ready, and calls the matching wakers. Your future, its ~poll~ and its ~Waker~ follow the rules you are using here.

One rule follows for async code on any runtime: **do not call blocking functions inside it**. A call to ~thread::sleep~ in a future stops every task that shares that thread. Use the timer of your runtime, which returns ~Pending~ and wakes you later.`,
question: 'What happens when a future calls `thread::sleep` for a second inside `poll`?',
options: ['Only that future waits', 'The executor moves to the next task', 'Every task on that thread waits', 'It is a compile error'],
answer: 2,
explain: 'The thread itself sleeps, so the executor cannot poll anything else on it.',
why: ['The other tasks share the sleeping thread.', 'It can only move on when `poll` returns.', null, 'The compiler does not check this.'],
more: [
{ question: 'An executor runs many futures. What should `wake` do?', options: ['Put the woken task on a queue of ready tasks', 'Poll the future directly from `wake`', 'Start a new thread', 'Do nothing, and poll all tasks in a loop'], answer: 0, explain: 'The queue tells the executor which tasks have a reason to run.', why: [null, '`wake` only signals, and the executor polls.', 'No thread is needed to mark a task.', 'That burns processor time and ignores the signal.'] }] },

{ id: 'why-pin', bin: 'ch17_13_why_pin', title: 'Why futures must not move', type: 'quiz', kind: 'step', difficulty: 7,
body: String.raw`Pinning is the part of async Rust with the worst reputation. The idea behind it is small. Look at an async function that borrows its own local across a pause:

~~~rust
async fn pause() {}

async fn first() -> u8 {
    let data = [1, 2, 3];
    let head = &data[0];
    pause().await;
    *head
}

fn main() {
    drop(first());
}
~~~

The state stores ~data~, and also ~head~, a pointer into ~data~. The future points into itself. Moving it to another address would copy the bytes, and ~head~ would still name the old place.

~Pin<&mut F>~ is the answer. It wraps a reference and does not let you move the value behind it again. You pin once, before the first poll.

Types for which moving is harmless are marked ~Unpin~, and pinning does not restrict them. Most ordinary types are ~Unpin~. The futures made by ~async~ are not.

This is why the structs you wrote could ignore ~Pin~. Their fields are plain numbers, flags and strings, so they are ~Unpin~ and you may change them through ~self~ as usual.

You meet pinning mainly when you store futures or write ~poll~ for a type that holds other futures.`,
question: 'What can go wrong if a half-run `async` future moves?',
options: ['Its output type changes', 'A reference inside it may point at the old address', 'It starts again from the beginning', 'Its waker is called twice'],
answer: 1,
explain: 'The future can borrow its own fields, and a move would leave that pointer behind.',
why: ['Types are fixed when the program is compiled.', null, 'The state is copied along with the bytes.', 'Moving does not touch the waker.'],
more: [
{ question: 'What does `Unpin` mean for a type?', options: ['It can never be pinned', 'Moving it is harmless even when pinned', 'It has no fields', 'It must live on the heap'], answer: 1, explain: 'Pinning places no limits on such a type.', why: ['You can wrap it in `Pin` freely.', null, 'Structs with many fields can be `Unpin`.', 'It can live anywhere.'] }],
snippets: [
{ compiles: true, code: String.raw`async fn pause() {}

async fn first() -> u8 {
    let data = [1, 2, 3];
    let head = &data[0];
    pause().await;
    *head
}

fn main() {
    drop(first());
}` }] },

{ id: 'pin-ways', bin: 'ch17_14_pin_ways', title: 'Two ways to pin', type: 'code', kind: 'step', difficulty: 7,
body: String.raw`Calling ~poll~ on an ~async~ future directly does not compile:

~~~rust
use std::future::Future;
use std::task::{Context, Waker};

async fn job() -> u8 {
    1
}

fn main() {
    let mut cx = Context::from_waker(Waker::noop());
    let mut f = job();
    let _ = f.poll(&mut cx);
}
~~~

~~~text
error[E0599]: no method named ${'`'}poll${'`'} found for opaque type ${'`'}impl Future<Output = u8>${'`'} in the current scope
  --> src/main.rs:11:15
   |
11 |     let _ = f.poll(&mut cx);
   |               ^^^^ method not found in ${'`'}impl Future<Output = u8>${'`'}
   |
   = help: method ${'`'}poll${'`'} found on ${'`'}Pin<&mut impl Future<Output = u8>>${'`'}, see documentation for ${'`'}std::pin::Pin${'`'}
   = help: self type must be pinned to call ${'`'}Future::poll${'`'}, see https://rust-lang.github.io/async-book/part-reference/pinning.html
...
~~~

The message says there is no ~poll~ method, because ~poll~ exists only on ~Pin<&mut Self>~. There are two ways to pin:

- ~std::pin::pin!(f)~ pins on the stack: choose it when the future lives and dies in one function, with no allocation.
- ~Box::pin(f)~ puts it on the heap and gives ~Pin<Box<F>>~: choose it when the future is stored in a struct or a list, or returned.

~Box::pin~ moves the future to the heap once, before anyone has polled it. After that only the ~Box~ pointer moves, and the future stays put. ~as_mut~ then gives the pinned reference that ~poll~ wants.

Inside one function, ~pin!~ is enough, and you call ~as_mut~ on its result in the same way.

A struct that holds ~Pin<Box<F>>~ is ~Unpin~ when its other fields are, which is why boxing is the easy route.`,
task: ['Noor polls a locker job by hand in a diagnostic tool', 'Fix `first_poll` so that it compiles'],
starterError: 'E0599',
starter: String.raw`use std::future::Future;
use std::task::{Context, Poll, Waker};

fn first_poll<F: Future>(job: F) -> Poll<F::Output> {
    let mut cx = Context::from_waker(Waker::noop());
    let mut job = job;
    job.poll(&mut cx)
}

async fn locker() -> u32 {
    12
}

fn main() {
    println!("{:?}", first_poll(locker()));
}
`,
tests: String.raw`#[test]
fn polls_an_async_future() {
    assert_eq!(first_poll(locker()), Poll::Ready(12));
    assert_eq!(first_poll(async { "ok" }), Poll::Ready("ok"));
}

#[test]
fn reports_a_pending_one() {
    assert_eq!(first_poll(std::future::pending::<u8>()), Poll::Pending);
}`,
solution: String.raw`use std::future::Future;
use std::task::{Context, Poll, Waker};

fn first_poll<F: Future>(job: F) -> Poll<F::Output> {
    let mut cx = Context::from_waker(Waker::noop());
    let mut job = std::pin::pin!(job);
    job.as_mut().poll(&mut cx)
}

async fn locker() -> u32 {
    12
}

fn main() {
    println!("{:?}", first_poll(locker()));
}
`,
hint: 'The future never leaves this function, so it needs no allocation.',
snippets: [
{ compiles: false, errorCode: 'E0599', code: String.raw`use std::future::Future;
use std::task::{Context, Waker};

async fn job() -> u8 {
    1
}

fn main() {
    let mut cx = Context::from_waker(Waker::noop());
    let mut f = job();
    let _ = f.poll(&mut cx);
}` }] },

{ id: 'pin-join', bin: 'ch17_15_pin_join', title: 'Joining two futures', type: 'code', kind: 'step', difficulty: 8,
body: String.raw`Awaiting ~a~ and then ~b~ runs them one after the other. To **join** them, one outer future polls both each time it is polled, and keeps each output until both exist. The waiting of ~a~ then overlaps with the waiting of ~b~, on one thread.

Keep four fields: the two futures, each as ~Pin<Box<F>>~, and two ~Option~ outputs that start empty. On each poll:

1. poll each future whose output is still ~None~
2. store any value that comes back ~Ready~
3. return both values when both exist, else ~Pending~

The boxes make the struct ~Unpin~ when the outputs are, so you can use its fields through ~self~. ~self.a.as_mut().poll(cx)~ passes the same context on, so either future can wake the join.

~Option::take~ moves a stored value out and leaves ~None~, which is how you hand both outputs over at the end.

~~~predict
~a~ finishes on the first poll and ~b~ on the third. May the join poll ~a~ again on the second?
---
It may not. A future must not be polled after ~Ready~, and an async function panics if you do. Keep the output and skip it.
~~~

In daily work you write ~tokio::join!~ or ~futures::future::join~, and they do what your struct does. Then compare with two plain awaits and read the order of the log lines.

> Remember: pin before polling, and never poll a finished future.`,
task: ['Support loads a parcel and its invoice at the same time', '`Join::poll` polls each future that has no output yet', 'When both outputs exist, it returns them as a tuple'],
starter: String.raw`use std::future::Future;
use std::pin::Pin;
use std::task::{Context, Poll, Waker};

struct Join<A: Future, B: Future> {
    a: Pin<Box<A>>,
    b: Pin<Box<B>>,
    out_a: Option<A::Output>,
    out_b: Option<B::Output>,
}

fn join<A: Future, B: Future>(a: A, b: B) -> Join<A, B> {
    Join { a: Box::pin(a), b: Box::pin(b), out_a: None, out_b: None }
}

impl<A: Future, B: Future> Future for Join<A, B>
where
    A::Output: Unpin,
    B::Output: Unpin,
{
    type Output = (A::Output, B::Output);

    fn poll(mut self: Pin<&mut Self>, cx: &mut Context) -> Poll<Self::Output> {
        // poll the unfinished ones, then check both outputs
        Poll::Pending
    }
}

async fn ten() -> u8 {
    10
}

fn main() {
    let mut cx = Context::from_waker(Waker::noop());
    let mut j = join(ten(), ten());
    println!("{:?}", Pin::new(&mut j).poll(&mut cx));
}
`,
expected: 'Ready((10, 10))',
tests: String.raw`use std::cell::RefCell;
use std::rc::Rc;

struct Steps {
    name: char,
    left: u32,
    done: bool,
    log: Rc<RefCell<String>>,
}

impl Future for Steps {
    type Output = char;
    fn poll(mut self: Pin<&mut Self>, cx: &mut Context) -> Poll<char> {
        assert!(!self.done, "polled after Ready");
        self.log.borrow_mut().push(self.name);
        if self.left == 0 {
            self.done = true;
            return Poll::Ready(self.name);
        }
        self.left -= 1;
        cx.waker().wake_by_ref();
        Poll::Pending
    }
}

fn run(a: u32, b: u32) -> ((char, char), String) {
    let log = Rc::new(RefCell::new(String::new()));
    let step = |name, left| Steps { name, left, done: false, log: log.clone() };
    let mut j = join(step('a', a), step('b', b));
    let mut cx = Context::from_waker(Waker::noop());
    for _ in 0..10 {
        if let Poll::Ready(out) = Pin::new(&mut j).poll(&mut cx) {
            let seen = log.borrow().clone();
            return (out, seen);
        }
    }
    panic!("join never finished");
}

#[test]
fn both_make_progress_in_turn() {
    assert_eq!(run(1, 1), (('a', 'b'), "abab".to_string()));
}

#[test]
fn a_finished_future_is_left_alone() {
    assert_eq!(run(0, 2), (('a', 'b'), "abbb".to_string()));
    assert_eq!(run(2, 0).1, "abaa");
}`,
solution: String.raw`use std::future::Future;
use std::pin::Pin;
use std::task::{Context, Poll, Waker};

struct Join<A: Future, B: Future> {
    a: Pin<Box<A>>,
    b: Pin<Box<B>>,
    out_a: Option<A::Output>,
    out_b: Option<B::Output>,
}

fn join<A: Future, B: Future>(a: A, b: B) -> Join<A, B> {
    Join { a: Box::pin(a), b: Box::pin(b), out_a: None, out_b: None }
}

impl<A: Future, B: Future> Future for Join<A, B>
where
    A::Output: Unpin,
    B::Output: Unpin,
{
    type Output = (A::Output, B::Output);

    fn poll(mut self: Pin<&mut Self>, cx: &mut Context) -> Poll<Self::Output> {
        if self.out_a.is_none() {
            if let Poll::Ready(v) = self.a.as_mut().poll(cx) {
                self.out_a = Some(v);
            }
        }
        if self.out_b.is_none() {
            if let Poll::Ready(v) = self.b.as_mut().poll(cx) {
                self.out_b = Some(v);
            }
        }
        if self.out_a.is_some() && self.out_b.is_some() {
            Poll::Ready((self.out_a.take().unwrap(), self.out_b.take().unwrap()))
        } else {
            Poll::Pending
        }
    }
}

async fn ten() -> u8 {
    10
}

fn main() {
    let mut cx = Context::from_waker(Waker::noop());
    let mut j = join(ten(), ten());
    println!("{:?}", Pin::new(&mut j).poll(&mut cx));
}
`,
hint: 'Test `out_a` before you poll `a`, and use `take` to move the outputs out at the end.',
wrong: [['if self.out_a.is_none() {', 'if true {']] },

{ id: 'boxed-jobs', bin: 'ch17_16_boxed_jobs', title: 'A list of different futures', type: 'code', kind: 'step', difficulty: 7,
body: String.raw`A tracking page needs data from a list of services. Each request spends most of its time waiting, and awaiting them in a loop makes the total wait the sum of all of them.

~~~rust
for job in jobs {
    results.push(job.await);
}
~~~

To run them together you first need them in one list. Two ~async~ blocks have two different types, so a ~Vec~ cannot hold them as they are. Box each one behind the trait, as with ~dyn~:

~~~rust
use std::future::Future;
use std::pin::Pin;

type Job = Pin<Box<dyn Future<Output = u32>>>;

fn main() {
    let base = 10;
    let jobs: Vec<Job> = vec![
        Box::pin(async { 1 }),
        Box::pin(async move { base + 1 }),
    ];
    println!("{}", jobs.len()); // 2
}
~~~

~Pin<Box<dyn Future>>~ is ~Unpin~, so the list can grow and a struct that holds it needs no special care. Only the boxes move.

Every entry now has one size, the size of a box, and calling ~poll~ goes through the trait object to the right state machine.

An ~async move~ block takes ownership of what it uses, like a ~move~ closure. You need it when the future outlives the local variable, as it does when a function returns the job.`,
task: ['The sorter makes one job for each parcel weight, and each job yields that weight plus 50 grams of packaging', 'Write `jobs` so that it returns one boxed future per weight, in order'],
starter: String.raw`use std::future::Future;
use std::pin::Pin;

type Job = Pin<Box<dyn Future<Output = u32>>>;

fn jobs(weights: &[u32]) -> Vec<Job> {
    Vec::new()
}

fn main() {
    println!("{}", jobs(&[100, 200]).len());
}
`,
tests: String.raw`use std::task::{Context, Poll, Waker};

#[test]
fn one_job_per_weight() {
    let mut cx = Context::from_waker(Waker::noop());
    let out: Vec<_> = jobs(&[100, 0, 7]).iter_mut().map(|j| j.as_mut().poll(&mut cx)).collect();
    assert_eq!(out, [Poll::Ready(150), Poll::Ready(50), Poll::Ready(57)]);
}

#[test]
fn no_weights_no_jobs() {
    assert!(jobs(&[]).is_empty());
}`,
solution: String.raw`use std::future::Future;
use std::pin::Pin;

type Job = Pin<Box<dyn Future<Output = u32>>>;

fn jobs(weights: &[u32]) -> Vec<Job> {
    let mut list: Vec<Job> = Vec::new();
    for &grams in weights {
        list.push(Box::pin(async move { grams + 50 }));
    }
    list
}

fn main() {
    println!("{}", jobs(&[100, 200]).len());
}
`,
hint: 'Each block has to own its number, and the list needs the `Job` type written on it.',
wrong: [['grams + 50', 'grams']],
snippets: [
{ compiles: true, stdout: '2', code: String.raw`use std::future::Future;
use std::pin::Pin;

type Job = Pin<Box<dyn Future<Output = u32>>>;

fn main() {
    let base = 10;
    let jobs: Vec<Job> = vec![
        Box::pin(async { 1 }),
        Box::pin(async move { base + 1 }),
    ];
    println!("{}", jobs.len());
}` }] },

{ id: 'task-join-all', bin: 'ch17_17_join_all', title: 'Joining them all', type: 'code', kind: 'step', difficulty: 8,
body: String.raw`Now make every future in the list progress on one thread, with the outputs in the order of the input. Keep one slot per job. A slot is either still waiting, holding the future, or done, holding the output. An enum says that exactly:

| Slot | Meaning | On poll |
| --- | --- | --- |
| ~Wait(job)~ | not finished | poll it |
| ~Done(value)~ | finished | leave it |

After one pass, if no slot is waiting, collect the values. The slots keep their positions, so the order of the input is kept, whatever finishes first.

The one waker in ~cx~ is passed to every job. When any of them wakes it, the outer future is polled again and asks each unfinished one. That is simple and wasteful for very long lists. Tokio's ~JoinSet~ and the crate ~futures~ can tell which task woke.

A common slip returns ~Ready~ after one pass, with whatever is done. Tests with futures that pause find it. Another slip is to poll a finished job again. The enum makes that hard, because a finished slot holds no future.

Two vectors, one of futures and one of outputs, would also work. Avoid that, because their indexes can drift apart.

> Remember: joining means polling every unfinished future each time you are polled.`,
task: ['`JoinAll::poll` polls each waiting slot once', 'When none is waiting, return the outputs in input order', 'An empty list is ready at once'],
extra: ['Run `join_all` with your `block_on`, using jobs that log their names'],
starter: String.raw`use std::future::Future;
use std::pin::Pin;
use std::task::{Context, Poll, Waker};

type Job = Pin<Box<dyn Future<Output = u32>>>;

enum Slot {
    Wait(Job),
    Done(u32),
}

struct JoinAll {
    slots: Vec<Slot>,
}

fn join_all(jobs: Vec<Job>) -> JoinAll {
    JoinAll { slots: jobs.into_iter().map(Slot::Wait).collect() }
}

impl Future for JoinAll {
    type Output = Vec<u32>;

    fn poll(mut self: Pin<&mut Self>, cx: &mut Context) -> Poll<Vec<u32>> {
        Poll::Ready(Vec::new())
    }
}

fn main() {
    let jobs: Vec<Job> = vec![Box::pin(async { 1 }), Box::pin(async { 2 })];
    let mut all = join_all(jobs);
    let mut cx = Context::from_waker(Waker::noop());
    println!("{:?}", Pin::new(&mut all).poll(&mut cx));
}
`,
expected: 'Ready([1, 2])',
tests: String.raw`use std::cell::RefCell;
use std::rc::Rc;

struct Steps {
    value: u32,
    left: u32,
    done: bool,
    log: Rc<RefCell<Vec<u32>>>,
}

impl Future for Steps {
    type Output = u32;
    fn poll(mut self: Pin<&mut Self>, cx: &mut Context) -> Poll<u32> {
        assert!(!self.done, "polled after Ready");
        self.log.borrow_mut().push(self.value);
        if self.left == 0 {
            self.done = true;
            return Poll::Ready(self.value);
        }
        self.left -= 1;
        cx.waker().wake_by_ref();
        Poll::Pending
    }
}

fn run(plan: &[(u32, u32)]) -> (Vec<u32>, Vec<u32>) {
    let log = Rc::new(RefCell::new(Vec::new()));
    let jobs: Vec<Job> = plan
        .iter()
        .map(|&(value, left)| Box::pin(Steps { value, left, done: false, log: log.clone() }) as Job)
        .collect();
    let mut all = join_all(jobs);
    let mut cx = Context::from_waker(Waker::noop());
    for _ in 0..20 {
        if let Poll::Ready(out) = Pin::new(&mut all).poll(&mut cx) {
            let seen = log.borrow().clone();
            return (out, seen);
        }
    }
    panic!("join_all never finished");
}

#[test]
fn keeps_input_order() {
    assert_eq!(run(&[(1, 3), (2, 0), (3, 1)]).0, [1, 2, 3]);
}

#[test]
fn all_progress_together() {
    assert_eq!(run(&[(1, 1), (2, 2)]).1, [1, 2, 1, 2, 2]);
}

#[test]
fn empty_is_ready() {
    assert_eq!(run(&[]).0, Vec::<u32>::new());
}`,
solution: String.raw`use std::future::Future;
use std::pin::Pin;
use std::task::{Context, Poll, Waker};

type Job = Pin<Box<dyn Future<Output = u32>>>;

enum Slot {
    Wait(Job),
    Done(u32),
}

struct JoinAll {
    slots: Vec<Slot>,
}

fn join_all(jobs: Vec<Job>) -> JoinAll {
    JoinAll { slots: jobs.into_iter().map(Slot::Wait).collect() }
}

impl Future for JoinAll {
    type Output = Vec<u32>;

    fn poll(mut self: Pin<&mut Self>, cx: &mut Context) -> Poll<Vec<u32>> {
        let mut values = Vec::new();
        let mut waiting = false;
        for slot in &mut self.slots {
            if let Slot::Wait(job) = slot {
                match job.as_mut().poll(cx) {
                    Poll::Ready(v) => *slot = Slot::Done(v),
                    Poll::Pending => waiting = true,
                }
            }
            if let Slot::Done(v) = slot {
                values.push(*v);
            }
        }
        if waiting {
            Poll::Pending
        } else {
            Poll::Ready(values)
        }
    }
}

fn main() {
    let jobs: Vec<Job> = vec![Box::pin(async { 1 }), Box::pin(async { 2 })];
    let mut all = join_all(jobs);
    let mut cx = Context::from_waker(Waker::noop());
    println!("{:?}", Pin::new(&mut all).poll(&mut cx));
}
`,
hint: 'Loop over the slots mutably, replace a slot when its job is ready, and remember whether any is still pending.',
wrong: [['Poll::Pending => waiting = true,', 'Poll::Pending => {}']] }
],

challenges: [
{ id: 'poll-budget', bin: 'ch17_18_poll_budget', title: 'Give up after a few polls', type: 'code', kind: 'challenge', difficulty: 8,
body: String.raw`A locker that never answers must not stall the courier app. Write the future ~Limit~, made by ~limit(job, polls)~. Each time it is polled, it polls the job once. It returns ~Ready(Some(value))~ when the job finishes. It returns ~Ready(None)~ when the job is still pending on the last allowed poll, and it **drops the job** at that moment. With ~polls~ equal to 0 it returns ~Ready(None)~ without polling the job.

~~~rust
fn limit<F: Future>(job: F, polls: u32) -> Limit<F>
// Output = Option<F::Output>
~~~

~~~text
job ready on poll 3, limit 3   gives Some
job ready on poll 3, limit 2   gives None on the 2nd poll
~~~

The job's waker must be the one your future received.`,
starter: String.raw`use std::future::Future;
use std::pin::Pin;
use std::task::{Context, Poll, Waker};

struct Limit<F: Future> {
    job: Option<Pin<Box<F>>>,
    left: u32,
}

fn limit<F: Future>(job: F, polls: u32) -> Limit<F> {
    Limit { job: Some(Box::pin(job)), left: polls }
}

impl<F: Future> Future for Limit<F> {
    type Output = Option<F::Output>;

    fn poll(mut self: Pin<&mut Self>, cx: &mut Context) -> Poll<Self::Output> {
        todo!()
    }
}

fn main() {
    let mut cx = Context::from_waker(Waker::noop());
    let mut f = limit(async { 1 }, 1);
    println!("{:?}", Pin::new(&mut f).poll(&mut cx));
}
`,
tests: String.raw`use std::cell::Cell;
use std::rc::Rc;
use std::sync::atomic::{AtomicUsize, Ordering};
use std::sync::Arc;
use std::task::Wake;

struct Count(AtomicUsize);

impl Wake for Count {
    fn wake(self: Arc<Self>) {
        self.0.fetch_add(1, Ordering::SeqCst);
    }
}

struct Job {
    left: u32,
    polls: Rc<Cell<u32>>,
    _alive: Rc<()>,
}

impl Future for Job {
    type Output = u8;
    fn poll(mut self: Pin<&mut Self>, cx: &mut Context) -> Poll<u8> {
        self.polls.set(self.polls.get() + 1);
        if self.left == 0 {
            return Poll::Ready(5);
        }
        self.left -= 1;
        cx.waker().wake_by_ref();
        Poll::Pending
    }
}

fn setup(left: u32, budget: u32) -> (Limit<Job>, Rc<Cell<u32>>, Rc<()>) {
    let polls = Rc::new(Cell::new(0));
    let alive = Rc::new(());
    let job = Job { left, polls: polls.clone(), _alive: alive.clone() };
    (limit(job, budget), polls, alive)
}

fn poll<F: Future>(f: &mut Limit<F>) -> Poll<Option<F::Output>> {
    Pin::new(f).poll(&mut Context::from_waker(Waker::noop()))
}

#[test]
fn a_quick_job_gives_its_value() {
    let (mut f, _, _) = setup(0, 3);
    assert_eq!(poll(&mut f), Poll::Ready(Some(5)));
}

#[test]
fn the_last_allowed_poll_still_counts() {
    let (mut f, _, _) = setup(2, 3);
    assert_eq!(poll(&mut f), Poll::Pending);
    assert_eq!(poll(&mut f), Poll::Pending);
    assert_eq!(poll(&mut f), Poll::Ready(Some(5)));
}

#[test]
fn gives_up_on_the_last_poll() {
    let (mut f, polls, _) = setup(5, 2);
    assert_eq!(poll(&mut f), Poll::Pending);
    assert_eq!(poll(&mut f), Poll::Ready(None));
    assert_eq!(polls.get(), 2);
}

#[test]
fn zero_budget_never_polls() {
    let (mut f, polls, _) = setup(0, 0);
    assert_eq!(poll(&mut f), Poll::Ready(None));
    assert_eq!(polls.get(), 0);
}

#[test]
fn giving_up_drops_the_job() {
    let (mut f, _, alive) = setup(5, 1);
    assert_eq!(poll(&mut f), Poll::Ready(None));
    assert_eq!(Rc::strong_count(&alive), 1);
}

#[test]
fn passes_the_waker_on() {
    let (mut f, _, _) = setup(1, 3);
    let count = Arc::new(Count(AtomicUsize::new(0)));
    let waker = Waker::from(count.clone());
    let out = Pin::new(&mut f).poll(&mut Context::from_waker(&waker));
    assert_eq!(out, Poll::Pending);
    assert_eq!(count.0.load(Ordering::SeqCst), 1);
}`,
solution: String.raw`use std::future::Future;
use std::pin::Pin;
use std::task::{Context, Poll, Waker};

struct Limit<F: Future> {
    job: Option<Pin<Box<F>>>,
    left: u32,
}

fn limit<F: Future>(job: F, polls: u32) -> Limit<F> {
    Limit { job: Some(Box::pin(job)), left: polls }
}

impl<F: Future> Future for Limit<F> {
    type Output = Option<F::Output>;

    fn poll(mut self: Pin<&mut Self>, cx: &mut Context) -> Poll<Self::Output> {
        if self.left > 0 {
            self.left -= 1;
            if let Some(job) = self.job.as_mut() {
                if let Poll::Ready(value) = job.as_mut().poll(cx) {
                    self.job = None;
                    return Poll::Ready(Some(value));
                }
            }
        }
        if self.left == 0 {
            self.job = None;
            Poll::Ready(None)
        } else {
            Poll::Pending
        }
    }
}

fn main() {
    let mut cx = Context::from_waker(Waker::noop());
    let mut f = limit(async { 1 }, 1);
    println!("{:?}", Pin::new(&mut f).poll(&mut cx));
}
`,
hint: 'Spend one unit of the budget before polling, poll, and only then ask whether any budget remains.',
wrong: [['            self.job = None;\n            Poll::Ready(None)', '            Poll::Ready(None)']] },

{ id: 'mini-executor', bin: 'ch17_19_mini_executor', title: 'An executor with a queue', type: 'code', kind: 'challenge', difficulty: 9,
body: String.raw`The depot runs many small jobs on one thread. Your job is to write ~run(jobs)~. All jobs start in a ready queue in list order. Take the front of the queue, poll that job with **its own waker**, and repeat until the queue is empty. Calling a job's waker appends that job to the back of the queue. Skip a job that has already finished. Never poll a job that was not queued.

Return the number of jobs that did not finish.

~~~rust
type Job = Pin<Box<dyn Future<Output = ()>>>;
fn run(jobs: Vec<Job>) -> usize
~~~

A ~VecDeque~ has ~push_back~ and ~pop_front~. Your waker needs an ~Arc~, and ~Mutex~ lets it change the queue.`,
starter: String.raw`use std::collections::VecDeque;
use std::future::Future;
use std::pin::Pin;
use std::sync::{Arc, Mutex};
use std::task::{Context, Poll, Wake, Waker};

type Job = Pin<Box<dyn Future<Output = ()>>>;

fn run(jobs: Vec<Job>) -> usize {
    todo!()
}

fn main() {
    let jobs: Vec<Job> = vec![Box::pin(async {})];
    println!("{}", run(jobs));
}
`,
tests: String.raw`use std::cell::RefCell;
use std::rc::Rc;

struct Steps {
    name: char,
    left: u32,
    wake: bool,
    log: Rc<RefCell<String>>,
}

impl Future for Steps {
    type Output = ();
    fn poll(mut self: Pin<&mut Self>, cx: &mut Context) -> Poll<()> {
        self.log.borrow_mut().push(self.name);
        assert!(self.log.borrow().len() < 50, "polled too often");
        if self.left == 0 {
            return Poll::Ready(());
        }
        self.left -= 1;
        if self.wake {
            cx.waker().wake_by_ref();
        }
        Poll::Pending
    }
}

fn go(plan: &[(char, u32, bool)]) -> (usize, String) {
    let log = Rc::new(RefCell::new(String::new()));
    let jobs: Vec<Job> = plan
        .iter()
        .map(|&(name, left, wake)| Box::pin(Steps { name, left, wake, log: log.clone() }) as Job)
        .collect();
    let stuck = run(jobs);
    let seen = log.borrow().clone();
    (stuck, seen)
}

#[test]
fn nothing_to_do() {
    assert_eq!(go(&[]), (0, String::new()));
}

#[test]
fn ready_jobs_run_once() {
    assert_eq!(go(&[('a', 0, true), ('b', 0, true)]), (0, "ab".to_string()));
}

#[test]
fn woken_jobs_take_turns() {
    assert_eq!(go(&[('a', 2, true), ('b', 1, true)]), (0, "ababa".to_string()));
}

#[test]
fn an_unwoken_job_is_left_alone() {
    assert_eq!(go(&[('a', 3, false), ('b', 2, true)]), (1, "abbb".to_string()));
}

#[test]
fn counts_every_stuck_job() {
    assert_eq!(go(&[('a', 1, false), ('b', 1, false)]), (2, "ab".to_string()));
}

struct Double(bool);

impl Future for Double {
    type Output = ();
    fn poll(mut self: Pin<&mut Self>, cx: &mut Context) -> Poll<()> {
        assert!(!self.0, "polled after Ready");
        self.0 = true;
        cx.waker().wake_by_ref();
        Poll::Ready(())
    }
}

#[test]
fn finished_jobs_are_skipped() {
    assert_eq!(run(vec![Box::pin(Double(false))]), 0);
}`,
solution: String.raw`use std::collections::VecDeque;
use std::future::Future;
use std::pin::Pin;
use std::sync::{Arc, Mutex};
use std::task::{Context, Poll, Wake, Waker};

type Job = Pin<Box<dyn Future<Output = ()>>>;

struct Ticket {
    id: usize,
    ready: Arc<Mutex<VecDeque<usize>>>,
}

impl Wake for Ticket {
    fn wake(self: Arc<Self>) {
        self.ready.lock().unwrap().push_back(self.id);
    }
}

fn run(jobs: Vec<Job>) -> usize {
    let ready = Arc::new(Mutex::new((0..jobs.len()).collect::<VecDeque<_>>()));
    let mut left = jobs.len();
    let mut slots: Vec<Option<Job>> = jobs.into_iter().map(Some).collect();
    loop {
        let next = ready.lock().unwrap().pop_front();
        let Some(id) = next else { return left };
        let Some(job) = slots[id].as_mut() else { continue };
        let waker = Waker::from(Arc::new(Ticket { id, ready: ready.clone() }));
        if let Poll::Ready(()) = job.as_mut().poll(&mut Context::from_waker(&waker)) {
            slots[id] = None;
            left -= 1;
        }
    }
}

fn main() {
    let jobs: Vec<Job> = vec![Box::pin(async {})];
    println!("{}", run(jobs));
}
`,
hint: 'Give each job a waker that knows its index. Release the lock on the queue before you poll, or a wake will block.',
wrong: [['slots[id] = None;\n            left -= 1;', 'left -= 1;']] }
]
} satisfies Chapter;
