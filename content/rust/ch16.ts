import type { Chapter } from '../../src/lib/course/types.ts';

export default {
id: 'ch16', title: 'Unsafe Rust', summary: 'What you take responsibility for, and how to keep it inside a safe API.',
lessons: [

{ id: 'what-unsafe', bin: 'ch16_01_what_unsafe', title: 'What unsafe allows', type: 'quiz', kind: 'step', difficulty: 5,
body: String.raw`Crateline's barcode library is moving to Rust, and someone suggests ~unsafe~ to make a borrow error go away. Here are two mutable borrows of one vector inside such a block:

~~~rust
fn main() {
    let mut v = vec![1, 2, 3];
    unsafe {
        let a = &mut v;
        let b = &mut v;
        a.push(4);
        b.push(5);
    }
}
~~~

It is still refused with ~error[E0499]~. The borrow checker works inside an ~unsafe~ block exactly as it does outside.

The name misleads a little. The block does not ask the compiler to skip checking. It marks a place where you have checked something yourself, and you sign for it.

### Five extra powers

Safe Rust promises that no program can read freed memory, race on data or index out of bounds. The compiler cannot prove this for every correct program. Inside ~unsafe~ **you** provide the proof, and you may:

1. read or write through a raw pointer
2. call a function marked ~unsafe~
3. read or change a mutable ~static~ variable
4. implement a trait marked ~unsafe~
5. read a field of a ~union~

That is the whole list. Types are still checked, moves are still tracked, and indexing with ~[]~ still panics when the index is too large.

![An unsafe block adds a few operations. Every other check stays on.](fig:unsafe-scope)

In VS Code, put a type error inside a block, such as ~let n: u8 = "x";~, and confirm that the same error appears.

> Remember: ~unsafe~ does not turn checks off. It adds operations that you must justify.`,
question: 'Which of these does an `unsafe` block allow?',
options: ['Two live `&mut` borrows of one variable', 'Using a value after it was moved', 'Reading through a raw pointer', 'Assigning a `&str` to a `u32`'],
answer: 2,
explain: 'Dereferencing a raw pointer is one of the five extra powers.',
why: ['The borrow checker still runs.', 'Moves are still tracked.', null, 'Types are still checked.'],
more: [
{ question: 'What does this print?', code: 'let v = [1, 2, 3];\nlet x = unsafe { v.get(5) };\nprintln!("{x:?}");', options: ['A number from memory past the array', '`None`', 'A panic', 'A compile error'], answer: 1, explain: '`unsafe` does not change what a safe method does.', why: ['`get` is the checked method, inside or outside a block.', null, '`get` reports a missing index with `None`.', 'An unneeded block is only a warning.'] }],
snippets: [
{ compiles: false, errorCode: 'E0499', code: String.raw`fn main() {
    let mut v = vec![1, 2, 3];
    unsafe {
        let a = &mut v;
        let b = &mut v;
        a.push(4);
        b.push(5);
    }
}` },
{ compiles: true, stdout: 'None', code: String.raw`fn main() {
    let v = [1, 2, 3];
    let x = unsafe { v.get(5) };
    println!("{x:?}");
}` }] },

{ id: 'first-unsafe-call', bin: 'ch16_02_first_unsafe_call', title: 'Your first unsafe call', type: 'code', kind: 'step', difficulty: 5,
body: String.raw`You already depend on unsafe code. ~Vec~, ~String~, ~Rc~ and ~Mutex~ all contain ~unsafe~ blocks, written once, reviewed many times and hidden behind safe methods. Most application programmers never need to write one.

To see what writing one involves, take ~get_unchecked~. It reads a slice item without testing the index. It is an ~unsafe~ method, so the call needs a block:

~~~rust
fn main() {
    let v = [10, 20, 30];
    let i = 2;
    if i < v.len() {
        // SAFETY: i was compared with the length just above.
        let x = unsafe { *v.get_unchecked(i) };
        println!("{x}");
    }
}
~~~

The method has one rule: the index must be inside the slice. Break it and the program reads memory that is not part of the slice. Nothing stops it, and the result can be anything.

The ~SAFETY:~ comment is a convention with a job. It states why the rule of the call holds **here**. A reviewer can check the claim against the code next to it. A comment such as "this is fine" says nothing. A good one names the check, the type or the earlier line that makes the call correct.

Ordinary indexing, ~v[i]~, does the test for you and panics on a bad index. The unchecked method is for hot code where you have already proved the index valid and measured that the test matters.`,
task: ['The sorter reads the last weight on a belt after it has checked that the belt is not empty', 'Make `last_weight` compile by adding the block, with a `SAFETY:` comment that states why the index is valid'],
starterError: 'E0133',
starter: String.raw`fn last_weight(weights: &[u32]) -> Option<u32> {
    if weights.is_empty() {
        return None;
    }
    Some(*weights.get_unchecked(weights.len() - 1))
}

fn main() {
    println!("{:?}", last_weight(&[300, 450]));
}
`,
tests: String.raw`#[test]
fn reads_the_last_weight() {
    assert_eq!(last_weight(&[300, 450]), Some(450));
    assert_eq!(last_weight(&[7]), Some(7));
}

#[test]
fn an_empty_belt_has_none() {
    assert_eq!(last_weight(&[]), None);
}`,
solution: String.raw`fn last_weight(weights: &[u32]) -> Option<u32> {
    if weights.is_empty() {
        return None;
    }
    // SAFETY: the slice is not empty, so len - 1 is a valid index.
    Some(unsafe { *weights.get_unchecked(weights.len() - 1) })
}

fn main() {
    println!("{:?}", last_weight(&[300, 450]));
}
`,
hint: 'Wrap only the expression that calls the method. The comment sits on the line above.',
wrong: [['weights.len() - 1) }', '0) }']],
snippets: [
{ compiles: true, stdout: '30', code: String.raw`fn main() {
    let v = [10, 20, 30];
    let i = 2;
    if i < v.len() {
        // SAFETY: i was compared with the length just above.
        let x = unsafe { *v.get_unchecked(i) };
        println!("{x}");
    }
}` }] },

{ id: 'unsafe-fn', bin: 'ch16_03_unsafe_fn', title: 'Functions with a rule', type: 'code', kind: 'step', difficulty: 5,
body: String.raw`~unsafe fn~ tells callers that there is a rule the compiler cannot check. The rule belongs in the documentation under a ~# Safety~ heading:

~~~rust
/// # Safety
/// i must be less than v.len().
unsafe fn read(v: &[u8], i: usize) -> u8 {
    // SAFETY: the caller promises that i is in bounds.
    unsafe { *v.get_unchecked(i) }
}

fn main() {
    // SAFETY: the slice has two items, and 1 is less than 2.
    println!("{}", unsafe { read(b"ok", 1) });
}
~~~

It prints 107, the byte for ~k~.

The two uses of the word point in opposite directions. ~unsafe fn~ creates an obligation for someone. An ~unsafe~ block says that the obligation has been met. In the 2021 edition the body of an ~unsafe fn~ may use unsafe operations directly, but the inner block is clearer, and newer editions warn when it is missing.

A call without the block is refused:

~~~rust
unsafe fn launch() {}

fn main() {
    launch();
}
~~~

~~~text
error[E0133]: call to unsafe function ${'`'}launch${'`'} is unsafe and requires unsafe function or block
 --> src/main.rs:4:5
  |
4 |     launch();
  |     ^^^^^^^^ call to unsafe function
  |
  = note: consult the function's documentation for information on how to avoid undefined behavior
...
~~~

The compiler asks you to mark the place where you accept the rule.

- Wrap the call in a block with a ~SAFETY:~ comment: choose this when you can say why the rule holds.
- Use a safe alternative such as ~get~: choose this when you cannot. It is the right answer most of the time.`,
task: ['`read_byte` has a safety rule, and the label printer wants a safe way to get the middle byte of a code', 'Write `middle`: return `None` for empty input, else call `read_byte` with the index `len / 2`'],
starter: String.raw`/// # Safety
/// i must be less than v.len().
unsafe fn read_byte(v: &[u8], i: usize) -> u8 {
    // SAFETY: the caller promises that i is in bounds.
    unsafe { *v.get_unchecked(i) }
}

fn middle(v: &[u8]) -> Option<u8> {
    None
}

fn main() {
    println!("{:?}", middle(b"LOC-7"));
}
`,
tests: String.raw`#[test]
fn takes_the_middle() {
    assert_eq!(middle(b"abc"), Some(b'b'));
    assert_eq!(middle(b"abcd"), Some(b'c'));
    assert_eq!(middle(b"z"), Some(b'z'));
}

#[test]
fn empty_has_no_middle() {
    assert_eq!(middle(b""), None);
}`,
solution: String.raw`/// # Safety
/// i must be less than v.len().
unsafe fn read_byte(v: &[u8], i: usize) -> u8 {
    // SAFETY: the caller promises that i is in bounds.
    unsafe { *v.get_unchecked(i) }
}

fn middle(v: &[u8]) -> Option<u8> {
    if v.is_empty() {
        return None;
    }
    // SAFETY: v is not empty, so len / 2 is less than len.
    Some(unsafe { read_byte(v, v.len() / 2) })
}

fn main() {
    println!("{:?}", middle(b"LOC-7"));
}
`,
hint: 'Rule out the empty slice first. Then you can argue about `len / 2`.',
wrong: [['v.len() / 2)', '(v.len() - 1) / 2)']],
snippets: [
{ compiles: true, stdout: '107', code: String.raw`/// # Safety
/// i must be less than v.len().
unsafe fn read(v: &[u8], i: usize) -> u8 {
    // SAFETY: the caller promises that i is in bounds.
    unsafe { *v.get_unchecked(i) }
}

fn main() {
    // SAFETY: the slice has two items, and 1 is less than 2.
    println!("{}", unsafe { read(b"ok", 1) });
}` },
{ compiles: false, errorCode: 'E0133', code: String.raw`unsafe fn launch() {}

fn main() {
    launch();
}` }] },

{ id: 'who-answers', bin: 'ch16_04_who_answers', title: 'Who answers for what', type: 'quiz', kind: 'step', difficulty: 5,
body: String.raw`A block changes what you may write, not what safe operations do.

~~~predict
Inside ~unsafe { v[10] }~ on a slice of length 3, what happens?
---
It panics as usual. Normal indexing is a safe operation and keeps its check.
~~~

So a panic inside a block is not undefined behaviour. It is a normal, defined stop.

The harm comes from an operation whose rule is broken, and someone must own that rule. With an ~unsafe fn~, the author writes the rule down, and the person who types the block around the call promises to keep it. The compiler checks neither half.

Keep blocks small. A block around thirty lines hides which operation needed it, and a reviewer has to study all thirty. A block around one call, with its comment, can be checked in a minute.

~~~rust
fn main() {
    let v = [1, 2, 3];
    let i = v.len() - 1;
    // SAFETY: i is the last index of a non-empty array.
    let last = unsafe { *v.get_unchecked(i) };
    println!("{last}");
}
~~~

In C and C++ every line has the powers to read bad memory. In Rust you can search the code for one word and find every place that needs a careful review. When a crash in Crateline's barcode service looks like corrupted memory, that search is where you start.`,
question: 'Who must make sure that the rule of an `unsafe fn` holds?',
options: ['The compiler', 'The operating system', 'The code that calls it', 'Nobody, because it is unsafe'],
answer: 2,
explain: 'Writing the `unsafe` block is the caller\'s promise.',
why: ['It cannot check this rule.', 'It knows nothing about your rule.', null, 'Breaking the rule is a bug with undefined results.'],
more: [
{ question: 'Why should an `unsafe` block stay small?', options: ['Large blocks run slower', 'A reviewer can see which operation needs the argument', 'The compiler limits its size', 'Borrow checking stops inside it'], answer: 1, explain: 'A short block points at the one operation that the comment has to justify.', why: ['The block has no run time cost.', null, 'There is no size limit.', 'Borrow checking continues inside it.'] }],
snippets: [
{ compiles: true, stdout: '3', code: String.raw`fn main() {
    let v = [1, 2, 3];
    let i = v.len() - 1;
    // SAFETY: i is the last index of a non-empty array.
    let last = unsafe { *v.get_unchecked(i) };
    println!("{last}");
}` }] },

{ id: 'raw-pointers', bin: 'ch16_05_raw_pointers', title: 'Raw pointers', type: 'code', kind: 'step', difficulty: 5,
body: String.raw`This program makes a pointer to a number, keeps using the number, and then writes through the pointer. References would forbid it:

~~~rust
fn main() {
    let mut n = 1;
    let p = &raw mut n;
    n += 1;
    // SAFETY: n is alive and no reference to it exists here.
    unsafe { *p += 10 };
    println!("{n}");
}
~~~

It prints 12. The pointer borrows nothing, so you may use ~n~ while ~p~ exists. The duty that the borrow checker carried is now yours: the value must still be there, and no reference may be in use while you write.

Rust has two **raw pointer** types: ~*const T~ for reading and ~*mut T~ for writing. They hold an address, like a pointer in C.

| | Reference | Raw pointer |
| --- | --- | --- |
| Can be null | no | yes |
| Checked for lifetime | yes | no |
| Exclusive when mutable | yes | no |
| Safe to read | yes | only in ~unsafe~ |

Making one is safe, because an address alone can do no harm. Reading or writing through it, written ~*p~, is not:

~~~rust
fn main() {
    let n = 7;
    let p = &raw const n;
    println!("{}", *p);
}
~~~

~~~text
error[E0133]: dereference of raw pointer is unsafe and requires unsafe function or block
 --> src/main.rs:4:20
  |
4 |     println!("{}", *p);
  |                    ^^ dereference of raw pointer
  |
  = note: raw pointers may be null, dangling or unaligned; they can violate aliasing rules and cause data races: all of these are undefined behavior
...
~~~

- Add a block and say why the address is valid: choose this when you made the pointer yourself and know its origin.
- Keep a reference ~&n~ instead: choose this whenever lifetimes can express what you need.`,
task: ['The scan counter is updated through a pointer handed to a C-style hook', 'Fix `bump` so that it compiles, adds one and returns the new count'],
starterError: 'E0133',
starter: String.raw`fn bump(count: &mut u32) -> u32 {
    let p: *mut u32 = count;
    *p += 1;
    *p
}

fn main() {
    let mut scans = 4;
    println!("{}", bump(&mut scans));
}
`,
tests: String.raw`#[test]
fn adds_one_and_returns_it() {
    let mut scans = 4;
    assert_eq!(bump(&mut scans), 5);
    assert_eq!(bump(&mut scans), 6);
    assert_eq!(scans, 6);
}`,
solution: String.raw`fn bump(count: &mut u32) -> u32 {
    let p: *mut u32 = count;
    // SAFETY: p comes from a live exclusive reference, and nothing else
    // uses that reference while p is in use.
    unsafe {
        *p += 1;
        *p
    }
}

fn main() {
    let mut scans = 4;
    println!("{}", bump(&mut scans));
}
`,
hint: 'Both lines that use `*p` need to be inside a block, and the block can end with the value.',
wrong: [['*p += 1;', '*p += 2;']],
snippets: [
{ compiles: true, stdout: '12', code: String.raw`fn main() {
    let mut n = 1;
    let p = &raw mut n;
    n += 1;
    // SAFETY: n is alive and no reference to it exists here.
    unsafe { *p += 10 };
    println!("{n}");
}` },
{ compiles: false, errorCode: 'E0133', code: String.raw`fn main() {
    let n = 7;
    let p = &raw const n;
    println!("{}", *p);
}` }] },

{ id: 'pointer-walk', bin: 'ch16_06_pointer_walk', title: 'Moving a pointer', type: 'code', kind: 'step', difficulty: 6,
body: String.raw`~as_ptr~ and ~as_mut_ptr~ give a pointer to the first item of a slice. ~p.add(i)~ then moves forward by ~i~ **items**, not bytes.

~~~rust
fn main() {
    let v = [5u32, 6, 7];
    let p = v.as_ptr();
    let mut total = 0;
    for i in 0..v.len() {
        // SAFETY: i is below the length, so the item exists.
        total += unsafe { *p.add(i) };
    }
    println!("{total}");
}
~~~

The loop is the one a C programmer would write. An iterator does the same job safely and is at least as clear, so keep pointers for the cases that references cannot express.

The result of ~add~ must stay inside the same allocation, or one place past its end. Staying in bounds matters even when you do not read. Calling ~p.add(100)~ on an array of three is already undefined behaviour, because the compiler assumes the result stays inside the allocation. ~wrapping_add~ has no such rule, but you still may not read through a pointer that strays.

You meet raw pointers in three places: calls into C, data structures such as doubly linked lists, and performance work where a proven bounds check must go. In ordinary application code they are rare, and a reviewer should ask why each one is there.

The difference from C is the ~unsafe~ block. Every read through a moved pointer sits in one, next to the sentence that says why it stays inside.`,
task: ['A conveyor alternates parcels and empty trays, and the parcels sit at positions 0, 2, 4 and so on', 'Write `parcel_grams` to sum them through a pointer with `add`, staying inside the slice'],
starter: String.raw`fn parcel_grams(belt: &[u32]) -> u32 {
    let p = belt.as_ptr();
    0
}

fn main() {
    println!("{}", parcel_grams(&[300, 5, 450, 5]));
}
`,
tests: String.raw`#[test]
fn sums_every_other_item() {
    assert_eq!(parcel_grams(&[300, 5, 450, 5]), 750);
    assert_eq!(parcel_grams(&[1, 100, 2, 100, 4]), 7);
}

#[test]
fn an_empty_belt_weighs_nothing() {
    assert_eq!(parcel_grams(&[]), 0);
}`,
solution: String.raw`fn parcel_grams(belt: &[u32]) -> u32 {
    let p = belt.as_ptr();
    let mut total = 0;
    for i in (0..belt.len()).step_by(2) {
        // SAFETY: i comes from 0..len, so p.add(i) points at an item.
        total += unsafe { *p.add(i) };
    }
    total
}

fn main() {
    println!("{}", parcel_grams(&[300, 5, 450, 5]));
}
`,
hint: '`(0..belt.len()).step_by(2)` yields only indexes that exist.',
wrong: [['.step_by(2)', '.step_by(1)']],
snippets: [
{ compiles: true, stdout: '18', code: String.raw`fn main() {
    let v = [5u32, 6, 7];
    let p = v.as_ptr();
    let mut total = 0;
    for i in 0..v.len() {
        // SAFETY: i is below the length, so the item exists.
        total += unsafe { *p.add(i) };
    }
    println!("{total}");
}` }] },

{ id: 'null-dangling', bin: 'ch16_07_null_dangling', title: 'Null and dangling pointers', type: 'quiz', kind: 'step', difficulty: 6,
body: String.raw`A raw pointer can be tested before use. ~as_ref~ turns it into an ~Option<&T>~, with ~None~ for null:

~~~rust
fn main() {
    let p: *const u8 = std::ptr::null();
    // SAFETY: a null pointer is allowed here and gives None.
    println!("{:?}", unsafe { p.as_ref() });
}
~~~

The call is still ~unsafe~. For any pointer that is not null, you promise that it points at a valid value, and that the reference you get obeys the borrowing rules for as long as you keep it.

Null is the easy case, because it has one fixed address. A **dangling** pointer holds the address of a value that is gone.

~~~predict
~p~ points to a local of a function that has returned. Is ~p.is_null()~ true?
---
It is false. The address is unchanged, but nothing valid is there. A null test cannot detect a dangling pointer.
~~~

One trap is worth naming. A pointer into a ~Vec~ dangles after a ~push~ that moves the items to a bigger block. The compiler will not warn you, because the pointer carries no borrow. With a reference, the same program is refused.

So the question to ask about a pointer is not only "is it null?". Ask where it came from, and what has happened to that owner since. When you cannot answer, keep an index into the collection and look the item up again. An index stays meaningful after the vector moves.`,
question: 'You take `let p = v.as_ptr();` and then push many items into `v`. What is `p`?',
options: ['Updated to the new block', 'Null', 'Possibly dangling', 'A compile error'],
answer: 2,
explain: 'The vector may move its items and free the old block. The pointer keeps the old address.',
why: ['Nothing tracks raw pointers.', 'Nothing sets it to null.', null, 'The pointer borrows nothing, so the code compiles.'],
more: [
{ question: 'What can `is_null` tell you?', options: ['Only whether the address is zero', 'Whether the value was freed', 'Whether the pointer is in bounds', 'Whether a write is allowed'], answer: 0, explain: 'It compares the address with zero and nothing more.', why: [null, 'It keeps no record of frees.', 'It knows nothing about the allocation.', 'Aliasing is not stored in the address.'] }],
snippets: [
{ compiles: true, stdout: 'None', code: String.raw`fn main() {
    let p: *const u8 = std::ptr::null();
    // SAFETY: a null pointer is allowed here and gives None.
    println!("{:?}", unsafe { p.as_ref() });
}` }] },

{ id: 'swap-pointers', bin: 'ch16_08_swap_pointers', title: 'Swapping through pointers', type: 'code', kind: 'step', difficulty: 6,
body: String.raw`~std::ptr::swap(a, b)~ exchanges the values at two raw pointers. The two may even be the same address, which two ~&mut~ references can never be.

~~~rust
fn main() {
    let mut v = [1, 2, 3, 4];
    let p = v.as_mut_ptr();
    // SAFETY: 1 and 2 are inside an array of four items.
    unsafe { std::ptr::swap(p.add(1), p.add(2)) };
    println!("{v:?}");
}
~~~

Note that both pointers come from the **same** call to ~as_mut_ptr~. Calling it a second time takes a new exclusive borrow of the whole slice, and that borrow ends the permission of the first pointer. The code would compile and could still be undefined behaviour. Take one base pointer and derive the others from it with ~add~.

The argument for the block has two parts. Both offsets must be inside the slice. No reference to those items may be in use while you write.

Edge cases decide whether the argument holds. An empty slice has length 0, and ~len - 1~ underflows before any pointer is involved. Handle short input first, in plain safe code.

The safe method ~v.swap(i, j)~ does the same job and checks both indexes. Write the task with pointers, then write it again with ~v.swap~. Compare what you had to argue for in each. In production code the second version wins.`,
task: ['Mara wants the first and last parcel on a belt exchanged', 'Write `swap_ends` with `std::ptr::swap`', 'An empty slice or a single item stays as it is, without a panic'],
starter: String.raw`fn swap_ends(v: &mut [u32]) {
    let p = v.as_mut_ptr();
    let last = v.len() - 1;
}

fn main() {
    let mut v = [1, 2, 3];
    swap_ends(&mut v);
    println!("{v:?}");
}
`,
expected: '[3, 2, 1]',
tests: String.raw`#[test]
fn swaps_first_and_last() {
    let mut v = [1, 2, 3, 4];
    swap_ends(&mut v);
    assert_eq!(v, [4, 2, 3, 1]);
}

#[test]
fn one_item_is_unchanged() {
    let mut v = [9];
    swap_ends(&mut v);
    assert_eq!(v, [9]);
}

#[test]
fn empty_is_fine() {
    let mut v: [u32; 0] = [];
    swap_ends(&mut v);
}`,
solution: String.raw`fn swap_ends(v: &mut [u32]) {
    if v.len() < 2 {
        return;
    }
    let last = v.len() - 1;
    let p = v.as_mut_ptr();
    // SAFETY: the slice has at least two items, so offsets 0 and last
    // are both inside it, and we hold the only borrow of the slice.
    unsafe { std::ptr::swap(p, p.add(last)) };
}

fn main() {
    let mut v = [1, 2, 3];
    swap_ends(&mut v);
    println!("{v:?}");
}
`,
hint: 'Return early for short slices before you compute `len - 1`, and read the length before taking the pointer.',
wrong: [['std::ptr::swap(p, p.add(last))', 'std::ptr::swap(p, p.add(1))']],
snippets: [
{ compiles: true, stdout: '[1, 3, 2, 4]', code: String.raw`fn main() {
    let mut v = [1, 2, 3, 4];
    let p = v.as_mut_ptr();
    // SAFETY: 1 and 2 are inside an array of four items.
    unsafe { std::ptr::swap(p.add(1), p.add(2)) };
    println!("{v:?}");
}` }] },

{ id: 'safe-abstraction', bin: 'ch16_09_safe_abstraction', title: 'A safe API over unsafe code', type: 'code', kind: 'step', difficulty: 7,
tip: "Start the comment above each block with `// SAFETY:` and state why the rule holds. Clippy can enforce this with the lint `undocumented_unsafe_blocks`. Source: Clippy documentation.",
body: String.raw`You want two mutable halves of one buffer. The halves do not overlap, but the compiler cannot see that:

~~~rust
fn halves(v: &mut [u8]) -> (&mut [u8], &mut [u8]) {
    let mid = v.len() / 2;
    (&mut v[..mid], &mut v[mid..])
}

fn main() {}
~~~

~~~text
error[E0499]: cannot borrow ${'`'}*v${'`'} as mutable more than once at a time
 --> src/main.rs:3:26
...
~~~

The borrow checker tracks ~v~ as a whole, not the ranges inside it. You can prove in a few lines what the type system cannot express, and that is the right moment for ~unsafe~. The standard library solves this with ~split_at_mut~, and you can write the same thing:

~~~rust
fn split(v: &mut [u8], mid: usize) -> (&mut [u8], &mut [u8]) {
    let len = v.len();
    let p = v.as_mut_ptr();
    assert!(mid <= len);
    // SAFETY: mid <= len, so both ranges lie inside v. They do not
    // overlap, and both borrow v, so v stays locked while they live.
    unsafe {
        (std::slice::from_raw_parts_mut(p, mid),
         std::slice::from_raw_parts_mut(p.add(mid), len - mid))
    }
}

fn main() {
    let mut buf = [1, 2, 3, 4, 5];
    let (a, b) = split(&mut buf, 2);
    a[0] = 9;
    b[0] = 8;
    println!("{buf:?}"); // [9, 2, 8, 4, 5]
}
~~~

Read it in order. The length and pointer are taken first. The ~assert!~ rejects a bad ~mid~ with a panic. ~from_raw_parts_mut~ builds a slice from a pointer and a count, and it trusts both. The comment states why they are right. Both halves can then be written while the other is still alive, which the safe version could not do.

![Two slices share one buffer, and the checked midpoint keeps them apart.](fig:split)

In production code, call ~split_at_mut~. Write your own version only for a pattern the library lacks.`,
task: ['The loader takes the first `n` parcels for a van, and `n` may be larger than the belt', 'Write `split_front` with `from_raw_parts_mut`: the front holds at most `n` items, the back holds the rest'],
starter: String.raw`fn split_front(v: &mut [u32], n: usize) -> (&mut [u32], &mut [u32]) {
    v.split_at_mut(n)
}

fn main() {
    let mut belt = [1, 2, 3];
    let (van, rest) = split_front(&mut belt, 2);
    println!("{van:?} {rest:?}");
}
`,
tests: String.raw`#[test]
fn splits_the_belt() {
    let mut belt = [1, 2, 3, 4];
    let (van, rest) = split_front(&mut belt, 1);
    van[0] = 9;
    rest[0] = 8;
    assert_eq!(belt, [9, 8, 3, 4]);
}

#[test]
fn a_large_count_takes_everything() {
    let mut belt = [1, 2, 3];
    let (van, rest) = split_front(&mut belt, 10);
    assert_eq!(van, [1, 2, 3]);
    assert!(rest.is_empty());
}`,
solution: String.raw`fn split_front(v: &mut [u32], n: usize) -> (&mut [u32], &mut [u32]) {
    let len = v.len();
    let mid = n.min(len);
    let p = v.as_mut_ptr();
    // SAFETY: mid <= len, so both ranges are inside v and do not overlap.
    // Both come from one pointer and borrow v for their whole life.
    unsafe {
        (
            std::slice::from_raw_parts_mut(p, mid),
            std::slice::from_raw_parts_mut(p.add(mid), len - mid),
        )
    }
}

fn main() {
    let mut belt = [1, 2, 3];
    let (van, rest) = split_front(&mut belt, 2);
    println!("{van:?} {rest:?}");
}
`,
hint: 'Cap the count at the length before any pointer arithmetic.',
wrong: [['n.min(len);', 'n.min(len.saturating_sub(1));']],
snippets: [
{ compiles: false, errorCode: 'E0499', code: String.raw`fn halves(v: &mut [u8]) -> (&mut [u8], &mut [u8]) {
    let mid = v.len() / 2;
    (&mut v[..mid], &mut v[mid..])
}

fn main() {}` },
{ compiles: true, stdout: '[9, 2, 8, 4, 5]', code: String.raw`fn split(v: &mut [u8], mid: usize) -> (&mut [u8], &mut [u8]) {
    let len = v.len();
    let p = v.as_mut_ptr();
    assert!(mid <= len);
    // SAFETY: mid <= len, so both ranges lie inside v. They do not
    // overlap, and both borrow v, so v stays locked while they live.
    unsafe {
        (std::slice::from_raw_parts_mut(p, mid),
         std::slice::from_raw_parts_mut(p.add(mid), len - mid))
    }
}

fn main() {
    let mut buf = [1, 2, 3, 4, 5];
    let (a, b) = split(&mut buf, 2);
    a[0] = 9;
    b[0] = 8;
    println!("{buf:?}");
}` }] },

{ id: 'soundness', bin: 'ch16_10_soundness', title: 'Sound for every caller', type: 'code', kind: 'step', difficulty: 7,
body: String.raw`A safe function is **sound** when no caller, using safe code only, can cause undefined behaviour with it. Every value of the arguments counts, including silly ones. Remove the ~assert!~ from ~split~, and ~split(&mut buf, 100)~ hands out memory that belongs to something else.

A function without its check still compiles, and its tests pass if they only use good values. That is the danger: nothing fails until someone passes a bad one.

The signature does the other half of the work. The lifetime ties both returned slices to the borrow of ~v~, so the buffer cannot be dropped or grown while they exist.

The ~unsafe~ code relies on a fact, such as ~mid <= len~, that **safe** code establishes. So a review must read the whole module, not only the block. Keep such modules small and keep their fields private.

~~~predict
Is ~split~ still sound if the ~assert!~ becomes ~debug_assert!~?
---
It is not. A release build skips ~debug_assert!~, so a large ~mid~ would reach the ~unsafe~ block.
~~~

When you review a wrapper, list the inputs that sit at the edges:

- zero and the full length
- one past the length
- an empty slice
- two arguments that are equal

Each should either work or be rejected in safe code before the block is reached. Turn that list into tests, and run them under Miri, an interpreter that a later step introduces.

> Remember: a safe wrapper must be correct for every input that safe code can give it.`,
task: ['Noor wants to move a scan count between two lockers, so `two_mut(v, i, j)` returns references to items `i` and `j`', 'Return `None` when the indexes are equal or either is out of range', 'Write the `SAFETY:` comment before your block'],
extra: ['Make `two_mut` generic over the item type'],
starter: String.raw`fn two_mut(v: &mut [u32], i: usize, j: usize) -> Option<(&mut u32, &mut u32)> {
    None
}

fn main() {
    let mut v = [1, 2, 3];
    if let Some((a, b)) = two_mut(&mut v, 0, 2) {
        std::mem::swap(a, b);
    }
    println!("{v:?}");
}
`,
expected: '[3, 2, 1]',
tests: String.raw`#[test]
fn gives_two_items() {
    let mut v = [10, 20, 30];
    let (a, b) = two_mut(&mut v, 2, 0).unwrap();
    *a += 1;
    *b += 2;
    assert_eq!(v, [12, 20, 31]);
}

#[test]
fn same_index_is_refused() {
    let mut v = [1, 2];
    assert!(two_mut(&mut v, 1, 1).is_none());
}

#[test]
fn out_of_range_is_refused() {
    let mut v = [1, 2];
    assert!(two_mut(&mut v, 0, 2).is_none());
    assert!(two_mut(&mut v, 2, 0).is_none());
}`,
solution: String.raw`fn two_mut(v: &mut [u32], i: usize, j: usize) -> Option<(&mut u32, &mut u32)> {
    if i == j || i >= v.len() || j >= v.len() {
        return None;
    }
    let p = v.as_mut_ptr();
    // SAFETY: i and j are in bounds and different, so the two references
    // point to separate items. Both borrow v for as long as they live.
    unsafe { Some((&mut *p.add(i), &mut *p.add(j))) }
}

fn main() {
    let mut v = [1, 2, 3];
    if let Some((a, b)) = two_mut(&mut v, 0, 2) {
        std::mem::swap(a, b);
    }
    println!("{v:?}");
}
`,
hint: 'Ask which arguments a hostile caller would try, and refuse them before you take the pointer.',
wrong: [['i == j || i >= v.len() || j >= v.len()', 'i >= v.len() || j >= v.len()']] },

{ id: 'send-sync-ffi', bin: 'ch16_11_send_sync', title: 'Send, Sync and your promise', type: 'quiz', kind: 'step', difficulty: 6,
body: String.raw`An ~Rc~ cannot go to another thread, although it is only a pointer and a count:

~~~rust
use std::rc::Rc;
use std::thread;

fn main() {
    let n = Rc::new(5);
    let t = thread::spawn(move || println!("{n}"));
    t.join().unwrap();
}
~~~

~~~text
error[E0277]: ${'`'}Rc<i32>${'`'} cannot be sent between threads safely
 --> src/main.rs:6:27
  |
6 |     let t = thread::spawn(move || println!("{n}"));
  |             ------------- -------^^^^^^^^^^^^^^^^
  |             |             |
  |             |             ${'`'}Rc<i32>${'`'} cannot be sent between threads safely
...
~~~

Two marker traits decide this. ~Send~ means a value may move to another thread. ~Sync~ means ~&T~ may be shared between threads. They have no methods, and the compiler gives them to a type whose fields all have them.

~Rc~ updates its count without atomic operations, so two threads could corrupt it. It is neither. ~Arc~ counts atomically and is both, when its contents are.

Raw pointers are also neither. A type built on one must opt in with ~unsafe impl Send for MyType {}~. That line is your statement that moving it cannot cause a data race, and the compiler takes your word.

~~~predict
You write ~unsafe impl Send~ for a struct that holds an ~Rc~. Will the program compile when you send it to a thread?
---
It will compile. The compiler trusts the impl. The race on the count is now possible, and it is your bug.
~~~

- Use ~Arc~: choose this when several threads need the same value.
- Move the value itself into the thread: choose this when only that thread needs it afterwards.
- Do not write ~unsafe impl Send~ to silence the message. It does not change how ~Rc~ counts.`,
question: 'Why is `Rc<T>` not `Send`?',
options: ['It lives on the heap', 'Its reference count is not updated atomically', 'It has a destructor', 'It is generic'],
answer: 1,
explain: 'Two threads could change the count at once and corrupt it.',
why: ['Heap values can be sent.', null, 'Many `Send` types have one.', 'Generic types can be `Send`.'],
snippets: [
{ compiles: false, errorCode: 'E0277', code: String.raw`use std::rc::Rc;
use std::thread;

fn main() {
    let n = Rc::new(5);
    let t = thread::spawn(move || println!("{n}"));
    t.join().unwrap();
}` }] },

{ id: 'ub-miri', bin: 'ch16_12_ub_miri', title: 'Undefined behaviour and Miri', type: 'quiz', kind: 'step', difficulty: 6,
body: String.raw`**Undefined behaviour** means the program has broken a rule that the compiler assumes is never broken. The result is not a tidy crash. The optimiser may remove a check, reuse memory or seem to work until a later release.

These are common examples:

- reading memory that is freed or was never written
- two live ~&mut~ references to the same value
- a ~bool~ that holds 2, or a reference that is null
- a data race between threads

A test can pass over all of these. The program does what you expected on your laptop today, and the bug stays in the code.

**Miri** is an interpreter that runs your tests and watches each memory access. It can report a read of freed memory or a broken borrowing rule at the line where it happens, even when the normal build behaves well.

~~~text
rustup +nightly component add miri
cargo +nightly miri test
~~~

The Playground also offers it under Tools. Miri only checks the paths that run, so write tests for the edge cases: the empty input, the full one, the value dropped half way. It runs far slower than a compiled binary, which matters little for unit tests.

Passing under Miri is good evidence, not a proof. A path no test reaches was never looked at. The ~SAFETY:~ comment still has to make the argument for every input.`,
question: 'What does Miri do?',
options: ['Proves that all inputs are safe', 'Makes unsafe code faster', 'Runs the program and reports undefined behaviour it sees', 'Turns unsafe blocks into safe ones'],
answer: 2,
explain: 'Miri checks each access while the tests execute.',
why: ['It only checks the paths that run.', 'It is an interpreter and runs slowly.', null, 'It does not change your code.'],
more: [
{ question: 'All tests of an unsafe wrapper pass in a normal build. What do you know?', options: ['The wrapper is sound', 'Those inputs gave the expected results this time', 'Miri would also pass', 'There is no undefined behaviour'], answer: 1, explain: 'Undefined behaviour can produce the expected result and still be a bug.', why: ['Soundness covers every possible caller.', null, 'Miri can flag code whose tests pass.', 'A passing result does not show that.'] }] },

{ id: 'calling-c', bin: 'ch16_13_calling_c', title: 'Calling C', type: 'code', kind: 'step', difficulty: 6,
body: String.raw`Rust can call functions from a C library. You declare the signature in an ~extern~ block:

~~~rust
extern "C" {
    fn abs(x: i32) -> i32;
}

fn main() {
    // SAFETY: abs has no requirements apart from avoiding i32::MIN.
    println!("{}", unsafe { abs(-7) });
}
~~~

The call is ~unsafe~ because the compiler cannot see the C code, and cannot confirm that your declaration matches it. A wrong parameter type compiles and then misbehaves.

Wrap such calls in a safe function that checks the inputs. The rest of the program calls the wrapper and never sees the block.

Strings need care. C expects a zero byte at the end of the text, which ~CString~ provides:

~~~rust
use std::ffi::CString;

fn main() {
    let code = CString::new("CL-4821").unwrap();
    println!("{}", code.as_bytes_with_nul().len()); // 8
}
~~~

~CString::new~ returns an error if the text already holds a zero byte, because C would cut the string there. Keep the ~CString~ in a variable for as long as C uses its pointer.

Most programs call C through a crate that already wraps the library. Check for one before you write declarations by hand. The tool ~bindgen~ can also generate them from a header file, which removes one source of mistakes.`,
task: ['The route planner needs the distance between two depot markers on one road, using the C function `abs`', 'Write a safe `distance(a, b)` that returns `None` when the difference overflows or equals `i32::MIN`'],
starter: String.raw`extern "C" {
    fn abs(x: i32) -> i32;
}

fn distance(a: i32, b: i32) -> Option<i32> {
    None
}

fn main() {
    println!("{:?}", distance(3, 10));
}
`,
tests: String.raw`#[test]
fn measures_both_directions() {
    assert_eq!(distance(3, 10), Some(7));
    assert_eq!(distance(10, 3), Some(7));
}

#[test]
fn refuses_what_c_cannot_answer() {
    assert_eq!(distance(i32::MIN, 0), None);
    assert_eq!(distance(i32::MAX, -2), None);
}`,
solution: String.raw`extern "C" {
    fn abs(x: i32) -> i32;
}

fn distance(a: i32, b: i32) -> Option<i32> {
    let d = a.checked_sub(b)?;
    if d == i32::MIN {
        return None;
    }
    // SAFETY: the only input abs cannot handle is i32::MIN, ruled out above.
    Some(unsafe { abs(d) })
}

fn main() {
    println!("{:?}", distance(3, 10));
}
`,
hint: '`checked_sub` handles the subtraction, and one `if` handles the value that has no positive twin.',
wrong: [['a.checked_sub(b)?', 'a.wrapping_sub(b)']],
snippets: [
{ compiles: true, stdout: '7', code: String.raw`extern "C" {
    fn abs(x: i32) -> i32;
}

fn main() {
    // SAFETY: abs has no requirements apart from avoiding i32::MIN.
    println!("{}", unsafe { abs(-7) });
}` },
{ compiles: true, stdout: '8', code: String.raw`use std::ffi::CString;

fn main() {
    let code = CString::new("CL-4821").unwrap();
    println!("{}", code.as_bytes_with_nul().len());
}` }] },

{ id: 'inline-asm', bin: 'ch16_19_inline_asm', title: 'Assembly inside Rust', type: 'quiz', kind: 'step', difficulty: 7,
body: String.raw`A driver or a kernel sometimes needs one exact processor instruction that neither Rust nor its library offers. The macro ~core::arch::asm!~ places assembly text inside a function:

~~~rust
#[cfg(target_arch = "x86_64")]
fn add_one(x: u64) -> u64 {
    let result: u64;
    // SAFETY: only the output register and the flags change.
    unsafe {
        core::arch::asm!(
            "mov {o}, {i}",
            "add {o}, 1",
            i = in(reg) x,
            o = out(reg) result,
        );
    }
    result
}

#[cfg(not(target_arch = "x86_64"))]
fn add_one(x: u64) -> u64 {
    x.wrapping_add(1)
}

fn main() {
    println!("{}", add_one(41)); // 42
}
~~~

The strings are instructions. ~in(reg) x~ asks the compiler to put ~x~ in a register of its choice, and ~out(reg) result~ names a register whose final value is stored in ~result~. The names in braces are replaced by those registers.

The block is ~unsafe~ because the compiler treats the text as a black box. It trusts your list of operands. Change a register that you did not declare, or touch memory you have no right to, and the behaviour is undefined.

Assembly is written for one processor family. These lines are for x86-64 and mean nothing on the Arm64 chip of many laptops. That is why the function has a ~cfg~ attribute and a plain Rust version for every other target.

Reach for ordinary Rust first. The optimiser already produces good instructions for code like ~add_one~. If you need a special instruction, look next in ~core::arch~, which has **intrinsics**: functions that typically correspond to single instructions. Use ~asm!~ only when both fall short.`,
question: 'Your assembly changes a register that is neither an input nor an output nor otherwise declared. What happens?',
options: ['The compiler reports an error', 'The program panics at that line', 'The behaviour is undefined', 'The register is restored for you'],
answer: 2,
explain: 'The compiler relies on the operand list and assumes that other registers keep their values.',
why: ['It does not check what the instructions do.', 'No check runs while the program executes.', null, 'Nothing saves a register that it was not told about.'],
more: [
{ question: 'You delete the fallback, so only the x86-64 `add_one` remains. What happens when you build for Arm64?', options: ['The assembly is translated to Arm64', 'The call fails to compile, because `add_one` does not exist there', 'It builds and panics when called', 'It builds and returns `41`'], answer: 1, explain: 'A `cfg` that does not match removes the whole function, so `main` calls a name that is not there.', why: ['Assembly text is never translated between processor families.', null, 'A removed function leaves nothing behind that could panic.', 'No function means no result.'] }],
snippets: [
{ compiles: true, stdout: '42', code: String.raw`#[cfg(target_arch = "x86_64")]
fn add_one(x: u64) -> u64 {
    let result: u64;
    // SAFETY: only the output register and the flags change.
    unsafe {
        core::arch::asm!(
            "mov {o}, {i}",
            "add {o}, 1",
            i = in(reg) x,
            o = out(reg) result,
        );
    }
    result
}

#[cfg(not(target_arch = "x86_64"))]
fn add_one(x: u64) -> u64 {
    x.wrapping_add(1)
}

fn main() {
    println!("{}", add_one(41));
}` }] },

{ id: 'maybe-uninit', bin: 'ch16_14_maybe_uninit', title: 'Slots that may be empty', type: 'code', kind: 'step', difficulty: 7,
body: String.raw`The handheld scanner needs a small stack that never allocates. ~[Option<T>; N]~ would work, and costs extra space for some types. The standard way is an array of **uninitialised** slots.

~MaybeUninit<T>~ is room for a ~T~ that may not be there yet. The compiler will not read it or drop it on its own.

~~~rust
use std::mem::MaybeUninit;

fn main() {
    let mut slot: MaybeUninit<String> = MaybeUninit::uninit();
    slot.write(String::from("job"));
    // SAFETY: the line above initialised the slot.
    let value = unsafe { slot.assume_init_read() };
    println!("{value}");
}
~~~

~write~ is safe. ~assume_init_read~ moves the value out and is ~unsafe~, because reading an empty slot is undefined behaviour. After the read, the slot counts as empty again, and only your bookkeeping knows it.

Building the array has one catch. ~[MaybeUninit::uninit(); N]~ inside a generic function is refused:

~~~rust
use std::mem::MaybeUninit;

fn slots<T, const N: usize>() -> [MaybeUninit<T>; N] {
    [MaybeUninit::uninit(); N]
}

fn main() {}
~~~

~~~text
error[E0277]: the trait bound ${'`'}T: Copy${'`'} is not satisfied
...
  = note: the ${'`'}Copy${'`'} trait is required because this value will be copied for each element of the array
...
~~~

Repeating a value needs ~Copy~. Write ~std::array::from_fn(|_| MaybeUninit::uninit())~, which calls the closure once for each slot and needs no ~unsafe~. The ~const N: usize~ in the angle brackets is a number used as a type parameter. The Performance and API design chapter covers it.`,
task: ['Build the empty slots for a scanner stack of any item type', 'Fix `slots` so that it compiles without requiring `Copy`'],
starterError: 'E0277',
starter: String.raw`use std::mem::MaybeUninit;

fn slots<T, const N: usize>() -> [MaybeUninit<T>; N] {
    [MaybeUninit::uninit(); N]
}

fn main() {
    let s = slots::<String, 3>();
    println!("{}", s.len());
}
`,
tests: String.raw`#[test]
fn makes_usable_slots() {
    let mut s = slots::<String, 2>();
    s[1].write("CL-1".to_string());
    // SAFETY: slot 1 was written on the line above and is read once.
    let v = unsafe { s[1].assume_init_read() };
    assert_eq!(v, "CL-1");
}

#[test]
fn makes_the_asked_number() {
    assert_eq!(slots::<Vec<u8>, 5>().len(), 5);
}`,
solution: String.raw`use std::mem::MaybeUninit;

fn slots<T, const N: usize>() -> [MaybeUninit<T>; N] {
    std::array::from_fn(|_| MaybeUninit::uninit())
}

fn main() {
    let s = slots::<String, 3>();
    println!("{}", s.len());
}
`,
hint: 'You need something that calls a closure once per slot.',
snippets: [
{ compiles: true, stdout: 'job', code: String.raw`use std::mem::MaybeUninit;

fn main() {
    let mut slot: MaybeUninit<String> = MaybeUninit::uninit();
    slot.write(String::from("job"));
    // SAFETY: the line above initialised the slot.
    let value = unsafe { slot.assume_init_read() };
    println!("{value}");
}` },
{ compiles: false, errorCode: 'E0277', code: String.raw`use std::mem::MaybeUninit;

fn slots<T, const N: usize>() -> [MaybeUninit<T>; N] {
    [MaybeUninit::uninit(); N]
}

fn main() {}` }] },

{ id: 'stack-invariant', bin: 'ch16_15_stack_invariant', title: 'Keeping an invariant', type: 'code', kind: 'step', difficulty: 7,
tip: "Ralf Jung, who researches unsafe Rust, points out that a block is never the whole story: safe code beside it can break it. Private fields stop the reach of `unsafe` at the module, so keep that module small. Source: Ralf Jung, The Scope of Unsafe.",
body: String.raw`An **invariant** is a fact that is true between any two method calls. For the scanner stack it is this: the first ~len~ slots hold values, and the rest do not.

~~~text
slots:  [ "a" ][ "b" ][ empty ][ empty ]
len = 2
~~~

Every ~unsafe~ line may rely on that fact, and every method must keep it. Write it as a comment on the struct, where the next person to edit the type will see it.

The order of the two actions matters. ~push~ writes into slot ~len~ and then adds one. ~pop~ subtracts one first, then reads that slot. In both, ~len~ never claims a slot that holds nothing.

When the stack is full, ~push~ gives the value back in ~Err~, so the caller does not lose it. Returning only ~false~ would drop the value inside the method, and the caller could not try another stack.

Notice which methods need ~unsafe~. Writing into a ~MaybeUninit~ is safe, so ~push~ has no block at all. Reading a value out needs one, and its comment points back to the invariant.

A bug in a safe line can still break the argument. If ~push~ added one to ~len~ and forgot the write, the block in ~pop~ would read an empty slot. That is why the whole type is reviewed together, and why the fields stay private.`,
task: ['Write `push` and `pop` for the scanner stack', '`push` stores a value, or returns it in `Err` when the stack is full', '`pop` returns the newest value, or `None`'],
starter: String.raw`use std::mem::MaybeUninit;

// Invariant: slots[..len] hold values, slots[len..] do not.
struct Stack<T, const N: usize> {
    slots: [MaybeUninit<T>; N],
    len: usize,
}

impl<T, const N: usize> Stack<T, N> {
    fn new() -> Self {
        Stack { slots: std::array::from_fn(|_| MaybeUninit::uninit()), len: 0 }
    }

    fn push(&mut self, value: T) -> Result<(), T> {
        Err(value)
    }

    fn pop(&mut self) -> Option<T> {
        None
    }
}

fn main() {
    let mut s: Stack<u8, 2> = Stack::new();
    println!("{:?} {:?} {:?}", s.push(1), s.push(2), s.push(3));
    println!("{:?} {:?} {:?}", s.pop(), s.pop(), s.pop());
}
`,
expected: 'Ok(()) Ok(()) Err(3)\nSome(2) Some(1) None',
tests: String.raw`#[test]
fn last_in_first_out() {
    let mut s: Stack<String, 2> = Stack::new();
    assert!(s.push("a".to_string()).is_ok());
    assert!(s.push("b".to_string()).is_ok());
    assert_eq!(s.push("c".to_string()), Err("c".to_string()));
    assert_eq!(s.pop().as_deref(), Some("b"));
    assert_eq!(s.pop().as_deref(), Some("a"));
    assert_eq!(s.pop(), None);
}

#[test]
fn zero_capacity_takes_nothing() {
    let mut s: Stack<u8, 0> = Stack::new();
    assert_eq!(s.push(1), Err(1));
    assert_eq!(s.pop(), None);
}`,
solution: String.raw`use std::mem::MaybeUninit;

// Invariant: slots[..len] hold values, slots[len..] do not.
struct Stack<T, const N: usize> {
    slots: [MaybeUninit<T>; N],
    len: usize,
}

impl<T, const N: usize> Stack<T, N> {
    fn new() -> Self {
        Stack { slots: std::array::from_fn(|_| MaybeUninit::uninit()), len: 0 }
    }

    fn push(&mut self, value: T) -> Result<(), T> {
        if self.len == N {
            return Err(value);
        }
        self.slots[self.len].write(value);
        self.len += 1;
        Ok(())
    }

    fn pop(&mut self) -> Option<T> {
        if self.len == 0 {
            return None;
        }
        self.len -= 1;
        // SAFETY: by the invariant, this slot held a value. len no longer
        // covers it, so it is read only once.
        Some(unsafe { self.slots[self.len].assume_init_read() })
    }
}

fn main() {
    let mut s: Stack<u8, 2> = Stack::new();
    println!("{:?} {:?} {:?}", s.push(1), s.push(2), s.push(3));
    println!("{:?} {:?} {:?}", s.pop(), s.pop(), s.pop());
}
`,
hint: 'Test for full and empty first. In `pop`, lower `len` before you read.',
wrong: [['if self.len == N {', 'if self.len + 1 >= N {']] },

{ id: 'task-stack', bin: 'ch16_16_stack_drop', title: 'Drop what you own', type: 'code', kind: 'step', difficulty: 7,
body: String.raw`~MaybeUninit~ never drops its contents. A stack of ~String~ values that goes out of scope would leak every one of them. No compiler error appears and no crash follows, so this bug is easy to ship.

A normal array drops its items for you, because the compiler knows that all of them exist. Here only your ~len~ knows which slots are full. So you implement ~Drop~, and you drop exactly the first ~len~ slots.

~~~rust
struct Parcel(u32);

impl Drop for Parcel {
    fn drop(&mut self) {
        println!("drop {}", self.0);
    }
}

fn main() {
    let slot = std::mem::MaybeUninit::new(Parcel(1));
    let _keep = slot;
    println!("end");
}
~~~

The program prints only ~end~. The parcel inside the slot is never dropped.

The simplest correct ~Drop~ for the stack calls ~pop~ until it returns ~None~. Each popped value is owned by the loop and dropped at once. You reuse code that you already trust and add no new ~unsafe~ block.

Dropping too much is worse than dropping too little. Running cleanup on an empty slot would free memory that was never allocated. The invariant protects you in both directions.

When your tests pass, comment out the ~Drop~ impl and see which test fails. Then run the tests under Miri on your computer.

> Remember: write down the invariant, keep it in every method, and drop what you own.`,
task: ['Support reports that the scanner app keeps growing in memory', 'Implement `Drop` so that values left on the stack are dropped with it'],
extra: ['Add `peek(&self) -> Option<&T>` using `assume_init_ref`'],
starter: String.raw`use std::mem::MaybeUninit;

// Invariant: slots[..len] hold values, slots[len..] do not.
struct Stack<T, const N: usize> {
    slots: [MaybeUninit<T>; N],
    len: usize,
}

impl<T, const N: usize> Stack<T, N> {
    fn new() -> Self {
        Stack { slots: std::array::from_fn(|_| MaybeUninit::uninit()), len: 0 }
    }

    fn push(&mut self, value: T) -> Result<(), T> {
        if self.len == N {
            return Err(value);
        }
        self.slots[self.len].write(value);
        self.len += 1;
        Ok(())
    }

    fn pop(&mut self) -> Option<T> {
        if self.len == 0 {
            return None;
        }
        self.len -= 1;
        // SAFETY: by the invariant, this slot held a value, and it is read once.
        Some(unsafe { self.slots[self.len].assume_init_read() })
    }
}

fn main() {
    let mut s: Stack<String, 2> = Stack::new();
    println!("{:?}", s.push("CL-1".to_string()));
    println!("{:?}", s.pop());
}
`,
tests: String.raw`use std::rc::Rc;

#[test]
fn dropping_the_stack_drops_what_is_left() {
    let marker = Rc::new(());
    {
        let mut s: Stack<Rc<()>, 4> = Stack::new();
        s.push(marker.clone()).unwrap();
        s.push(marker.clone()).unwrap();
        s.push(marker.clone()).unwrap();
        drop(s.pop());
        assert_eq!(Rc::strong_count(&marker), 3);
    }
    assert_eq!(Rc::strong_count(&marker), 1);
}

#[test]
fn an_empty_stack_drops_cleanly() {
    let s: Stack<String, 3> = Stack::new();
    drop(s);
}`,
solution: String.raw`use std::mem::MaybeUninit;

// Invariant: slots[..len] hold values, slots[len..] do not.
struct Stack<T, const N: usize> {
    slots: [MaybeUninit<T>; N],
    len: usize,
}

impl<T, const N: usize> Stack<T, N> {
    fn new() -> Self {
        Stack { slots: std::array::from_fn(|_| MaybeUninit::uninit()), len: 0 }
    }

    fn push(&mut self, value: T) -> Result<(), T> {
        if self.len == N {
            return Err(value);
        }
        self.slots[self.len].write(value);
        self.len += 1;
        Ok(())
    }

    fn pop(&mut self) -> Option<T> {
        if self.len == 0 {
            return None;
        }
        self.len -= 1;
        // SAFETY: by the invariant, this slot held a value, and it is read once.
        Some(unsafe { self.slots[self.len].assume_init_read() })
    }
}

impl<T, const N: usize> Drop for Stack<T, N> {
    fn drop(&mut self) {
        while self.pop().is_some() {}
    }
}

fn main() {
    let mut s: Stack<String, 2> = Stack::new();
    println!("{:?}", s.push("CL-1".to_string()));
    println!("{:?}", s.pop());
}
`,
hint: 'You already have a method that removes one value safely and returns `None` at the end.',
wrong: [['while self.pop().is_some() {}', 'self.pop();']],
snippets: [
{ compiles: true, stdout: 'end', code: String.raw`struct Parcel(u32);

impl Drop for Parcel {
    fn drop(&mut self) {
        println!("drop {}", self.0);
    }
}

fn main() {
    let slot = std::mem::MaybeUninit::new(Parcel(1));
    let _keep = slot;
    println!("end");
}` }] }
],

challenges: [
{ id: 'three-bays', bin: 'ch16_17_three_bays', title: 'Three loading bays', type: 'code', kind: 'challenge', difficulty: 8,
body: String.raw`Mara splits the belt into three loading bays that workers fill at the same time. Write ~three_bays~ with raw pointers. It cuts the slice at positions ~a~ and ~b~ and returns three mutable parts: ~[..a]~, ~[a..b]~ and ~[b..]~. It returns ~None~ when ~a > b~ or ~b~ is past the end. It must not panic, and it must be sound for every input.

~~~rust
fn three_bays(belt: &mut [u32], a: usize, b: usize)
    -> Option<(&mut [u32], &mut [u32], &mut [u32])>
~~~

~~~text
[1, 2, 3, 4, 5], 1, 3   gives  [1] [2, 3] [4, 5]
[1, 2], 0, 2            gives  [] [1, 2] []
[1, 2], 2, 1            gives  None
~~~

Do not call ~split_at_mut~.`,
starter: String.raw`fn three_bays(belt: &mut [u32], a: usize, b: usize) -> Option<(&mut [u32], &mut [u32], &mut [u32])> {
    todo!()
}

fn main() {
    let mut belt = [1, 2, 3, 4, 5];
    println!("{:?}", three_bays(&mut belt, 1, 3));
}
`,
tests: String.raw`#[test]
fn cuts_three_parts() {
    let mut v = [1, 2, 3, 4, 5];
    let (x, y, z) = three_bays(&mut v, 1, 3).unwrap();
    assert_eq!((&*x, &*y, &*z), (&[1][..], &[2, 3][..], &[4, 5][..]));
}

#[test]
fn all_parts_write_through() {
    let mut v = [1, 2, 3];
    let (x, y, z) = three_bays(&mut v, 1, 2).unwrap();
    z[0] = 30;
    x[0] = 10;
    y[0] = 20;
    assert_eq!(v, [10, 20, 30]);
}

#[test]
fn edges_give_empty_parts() {
    let mut v = [1, 2];
    let (x, y, z) = three_bays(&mut v, 0, 2).unwrap();
    assert!(x.is_empty() && z.is_empty());
    assert_eq!(y.len(), 2);
}

#[test]
fn equal_cuts_give_an_empty_middle() {
    let mut v = [1, 2, 3];
    let (x, y, z) = three_bays(&mut v, 2, 2).unwrap();
    assert_eq!((x.len(), y.len(), z.len()), (2, 0, 1));
}

#[test]
fn empty_belt_works() {
    let mut v: [u32; 0] = [];
    assert!(three_bays(&mut v, 0, 0).is_some());
}

#[test]
fn reversed_cuts_are_refused() {
    let mut v = [1, 2, 3];
    assert!(three_bays(&mut v, 2, 1).is_none());
}

#[test]
fn cut_past_the_end_is_refused() {
    let mut v = [1, 2, 3];
    assert!(three_bays(&mut v, 1, 4).is_none());
}`,
solution: String.raw`fn three_bays(belt: &mut [u32], a: usize, b: usize) -> Option<(&mut [u32], &mut [u32], &mut [u32])> {
    let len = belt.len();
    if a > b || b > len {
        return None;
    }
    let p = belt.as_mut_ptr();
    // SAFETY: a <= b <= len, so the three ranges are inside the slice and
    // do not overlap. All come from one pointer and borrow belt.
    unsafe {
        Some((
            std::slice::from_raw_parts_mut(p, a),
            std::slice::from_raw_parts_mut(p.add(a), b - a),
            std::slice::from_raw_parts_mut(p.add(b), len - b),
        ))
    }
}

fn main() {
    let mut belt = [1, 2, 3, 4, 5];
    println!("{:?}", three_bays(&mut belt, 1, 3));
}
`,
hint: 'Settle the two conditions on `a` and `b` first. Then each part is a start offset and a count from one base pointer.',
wrong: [['b > len', 'b >= len']] },

{ id: 'scan-ring', bin: 'ch16_18_scan_ring', title: 'The ring of scans', type: 'code', kind: 'challenge', difficulty: 9,
body: String.raw`The handheld keeps the newest scans in a fixed queue with no allocation. Build ~Ring<T, N>~ on ~MaybeUninit~ slots, first in, first out, wrapping around the array.

~~~rust
fn push(&mut self, value: T) -> Result<(), T>
fn pop(&mut self) -> Option<T>
fn len(&self) -> usize
~~~

~push~ returns the value in ~Err~ when the ring is full. ~pop~ returns the oldest value. Dropping the ring drops every value still inside, and only those. A ring of size 0 must work without a panic.

~~~text
N = 2: push a, push b, push c gives Err(c)
pop gives a, push c works, pop gives b, then c
~~~`,
starter: String.raw`use std::mem::MaybeUninit;

struct Ring<T, const N: usize> {
    slots: [MaybeUninit<T>; N],
    head: usize,
    len: usize,
}

impl<T, const N: usize> Ring<T, N> {
    fn new() -> Self {
        Ring { slots: std::array::from_fn(|_| MaybeUninit::uninit()), head: 0, len: 0 }
    }

    fn push(&mut self, value: T) -> Result<(), T> {
        todo!()
    }

    fn pop(&mut self) -> Option<T> {
        todo!()
    }

    fn len(&self) -> usize {
        todo!()
    }
}

fn main() {
    let mut r: Ring<u32, 2> = Ring::new();
    println!("{:?} {:?} {}", r.push(1), r.pop(), r.len());
}
`,
tests: String.raw`use std::rc::Rc;

#[test]
fn first_in_first_out() {
    let mut r: Ring<u32, 3> = Ring::new();
    r.push(1).unwrap();
    r.push(2).unwrap();
    assert_eq!(r.pop(), Some(1));
    assert_eq!(r.pop(), Some(2));
    assert_eq!(r.pop(), None);
}

#[test]
fn full_ring_returns_the_value() {
    let mut r: Ring<String, 2> = Ring::new();
    r.push("a".into()).unwrap();
    r.push("b".into()).unwrap();
    assert_eq!(r.push("c".into()), Err("c".to_string()));
}

#[test]
fn wraps_around_many_times() {
    let mut r: Ring<u32, 3> = Ring::new();
    r.push(0).unwrap();
    r.push(1).unwrap();
    for i in 2..20 {
        r.push(i).unwrap();
        assert_eq!(r.pop(), Some(i - 2));
    }
}

#[test]
fn counts_the_values() {
    let mut r: Ring<u8, 4> = Ring::new();
    assert_eq!(r.len(), 0);
    r.push(1).unwrap();
    r.push(2).unwrap();
    r.pop();
    assert_eq!(r.len(), 1);
}

#[test]
fn size_zero_is_safe() {
    let mut r: Ring<u8, 0> = Ring::new();
    assert_eq!(r.push(1), Err(1));
    assert_eq!(r.pop(), None);
}

#[test]
fn drop_frees_wrapped_values() {
    let m = Rc::new(());
    {
        let mut r: Ring<Rc<()>, 3> = Ring::new();
        for _ in 0..3 {
            r.push(m.clone()).unwrap();
        }
        drop(r.pop());
        drop(r.pop());
        r.push(m.clone()).unwrap();
        assert_eq!(Rc::strong_count(&m), 3);
    }
    assert_eq!(Rc::strong_count(&m), 1);
}`,
solution: String.raw`use std::mem::MaybeUninit;

// Invariant: the len slots starting at head, wrapping, hold values.
struct Ring<T, const N: usize> {
    slots: [MaybeUninit<T>; N],
    head: usize,
    len: usize,
}

impl<T, const N: usize> Ring<T, N> {
    fn new() -> Self {
        Ring { slots: std::array::from_fn(|_| MaybeUninit::uninit()), head: 0, len: 0 }
    }

    fn push(&mut self, value: T) -> Result<(), T> {
        if self.len == N {
            return Err(value);
        }
        let tail = (self.head + self.len) % N;
        self.slots[tail].write(value);
        self.len += 1;
        Ok(())
    }

    fn pop(&mut self) -> Option<T> {
        if self.len == 0 {
            return None;
        }
        let at = self.head;
        self.head = (self.head + 1) % N;
        self.len -= 1;
        // SAFETY: the slot at the old head held a value. head has moved past
        // it and len has dropped, so it is read only once.
        Some(unsafe { self.slots[at].assume_init_read() })
    }

    fn len(&self) -> usize {
        self.len
    }
}

impl<T, const N: usize> Drop for Ring<T, N> {
    fn drop(&mut self) {
        while self.pop().is_some() {}
    }
}

fn main() {
    let mut r: Ring<u32, 2> = Ring::new();
    println!("{:?} {:?} {}", r.push(1), r.pop(), r.len());
}
`,
hint: 'Keep `head` and `len`, and compute the tail from them. Check full and empty before any `% N`.',
wrong: [['while self.pop().is_some() {}', '']] }
]
} satisfies Chapter;
