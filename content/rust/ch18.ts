import type { Chapter } from '../../src/lib/course/types.ts';

export default {
id: 'ch18', title: 'Concurrency in depth', summary: 'Scoped threads, atomics, locks, condition variables and a thread pool.',
lessons: [

{ id: 'scoped-threads', bin: 'ch18_01_scoped_threads', title: 'Scoped threads', type: 'code', kind: 'step', difficulty: 6,
body: String.raw`Two threads only need to read a list that ~main~ owns. Sharing it for reading is harmless, and this is still rejected with ~error[E0373]~:

~~~rust
use std::thread;

fn main() {
    let words = vec!["a", "b"];
    let t = thread::spawn(|| println!("{}", words.len()));
    println!("{}", words[0]);
    t.join().unwrap();
}
~~~

The new thread could outlive the variable. The compiler cannot know that you call ~join~ in time, so ~spawn~ demands that the closure borrows nothing local. That demand is written as the bound ~'static~.

You can solve this with ~move~, or with ~Arc~. Both are more than this job needs. You can see that the thread is joined two lines later, and the signature of ~spawn~ has no way to say that.

~thread::scope~ creates a region. Every thread spawned inside it is joined before the region ends. Because the compiler knows that, those threads may borrow:

~~~rust
use std::thread;

fn main() {
    let words = vec!["a", "b"];
    thread::scope(|s| {
        s.spawn(|| println!("{}", words.len()));
    });
    println!("{}", words[0]);
}
~~~

No ~move~, no ~Arc~, no handle to remember. If a thread in a scope panics, the scope waits for the others and then panics itself, so a failure cannot be lost.

Any number of threads may read ~words~ at once, because shared references may be used across threads when the type is ~Sync~.`,
task: ['Support wants the weights report computed on a second thread while the first parcel is shown', 'Fix `report` with a scope, without cloning the list'],
starterError: 'E0373',
starter: String.raw`use std::thread;

fn report(weights: &[u32]) -> (u32, u32) {
    let list = weights.to_vec();
    let worker = thread::spawn(|| list.iter().sum::<u32>());
    let first = list.first().copied().unwrap_or(0);
    (first, worker.join().unwrap())
}

fn main() {
    println!("{:?}", report(&[3, 4]));
}
`,
tests: String.raw`#[test]
fn gives_the_first_and_the_total() {
    assert_eq!(report(&[5, 1, 2]), (5, 8));
    assert_eq!(report(&[]), (0, 0));
}`,
solution: String.raw`use std::thread;

fn report(weights: &[u32]) -> (u32, u32) {
    thread::scope(|s| {
        let worker = s.spawn(|| weights.iter().sum::<u32>());
        let first = weights.first().copied().unwrap_or(0);
        (first, worker.join().unwrap())
    })
}

fn main() {
    println!("{:?}", report(&[3, 4]));
}
`,
hint: 'Put the spawn and the join inside `thread::scope`, and let the scope return the tuple.',
wrong: [['unwrap_or(0)', 'unwrap_or(1)']],
snippets: [
{ compiles: false, errorCode: 'E0373', code: String.raw`use std::thread;

fn main() {
    let words = vec!["a", "b"];
    let t = thread::spawn(|| println!("{}", words.len()));
    println!("{}", words[0]);
    t.join().unwrap();
}` },
{ compiles: true, stdout: '2\na', code: String.raw`use std::thread;

fn main() {
    let words = vec!["a", "b"];
    thread::scope(|s| {
        s.spawn(|| println!("{}", words.len()));
    });
    println!("{}", words[0]);
}` }] },

{ id: 'scoped-split', bin: 'ch18_02_scoped_split', title: 'Splitting the data', type: 'code', kind: 'step', difficulty: 6,
body: String.raw`Scoped threads may write too, under the usual borrow rules: two threads may not write to the same data. ~chunks_mut~ cuts a slice into parts that do not overlap, and each thread gets one.

~~~rust
use std::thread;

fn main() {
    let mut prices = [10, 20, 30, 40];
    thread::scope(|s| {
        for part in prices.chunks_mut(2) {
            s.spawn(move || {
                for p in part {
                    *p += 1;
                }
            });
        }
    });
    println!("{prices:?}"); // [11, 21, 31, 41]
}
~~~

Here ~move~ hands each thread its own ~part~, which is a reference to two items. The data stays in ~main~, and it is usable again after the closing brace of the scope.

This is the split you met when building a safe API over unsafe code. The library proves once that the chunks are separate, so your threads need no lock and no atomic.

The chunk size decides how many threads start. ~chunks_mut(2)~ on four items gives two parts, and the last part is shorter when the length does not divide evenly. A size of zero panics.

Starting a thread has a cost. For a few small items a plain loop wins, so measure before you split work.`,
task: ['Idris applies a fuel surcharge of 5 cents to every invoice line', 'Write `surcharge` so that each chunk of `size` lines is updated on its own scoped thread'],
starter: String.raw`use std::thread;

fn surcharge(lines: &mut [u64], size: usize) {
    thread::scope(|s| {
        // one thread per chunk
    });
}

fn main() {
    let mut lines = [100, 200, 300];
    surcharge(&mut lines, 2);
    println!("{lines:?}");
}
`,
tests: String.raw`#[test]
fn every_line_is_charged_once() {
    let mut v = [0, 10, 20, 30, 40];
    surcharge(&mut v, 2);
    assert_eq!(v, [5, 15, 25, 35, 45]);
    surcharge(&mut v, 100);
    assert_eq!(v, [10, 20, 30, 40, 50]);
}`,
solution: String.raw`use std::thread;

fn surcharge(lines: &mut [u64], size: usize) {
    thread::scope(|s| {
        for part in lines.chunks_mut(size) {
            s.spawn(move || {
                for cents in part {
                    *cents += 5;
                }
            });
        }
    });
}

fn main() {
    let mut lines = [100, 200, 300];
    surcharge(&mut lines, 2);
    println!("{lines:?}");
}
`,
hint: 'Loop over `lines.chunks_mut(size)` inside the scope, and move each part into its closure.',
wrong: [['chunks_mut(size)', 'chunks_mut(size).take(1)']],
snippets: [
{ compiles: true, stdout: '[11, 21, 31, 41]', code: String.raw`use std::thread;

fn main() {
    let mut prices = [10, 20, 30, 40];
    thread::scope(|s| {
        for part in prices.chunks_mut(2) {
            s.spawn(move || {
                for p in part {
                    *p += 1;
                }
            });
        }
    });
    println!("{prices:?}");
}` }] },

{ id: 'two-writers', bin: 'ch18_03_two_writers', title: 'Two writers, one total', type: 'code', kind: 'step', difficulty: 6,
body: String.raw`A scope lets threads borrow, and it does not relax the rules of borrowing:

~~~rust
use std::thread;

fn main() {
    let mut total = 0;
    thread::scope(|s| {
        s.spawn(|| total += 1);
        s.spawn(|| total += 2);
    });
    println!("{total}");
}
~~~

~~~text
error[E0499]: cannot borrow ${'`'}total${'`'} as mutable more than once at a time
 --> src/main.rs:7:17
  |
5 |     thread::scope(|s| {
  |                    - has type ${'`'}&'1 Scope<'1, '_>${'`'}
6 |         s.spawn(|| total += 1);
  |         ----------------------
  |         |       |  |
  |         |       |  first borrow occurs due to use of ${'`'}total${'`'} in closure
  |         |       first mutable borrow occurs here
  |         argument requires that ${'`'}total${'`'} is borrowed for ${'`'}'1${'`'}
7 |         s.spawn(|| total += 2);
  |                 ^^ ----- second borrow occurs due to use of ${'`'}total${'`'} in closure
  |                 |
  |                 second mutable borrow occurs here
  |
...
~~~

Each closure needs ~total~ mutably for the whole life of its thread. In C or Go this compiles and loses updates now and then.

- Return a value from each thread and add the results: choose this first, because nothing is shared.
- Use an atomic or a ~Mutex~: choose this when threads must see each other's progress.

A scoped spawn returns a handle, as ~thread::spawn~ does. Its ~join~ gives the value that the closure returned, wrapped in a ~Result~ that is ~Err~ if the thread panicked. The handle cannot leave the scope, so join it inside.

Returning values is often faster too. No thread has to wait for another one to release a shared number, and the final addition happens once, on the thread that started the work.`,
task: ['Mara counts parcels in two sacks at the same time', 'Fix `count` so that each thread returns its own number and the caller adds them'],
starterError: 'E0499',
starter: String.raw`use std::thread;

fn count(left: &[u32], right: &[u32]) -> usize {
    let mut total = 0;
    thread::scope(|s| {
        s.spawn(|| total += left.len());
        s.spawn(|| total += right.len());
    });
    total
}

fn main() {
    println!("{}", count(&[1, 2], &[3]));
}
`,
tests: String.raw`#[test]
fn adds_both_sacks() {
    assert_eq!(count(&[1, 2], &[3, 4, 5]), 5);
    assert_eq!(count(&[], &[9]), 1);
}`,
solution: String.raw`use std::thread;

fn count(left: &[u32], right: &[u32]) -> usize {
    thread::scope(|s| {
        let a = s.spawn(|| left.len());
        let b = s.spawn(|| right.len());
        a.join().unwrap() + b.join().unwrap()
    })
}

fn main() {
    println!("{}", count(&[1, 2], &[3]));
}
`,
hint: 'Keep the two handles, and join them inside the scope.',
wrong: [['+ b.join().unwrap()', '']],
snippets: [
{ compiles: false, errorCode: 'E0499', code: String.raw`use std::thread;

fn main() {
    let mut total = 0;
    thread::scope(|s| {
        s.spawn(|| total += 1);
        s.spawn(|| total += 2);
    });
    println!("{total}");
}` }] },

{ id: 'fork-join', bin: 'ch18_04_fork_join', title: 'Fork and join', type: 'code', kind: 'step', difficulty: 6,
body: String.raw`Split, work and join has a name: **fork and join**. You cut the input into parts, start a thread per part, and combine the results after all of them finish.

~~~rust
use std::thread;

fn main() {
    let grams = [1u32, 2, 3, 4, 5];
    let total: u32 = thread::scope(|s| {
        let handles: Vec<_> = grams
            .chunks(2)
            .map(|part| s.spawn(move || part.iter().sum::<u32>()))
            .collect();
        handles.into_iter().map(|h| h.join().unwrap()).sum()
    });
    println!("{total}"); // 15
}
~~~

Collect the handles first, then join them. If you join inside the same ~map~ that spawns, the iterator is lazy and each thread finishes before the next one starts. The program is correct and no faster than a loop.

To pick the chunk size from a number of workers, divide and round up with ~len.div_ceil(workers)~. For an empty list that gives zero, and ~chunks(0)~ panics, so finish with ~.max(1)~.

This shape fits work on data that is already in memory: resizing images, checking files, summing columns. It does not fit a server that must keep accepting requests while jobs run. For that you need threads that live longer, as in a thread pool.`,
task: ['Pim searches the depot log for a word', '`count_matches(lines, needle, workers)` counts the lines that contain `needle`', 'Split the lines into at most `workers` parts, each on its own scoped thread'],
starter: String.raw`use std::thread;

fn count_matches(lines: &[&str], needle: &str, workers: usize) -> usize {
    let size = lines.len() / workers;
    thread::scope(|s| {
        let handles: Vec<_> = lines
            .chunks(size)
            .map(|part| s.spawn(move || part.len()))
            .collect();
        handles.into_iter().map(|h| h.join().unwrap()).sum()
    })
}

fn main() {
    let log = ["ok", "error: disk", "ok", "error: net"];
    println!("{}", count_matches(&log, "error", 2));
}
`,
expected: '2',
tests: String.raw`#[test]
fn counts_across_parts() {
    let lines = ["x1", "y", "x2", "y", "x3"];
    assert_eq!(count_matches(&lines, "x", 2), 3);
    assert_eq!(count_matches(&lines, "x", 1), 3);
}

#[test]
fn more_workers_than_lines() {
    assert_eq!(count_matches(&["ab"], "a", 8), 1);
}

#[test]
fn empty_input() {
    assert_eq!(count_matches(&[], "a", 4), 0);
}`,
solution: String.raw`use std::thread;

fn count_matches(lines: &[&str], needle: &str, workers: usize) -> usize {
    let size = lines.len().div_ceil(workers).max(1);
    thread::scope(|s| {
        let handles: Vec<_> = lines
            .chunks(size)
            .map(|part| s.spawn(move || part.iter().filter(|l| l.contains(needle)).count()))
            .collect();
        handles.into_iter().map(|h| h.join().unwrap()).sum()
    })
}

fn main() {
    let log = ["ok", "error: disk", "ok", "error: net"];
    println!("{}", count_matches(&log, "error", 2));
}
`,
hint: 'Check two things: how the chunk size is computed for small inputs, and what each thread counts.',
wrong: [['.div_ceil(workers).max(1)', ' / workers']],
snippets: [
{ compiles: true, stdout: '15', code: String.raw`use std::thread;

fn main() {
    let grams = [1u32, 2, 3, 4, 5];
    let total: u32 = thread::scope(|s| {
        let handles: Vec<_> = grams
            .chunks(2)
            .map(|part| s.spawn(move || part.iter().sum::<u32>()))
            .collect();
        handles.into_iter().map(|h| h.join().unwrap()).sum()
    });
    println!("{total}");
}` }] },

{ id: 'atomics', bin: 'ch18_05_atomics', title: 'Atomics', type: 'code', kind: 'step', difficulty: 6,
tip: "A `Mutex` is easier to get right than a set of atomics. Reach for an atomic when one small value is all you share. Source: Clippy documentation, mutex_atomic.",
body: String.raw`Several threads count their scans. A counter behind a ~Mutex~ works, and for a single number the processor offers something lighter:

~~~rust
use std::sync::atomic::{AtomicU32, Ordering};
use std::thread;

fn main() {
    let hits = AtomicU32::new(0);
    thread::scope(|s| {
        for _ in 0..4 {
            s.spawn(|| {
                for _ in 0..1000 {
                    hits.fetch_add(1, Ordering::Relaxed);
                }
            });
        }
    });
    println!("{}", hits.load(Ordering::Relaxed)); // 4000
}
~~~

~hits~ is not ~mut~: atomics allow writing through ~&~, safely across threads.

An **atomic** operation happens completely or not at all, as seen by other threads. ~fetch_add~ reads, adds and writes in one step. A ~load~ followed by a ~store~ is two steps, and another thread can act between them. Then the total differs from run to run.

![With separate load and store, two threads can read the same value and one update is lost.](fig:lost-update)

An atomic is not a number with extra safety. Writing ~n += 1~ on an ~AtomicU32~ fails with ~error[E0368]~, because each access must name its ordering.

For a single update choose ~fetch_add~, ~fetch_sub~ or ~fetch_max~. Choose a ~Mutex~ as soon as two values must change together.`,
task: ['Noor tracks how many scans arrive and the heaviest one, from several threads', 'Fix `record` so that it compiles and stays correct under concurrency'],
starterError: 'E0368',
starter: String.raw`use std::sync::atomic::{AtomicU32, Ordering};

fn record(count: &mut AtomicU32, heaviest: &AtomicU32, grams: u32) {
    *count += 1;
    heaviest.store(grams, Ordering::SeqCst);
}

fn main() {
    let (mut c, h) = (AtomicU32::new(0), AtomicU32::new(0));
    record(&mut c, &h, 40);
    println!("{c:?} {h:?}");
}
`,
tests: String.raw`#[test]
fn counts_and_keeps_the_heaviest() {
    let (c, h) = (AtomicU32::new(0), AtomicU32::new(0));
    std::thread::scope(|s| {
        for i in 1..=4u32 {
            let (c, h) = (&c, &h);
            s.spawn(move || {
                for j in 0..100 {
                    record(c, h, i * 100 + j);
                }
            });
        }
    });
    record(&c, &h, 1);
    assert_eq!(c.load(Ordering::SeqCst), 401);
    assert_eq!(h.load(Ordering::SeqCst), 499);
}`,
solution: String.raw`use std::sync::atomic::{AtomicU32, Ordering};

fn record(count: &AtomicU32, heaviest: &AtomicU32, grams: u32) {
    count.fetch_add(1, Ordering::SeqCst);
    heaviest.fetch_max(grams, Ordering::SeqCst);
}

fn main() {
    let (c, h) = (AtomicU32::new(0), AtomicU32::new(0));
    record(&c, &h, 40);
    println!("{c:?} {h:?}");
}
`,
hint: 'Threads can only share `&`, and each of the two updates has its own one-step method.',
wrong: [['heaviest.fetch_max(grams', 'heaviest.swap(grams']],
snippets: [
{ compiles: true, stdout: '4000', code: String.raw`use std::sync::atomic::{AtomicU32, Ordering};
use std::thread;

fn main() {
    let hits = AtomicU32::new(0);
    thread::scope(|s| {
        for _ in 0..4 {
            s.spawn(|| {
                for _ in 0..1000 {
                    hits.fetch_add(1, Ordering::Relaxed);
                }
            });
        }
    });
    println!("{}", hits.load(Ordering::Relaxed));
}` },
{ compiles: false, errorCode: 'E0368', code: String.raw`use std::sync::atomic::AtomicU32;

fn main() {
    let mut n = AtomicU32::new(0);
    n += 1;
}` }] },

{ id: 'compare-exchange', bin: 'ch18_06_compare_exchange', title: 'Change only if unchanged', type: 'code', kind: 'step', difficulty: 7,
body: String.raw`To take from a budget you must check and subtract together. No single ~fetch_~ method does your check. ~compare_exchange~ writes a new value only if the current one is still the one you read:

~~~rust
use std::sync::atomic::{AtomicU32, Ordering};

fn main() {
    let n = AtomicU32::new(5);
    println!("{:?}", n.compare_exchange(5, 3, Ordering::SeqCst, Ordering::SeqCst));
    println!("{:?}", n.compare_exchange(5, 1, Ordering::SeqCst, Ordering::SeqCst));
}
~~~

The first call gives ~Ok(5)~. The second gives ~Err(3)~, the value that is there now. The arguments are the value you expect, the new value, the ordering on success and the ordering on failure.

In a loop you retry with the value from ~Err~. Check your condition again on every pass, because the number has changed since you last looked.

The loop takes no lock. A thread that loses the race does not sleep. It looks at the new value and tries again. That is fast while conflicts are rare. When many threads fight over one number, each retry is wasted work.

The method ~try_update~ writes this loop for you, given a closure that returns the new value or ~None~. Older code calls it ~fetch_update~, a name that is now deprecated. Write the loop by hand once, so that you know what it hides.`,
task: ['The courier app has a shared budget of map requests', '`try_take(budget, n)` subtracts `n` and returns `true` when at least `n` remain', 'Otherwise it changes nothing and returns `false`, also when several threads call it at once'],
extra: ['Add `refill(budget, n, cap)` that never goes above `cap`'],
starter: String.raw`use std::sync::atomic::{AtomicU32, Ordering};

fn try_take(budget: &AtomicU32, n: u32) -> bool {
    budget.fetch_sub(n, Ordering::SeqCst);
    true
}

fn main() {
    let b = AtomicU32::new(5);
    println!("{} {} {}", try_take(&b, 3), try_take(&b, 3), b.load(Ordering::SeqCst));
}
`,
expected: 'true false 2',
tests: String.raw`#[test]
fn takes_down_to_zero() {
    let b = AtomicU32::new(3);
    assert!(try_take(&b, 3));
    assert_eq!(b.load(Ordering::SeqCst), 0);
    assert!(!try_take(&b, 1));
    assert_eq!(b.load(Ordering::SeqCst), 0);
}

#[test]
fn threads_never_overdraw() {
    let b = AtomicU32::new(1000);
    let taken = AtomicU32::new(0);
    std::thread::scope(|s| {
        for _ in 0..4 {
            s.spawn(|| {
                for _ in 0..500 {
                    if try_take(&b, 1) {
                        taken.fetch_add(1, Ordering::SeqCst);
                    }
                }
            });
        }
    });
    assert_eq!(taken.load(Ordering::SeqCst), 1000);
    assert_eq!(b.load(Ordering::SeqCst), 0);
}`,
solution: String.raw`use std::sync::atomic::{AtomicU32, Ordering};

fn try_take(budget: &AtomicU32, n: u32) -> bool {
    let mut current = budget.load(Ordering::SeqCst);
    loop {
        if current < n {
            return false;
        }
        match budget.compare_exchange(current, current - n, Ordering::SeqCst, Ordering::SeqCst) {
            Ok(_) => return true,
            Err(actual) => current = actual,
        }
    }
}

fn main() {
    let b = AtomicU32::new(5);
    println!("{} {} {}", try_take(&b, 3), try_take(&b, 3), b.load(Ordering::SeqCst));
}
`,
hint: 'Load once. Then loop: give up if too little is left, else try to exchange and keep the value you get back.',
wrong: [['current < n', 'current <= n']],
snippets: [
{ compiles: true, stdout: 'Ok(5)\nErr(3)', code: String.raw`use std::sync::atomic::{AtomicU32, Ordering};

fn main() {
    let n = AtomicU32::new(5);
    println!("{:?}", n.compare_exchange(5, 3, Ordering::SeqCst, Ordering::SeqCst));
    println!("{:?}", n.compare_exchange(5, 1, Ordering::SeqCst, Ordering::SeqCst));
}` }] },

{ id: 'memory-ordering', bin: 'ch18_07_memory_ordering', title: 'Memory ordering', type: 'quiz', kind: 'step', difficulty: 7,
tip: "Mara Bos, author of Rust Atomics and Locks, warns against `SeqCst` as a habit. It does not repair a wrong algorithm, and it tells a reader that a total order matters when it may not. Source: Mara Bos, Rust Atomics and Locks.",
body: String.raw`The ordering argument says what **else** must be visible to a thread that sees your write.

| Ordering | Promise | Typical use |
| --- | --- | --- |
| ~Relaxed~ | this value only | counters and statistics |
| ~Release~ with ~Acquire~ | writes before the release are seen after the acquire | publishing data with a flag |
| ~SeqCst~ | one order that all threads agree on | the rare algorithm that needs that order |

A ~Mutex~ does an acquire on lock and a release on unlock, which is why data written under it is visible to the next holder. If you set a "ready" flag with ~Relaxed~, another thread may see the flag before the data.

Choose ~Relaxed~ only when nothing else depends on the number. A wrong ordering often passes every test on your laptop and fails on another processor.

~~~predict
Two threads each run ~x.store(x.load(SeqCst) + 1, SeqCst)~ once. Can ~x~ end at 1 instead of 2?
---
Yes, it can. The strongest ordering does not join two operations into one. Use ~fetch_add~ here.
~~~

Atomics exist for several widths, from ~AtomicBool~ to ~AtomicU64~ and ~AtomicPtr~. There is none for a ~String~ or a struct, and for those you need a lock. An ~AtomicBool~ is a common stop signal: workers test it between jobs and return when it is set.`,
question: 'A thread fills a buffer and then sets a flag that readers test. Which pair of orderings does it need at least?',
options: ['`Relaxed` for both', '`Release` on the store, `Acquire` on the load', '`Acquire` on the store, `Release` on the load', 'No ordering, a plain `bool` will do'],
answer: 1,
explain: 'The release publishes the earlier writes, and the acquire that sees the flag also sees them.',
why: ['The flag could be seen before the buffer is.', null, 'The writer releases and the reader acquires, not the reverse.', 'Writing a plain `bool` from another thread is a data race.'],
more: [
{ question: 'Which counter is safe to update with `Relaxed`?', options: ['A count of requests shown on a dashboard', 'A flag that says a table is ready', 'The index that publishes a new message', 'A reference count that decides when to free'], answer: 0, explain: 'Nothing else depends on seeing that number at a certain moment.', why: [null, 'Readers depend on the table behind the flag.', 'Readers depend on the message behind the index.', 'Freeing depends on all earlier uses being visible.'] }] },

{ id: 'publish-flag', bin: 'ch18_20_publish_flag', title: 'Publishing with a flag', type: 'code', kind: 'step', difficulty: 8,
body: String.raw`One thread produces a value and another picks it up, with no lock. The order is fixed: the writer stores the data and **then** raises a flag with ~Release~. The reader checks the flag with ~Acquire~ and only then reads the data.

~~~rust
use std::sync::atomic::{AtomicBool, AtomicU64, Ordering};
use std::thread;

fn main() {
    let total = AtomicU64::new(0);
    let done = AtomicBool::new(false);
    thread::scope(|s| {
        s.spawn(|| {
            total.store(4200, Ordering::Relaxed);
            done.store(true, Ordering::Release);
        });
        while !done.load(Ordering::Acquire) {
            std::hint::spin_loop();
        }
        println!("{}", total.load(Ordering::Relaxed)); // 4200
    });
}
~~~

When the ~Acquire~ load sees the ~true~ written by the ~Release~ store, everything the writer did before that store is visible to the reader. So the data itself may use ~Relaxed~. With ~Relaxed~ on the flag, the reader could see ~true~ and still read the old total.

~std::sync::atomic::fence~ places the same barrier on a line of its own: ~fence(Release)~ before a ~Relaxed~ store of the flag, and ~fence(Acquire)~ after a ~Relaxed~ load that saw it. It helps when one barrier serves several flags, or when only a successful check should pay for it.

A passing test does not prove that your orderings are right. An x86 processor gives strong ordering by itself, so wrong code often passes there and fails on ARM. The tests below check the logic only, so review the orderings by reading them.`,
task: ["A locker slot passes a parcel from Noor's intake thread to the courier app, once", '`publish` stores the locker number and the weight, then marks the slot ready', '`read` returns `None` before that, and `Some((locker, grams))` after it', 'Use `Release` and `Acquire` on the flag'],
starter: String.raw`use std::sync::atomic::{AtomicBool, AtomicU32, Ordering};

#[derive(Default)]
struct Slot {
    locker: AtomicU32,
    grams: AtomicU32,
    ready: AtomicBool,
}

impl Slot {
    fn publish(&self, locker: u32, grams: u32) {
        self.locker.store(locker, Ordering::Relaxed);
        self.grams.store(grams, Ordering::Relaxed);
    }

    fn read(&self) -> Option<(u32, u32)> {
        Some((self.locker.load(Ordering::Relaxed), self.grams.load(Ordering::Relaxed)))
    }
}

fn main() {
    let slot = Slot::default();
    println!("{:?}", slot.read());
    slot.publish(7, 900);
    println!("{:?}", slot.read());
}
`,
expected: 'None\nSome((7, 900))',
tests: String.raw`#[test]
fn nothing_before_publish() {
    assert_eq!(Slot::default().read(), None);
}

#[test]
fn right_values_after_publish() {
    let slot = Slot::default();
    slot.publish(12, 450);
    assert_eq!(slot.read(), Some((12, 450)));
}

#[test]
fn zeros_are_values_too() {
    let slot = Slot::default();
    slot.publish(0, 0);
    assert_eq!(slot.read(), Some((0, 0)));
}

#[test]
fn another_thread_never_sees_half_a_parcel() {
    let slot = Slot::default();
    std::thread::scope(|s| {
        s.spawn(|| slot.publish(7, 900));
        for _ in 0..1000 {
            if let Some(parcel) = slot.read() {
                assert_eq!(parcel, (7, 900));
            }
        }
    });
    assert_eq!(slot.read(), Some((7, 900)));
}`,
solution: String.raw`use std::sync::atomic::{AtomicBool, AtomicU32, Ordering};

#[derive(Default)]
struct Slot {
    locker: AtomicU32,
    grams: AtomicU32,
    ready: AtomicBool,
}

impl Slot {
    fn publish(&self, locker: u32, grams: u32) {
        self.locker.store(locker, Ordering::Relaxed);
        self.grams.store(grams, Ordering::Relaxed);
        self.ready.store(true, Ordering::Release);
    }

    fn read(&self) -> Option<(u32, u32)> {
        if !self.ready.load(Ordering::Acquire) {
            return None;
        }
        Some((self.locker.load(Ordering::Relaxed), self.grams.load(Ordering::Relaxed)))
    }
}

fn main() {
    let slot = Slot::default();
    println!("{:?}", slot.read());
    slot.publish(7, 900);
    println!("{:?}", slot.read());
}
`,
hint: 'The flag is the last thing the writer touches and the first thing the reader looks at.',
wrong: [['self.ready.store(true,', 'self.ready.store(false,'], ['!self.ready.load(Ordering::Acquire)', 'false'], ['Some((self.locker.load(Ordering::Relaxed), self.grams.load(Ordering::Relaxed)))', 'Some((self.grams.load(Ordering::Relaxed), self.locker.load(Ordering::Relaxed)))']],
snippets: [
{ compiles: true, stdout: '4200', code: String.raw`use std::sync::atomic::{AtomicBool, AtomicU64, Ordering};
use std::thread;

fn main() {
    let total = AtomicU64::new(0);
    let done = AtomicBool::new(false);
    thread::scope(|s| {
        s.spawn(|| {
            total.store(4200, Ordering::Relaxed);
            done.store(true, Ordering::Release);
        });
        while !done.load(Ordering::Acquire) {
            std::hint::spin_loop();
        }
        println!("{}", total.load(Ordering::Relaxed));
    });
}` }] },

{ id: 'rwlock-condvar', bin: 'ch18_08_condvar', title: 'Waiting for a change', type: 'code', kind: 'step', difficulty: 7,
body: String.raw`A thread must wait until something happens. Checking again and again wastes a processor core, and sleeping for a fixed time is either too slow or too busy. You want to sleep until someone says that something changed.

A ~Condvar~, or condition variable, works together with a ~Mutex~. ~wait~ unlocks the mutex, sleeps, and locks it again before it returns. ~notify_one~ wakes one sleeper.

~~~rust
use std::sync::{Condvar, Mutex};
use std::thread;

fn main() {
    let ready = Mutex::new(false);
    let changed = Condvar::new();
    thread::scope(|s| {
        s.spawn(|| {
            *ready.lock().unwrap() = true;
            changed.notify_one();
        });
        let mut flag = ready.lock().unwrap();
        while !*flag {
            flag = changed.wait(flag).unwrap();
        }
        println!("go");
    });
}
~~~

The waiting side locks, tests the flag and only then sleeps. Because the test and the sleep happen under one lock, the signal cannot slip between them. The ~while~ is required, since ~wait~ may return without a notification.

The notifying side changes the data while holding the lock, then notifies. If the flag changed without the lock, the change could land between the test and the sleep, and the waiter would never wake.

> Remember: wait in a loop, under the same lock that guards the condition.`,
task: ['Vans may leave only after the gate opens', 'Write `open` so that it sets the flag and wakes every waiter, and `pass` so that it blocks until the gate is open'],
starter: String.raw`use std::sync::{Condvar, Mutex};

#[derive(Default)]
struct Gate {
    open: Mutex<bool>,
    changed: Condvar,
}

impl Gate {
    fn open(&self) {}

    fn pass(&self) {}
}

fn main() {
    let gate = Gate::default();
    gate.open();
    gate.pass();
    println!("through");
}
`,
tests: String.raw`use std::sync::mpsc::channel;
use std::sync::Arc;
use std::time::Duration;

#[test]
fn waiters_block_until_open() {
    let gate = Arc::new(Gate::default());
    let (tx, rx) = channel();
    for _ in 0..3 {
        let (gate, tx) = (gate.clone(), tx.clone());
        std::thread::spawn(move || {
            gate.pass();
            tx.send(()).unwrap();
        });
    }
    assert!(rx.recv_timeout(Duration::from_millis(50)).is_err());
    gate.open();
    for _ in 0..3 {
        assert!(rx.recv_timeout(Duration::from_secs(2)).is_ok());
    }
}

#[test]
fn an_open_gate_stays_open() {
    let gate = Gate::default();
    gate.open();
    gate.pass();
    gate.pass();
}`,
solution: String.raw`use std::sync::{Condvar, Mutex};

#[derive(Default)]
struct Gate {
    open: Mutex<bool>,
    changed: Condvar,
}

impl Gate {
    fn open(&self) {
        *self.open.lock().unwrap() = true;
        self.changed.notify_all();
    }

    fn pass(&self) {
        let mut open = self.open.lock().unwrap();
        while !*open {
            open = self.changed.wait(open).unwrap();
        }
    }
}

fn main() {
    let gate = Gate::default();
    gate.open();
    gate.pass();
    println!("through");
}
`,
hint: 'More than one van may be waiting, so think about which notify call you need.',
wrong: [['self.changed.notify_all();', 'self.changed.notify_one();']],
snippets: [
{ compiles: true, stdout: 'go', code: String.raw`use std::sync::{Condvar, Mutex};
use std::thread;

fn main() {
    let ready = Mutex::new(false);
    let changed = Condvar::new();
    thread::scope(|s| {
        s.spawn(|| {
            *ready.lock().unwrap() = true;
            changed.notify_one();
        });
        let mut flag = ready.lock().unwrap();
        while !*flag {
            flag = changed.wait(flag).unwrap();
        }
        println!("go");
    });
}` }] },

{ id: 'wait-guard', bin: 'ch18_09_wait_guard', title: 'The guard comes back', type: 'code', kind: 'step', difficulty: 7,
body: String.raw`~wait~ takes the guard **by value** and returns a new one. That is how the type system shows that you do not hold the lock while you sleep. Ignoring the returned guard fails:

~~~rust
use std::sync::{Condvar, Mutex};

fn main() {
    let ready = Mutex::new(true);
    let changed = Condvar::new();
    let flag = ready.lock().unwrap();
    while !*flag {
        let _new = changed.wait(flag);
    }
}
~~~

~~~text
error[E0382]: borrow of moved value: ${'`'}flag${'`'}
 --> src/main.rs:7:13
  |
6 |     let flag = ready.lock().unwrap();
  |         ---- move occurs because ${'`'}flag${'`'} has type ${'`'}std::sync::MutexGuard<'_, bool>${'`'}, which does not implement the ${'`'}Copy${'`'} trait
7 |     while !*flag {
  |     --------^^^^
  |     |       |
  |     |       value borrowed here after move
  |     inside of this loop
8 |         let _new = changed.wait(flag);
  |                                 ---- value moved here, in previous iteration of loop
...
~~~

The first pass moves ~flag~ into ~wait~, and the second test finds nothing there.

- Assign it back with ~flag = changed.wait(flag).unwrap();~: choose this in a loop you write.
- Use ~changed.wait_while(flag, |f| !*f)~: choose this for one clear condition.

The same shape works for any condition: a free slot, a non-empty list or a finished flag. The data behind the mutex is whatever the condition reads, and every thread that changes it has to notify.

~wait_while~ wraps the loop for you. It keeps waiting **while** the closure returns ~true~, so the closure states what is still missing, not what you hope for. It hands back the guard once the closure returns ~false~.`,
task: ['A courier takes a locker slot when one is free, and waits when none is', 'Fix `take` so that it compiles'],
starterError: 'E0382',
starter: String.raw`use std::sync::{Condvar, Mutex};

fn take(free: &Mutex<u32>, changed: &Condvar) -> u32 {
    let slots = free.lock().unwrap();
    while *slots == 0 {
        let _woken = changed.wait(slots).unwrap();
    }
    *slots -= 1;
    *slots
}

fn main() {
    println!("{}", take(&Mutex::new(2), &Condvar::new()));
}
`,
tests: String.raw`use std::sync::mpsc::channel;
use std::sync::Arc;
use std::time::Duration;

#[test]
fn takes_a_free_slot() {
    let free = Mutex::new(3);
    assert_eq!(take(&free, &Condvar::new()), 2);
    assert_eq!(*free.lock().unwrap(), 2);
}

#[test]
fn waits_for_a_slot() {
    let pair = Arc::new((Mutex::new(0), Condvar::new()));
    let (tx, rx) = channel();
    let other = pair.clone();
    std::thread::spawn(move || tx.send(take(&other.0, &other.1)).unwrap());
    assert!(rx.recv_timeout(Duration::from_millis(50)).is_err());
    *pair.0.lock().unwrap() = 1;
    pair.1.notify_one();
    assert_eq!(rx.recv_timeout(Duration::from_secs(2)), Ok(0));
}`,
solution: String.raw`use std::sync::{Condvar, Mutex};

fn take(free: &Mutex<u32>, changed: &Condvar) -> u32 {
    let slots = free.lock().unwrap();
    let mut slots = changed.wait_while(slots, |n| *n == 0).unwrap();
    *slots -= 1;
    *slots
}

fn main() {
    println!("{}", take(&Mutex::new(2), &Condvar::new()));
}
`,
hint: 'The guard that `wait` returns is the one you hold from then on.',
wrong: [['*slots -= 1;', '']],
snippets: [
{ compiles: false, errorCode: 'E0382', code: String.raw`use std::sync::{Condvar, Mutex};

fn main() {
    let ready = Mutex::new(true);
    let changed = Condvar::new();
    let flag = ready.lock().unwrap();
    while !*flag {
        let _new = changed.wait(flag);
    }
}` }] },

{ id: 'closable-queue', bin: 'ch18_10_closable_queue', title: 'A queue you can close', type: 'code', kind: 'step', difficulty: 8,
tip: "Put a limit on a queue between threads or tasks. Without one, a slow consumer lets it grow until memory runs out, and the limit makes the producer wait. Source: Alice Ryhl, Actors with Tokio.",
body: String.raw`A work queue needs two things from a waiting consumer: wake when an item arrives, and stop when no more will come. Keep both facts in one struct under one mutex, so that they are always read together:

~~~text
Mutex< { items: VecDeque, closed: bool } >  +  Condvar
~~~

A consumer waits while there are no items **and** the queue is open. After the wait, one of those is false. Popping the front then gives the right answer in both cases, a value or ~None~. Items pushed before the close are still handed out.

~notify_one~ suits a change that only one thread can use, such as one new item. ~notify_all~ suits a change that concerns everyone, such as closing. Waking too many costs some time. Waking too few leaves a thread asleep for good, so choose ~notify_all~ when unsure.

A channel is built from these parts. Use a channel when you move messages. Use a ~Condvar~ when the condition is your own, such as "the queue has room".

When your queue works, ask what each ~notify~ call is for, remove one, and see which test fails.`,
task: ['`push` adds an item and wakes one waiting consumer', '`close` marks the queue as finished and wakes all', '`pop` waits for an item and returns `None` only when the queue is closed and empty'],
starter: String.raw`use std::collections::VecDeque;
use std::sync::{Condvar, Mutex};

#[derive(Default)]
struct State {
    items: VecDeque<u32>,
    closed: bool,
}

#[derive(Default)]
struct Queue {
    state: Mutex<State>,
    changed: Condvar,
}

impl Queue {
    fn push(&self, item: u32) {
        self.state.lock().unwrap().items.push_back(item);
    }

    fn close(&self) {
        self.state.lock().unwrap().closed = true;
    }

    fn pop(&self) -> Option<u32> {
        self.state.lock().unwrap().items.pop_front()
    }
}

fn main() {
    let q = Queue::default();
    std::thread::scope(|s| {
        s.spawn(|| {
            q.push(1);
            q.push(2);
            q.close();
        });
        while let Some(n) = q.pop() {
            println!("{n}");
        }
    });
}
`,
expected: '1\n2',
tests: String.raw`use std::sync::mpsc::channel;
use std::time::Duration;

#[test]
fn closed_queue_is_drained_first() {
    let q = Queue::default();
    q.push(4);
    q.push(5);
    q.close();
    assert_eq!([q.pop(), q.pop(), q.pop()], [Some(4), Some(5), None]);
}

#[test]
fn pop_waits_for_a_push_and_close() {
    let q = std::sync::Arc::new(Queue::default());
    let (tx, rx) = channel();
    let consumer = q.clone();
    std::thread::spawn(move || {
        while let Some(n) = consumer.pop() {
            tx.send(n).unwrap();
        }
        tx.send(0).unwrap();
    });
    // An empty, open queue has nothing to say yet.
    assert!(rx.recv_timeout(Duration::from_millis(50)).is_err());
    q.push(7);
    assert_eq!(rx.recv_timeout(Duration::from_secs(2)), Ok(7));
    // Give the consumer time to fall asleep again, so that close must wake it.
    assert!(rx.recv_timeout(Duration::from_millis(50)).is_err());
    q.close();
    assert_eq!(rx.recv_timeout(Duration::from_secs(2)), Ok(0));
}`,
solution: String.raw`use std::collections::VecDeque;
use std::sync::{Condvar, Mutex};

#[derive(Default)]
struct State {
    items: VecDeque<u32>,
    closed: bool,
}

#[derive(Default)]
struct Queue {
    state: Mutex<State>,
    changed: Condvar,
}

impl Queue {
    fn push(&self, item: u32) {
        self.state.lock().unwrap().items.push_back(item);
        self.changed.notify_one();
    }

    fn close(&self) {
        self.state.lock().unwrap().closed = true;
        self.changed.notify_all();
    }

    fn pop(&self) -> Option<u32> {
        let guard = self.state.lock().unwrap();
        let mut state = self
            .changed
            .wait_while(guard, |s| s.items.is_empty() && !s.closed)
            .unwrap();
        state.items.pop_front()
    }
}

fn main() {
    let q = Queue::default();
    std::thread::scope(|s| {
        s.spawn(|| {
            q.push(1);
            q.push(2);
            q.close();
        });
        while let Some(n) = q.pop() {
            println!("{n}");
        }
    });
}
`,
hint: 'The wait condition mentions both fields. Every method that changes a field has someone to tell.',
wrong: [['self.changed.notify_all();', '']] },

{ id: 'rwlock', bin: 'ch18_11_rwlock', title: 'Many readers, one writer', type: 'code', kind: 'step', difficulty: 6,
body: String.raw`~RwLock~ has two kinds of lock. ~read~ may be held by many threads at once, and ~write~ by one, with no readers.

~~~rust
use std::sync::RwLock;

fn main() {
    let config = RwLock::new(vec!["a"]);
    {
        let first = config.read().unwrap();
        let second = config.read().unwrap();
        println!("{} {}", first.len(), second.len()); // 1 1
    }
    config.write().unwrap().push("b");
    println!("{}", config.read().unwrap().len()); // 2
}
~~~

It suits data that is read often and changed rarely, such as settings or a routing table. It costs more to take than a ~Mutex~, so for short critical sections a ~Mutex~ is often faster. Measure both before you decide.

Locks are released when the guard is dropped, so the inner block matters. Without it, ~first~ and ~second~ would still be alive at the call to ~write~. The same rule applies to a ~Mutex~: to hold a lock for less time, give the guard a smaller scope.

~~~predict
One thread holds a ~read~ guard and then asks for ~write~ on the same ~RwLock~. What is the result?
---
It never gets the lock. The writer waits for all readers to leave, and one of them is itself.
~~~`,
task: ['The list of hubs is read by every request and changed only when a depot opens', 'Write `add_hub`: add the name if it is not there yet, and return the number of hubs'],
starter: String.raw`use std::sync::RwLock;

fn add_hub(hubs: &RwLock<Vec<String>>, name: &str) -> usize {
    hubs.read().unwrap().len()
}

fn main() {
    let hubs = RwLock::new(vec!["NORTH".to_string()]);
    println!("{}", add_hub(&hubs, "EAST"));
}
`,
tests: String.raw`#[test]
fn adds_a_new_hub_once() {
    let hubs = RwLock::new(vec!["NORTH".to_string()]);
    assert_eq!(add_hub(&hubs, "EAST"), 2);
    assert_eq!(add_hub(&hubs, "EAST"), 2);
    assert_eq!(*hubs.read().unwrap(), ["NORTH", "EAST"]);
}

#[test]
fn concurrent_adds_do_not_duplicate() {
    let hubs = RwLock::new(Vec::new());
    std::thread::scope(|s| {
        for _ in 0..8 {
            s.spawn(|| add_hub(&hubs, "WEST"));
        }
    });
    assert_eq!(hubs.read().unwrap().len(), 1);
}`,
solution: String.raw`use std::sync::RwLock;

fn add_hub(hubs: &RwLock<Vec<String>>, name: &str) -> usize {
    let mut list = hubs.write().unwrap();
    if !list.iter().any(|h| h == name) {
        list.push(name.to_string());
    }
    list.len()
}

fn main() {
    let hubs = RwLock::new(vec!["NORTH".to_string()]);
    println!("{}", add_hub(&hubs, "EAST"));
}
`,
hint: 'The check and the push must happen under one guard, or another thread can act between them.',
wrong: [['if !list.iter().any(|h| h == name) {', 'if true {']],
snippets: [
{ compiles: true, stdout: '1 1\n2', code: String.raw`use std::sync::RwLock;

fn main() {
    let config = RwLock::new(vec!["a"]);
    {
        let first = config.read().unwrap();
        let second = config.read().unwrap();
        println!("{} {}", first.len(), second.len());
    }
    config.write().unwrap().push("b");
    println!("{}", config.read().unwrap().len());
}` }] },

{ id: 'deadlocks', bin: 'ch18_12_deadlocks', title: 'How a deadlock forms', type: 'quiz', kind: 'step', difficulty: 7,
body: String.raw`One thread moves money from ~a~ to ~b~ while another moves it from ~b~ to ~a~. Each locks the source first:

~~~rust
use std::sync::Mutex;

fn transfer(from: &Mutex<u32>, to: &Mutex<u32>, amount: u32) {
    let mut source = from.lock().unwrap();
    let mut target = to.lock().unwrap();
    *source -= amount;
    *target += amount;
}

fn main() {
    let a = Mutex::new(50);
    let b = Mutex::new(50);
    transfer(&a, &b, 10);
    println!("{}", b.lock().unwrap());
}
~~~

It compiles, and it works here. With two threads it can stop for ever. The first holds ~a~ and waits for ~b~. The second holds ~b~ and waits for ~a~. Neither can continue, and neither will give up what it has. That is a **deadlock**.

![Each thread holds the lock that the other one needs.](fig:deadlock)

Rust prevents data races, where two threads use memory without coordination. It does not prevent deadlocks, because nothing is unsafe about waiting.

Testing seldom finds this. Both threads must take their first lock before either takes the second, and that window is tiny. A program can run for months and then stop under load, with no error and no output.

In VS Code, call this ~transfer~ from two threads in a loop. It may hang, and you can stop it with Ctrl+C.`,
question: 'Two threads both lock `a` first and then `b`. Can they deadlock on these two locks?',
options: ['Yes, whenever they run at once', 'No, because they cannot form a ring', 'Only with `RwLock`', 'Only in release builds'],
answer: 1,
explain: 'The thread that gets `a` is the only one that can ask for `b`.',
why: ['One gets `a`, and the other waits for it holding nothing.', null, 'The order argument holds for both.', 'The logic does not change.'],
more: [
{ question: 'What does this print?', code: 'let m = Mutex::new(1);\n*m.lock().unwrap() += 1;\n*m.lock().unwrap() += 1;\nprintln!("{}", m.lock().unwrap());', options: ['It hangs', '`3`', '`1`', 'A compile error'], answer: 1, explain: 'No two guards are alive at once.', why: ['Each guard is dropped at the end of its statement.', null, 'Both additions happen.', 'A temporary guard may be written through.'] }],
snippets: [
{ compiles: true, stdout: '60', code: String.raw`use std::sync::Mutex;

fn transfer(from: &Mutex<u32>, to: &Mutex<u32>, amount: u32) {
    let mut source = from.lock().unwrap();
    let mut target = to.lock().unwrap();
    *source -= amount;
    *target += amount;
}

fn main() {
    let a = Mutex::new(50);
    let b = Mutex::new(50);
    transfer(&a, &b, 10);
    println!("{}", b.lock().unwrap());
}` },
{ compiles: true, stdout: '3', code: String.raw`use std::sync::Mutex;

fn main() {
    let m = Mutex::new(1);
    *m.lock().unwrap() += 1;
    *m.lock().unwrap() += 1;
    println!("{}", m.lock().unwrap());
}` }] },

{ id: 'lock-order', bin: 'ch18_13_lock_order', title: 'One agreed lock order', type: 'code', kind: 'step', difficulty: 8,
body: String.raw`A deadlock of this kind needs a ring of waiting threads. If all threads take locks in the same order, no ring can form. Give each lock a rank, such as an account id, and always take the lower one first:

~~~rust
use std::sync::Mutex;

struct Account {
    id: u32,
    balance: Mutex<u32>,
}

fn total(a: &Account, b: &Account) -> u32 {
    let (first, second) = if a.id < b.id { (a, b) } else { (b, a) };
    let x = first.balance.lock().unwrap();
    let y = second.balance.lock().unwrap();
    *x + *y
}

fn main() {
    let a = Account { id: 1, balance: Mutex::new(50) };
    let b = Account { id: 2, balance: Mutex::new(50) };
    println!("{}", total(&b, &a)); // 100
}
~~~

The two ids must differ, because locking one ~Mutex~ twice in one thread never returns.

Other habits help. Hold one lock at a time where you can. Keep the locked section short. Do not call unknown code, such as a callback, while you hold a lock.

In a larger program, write the order down next to the types: "take the user table before the session table". A comment is weak protection, so a better design often hides both locks inside one struct whose methods take them in the right order.

> Remember: take locks in one agreed order, and hold them briefly.`,
task: ['Idris moves credit between customer accounts from many threads', 'Make `transfer` lock the lower id first', 'Return `false` and change nothing when both accounts have the same id or the source has too little'],
starter: String.raw`use std::sync::Mutex;

struct Account {
    id: u32,
    cents: Mutex<u64>,
}

fn transfer(from: &Account, to: &Account, amount: u64) -> bool {
    let mut source = from.cents.lock().unwrap();
    let mut target = to.cents.lock().unwrap();
    *source -= amount;
    *target += amount;
    true
}

fn main() {
    let a = Account { id: 1, cents: Mutex::new(50) };
    let b = Account { id: 2, cents: Mutex::new(50) };
    println!("{}", transfer(&a, &b, 10));
}
`,
tests: String.raw`use std::sync::mpsc::channel;
use std::sync::Arc;
use std::time::Duration;

fn account(id: u32, cents: u64) -> Arc<Account> {
    Arc::new(Account { id, cents: Mutex::new(cents) })
}

fn within<T: Send + 'static>(job: impl FnOnce() -> T + Send + 'static) -> T {
    let (tx, rx) = channel();
    std::thread::spawn(move || tx.send(job()).unwrap());
    rx.recv_timeout(Duration::from_secs(2)).expect("deadlock or panic")
}

#[test]
fn moves_money_both_ways() {
    let (a, b) = (account(1, 50), account(2, 50));
    assert!(transfer(&a, &b, 20));
    assert!(transfer(&b, &a, 5));
    assert_eq!((*a.cents.lock().unwrap(), *b.cents.lock().unwrap()), (35, 65));
}

#[test]
fn refuses_an_overdraft() {
    let (a, b) = (account(1, 5), account(2, 0));
    assert!(!transfer(&a, &b, 6));
    assert_eq!((*a.cents.lock().unwrap(), *b.cents.lock().unwrap()), (5, 0));
    assert!(transfer(&a, &b, 5), "the whole balance may move");
}

#[test]
fn same_account_returns_at_once() {
    let a = account(1, 5);
    assert!(!within(move || transfer(&a, &a, 1)));
}

#[test]
fn opposite_directions_finish() {
    let (a, b) = (account(1, 10_000), account(2, 10_000));
    let (x, y) = (a.clone(), b.clone());
    within(move || {
        std::thread::scope(|s| {
            s.spawn(|| (0..2000).for_each(|_| assert!(transfer(&x, &y, 1))));
            s.spawn(|| (0..2000).for_each(|_| assert!(transfer(&y, &x, 1))));
        })
    });
    assert_eq!(*a.cents.lock().unwrap(), 10_000);
}`,
solution: String.raw`use std::sync::Mutex;

struct Account {
    id: u32,
    cents: Mutex<u64>,
}

fn transfer(from: &Account, to: &Account, amount: u64) -> bool {
    if from.id == to.id {
        return false;
    }
    let (first, second) = if from.id < to.id { (from, to) } else { (to, from) };
    let mut x = first.cents.lock().unwrap();
    let mut y = second.cents.lock().unwrap();
    let (source, target) = if from.id == first.id { (&mut x, &mut y) } else { (&mut y, &mut x) };
    if **source < amount {
        return false;
    }
    **source -= amount;
    **target += amount;
    true
}

fn main() {
    let a = Account { id: 1, cents: Mutex::new(50) };
    let b = Account { id: 2, cents: Mutex::new(50) };
    println!("{}", transfer(&a, &b, 10));
}
`,
hint: 'Handle the equal ids before any lock. Lock in id order, then decide which guard is the source.',
wrong: [['**source < amount', '**source <= amount']],
snippets: [
{ compiles: true, stdout: '100', code: String.raw`use std::sync::Mutex;

struct Account {
    id: u32,
    balance: Mutex<u32>,
}

fn total(a: &Account, b: &Account) -> u32 {
    let (first, second) = if a.id < b.id { (a, b) } else { (b, a) };
    let x = first.balance.lock().unwrap();
    let y = second.balance.lock().unwrap();
    *x + *y
}

fn main() {
    let a = Account { id: 1, balance: Mutex::new(50) };
    let b = Account { id: 2, balance: Mutex::new(50) };
    println!("{}", total(&b, &a));
}` }] },

{ id: 'poisoning', bin: 'ch18_14_poisoning', title: 'Poisoned locks', type: 'code', kind: 'step', difficulty: 7,
body: String.raw`If a thread panics while it holds a ~Mutex~, the data may be half updated. The mutex is marked **poisoned**, and later ~lock~ calls return ~Err~.

~~~rust
use std::sync::Mutex;
use std::thread;

fn main() {
    let total = Mutex::new(5);
    thread::scope(|s| {
        let worker = s.spawn(|| {
            let _guard = total.lock().unwrap();
            panic!("boom");
        });
        let _ = worker.join();
    });
    println!("{}", total.is_poisoned()); // true
    let value = total.lock().unwrap_or_else(|e| e.into_inner());
    println!("{}", *value); // 5
}
~~~

The ~unwrap~ that you see on ~lock~ passes the panic on to the next thread. That is often what you want, because a program with broken data should not carry on. You can ask ~is_poisoned~ without locking, for instance to report it in a health check.

The method ~into_inner~ on the error takes the data anyway. That is right only when a half-finished update cannot leave the data wrong. A single number that changes in one statement is such a case. Two balances that must change together are not.

~~~predict
Is poisoning possible if the panic happens after the guard was dropped?
---
It is not possible. The mutex was already unlocked, so there is nothing to mark.
~~~`,
task: ['The scan counter is one number, so a crashed worker must not stop the dashboard', 'Fix `read_count` so that it also works on a poisoned mutex'],
starter: String.raw`use std::sync::Mutex;

fn read_count(scans: &Mutex<u32>) -> u32 {
    *scans.lock().unwrap()
}

fn main() {
    println!("{}", read_count(&Mutex::new(3)));
}
`,
tests: String.raw`#[test]
fn reads_a_healthy_lock() {
    assert_eq!(read_count(&Mutex::new(8)), 8);
}

#[test]
fn reads_a_poisoned_lock() {
    let scans = Mutex::new(5);
    std::thread::scope(|s| {
        let worker = s.spawn(|| {
            let _guard = scans.lock().unwrap();
            panic!("scanner crashed");
        });
        assert!(worker.join().is_err());
    });
    assert_eq!(read_count(&scans), 5);
}`,
solution: String.raw`use std::sync::Mutex;

fn read_count(scans: &Mutex<u32>) -> u32 {
    *scans.lock().unwrap_or_else(|e| e.into_inner())
}

fn main() {
    println!("{}", read_count(&Mutex::new(3)));
}
`,
hint: 'The error value still holds the guard.',
wrong: [['*scans.lock().unwrap_or_else(|e| e.into_inner())', 'scans.lock().map(|g| *g).unwrap_or(0)']],
snippets: [
{ compiles: true, stdout: 'true\n5', code: String.raw`use std::sync::Mutex;
use std::thread;

fn main() {
    let total = Mutex::new(5);
    thread::scope(|s| {
        let worker = s.spawn(|| {
            let _guard = total.lock().unwrap();
            panic!("boom");
        });
        let _ = worker.join();
    });
    println!("{}", total.is_poisoned());
    let value = total.lock().unwrap_or_else(|e| e.into_inner());
    println!("{}", *value);
}` }] },

{ id: 'guard-reference', bin: 'ch18_15_guard_reference', title: 'References under a lock', type: 'code', kind: 'step', difficulty: 6,
body: String.raw`A method that returns a reference to locked data looks handy. It is refused:

~~~rust
use std::sync::Mutex;

fn first(names: &Mutex<Vec<String>>) -> &str {
    names.lock().unwrap()[0].as_str()
}

fn main() {}
~~~

~~~text
error[E0515]: cannot return value referencing temporary value
 --> src/main.rs:4:5
  |
4 |     names.lock().unwrap()[0].as_str()
  |     ---------------------^^^^^^^^^^^^
  |     |
  |     returns a value referencing data owned by the current function
  |     temporary value created here
...
~~~

The guard is a temporary, and the lock is released when the guard is dropped, at the end of the function. A reference that outlived it could be read while another thread writes to the same string, or grows the vector and moves it.

So the data does not leave the lock by reference. You have two ways out:

- Return an owned ~String~ with ~.clone()~: choose this for small values, and the lock is held briefly.
- Accept a closure and run it under the lock: choose this when a copy is too costly, and keep the closure short.

The second form keeps the guard alive for the whole call of the closure. Do not take the same lock again inside it, or the thread waits for itself.`,
task: ['Noor wants the name of the courier who is next in line', 'Fix `next_courier` so that it returns an owned value, or `None` for an empty line'],
starterError: 'E0515',
starter: String.raw`use std::sync::Mutex;

fn next_courier(line: &Mutex<Vec<String>>) -> Option<&str> {
    line.lock().unwrap().first().map(|s| s.as_str())
}

fn main() {
    let line = Mutex::new(vec!["Ada".to_string()]);
    println!("{:?}", next_courier(&line));
}
`,
tests: String.raw`#[test]
fn copies_the_name_out() {
    let line = Mutex::new(vec!["Ada".to_string(), "Ben".to_string()]);
    let first = next_courier(&line);
    line.lock().unwrap().clear();
    assert_eq!(first, Some("Ada".to_string()));
    assert_eq!(next_courier(&line), None);
}`,
solution: String.raw`use std::sync::Mutex;

fn next_courier(line: &Mutex<Vec<String>>) -> Option<String> {
    line.lock().unwrap().first().cloned()
}

fn main() {
    let line = Mutex::new(vec!["Ada".to_string()]);
    println!("{:?}", next_courier(&line));
}
`,
hint: 'Change the return type, then copy the string out while the guard is alive.',
wrong: [['.first().cloned()', '.last().cloned()']],
snippets: [
{ compiles: false, errorCode: 'E0515', code: String.raw`use std::sync::Mutex;

fn first(names: &Mutex<Vec<String>>) -> &str {
    names.lock().unwrap()[0].as_str()
}

fn main() {}` }] },

{ id: 'pool-worker', bin: 'ch18_16_pool_worker', title: 'The loop of a pool worker', type: 'code', kind: 'step', difficulty: 8,
body: String.raw`A server gets many short jobs. A new thread for each one costs time and has no limit. A **pool** starts a fixed number of threads once and feeds them jobs.

A job is a boxed closure, ~Box<dyn FnOnce() + Send>~. A channel carries jobs from the caller to the workers. A channel has one receiver and you have several workers, so the receiving end is shared as ~Arc<Mutex<Receiver<Job>>>~.

Each worker loops: lock the receiver, take one job, unlock, run the job. The unlock is where this goes wrong:

~~~rust
while let Ok(job) = rx.lock().unwrap().recv() {
    job(); // the lock is still held here
}
~~~

A temporary in the condition of ~while let~ lives until the end of the loop body. The mutex stays locked while the job runs, so the other workers cannot take anything. The pool works one job at a time, and no compiler error tells you.

Take the job in its own statement instead, such as ~let next = rx.lock().unwrap().recv();~, and then run it. The guard ends at the semicolon.

~recv~ returns ~Err~ when every sender is gone and no message is left. That is the signal for the worker to leave its loop.`,
task: ['Write `worker`, the loop that one thread of the depot pool runs', 'It runs jobs until the channel is closed, and never holds the lock while a job runs'],
starter: String.raw`use std::sync::mpsc::{self, Receiver};
use std::sync::{Arc, Mutex};

type Job = Box<dyn FnOnce() + Send>;

fn worker(jobs: Arc<Mutex<Receiver<Job>>>) {
    while let Ok(job) = jobs.lock().unwrap().recv() {
        job();
    }
}

fn main() {
    let (tx, rx) = mpsc::channel::<Job>();
    tx.send(Box::new(|| println!("scanned"))).unwrap();
    drop(tx);
    worker(Arc::new(Mutex::new(rx)));
}
`,
tests: String.raw`use std::sync::Barrier;
use std::time::Duration;

#[test]
fn two_workers_run_jobs_side_by_side() {
    let (tx, rx) = mpsc::channel::<Job>();
    let rx = Arc::new(Mutex::new(rx));
    let (done, results) = mpsc::channel();
    let meet = Arc::new(Barrier::new(2));
    for _ in 0..2 {
        let (meet, done) = (meet.clone(), done.clone());
        tx.send(Box::new(move || {
            meet.wait();
            done.send(()).unwrap();
        }))
        .unwrap();
    }
    for _ in 0..2 {
        let rx = rx.clone();
        std::thread::spawn(move || worker(rx));
    }
    for _ in 0..2 {
        assert!(results.recv_timeout(Duration::from_secs(2)).is_ok(), "jobs ran one at a time");
    }
}

#[test]
fn returns_when_the_channel_closes() {
    let (tx, rx) = mpsc::channel::<Job>();
    let (done, results) = mpsc::channel();
    tx.send(Box::new(move || done.send(1).unwrap())).unwrap();
    drop(tx);
    worker(Arc::new(Mutex::new(rx)));
    assert_eq!(results.try_recv(), Ok(1));
}`,
solution: String.raw`use std::sync::mpsc::{self, Receiver};
use std::sync::{Arc, Mutex};

type Job = Box<dyn FnOnce() + Send>;

fn worker(jobs: Arc<Mutex<Receiver<Job>>>) {
    loop {
        let next = jobs.lock().unwrap().recv();
        match next {
            Ok(job) => job(),
            Err(_) => break,
        }
    }
}

fn main() {
    let (tx, rx) = mpsc::channel::<Job>();
    tx.send(Box::new(|| println!("scanned"))).unwrap();
    drop(tx);
    worker(Arc::new(Mutex::new(rx)));
}
`,
hint: 'Give the `recv` call a statement of its own, so the guard is gone before the job starts.',
wrong: [['Ok(job) => job(),', 'Ok(job) => drop(job),']],
snippets: [
{ compiles: true, code: String.raw`use std::sync::mpsc::Receiver;
use std::sync::Mutex;

fn main() {
    let (tx, rx) = std::sync::mpsc::channel::<fn()>();
    drop(tx);
    let rx: Mutex<Receiver<fn()>> = Mutex::new(rx);
    while let Ok(job) = rx.lock().unwrap().recv() {
        job(); // the lock is still held here
    }
}` }] },

{ id: 'task-pool', bin: 'ch18_17_thread_pool', title: 'Shutting a pool down', type: 'code', kind: 'step', difficulty: 8,
body: String.raw`A clean shutdown finishes the jobs that were accepted and then ends the threads. A channel gives you this for free. When the last ~Sender~ is dropped, ~recv~ still returns the queued messages, and only then returns ~Err~.

~~~rust
use std::sync::mpsc;

fn main() {
    let (tx, rx) = mpsc::channel();
    tx.send(1).unwrap();
    tx.send(2).unwrap();
    drop(tx);
    println!("{:?} {:?}", rx.recv(), rx.recv()); // Ok(1) Ok(2)
    println!("{}", rx.recv().is_err()); // true
}
~~~

So ~Drop~ for the pool does two things, in this order. It drops the sender, and then it joins every worker. Joining first would wait for ever, because the workers are waiting for jobs.

A ~Sender~ inside a struct cannot be moved out in ~drop~, which only has ~&mut self~. Store it as ~Option<Sender<Job>>~ and use ~take~. The handles are moved out of their vector with ~drain(..)~, because ~join~ takes a handle by value.

A job that panics ends its worker. The function ~std::panic::catch_unwind~ can stop the panic at the edge of the job, if you want the worker to survive.

> Remember: drop the sender, then join, and never hold the queue lock while a job runs.`,
task: ['`Pool::new(n)` starts `n` threads that run `worker`', '`run(job)` hands a closure to the pool', 'Dropping the pool finishes all accepted jobs and joins the threads'],
extra: ['Keep a worker alive when a job panics, with `std::panic::catch_unwind`'],
starter: String.raw`use std::sync::mpsc::{self, Receiver, Sender};
use std::sync::{Arc, Mutex};
use std::thread::{self, JoinHandle};

type Job = Box<dyn FnOnce() + Send>;

fn worker(jobs: Arc<Mutex<Receiver<Job>>>) {
    loop {
        let next = jobs.lock().unwrap().recv();
        match next {
            Ok(job) => job(),
            Err(_) => break,
        }
    }
}

struct Pool {
    sender: Option<Sender<Job>>,
    workers: Vec<JoinHandle<()>>,
}

impl Pool {
    fn new(n: usize) -> Self {
        let (sender, receiver) = mpsc::channel::<Job>();
        let receiver = Arc::new(Mutex::new(receiver));
        let workers = Vec::new();
        // spawn n workers that share the receiver
        Pool { sender: Some(sender), workers }
    }

    fn run(&self, job: impl FnOnce() + Send + 'static) {
        // send the job
    }
}

impl Drop for Pool {
    fn drop(&mut self) {
        // close the channel, then join
    }
}

fn main() {
    let (tx, rx) = mpsc::channel();
    {
        let pool = Pool::new(3);
        for i in 1..=4 {
            let tx = tx.clone();
            pool.run(move || tx.send(i * i).unwrap());
        }
    }
    drop(tx);
    let mut out: Vec<u32> = rx.iter().collect();
    out.sort();
    println!("{out:?}");
}
`,
expected: '[1, 4, 9, 16]',
tests: String.raw`use std::sync::atomic::{AtomicUsize, Ordering};
use std::sync::Barrier;

#[test]
fn drop_waits_for_every_job() {
    let done = Arc::new(AtomicUsize::new(0));
    {
        let pool = Pool::new(2);
        for _ in 0..50 {
            let done = done.clone();
            pool.run(move || {
                thread::sleep(std::time::Duration::from_millis(2));
                done.fetch_add(1, Ordering::SeqCst);
            });
        }
    }
    assert_eq!(done.load(Ordering::SeqCst), 50);
}

#[test]
fn jobs_run_side_by_side() {
    let meet = Arc::new(Barrier::new(2));
    let pool = Pool::new(2);
    for _ in 0..2 {
        let meet = meet.clone();
        pool.run(move || {
            meet.wait();
        });
    }
}`,
solution: String.raw`use std::sync::mpsc::{self, Receiver, Sender};
use std::sync::{Arc, Mutex};
use std::thread::{self, JoinHandle};

type Job = Box<dyn FnOnce() + Send>;

fn worker(jobs: Arc<Mutex<Receiver<Job>>>) {
    loop {
        let next = jobs.lock().unwrap().recv();
        match next {
            Ok(job) => job(),
            Err(_) => break,
        }
    }
}

struct Pool {
    sender: Option<Sender<Job>>,
    workers: Vec<JoinHandle<()>>,
}

impl Pool {
    fn new(n: usize) -> Self {
        let (sender, receiver) = mpsc::channel::<Job>();
        let receiver = Arc::new(Mutex::new(receiver));
        let workers = (0..n)
            .map(|_| {
                let receiver = receiver.clone();
                thread::spawn(move || worker(receiver))
            })
            .collect();
        Pool { sender: Some(sender), workers }
    }

    fn run(&self, job: impl FnOnce() + Send + 'static) {
        if let Some(sender) = &self.sender {
            sender.send(Box::new(job)).expect("workers are running");
        }
    }
}

impl Drop for Pool {
    fn drop(&mut self) {
        drop(self.sender.take());
        for handle in self.workers.drain(..) {
            let _ = handle.join();
        }
    }
}

fn main() {
    let (tx, rx) = mpsc::channel();
    {
        let pool = Pool::new(3);
        for i in 1..=4 {
            let tx = tx.clone();
            pool.run(move || tx.send(i * i).unwrap());
        }
    }
    drop(tx);
    let mut out: Vec<u32> = rx.iter().collect();
    out.sort();
    println!("{out:?}");
}
`,
hint: 'Each thread gets its own clone of the `Arc`. In `drop`, the order of the two actions decides whether it returns.',
wrong: [['let _ = handle.join();', 'drop(handle);']],
snippets: [
{ compiles: true, stdout: 'Ok(1) Ok(2)\ntrue', code: String.raw`use std::sync::mpsc;

fn main() {
    let (tx, rx) = mpsc::channel();
    tx.send(1).unwrap();
    tx.send(2).unwrap();
    drop(tx);
    println!("{:?} {:?}", rx.recv(), rx.recv());
    println!("{}", rx.recv().is_err());
}` }] }
],

challenges: [
{ id: 'bounded-queue', bin: 'ch18_18_bounded_queue', title: 'The queue with a limit', type: 'code', kind: 'challenge', difficulty: 9,
body: String.raw`The sorting belt must stop feeding when the packers fall behind. Build ~Bounded~, a queue that holds at most ~cap~ items, where ~cap~ is at least 1.

~~~rust
fn push(&self, item: u32) -> Result<(), u32>
fn pop(&self) -> Option<u32>
fn close(&self)
~~~

~push~ blocks while the queue is full. Once the queue is closed it returns the item in ~Err~, and this also releases pushers that are blocked. ~pop~ blocks while the queue is empty and open. It returns the oldest item, and ~None~ only when closed and empty.

~~~text
cap 1: push 1 returns, push 2 blocks until pop gives 1
~~~`,
starter: String.raw`use std::collections::VecDeque;
use std::sync::{Condvar, Mutex};

struct Bounded {
    cap: usize,
    state: Mutex<(VecDeque<u32>, bool)>,
    changed: Condvar,
}

impl Bounded {
    fn new(cap: usize) -> Self {
        Bounded { cap, state: Mutex::new((VecDeque::new(), false)), changed: Condvar::new() }
    }

    fn push(&self, item: u32) -> Result<(), u32> {
        todo!()
    }

    fn pop(&self) -> Option<u32> {
        todo!()
    }

    fn close(&self) {
        todo!()
    }
}

fn main() {
    let q = Bounded::new(2);
    println!("{:?} {:?}", q.push(1), q.pop());
    q.close();
}
`,
tests: String.raw`use std::sync::mpsc::{channel, Receiver};
use std::sync::Arc;
use std::time::Duration;

fn later<T: Send + 'static>(job: impl FnOnce() -> T + Send + 'static) -> Receiver<T> {
    let (tx, rx) = channel();
    std::thread::spawn(move || {
        let _ = tx.send(job());
    });
    rx
}

const SHORT: Duration = Duration::from_millis(50);
const LONG: Duration = Duration::from_secs(2);

#[test]
fn keeps_arrival_order() {
    let q = Bounded::new(3);
    q.push(1).unwrap();
    q.push(2).unwrap();
    assert_eq!((q.pop(), q.pop()), (Some(1), Some(2)));
}

#[test]
fn a_full_queue_blocks_the_pusher() {
    let q = Arc::new(Bounded::new(1));
    q.push(1).unwrap();
    let other = q.clone();
    let pushed = later(move || other.push(2));
    assert!(pushed.recv_timeout(SHORT).is_err());
    assert_eq!(q.pop(), Some(1));
    assert_eq!(pushed.recv_timeout(LONG), Ok(Ok(())));
    assert_eq!(q.pop(), Some(2));
}

#[test]
fn an_empty_queue_blocks_the_consumer() {
    let q = Arc::new(Bounded::new(1));
    let other = q.clone();
    let got = later(move || other.pop());
    assert!(got.recv_timeout(SHORT).is_err());
    q.push(7).unwrap();
    assert_eq!(got.recv_timeout(LONG), Ok(Some(7)));
}

#[test]
fn closed_queue_drains_then_ends() {
    let q = Bounded::new(2);
    q.push(4).unwrap();
    q.close();
    assert_eq!((q.pop(), q.pop()), (Some(4), None));
}

#[test]
fn closed_queue_refuses_pushes() {
    let q = Bounded::new(2);
    q.close();
    assert_eq!(q.push(9), Err(9));
}

#[test]
fn close_releases_a_blocked_pusher() {
    let q = Arc::new(Bounded::new(1));
    q.push(1).unwrap();
    let other = q.clone();
    let pushed = later(move || other.push(2));
    assert!(pushed.recv_timeout(SHORT).is_err());
    q.close();
    assert_eq!(pushed.recv_timeout(LONG), Ok(Err(2)));
}

#[test]
fn close_releases_every_consumer() {
    let q = Arc::new(Bounded::new(1));
    let waiting: Vec<_> = (0..3)
        .map(|_| {
            let q = q.clone();
            later(move || q.pop())
        })
        .collect();
    assert!(waiting[0].recv_timeout(SHORT).is_err());
    q.close();
    for got in waiting {
        assert_eq!(got.recv_timeout(LONG), Ok(None));
    }
}`,
solution: String.raw`use std::collections::VecDeque;
use std::sync::{Condvar, Mutex};

struct Bounded {
    cap: usize,
    state: Mutex<(VecDeque<u32>, bool)>,
    changed: Condvar,
}

impl Bounded {
    fn new(cap: usize) -> Self {
        Bounded { cap, state: Mutex::new((VecDeque::new(), false)), changed: Condvar::new() }
    }

    fn push(&self, item: u32) -> Result<(), u32> {
        let guard = self.state.lock().unwrap();
        let mut s = self
            .changed
            .wait_while(guard, |s| s.0.len() >= self.cap && !s.1)
            .unwrap();
        if s.1 {
            return Err(item);
        }
        s.0.push_back(item);
        self.changed.notify_all();
        Ok(())
    }

    fn pop(&self) -> Option<u32> {
        let guard = self.state.lock().unwrap();
        let mut s = self.changed.wait_while(guard, |s| s.0.is_empty() && !s.1).unwrap();
        let item = s.0.pop_front();
        self.changed.notify_all();
        item
    }

    fn close(&self) {
        self.state.lock().unwrap().1 = true;
        self.changed.notify_all();
    }
}

fn main() {
    let q = Bounded::new(2);
    println!("{:?} {:?}", q.push(1), q.pop());
    q.close();
}
`,
hint: 'Pushers and consumers wait for different things. With one `Condvar`, wake all of them after every change.',
wrong: [['let item = s.0.pop_front();\n        self.changed.notify_all();', 'let item = s.0.pop_front();']] },

{ id: 'work-sharing', bin: 'ch18_19_work_sharing', title: 'Take the next parcel', type: 'code', kind: 'challenge', difficulty: 9,
body: String.raw`Some parcels take far longer to price than others, so fixed chunks leave threads idle. Write ~shared_map~ with scoped threads. Start ~workers~ threads, at least one. Each thread repeatedly takes the **next unclaimed item**, applies ~f~ and records the result. Return the results in input order. Each item is processed exactly once.

~~~rust
fn shared_map<F>(items: &[u32], workers: usize, f: F) -> Vec<u32>
where F: Fn(u32) -> u32 + Sync
~~~

~~~text
[1, 2, 3] with |n| n * 10 gives [10, 20, 30]
~~~

An atomic index is one way to hand out the items. ~sort_by_key~ sorts a vector by a part of each entry.`,
starter: String.raw`use std::sync::atomic::{AtomicUsize, Ordering};
use std::thread;

fn shared_map<F>(items: &[u32], workers: usize, f: F) -> Vec<u32>
where
    F: Fn(u32) -> u32 + Sync,
{
    todo!()
}

fn main() {
    println!("{:?}", shared_map(&[1, 2, 3], 2, |n| n * 10));
}
`,
tests: String.raw`use std::sync::Mutex;
use std::time::{Duration, Instant};

fn wait_for(count: &AtomicUsize, goal: usize) -> bool {
    let start = Instant::now();
    while count.load(Ordering::SeqCst) < goal {
        if start.elapsed() > Duration::from_millis(500) {
            return false;
        }
        thread::yield_now();
    }
    true
}

#[test]
fn maps_in_input_order() {
    let out = shared_map(&[5, 4, 3, 2, 1], 3, |n| n * 2);
    assert_eq!(out, [10, 8, 6, 4, 2]);
}

#[test]
fn handles_no_items() {
    assert_eq!(shared_map(&[], 4, |n| n), Vec::<u32>::new());
}

#[test]
fn more_workers_than_items() {
    assert_eq!(shared_map(&[7], 16, |n| n + 1), [8]);
}

#[test]
fn each_item_runs_once() {
    let seen = Mutex::new(Vec::new());
    let items: Vec<u32> = (0..200).collect();
    shared_map(&items, 4, |n| {
        seen.lock().unwrap().push(n);
        n
    });
    let mut seen = seen.into_inner().unwrap();
    seen.sort();
    assert_eq!(seen, items);
}

#[test]
fn works_with_one_worker() {
    assert_eq!(shared_map(&[1, 2], 1, |n| n), [1, 2]);
}

#[test]
fn uses_more_than_one_thread() {
    let started = AtomicUsize::new(0);
    let out = shared_map(&[0, 1], 2, |_| {
        started.fetch_add(1, Ordering::SeqCst);
        u32::from(wait_for(&started, 2))
    });
    assert_eq!(out, [1, 1]);
}

#[test]
fn a_slow_item_does_not_hold_up_the_rest() {
    let done = AtomicUsize::new(0);
    let out = shared_map(&[0, 1, 2, 3], 2, |n| {
        if n == 0 {
            return u32::from(wait_for(&done, 3));
        }
        done.fetch_add(1, Ordering::SeqCst);
        1
    });
    assert_eq!(out, [1, 1, 1, 1]);
}`,
solution: String.raw`use std::sync::atomic::{AtomicUsize, Ordering};
use std::thread;

fn shared_map<F>(items: &[u32], workers: usize, f: F) -> Vec<u32>
where
    F: Fn(u32) -> u32 + Sync,
{
    let next = AtomicUsize::new(0);
    let mut done: Vec<(usize, u32)> = thread::scope(|s| {
        let handles: Vec<_> = (0..workers)
            .map(|_| {
                s.spawn(|| {
                    let mut mine = Vec::new();
                    loop {
                        let i = next.fetch_add(1, Ordering::SeqCst);
                        let Some(&item) = items.get(i) else { break };
                        mine.push((i, f(item)));
                    }
                    mine
                })
            })
            .collect();
        handles.into_iter().flat_map(|h| h.join().unwrap()).collect()
    });
    done.sort_by_key(|&(i, _)| i);
    done.into_iter().map(|(_, v)| v).collect()
}

fn main() {
    println!("{:?}", shared_map(&[1, 2, 3], 2, |n| n * 10));
}
`,
hint: 'Let each thread keep its own list of index and result pairs, and put them in order after the scope.',
wrong: [['done.sort_by_key(|&(i, _)| i);', 'done.sort_by_key(|&(_, v)| v);']] }
]
} satisfies Chapter;
