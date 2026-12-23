import type { Chapter } from '../../src/lib/course/types.ts';

export default {
id: 'ch03', title: 'Ownership', summary: 'Who owns a value, when it moves, and when it is freed.',
lessons: [

{ id: 'stack-heap', bin: 'ch03_01_stack_heap', title: 'Stack and heap', type: 'quiz', kind: 'step', difficulty: 2,
body: String.raw`Crateline's old backend never asked where its data lived. Rust does ask, and the answer explains most of what you will meet while you move the parcel service over.

A program keeps data in two places. The **stack** is a pile of frames, one for each function call. A frame holds that function's local values. It is created on the call and thrown away on return, so it costs almost nothing.

A frame has a fixed layout, so the compiler must know the size of every value in it. Numbers, ~bool~, ~char~ and fixed arrays of them qualify.

The **heap** is for data whose size is decided while the program runs, such as an address typed by a customer. The program asks for a block of memory and gets back its address. That request is called an **allocation**, and it costs more than using the stack.

A ~String~ uses both places. Three fields sit on the stack: a **pointer** to the text, the **length** in use and the **capacity** of the block. The text itself sits on the heap.

![A String keeps three small fields on the stack and its text on the heap.](fig:string-layout)

On a 64-bit machine the three fields take 24 bytes, for one word or for a whole book. Only the heap block changes size.

> Remember: a ~String~ is a small stack value that owns a block of heap data.`,
question: 'For `let s = String::from("hello");`, where are the five letters stored?',
options: ['On the stack', 'On the heap', 'In a CPU register', 'In a garbage-collected pool'],
answer: 1,
explain: 'The stack holds pointer, length and capacity. The text they point to is on the heap.',
why: ['The stack holds the three fields. The letters are in a block that can grow.', null, 'Registers are a detail of the compiled code. The letters stay in memory.', 'Rust has no garbage collector.'],
more: [
{ question: 'Which value can live entirely in a stack frame?', options: ['A list that grows while customers add parcels', 'A `[u32; 4]` of parcel weights', 'An address of unknown length', 'A file read from disk'], answer: 1, why: ['A list that grows needs a heap block.', null, 'Its size is only known while the program runs.', 'The file size is not known when the program is compiled.'], explain: 'Four `u32` values always take 16 bytes, so the compiler can reserve the room.' }] },

{ id: 'growing-text', bin: 'ch03_02_growing_text', title: 'Text that grows', type: 'code', kind: 'step', difficulty: 2,
body: String.raw`Because the text lives on the heap, a ~String~ can grow while the program runs.

~~~rust
fn main() {
    let mut label = String::from("CL");
    println!("{} {}", label.len(), size_of_val(&label)); // 2 24
    label.push_str("-4821");
    println!("{} {}", label.len(), size_of_val(&label)); // 7 24
}
~~~

~String::from~ allocates a heap block and copies the letters into it. ~push_str~ may need more room. The string then gets a bigger block, copies the text across and frees the old one. The three fields on the stack are updated, and ~label~ itself stays where it was. Use ~push~ to add a single ~char~.

~len~ counts **bytes**, not characters. Letters such as ~é~ take two bytes in UTF-8, the encoding every ~String~ uses.

~~~predict
What does ~String::from("Zoë").len()~ give?
---
It gives 4, because ~ë~ takes two bytes. To count characters, write ~name.chars().count()~, which gives 3.
~~~

If you know the final size, ~String::with_capacity(32)~ reserves the room once, and later pushes do not need to move the text.

This matters in daily work. A printed label or a database column has a limit, so check whether it counts bytes or characters. The two agree for plain English text and differ as soon as a customer has an accent in their name.`,
task: ['Mara says the label printer fits 12 characters, but it rejects some short names', 'Fix `fits` so that it counts characters, not bytes'],
starter: String.raw`fn fits(name: &str) -> bool {
    name.len() <= 12
}

fn main() {
    println!("{}", fits("Zoë Brontë"));
}
`,
tests: String.raw`#[test]
fn accepts_a_short_name_with_accents() {
    assert!(fits("Zoë Brontë"));
    assert!(fits("Renée Lefèvr"));
}

#[test]
fn rejects_a_long_name() {
    assert!(!fits("Maximilian Ash"));
}`,
solution: String.raw`fn fits(name: &str) -> bool {
    name.chars().count() <= 12
}

fn main() {
    println!("{}", fits("Zoë Brontë"));
}
`,
hint: '`chars()` yields the characters one by one, and `count()` counts them.',
wrong: [['<= 12', '< 12']],
snippets: [
{ compiles: true, stdout: '2 24\n7 24', code: String.raw`fn main() {
    let mut label = String::from("CL");
    println!("{} {}", label.len(), size_of_val(&label));
    label.push_str("-4821");
    println!("{} {}", label.len(), size_of_val(&label));
}` },
{ compiles: true, stdout: '4 3', code: String.raw`fn main() {
    let name = String::from("Zoë");
    let mut room = String::with_capacity(32);
    room.push('a');
    println!("{} {}", name.len(), name.chars().count());
}` }] },

{ id: 'literal-or-string', bin: 'ch03_03_literal_or_string', title: 'A literal is not a String', type: 'code', kind: 'step', difficulty: 2,
body: String.raw`The text and the type name both look right, and the compiler still says no:

~~~rust
fn main() {
    let label: String = "CL-4821 NORTH";
    println!("{label}");
}
~~~

~~~text
error[E0308]: mismatched types
 --> src/main.rs:2:25
  |
2 |     let label: String = "CL-4821 NORTH";
  |                ------   ^^^^^^^^^^^^^^^ expected ${'`'}String${'`'}, found ${'`'}&str${'`'}
  |                |
  |                expected due to this
...
~~~

A literal such as ~"NORTH"~ is stored inside the compiled program. Its type is ~&str~: a view of text that someone else holds, and it cannot grow. A ~String~ owns its own heap block.

Read the carets first, because they mark the value. The dashes mark what made the compiler expect another type, here your annotation. You can fix it in two ways.

- ~String::from("NORTH")~ or ~"NORTH".to_string()~: choose this when you will change the text or keep it in your own data.
- ~let label = "NORTH";~: choose this when the text never changes. Nothing is allocated.

JavaScript, Python, Java and Go hide this difference and free unused text with a garbage collector. In C you call ~free~ yourself. Rust has no collector: the **owner** of a heap block frees it, and the compiler checks that there is exactly one.`,
task: ['Idris wants every billing reference to end in `/PAID` once it is settled', 'Fix the compile error in `settle` without changing its signature'],
starterError: 'E0308',
starter: String.raw`fn settle(invoice: u32) -> String {
    let mut reference: String = "INV-";
    reference.push_str(&invoice.to_string());
    reference.push_str("/PAID");
    reference
}

fn main() {
    println!("{}", settle(204));
}
`,
tests: String.raw`#[test]
fn builds_the_reference() {
    assert_eq!(settle(204), "INV-204/PAID");
    assert_eq!(settle(7), "INV-7/PAID");
}`,
solution: String.raw`fn settle(invoice: u32) -> String {
    let mut reference = String::from("INV-");
    reference.push_str(&invoice.to_string());
    reference.push_str("/PAID");
    reference
}

fn main() {
    println!("{}", settle(204));
}
`,
hint: 'The variable must own its text before anything can be pushed onto it.',
wrong: [['"/PAID"', '"PAID"']],
snippets: [
{ compiles: false, errorCode: 'E0308', code: String.raw`fn main() {
    let label: String = "CL-4821 NORTH";
    println!("{label}");
}` },
{ compiles: true, code: String.raw`fn main() {
    let a: String = String::from("NORTH");
    let b: String = "NORTH".to_string();
    let label = "NORTH";
    println!("{a} {b} {label}");
}` }] },

{ id: 'moves', bin: 'ch03_04_moves', title: 'One owner at a time', type: 'code', kind: 'step', difficulty: 3,
body: String.raw`A parcel is held by one courier at a time. Rust treats values the same way: every value has **one owner**.

~~~rust
fn main() {
    let a = String::from("report");
    let before = a.as_ptr();
    let b = a;
    println!("{}", before == b.as_ptr()); // true
}
~~~

~let b = a;~ copies the three stack fields into ~b~. The text is not touched, which is why both lines see the same heap address.

Now two sets of fields hold that address. If both stayed usable, both would free the block at the end of the scope. That bug is called a **double free**, and in C it can corrupt memory.

Rust prevents it at compile time. After the assignment, ~b~ is the owner and ~a~ counts as empty. This is a **move**.

![After the move, b holds the pointer and a can no longer be used.](fig:move)

A move costs the same for six bytes or six megabytes. The check happens in the compiler, so the running program pays nothing for it.

In Python or JavaScript, ~a~ and ~b~ would be two names for one object. Go and Java also let both variables reach the same data, and a garbage collector frees it later.`,
task: ['A scan moves the tracking code into `current`, but the function still returns the old name', 'Return the variable that owns the text now'],
starterError: 'E0382',
starter: String.raw`fn scan(code: String) -> String {
    let mut current = code;
    current.push_str("@NORTH");
    code
}

fn main() {
    println!("{}", scan(String::from("CL-4821")));
}
`,
tests: String.raw`#[test]
fn returns_the_scanned_code() {
    assert_eq!(scan(String::from("CL-4821")), "CL-4821@NORTH");
}`,
solution: String.raw`fn scan(code: String) -> String {
    let mut current = code;
    current.push_str("@NORTH");
    current
}

fn main() {
    println!("{}", scan(String::from("CL-4821")));
}
`,
hint: 'After `let mut current = code;`, only one of the two names holds anything.',
wrong: [['current.push_str("@NORTH");', '']],
snippets: [
{ compiles: true, stdout: 'true', code: String.raw`fn main() {
    let a = String::from("report");
    let before = a.as_ptr();
    let b = a;
    println!("{}", before == b.as_ptr());
}` }] },

{ id: 'use-after-move', bin: 'ch03_05_use_after_move', title: 'Reading E0382', type: 'code', kind: 'step', difficulty: 3,
body: String.raw`This is the error you will see most while you learn ownership. It appears when code uses a variable after its value has moved to another owner:

~~~rust
fn main() {
    let parcel = String::from("CL-4821");
    let van = parcel;
    println!("{parcel} {van}");
}
~~~

~~~text
error[E0382]: borrow of moved value: ${'`'}parcel${'`'}
 --> src/main.rs:4:16
  |
2 |     let parcel = String::from("CL-4821");
  |         ------ move occurs because ${'`'}parcel${'`'} has type ${'`'}String${'`'}, which does not implement the ${'`'}Copy${'`'} trait
3 |     let van = parcel;
  |               ------ value moved here
4 |     println!("{parcel} {van}");
  |                ^^^^^^ value borrowed here after move
...
~~~

Read it as a short story, in line order. Line 2 explains why this type moves. Line 3 is where ownership left ~parcel~. Line 4 is the use that came too late. The word "borrowed" appears because ~println!~ only looks at its arguments.

The compiler suggests ~clone~, which makes a second copy of the text. It cannot know what you meant, so ask first who should own the value.

- ~let van = parcel.clone();~: choose this when both variables need their own text.
- Drop the line ~let van = parcel;~ and use one name: choose this when you only needed one string. It is often the better fix.

The error code is stable, so you can ask for a longer explanation at any time with ~rustc --explain E0382~. The same labels, one for the type, one for the move and one for the late use, appear in every version of this message.`,
task: ['Fix this handover log so that it compiles', 'Do it without `clone`: there is only one parcel'],
starterError: 'E0382',
starter: String.raw`fn handover(parcel: String) -> String {
    let courier_bag = parcel;
    format!("{parcel} is with the courier, {courier_bag} left the depot")
}

fn main() {
    println!("{}", handover(String::from("CL-4821")));
}
`,
tests: String.raw`#[test]
fn logs_the_handover() {
    assert_eq!(handover(String::from("CL-9")), "CL-9 is with the courier, CL-9 left the depot");
}`,
solution: String.raw`fn handover(parcel: String) -> String {
    let courier_bag = parcel;
    format!("{courier_bag} is with the courier, {courier_bag} left the depot")
}

fn main() {
    println!("{}", handover(String::from("CL-4821")));
}
`,
hint: '`format!` can name the same owner twice.',
wrong: [['left the depot', 'left']],
snippets: [
{ compiles: false, errorCode: 'E0382', code: String.raw`fn main() {
    let parcel = String::from("CL-4821");
    let van = parcel;
    println!("{parcel} {van}");
}` }] },

{ id: 'move-paths', bin: 'ch03_06_move_paths', title: 'A move on any path', type: 'code', kind: 'step', difficulty: 4,
body: String.raw`The move check reads your code, not the values that happen to flow through it. If a move is possible on any path, the variable counts as moved afterwards.

~~~rust
fn main() {
    let name = String::from("CL-77");
    let archive = false;
    if archive {
        let stored = name;
        println!("stored {stored}");
    }
    println!("{name}"); // error[E0382]
}
~~~

~archive~ is ~false~, so the move never runs. The program is rejected anyway, because the compiler must accept or refuse it for every value of ~archive~.

A move inside a loop is refused for a similar reason. The second pass would find the variable empty.

A move ends the use of the old value, not of the variable. Once you assign something new to a ~mut~ variable, it is an owner again.

~~~predict
~a~ is declared with ~let mut~. After ~let b = a;~ you write ~a = String::from("new");~ and print ~a~. Does it compile?
---
Yes, it compiles. The variable ~a~ received a new value, so it is an owner again, and ~b~ still owns the old text.
~~~

C++ copies a string on assignment unless you write ~std::move~, and it still lets you touch the variable you moved from. Rust moves by default and refuses the late use.`,
task: ['Each delivery round should write the depot name on a fresh slip', 'The loop moves `depot` away on its first pass. Make the function compile and keep all three rounds'],
starterError: 'E0382',
starter: String.raw`fn slips(depot: String) -> String {
    let mut all = String::new();
    for round in 1..=3 {
        let mut slip = depot;
        slip.push_str(&round.to_string());
        all.push_str(&slip);
        all.push(' ');
    }
    all
}

fn main() {
    println!("{}", slips(String::from("N")));
}
`,
tests: String.raw`#[test]
fn writes_three_slips() {
    assert_eq!(slips(String::from("N")), "N1 N2 N3 ");
    assert_eq!(slips(String::from("East")), "East1 East2 East3 ");
}`,
solution: String.raw`fn slips(depot: String) -> String {
    let mut all = String::new();
    for round in 1..=3 {
        let mut slip = depot.clone();
        slip.push_str(&round.to_string());
        all.push_str(&slip);
        all.push(' ');
    }
    all
}

fn main() {
    println!("{}", slips(String::from("N")));
}
`,
hint: 'Each pass needs its own copy of the text to write on.',
wrong: [['1..=3', '1..3']],
snippets: [
{ compiles: false, errorCode: 'E0382', code: String.raw`fn main() {
    let name = String::from("CL-77");
    let archive = false;
    if archive {
        let stored = name;
        println!("stored {stored}");
    }
    println!("{name}");
}` },
{ compiles: false, errorCode: 'E0382', code: String.raw`fn main() {
    let name = String::from("CL-77");
    for _ in 0..2 {
        let stored = name;
        println!("{stored}");
    }
}` },
{ compiles: true, stdout: 'new report', code: String.raw`fn main() {
    let mut a = String::from("report");
    let b = a;
    a = String::from("new");
    println!("{a} {b}");
}` }] },

{ id: 'copy-clone', bin: 'ch03_07_copy_types', title: 'Types that are copied', type: 'quiz', kind: 'step', difficulty: 3,
body: String.raw`Assignment moves a value. Yet a locker number can be used twice without any complaint:

~~~rust
fn main() {
    let locker = 12;
    let backup = locker;
    println!("{locker} {backup}"); // 12 12
}
~~~

An integer lives entirely on the stack. It owns no heap block and no file, so duplicating its bytes gives a second complete value. Nothing could be freed twice.

Types like this are marked ~Copy~. Assigning one duplicates it, and the old variable stays valid. ~Copy~ is a **trait**, which is Rust's name for an ability that a type declares.

- integers and floating point numbers
- ~bool~ and ~char~
- tuples and arrays made only of ~Copy~ types
- shared references such as ~&str~, which the Borrowing chapter explains

A ~String~ is not on the list, because copying its pointer would give one heap block two owners. One such field is enough: a tuple ~(u32, u32)~ is copied, but ~(u32, String)~ moves as a whole.

You do not have to memorise the list. A move error names the type and says that it ~does not implement the Copy trait~. A rough test also helps: if a type owns something that must be cleaned up, it cannot be ~Copy~.

In Java, primitives are copied and objects are shared. Rust never shares by assignment: you get a copy or a move.`,
question: 'After `let x = (1, String::from("a")); let y = x;`, what can you still use?',
options: ['Only `y`', 'Both `x` and `y`', 'Only `x`', 'Neither of them'],
answer: 0,
explain: 'The tuple contains a `String`, so it is not `Copy`. It moves as a whole to `y`.',
why: [null, '`x` moved into `y`. The `String` inside stops the tuple from being `Copy`.', '`y` is the new owner, so it is usable.', 'A move leaves the new owner fully usable.'],
more: [
{ question: 'What does this print?', code: 'let a = [1, 2, 3];\nlet mut b = a;\nb[0] = 9;\nprintln!("{} {}", a[0], b[0]);', options: ['`9 9`', '`9 1`', 'A compile error', '`1 9`'], answer: 3, why: ['That is how JavaScript behaves. Here `b` is a separate array.', 'The change was made through `b`, not `a`.', 'An array of integers is `Copy`, so `a` stays valid.', null], explain: 'The array holds only integers, so `let mut b = a;` copies all of it.' }],
snippets: [
{ compiles: true, stdout: '12 12', code: String.raw`fn main() {
    let locker = 12;
    let backup = locker;
    println!("{locker} {backup}");
}` },
{ compiles: false, errorCode: 'E0382', code: String.raw`fn main() {
    let x = (1, String::from("a"));
    let y = x;
    println!("{} {}", x.0, y.0);
}` },
{ compiles: true, stdout: '1 9', code: String.raw`fn main() {
    let a = [1, 2, 3];
    let mut b = a;
    b[0] = 9;
    println!("{} {}", a[0], b[0]);
}` }] },

{ id: 'clone', bin: 'ch03_08_clone', title: 'Clone on purpose', type: 'code', kind: 'step', difficulty: 3,
tip: "Two clones do not stay in step. If a clone makes an error disappear, check that nobody expects a change in one copy to show up in the other. Source: Rust Design Patterns, Clone to satisfy the borrow checker.",
body: String.raw`~Clone~ is the second trait. You call ~.clone()~, and the type decides how to build an independent duplicate. For a ~String~ that means a new allocation and a copy of every byte.

![A clone has its own heap block, so the two strings can change separately.](fig:clone)

A common use is keeping the original input while you change a working copy:

~~~rust
fn main() {
    let input = String::from("Order 17");
    let mut key = input.clone();
    key.make_ascii_lowercase();
    println!("{input} / {key}"); // Order 17 / order 17
}
~~~

The cost is written in the code, where a reviewer can see it.

| You see | What happens | Cost |
| --- | --- | --- |
| ~let b = a;~ with a ~Copy~ type | a duplicate, both usable | tiny |
| ~let b = a;~ with other types | a move, only ~b~ usable | tiny |
| ~let b = a.clone();~ | an independent duplicate | depends on the data |

Do not clone only to silence the compiler. First ask whether the old variable is needed at all. If it is not, a plain move is the right code.`,
task: ['Customers type tracking codes in any case, and support needs to see what they typed', 'Return the input unchanged and a second string in capitals'],
extra: ['Print `as_ptr()` of both strings to see that the clone has its own block'],
starterError: 'E0382',
starter: String.raw`fn search_key(typed: String) -> (String, String) {
    let mut key = typed;
    key.make_ascii_uppercase();
    (typed, key)
}

fn main() {
    let (typed, key) = search_key(String::from("cl-4821"));
    println!("{typed} {key}");
}
`,
tests: String.raw`#[test]
fn keeps_what_was_typed() {
    let (typed, key) = search_key(String::from("cl-48a"));
    assert_eq!(typed, "cl-48a");
    assert_eq!(key, "CL-48A");
}`,
solution: String.raw`fn search_key(typed: String) -> (String, String) {
    let mut key = typed.clone();
    key.make_ascii_uppercase();
    (typed, key)
}

fn main() {
    let (typed, key) = search_key(String::from("cl-4821"));
    println!("{typed} {key}");
}
`,
hint: '`key` needs its own copy before you change it.',
wrong: [['key.make_ascii_uppercase();', '']],
snippets: [
{ compiles: true, stdout: 'Order 17 / order 17', code: String.raw`fn main() {
    let input = String::from("Order 17");
    let mut key = input.clone();
    key.make_ascii_lowercase();
    println!("{input} / {key}");
}` }] },

{ id: 'array-item', bin: 'ch03_09_array_item', title: 'Taking one item out', type: 'code', kind: 'step', difficulty: 4,
body: String.raw`Reading a number out of an array copies it. Trying the same with a ~String~ fails:

~~~rust
fn main() {
    let route = [String::from("Elm St"), String::from("Oak Rd")];
    let first = route[0];
    println!("{first}");
}
~~~

~~~text
error[E0508]: cannot move out of type ${'`'}[String; 2]${'`'}, a non-copy array
 --> src/main.rs:3:17
  |
3 |     let first = route[0];
  |                 ^^^^^^^^
  |                 |
  |                 cannot move out of here
  |                 move occurs because ${'`'}route[_]${'`'} has type ${'`'}String${'`'}, which does not implement the ${'`'}Copy${'`'} trait
...
~~~

A move would leave a hole in slot 0, and an array must always be complete. The compiler offers two fixes below the lines shown.

- ~route[0].clone()~: choose this when ~first~ must live on by itself or be changed.
- ~&route[0]~: choose this to look at the item without owning it. This is a **borrow**, the topic of the Borrowing chapter.

With an array of numbers, such as ~[10, 20]~, the same line compiles unchanged, because each number is ~Copy~. The rule is about the type of the item, not about arrays.

The same thinking applies to a whole route. Passing the array to a function moves all of it, strings included, and the function must hand it back if the caller still needs it. Cloning one item costs one string, while cloning the whole route would copy every stop. Copy as little as the job needs.`,
task: ['The courier app shows the next stop with a note added', 'Make `next_stop` build that text while the route stays whole'],
starterError: 'E0508',
starter: String.raw`fn next_stop(route: [String; 3]) -> (String, [String; 3]) {
    let mut stop = route[0];
    stop.push_str(" (next)");
    (stop, route)
}

fn main() {
    let route = [String::from("Elm St"), String::from("Oak Rd"), String::from("Pier 4")];
    let (stop, route) = next_stop(route);
    println!("{stop}, {} stops", route.len());
}
`,
tests: String.raw`#[test]
fn marks_the_stop_and_keeps_the_route() {
    let route = [String::from("A"), String::from("B"), String::from("C")];
    let (stop, route) = next_stop(route);
    assert_eq!(stop, "A (next)");
    assert_eq!(route, ["A", "B", "C"]);
}`,
solution: String.raw`fn next_stop(route: [String; 3]) -> (String, [String; 3]) {
    let mut stop = route[0].clone();
    stop.push_str(" (next)");
    (stop, route)
}

fn main() {
    let route = [String::from("Elm St"), String::from("Oak Rd"), String::from("Pier 4")];
    let (stop, route) = next_stop(route);
    println!("{stop}, {} stops", route.len());
}
`,
hint: 'You change `stop`, so it needs text of its own.',
wrong: [['route[0]', 'route[1]']],
snippets: [
{ compiles: false, errorCode: 'E0508', code: String.raw`fn main() {
    let route = [String::from("Elm St"), String::from("Oak Rd")];
    let first = route[0];
    println!("{first}");
}` },
{ compiles: true, stdout: 'Elm St Elm St 10', code: String.raw`fn main() {
    let route = [String::from("Elm St"), String::from("Oak Rd")];
    let first = route[0].clone();
    let look = &route[0];
    let nums = [10, 20];
    let n = nums[0];
    println!("{first} {look} {n}");
}` }] },

{ id: 'ownership-functions', bin: 'ch03_10_passing_values', title: 'Passing a value moves it', type: 'code', kind: 'step', difficulty: 3,
body: String.raw`Passing an argument works like ~let~. The value is moved or copied into the parameter. For a ~String~, the function becomes the owner.

~~~rust
fn print_label(label: String) {
    println!("printing {label}");
}

fn main() {
    let label = String::from("CL-4821");
    print_label(label);
    print_label(label);
}
~~~

The first call gives the string away. When ~print_label~ returns, its parameter goes out of scope and the text is freed. The second call would pass memory that no longer belongs to ~main~.

~~~text
error[E0382]: use of moved value: ${'`'}label${'`'}
 --> src/main.rs:8:17
  |
7 |     print_label(label);
  |                 ----- value moved here
8 |     print_label(label);
  |                 ^^^^^ value used here after move
  |
note: consider changing this parameter type in function ${'`'}print_label${'`'} to borrow instead if owning the value isn't necessary
...
~~~

The ~note~ is worth reading, because it questions the signature. You have two fixes.

- Change the parameter to ~&str~ and call ~print_label(&label)~. Choose this when the function only reads, as this one does.
- Call ~print_label(label.clone())~ the first time. Choose this when you cannot change the function and it needs to own its input.

As a rule, a function should ask for ownership only when it keeps the value or ends its life. Printing does neither, which is why the compiler points at the parameter.`,
task: ['Mara needs two copies of each label: one for the box and one for the shelf', 'Fix `main` with a clone, and leave `print_label` as it is'],
starterError: 'E0382',
starter: String.raw`fn print_label(label: String) -> usize {
    println!("printing {label}");
    label.len()
}

fn print_twice(label: String) -> usize {
    let first = print_label(label);
    let second = print_label(label);
    first + second
}

fn main() {
    println!("{}", print_twice(String::from("CL-4821")));
}
`,
tests: String.raw`#[test]
fn prints_both_copies() {
    assert_eq!(print_twice(String::from("CL-4821")), 14);
    assert_eq!(print_twice(String::from("ab")), 4);
}`,
solution: String.raw`fn print_label(label: String) -> usize {
    println!("printing {label}");
    label.len()
}

fn print_twice(label: String) -> usize {
    let first = print_label(label.clone());
    let second = print_label(label);
    first + second
}

fn main() {
    println!("{}", print_twice(String::from("CL-4821")));
}
`,
hint: 'Only the first call has to keep the original alive.',
wrong: [['first + second', 'first']],
snippets: [
{ compiles: false, errorCode: 'E0382', code: String.raw`fn print_label(label: String) {
    println!("printing {label}");
}

fn main() {
    let label = String::from("CL-4821");
    print_label(label);
    print_label(label);
}` },
{ compiles: true, stdout: 'printing CL\nprinting CL', code: String.raw`fn print_label(label: &str) {
    println!("printing {label}");
}
fn main() {
    let label = String::from("CL");
    print_label(&label);
    print_label(&label);
}` }] },

{ id: 'give-back', bin: 'ch03_11_give_back', title: 'Giving a value back', type: 'code', kind: 'step', difficulty: 3,
body: String.raw`A function can hand ownership back by returning the value:

~~~rust
fn shout(mut s: String) -> String {
    s.push('!');
    s
}

fn main() {
    let name = String::from("hi");
    let loud = shout(name);
    println!("{loud}"); // hi!
}
~~~

![Ownership goes from main into shout, then back out through the return value.](fig:fn-ownership)

Follow the value. ~name~ owns the text. The call moves it into ~s~, so ~name~ can no longer be used. ~push~ changes the text, which is allowed because ~s~ is declared ~mut~. The last line of ~shout~ moves it out, and ~loud~ becomes the owner.

The ~mut~ belongs to the new owner. ~name~ was not mutable, and that does not matter: whoever owns a value decides whether to change it.

~~~predict
~n~ is a ~u32~ with the value 4. You call ~double(n)~, then print ~n~. Is that allowed?
---
It is allowed. A ~u32~ is ~Copy~, so the function receives its own duplicate and ~n~ is untouched.
~~~

Nothing is copied on the way in or out. The same heap block travels from owner to owner.`,
task: ['Each depot stamps its hub name onto a label', 'Write the body of `stamp`: add `/` and then the hub, and hand the label back'],
extra: ['Call `stamp` twice in a row on one label. Which variable owns it at each line?'],
starter: String.raw`fn stamp(label: String, hub: &str) -> String {
    label
}

fn main() {
    let label = stamp(String::from("CL-4821"), "NORTH");
    println!("{label}");
}
`,
tests: String.raw`#[test]
fn stamps_the_hub() {
    assert_eq!(stamp(String::from("CL-4821"), "NORTH"), "CL-4821/NORTH");
    assert_eq!(stamp(String::new(), "EAST"), "/EAST");
}`,
solution: String.raw`fn stamp(mut label: String, hub: &str) -> String {
    label.push('/');
    label.push_str(hub);
    label
}

fn main() {
    let label = stamp(String::from("CL-4821"), "NORTH");
    println!("{label}");
}
`,
hint: 'Put `mut` before the parameter name, then use `push` and `push_str`.',
wrong: [["label.push('/');", '']],
snippets: [
{ compiles: true, stdout: 'hi!', code: String.raw`fn shout(mut s: String) -> String {
    s.push('!');
    s
}
fn main() {
    let name = String::from("hi");
    let loud = shout(name);
    println!("{loud}");
}` },
{ compiles: true, stdout: '4', code: String.raw`fn double(n: u32) -> u32 { n * 2 }
fn main() {
    let n: u32 = 4;
    double(n);
    println!("{n}");
}` }] },

{ id: 'signatures', bin: 'ch03_12_signatures', title: 'What a signature tells you', type: 'code', kind: 'step', difficulty: 4,
body: String.raw`Suppose a function takes a ~String~ to measure it. If it returns only the number, the string is dropped inside. To keep both, the function has to return both:

~~~rust
fn measure(s: String) -> (String, usize) {
    let size = s.len();
    (s, size)
}

fn main() {
    let (body, size) = measure(String::from("ping"));
    println!("{body} {size}"); // ping 4
}
~~~

~s.len()~ is read first, then ~s~ moves into the tuple. It works, but the signature is noisy for a function that only wanted to look. The Borrowing chapter removes this round trip.

The parameter type tells the caller what happens to their data, without reading the body.

| Parameter | Meaning for the caller |
| --- | --- |
| ~x: u32~ | you keep yours, I get a copy |
| ~s: String~ | I take it |
| ~s: &str~ | I only look (Borrowing chapter) |

Taking ownership fits a function that stores or consumes its input. A function that turns a message into a log line can reuse the message's memory for the result, because the caller has no further use for it. In Java or Python the signature cannot tell you whether your object will be changed.

As a rule of thumb, take ownership when the function keeps the value, turns it into something else, or ends its life.`,
task: ['Idris bills by the size of a manifest, and the manifest is still needed afterwards', 'Change `weigh` to return the manifest together with its number of characters, then update `main`. Do not clone'],
starterError: 'E0308',
starter: String.raw`fn weigh(manifest: String) -> (String, usize) {
    manifest.chars().count()
}

fn main() {
    let (manifest, size) = weigh(String::from("2 boxes"));
    println!("{manifest}: {size}");
}
`,
tests: String.raw`#[test]
fn returns_the_manifest_and_its_size() {
    assert_eq!(weigh(String::from("2 boxes")), (String::from("2 boxes"), 7));
    assert_eq!(weigh(String::from("é")), (String::from("é"), 1));
}`,
solution: String.raw`fn weigh(manifest: String) -> (String, usize) {
    let size = manifest.chars().count();
    (manifest, size)
}

fn main() {
    let (manifest, size) = weigh(String::from("2 boxes"));
    println!("{manifest}: {size}");
}
`,
hint: 'Read the size first, then move the manifest into the tuple.',
wrong: [['.chars().count()', '.len()']],
snippets: [
{ compiles: true, stdout: 'ping 4', code: String.raw`fn measure(s: String) -> (String, usize) {
    let size = s.len();
    (s, size)
}

fn main() {
    let (body, size) = measure(String::from("ping"));
    println!("{body} {size}");
}` }] },

{ id: 'drop', bin: 'ch03_13_drop', title: 'The closing brace drops', type: 'quiz', kind: 'step', difficulty: 3,
body: String.raw`This program prints three lines, although ~main~ only prints one of them:

~~~rust
struct Noisy(&'static str);
impl Drop for Noisy {
    fn drop(&mut self) { println!("drop {}", self.0); }
}

fn main() {
    let _a = Noisy("a");
    {
        let _b = Noisy("b");
    }
    println!("end");
}
~~~

The output is ~drop b~, ~end~, ~drop a~. ~Noisy~ is a tiny type that announces when it is cleaned up. Treat the first four lines as a tool for now.

When an owner goes out of scope, Rust **drops** the value: it runs the type's cleanup code and frees its memory. You write no call, and the braces fix the place.

![The value in the inner block is dropped first, at that block's closing brace.](fig:drop-order)

Values in the same scope are dropped in **reverse order** of creation. A later value may depend on an earlier one, so it goes first.

Only the current owner drops a value. If you move it into a function, it is dropped when that function ends. If you return it, it survives.

~~~predict
~let _ = Noisy("x");~ uses a lone underscore. Is ~x~ dropped at the closing brace, like ~_a~?
---
It is dropped at once. ~_a~ is a variable that owns the value, while ~_~ binds nothing, so the value has no owner.
~~~`,
question: 'Two values are created in one block: first `x`, then `y`. Neither is moved. Which is dropped first?',
options: ['`x`, the older one', '`y`, the newer one', 'The larger one', 'The order is random'],
answer: 1,
explain: 'Drops run in reverse order of creation, so later values that may depend on earlier ones go first.',
why: ['The older value lives longest.', null, 'Size plays no part in the order.', 'The order is fixed by the language.'],
more: [
{ question: '`Noisy` prints `drop` and its name when dropped. `consume` takes a `Noisy` and does nothing. What is the output?', code: 'let a = Noisy("a");\nlet _b = Noisy("b");\nconsume(a);\nprintln!("end");', options: ['`end`, `drop b`, `drop a`', '`end`, `drop a`, `drop b`', '`drop a`, `end`, `drop b`', '`drop b`, `drop a`, `end`'], answer: 2, why: ['`a` moved into `consume`, so `main` no longer drops it.', '`consume` ends before `end` is printed, and it owns `a`.', null, '`_b` is still alive until the last brace.'], explain: '`consume` owns `a` and drops it on return. `_b` lasts until the end of `main`.' }],
snippets: [
{ compiles: true, stdout: 'drop b\nend\ndrop a', code: String.raw`struct Noisy(&'static str);
impl Drop for Noisy {
    fn drop(&mut self) { println!("drop {}", self.0); }
}

fn main() {
    let _a = Noisy("a");
    {
        let _b = Noisy("b");
    }
    println!("end");
}` },
{ compiles: true, stdout: 'drop x\nend\ndrop a', code: String.raw`struct Noisy(&'static str);
impl Drop for Noisy {
    fn drop(&mut self) { println!("drop {}", self.0); }
}
fn main() {
    let _a = Noisy("a");
    let _ = Noisy("x");
    println!("end");
}` },
{ compiles: true, stdout: 'drop a\nend\ndrop b', code: String.raw`struct Noisy(&'static str);
impl Drop for Noisy {
    fn drop(&mut self) { println!("drop {}", self.0); }
}
fn consume(_job: Noisy) {}
fn main() {
    let a = Noisy("a");
    let _b = Noisy("b");
    consume(a);
    println!("end");
}` }] },

{ id: 'drop-early', bin: 'ch03_14_drop_early', title: 'Ending a value early', type: 'code', kind: 'step', difficulty: 4,
body: String.raw`A value can lose its owner in the middle of a scope. Assigning something new to a ~mut~ variable drops the old value right there. Shadowing with a second ~let~ does not: the first value stays alive, hidden.

To end a value yourself, use a smaller ~{ }~ block or call ~drop(value)~. The function takes ownership, so the value ends inside it. Prefer the block when several values should end together.

The same rule closes files and network connections and unlocks locks. This pattern is called **RAII**: a resource lives exactly as long as the value that owns it. In Go you write ~defer f.Close()~ and in Python you use ~with~, and each must be remembered at the place of use.

Because ~drop~ takes its argument by value, using the value afterwards is a normal move error:

~~~rust
fn main() {
    let note = String::from("fragile");
    drop(note);
    println!("{note}");
}
~~~

~~~text
error[E0382]: borrow of moved value: ${'`'}note${'`'}
 --> src/main.rs:4:16
  |
3 |     drop(note);
  |          ---- value moved here
4 |     println!("{note}");
  |                ^^^^ value borrowed here after move
...
~~~

The compiler suggests ~drop(note.clone())~, which only drops a copy. Usually the order was simply wrong, and the read belongs before the ~drop~.`,
task: ['A day sheet is closed before the last line reads it', 'Reorder `close_day` so that it compiles, and keep the `drop`'],
starterError: 'E0382',
starter: String.raw`fn close_day(mut sheet: String) -> usize {
    sheet.push_str(" closed");
    drop(sheet);
    let size = sheet.len();
    size
}

fn main() {
    println!("{}", close_day(String::from("Monday")));
}
`,
tests: String.raw`#[test]
fn measures_the_closed_sheet() {
    assert_eq!(close_day(String::from("Monday")), 13);
    assert_eq!(close_day(String::new()), 7);
}`,
solution: String.raw`fn close_day(mut sheet: String) -> usize {
    sheet.push_str(" closed");
    let size = sheet.len();
    drop(sheet);
    size
}

fn main() {
    println!("{}", close_day(String::from("Monday")));
}
`,
hint: 'A number read from the sheet stays yours after the sheet is gone.',
wrong: [['sheet.push_str(" closed");', '']],
snippets: [
{ compiles: false, errorCode: 'E0382', code: String.raw`fn main() {
    let note = String::from("fragile");
    drop(note);
    println!("{note}");
}` }] },

{ id: 'task-queue', bin: 'ch03_15_load_the_van', title: 'Load the van', type: 'code', kind: 'step', difficulty: 4,
body: String.raw`A list of parcels in a van is a ~Vec<String>~, a list of strings that can grow. The Collections and iterators chapter covers it in full. For now you need ~push~, which adds to the end, and ~Vec::new()~, which makes an empty one.

~push~ takes its argument by value. The string moves into the list, and the list owns it from then on. Only the three stack fields travel, and the text stays in its heap block.

~~~rust
fn main() {
    let mut van = Vec::new();
    let parcel = String::from("CL-4821");
    van.push(parcel);
    println!("loaded {parcel}");
}
~~~

The last line fails with ~error[E0382]~, and the move is marked on the ~push~ line. You can fix it in two ways.

- Use the value first, then push it. Choose this when the other use is finished right away, such as building a message.
- Push ~parcel.clone()~. Choose this when both the list and your code must keep the text for longer.

Before you type, ask who owns each value at the end. ~format!~ only reads its arguments, so it moves nothing. A function that takes a ~Vec<String>~ by value and returns it hands the whole list over and back, without copying the parcels.`,
task: ['`load(van, parcel)` adds the parcel to the van and returns a message `loaded <code>` with the van', 'The code must be complete in both places, and no clone is needed'],
extra: ['Call `load` a second time in `main`, passing the van back in'],
starterError: 'E0382',
starter: String.raw`fn load(mut van: Vec<String>, parcel: String) -> (String, Vec<String>) {
    van.push(parcel);
    let message = format!("loaded {parcel}");
    (message, van)
}

fn main() {
    let (message, van) = load(Vec::new(), String::from("CL-4821"));
    println!("{message} ({})", van.len());
}
`,
tests: String.raw`#[test]
fn reports_and_loads_the_parcel() {
    let (message, van) = load(Vec::new(), String::from("CL-1"));
    assert_eq!(message, "loaded CL-1");
    assert_eq!(van, vec!["CL-1"]);
}

#[test]
fn keeps_earlier_parcels_in_order() {
    let (_, van) = load(vec![String::from("a")], String::from("b"));
    assert_eq!(van, vec!["a", "b"]);
}`,
solution: String.raw`fn load(mut van: Vec<String>, parcel: String) -> (String, Vec<String>) {
    let message = format!("loaded {parcel}");
    van.push(parcel);
    (message, van)
}

fn main() {
    let (message, van) = load(Vec::new(), String::from("CL-4821"));
    println!("{message} ({})", van.len());
}
`,
hint: 'Build the message before the parcel moves.',
wrong: [['van.push(parcel);', 'drop(parcel);']],
snippets: [
{ compiles: false, errorCode: 'E0382', code: String.raw`fn main() {
    let mut van = Vec::new();
    let parcel = String::from("CL-4821");
    van.push(parcel);
    println!("loaded {parcel}");
}` }] }
],

challenges: [
{ id: 'sort-sacks', bin: 'ch03_16_sort_the_sacks', title: 'Sort the sacks', type: 'code', kind: 'challenge', difficulty: 5,
body: String.raw`Mara needs the morning intake split before the vans arrive. Codes that start with ~LOC-~ stay in town, and all others leave the city.

Your job is to write ~sort_sacks~. It takes the intake by value and returns the local sack, the distant sack and a note. Both sacks keep the order of arrival. The note reads ~2 local, 1 distant~ with the right numbers.

~~~rust
fn sort_sacks(intake: Vec<String>) -> (Vec<String>, Vec<String>, String)
~~~

~~~text
["LOC-1", "CL-9", "LOC-2"]
  local:   ["LOC-1", "LOC-2"]
  distant: ["CL-9"]
  note:    "2 local, 1 distant"
~~~

A ~for~ loop over a ~Vec~ takes each string out of it by value.`,
starter: String.raw`fn sort_sacks(intake: Vec<String>) -> (Vec<String>, Vec<String>, String) {
    todo!()
}

fn main() {
    let (local, distant, note) = sort_sacks(vec![String::from("LOC-1")]);
    println!("{local:?} {distant:?} {note}");
}
`,
tests: String.raw`fn run(codes: &[&str]) -> (Vec<String>, Vec<String>, String) {
    let mut intake = Vec::new();
    for c in codes {
        intake.push(c.to_string());
    }
    sort_sacks(intake)
}

#[test]
fn splits_a_mixed_intake() {
    let (local, distant, _) = run(&["LOC-1", "CL-9", "LOC-2"]);
    assert_eq!(local, vec!["LOC-1", "LOC-2"]);
    assert_eq!(distant, vec!["CL-9"]);
}

#[test]
fn writes_the_note() {
    assert_eq!(run(&["LOC-1", "CL-9", "LOC-2"]).2, "2 local, 1 distant");
}

#[test]
fn handles_an_empty_intake() {
    let (local, distant, note) = run(&[]);
    assert!(local.is_empty() && distant.is_empty());
    assert_eq!(note, "0 local, 0 distant");
}

#[test]
fn keeps_every_local_code() {
    assert_eq!(run(&["LOC-7", "LOC-3"]).0, vec!["LOC-7", "LOC-3"]);
}

#[test]
fn needs_the_marker_at_the_start() {
    assert_eq!(run(&["CL-LOC-1"]).1, vec!["CL-LOC-1"]);
}

#[test]
fn marker_includes_the_dash() {
    assert_eq!(run(&["LOCKER-2"]).2, "0 local, 1 distant");
}`,
solution: String.raw`fn sort_sacks(intake: Vec<String>) -> (Vec<String>, Vec<String>, String) {
    let mut local = Vec::new();
    let mut distant = Vec::new();
    for code in intake {
        if code.starts_with("LOC-") {
            local.push(code);
        } else {
            distant.push(code);
        }
    }
    let note = format!("{} local, {} distant", local.len(), distant.len());
    (local, distant, note)
}

fn main() {
    let (local, distant, note) = sort_sacks(vec![String::from("LOC-1")]);
    println!("{local:?} {distant:?} {note}");
}
`,
hint: 'Make two empty lists, push each code into one of them, and build the note from their lengths.',
wrong: [['"LOC-"', '"LOC"']] },

{ id: 'manifest', bin: 'ch03_17_manifest', title: 'Stamp the manifest', type: 'code', kind: 'challenge', difficulty: 6,
body: String.raw`Before a truck leaves, every label gets the hub stamp, and the driver gets one line that lists them.

Your job is to write ~manifest~. It adds ~@~ and the hub to each label that does not already end that way. It returns the stamped labels in order, the hub unchanged, and the line: all stamped labels joined by ~, ~.

~~~rust
fn manifest(labels: Vec<String>, hub: String) -> (Vec<String>, String, String)
~~~

~~~text
["CL-1", "CL-2@N"], "N"
  labels: ["CL-1@N", "CL-2@N"]
  hub:    "N"
  line:   "CL-1@N, CL-2@N"
~~~

Use ~text.ends_with(&suffix)~ to test an ending, where ~suffix~ is a ~String~.`,
starter: String.raw`fn manifest(labels: Vec<String>, hub: String) -> (Vec<String>, String, String) {
    todo!()
}

fn main() {
    let (labels, hub, line) = manifest(vec![String::from("CL-1")], String::from("N"));
    println!("{labels:?} {hub} {line}");
}
`,
tests: String.raw`fn run(labels: &[&str], hub: &str) -> (Vec<String>, String, String) {
    let mut list = Vec::new();
    for l in labels {
        list.push(l.to_string());
    }
    manifest(list, hub.to_string())
}

#[test]
fn stamps_each_label() {
    assert_eq!(run(&["CL-1", "CL-2"], "N").0, vec!["CL-1@N", "CL-2@N"]);
}

#[test]
fn does_not_stamp_twice() {
    assert_eq!(run(&["CL-2@N"], "N").0, vec!["CL-2@N"]);
}

#[test]
fn another_hub_still_gets_stamped() {
    assert_eq!(run(&["CL-2@E"], "N").0, vec!["CL-2@E@N"]);
}

#[test]
fn a_bare_hub_name_is_not_a_stamp() {
    assert_eq!(run(&["CL-N"], "N").0, vec!["CL-N@N"]);
}

#[test]
fn joins_the_line_without_a_trailing_comma() {
    assert_eq!(run(&["a", "b", "c"], "N").2, "a@N, b@N, c@N");
}

#[test]
fn hands_the_hub_back() {
    assert_eq!(run(&["a"], "NORTH").1, "NORTH");
}

#[test]
fn handles_no_labels() {
    assert_eq!(run(&[], "N"), (Vec::new(), String::from("N"), String::new()));
}`,
solution: String.raw`fn manifest(labels: Vec<String>, hub: String) -> (Vec<String>, String, String) {
    let mut suffix = String::from("@");
    suffix.push_str(&hub);
    let mut stamped = Vec::new();
    let mut line = String::new();
    for mut label in labels {
        if !label.ends_with(&suffix) {
            label.push_str(&suffix);
        }
        if !line.is_empty() {
            line.push_str(", ");
        }
        line.push_str(&label);
        stamped.push(label);
    }
    (stamped, hub, line)
}

fn main() {
    let (labels, hub, line) = manifest(vec![String::from("CL-1")], String::from("N"));
    println!("{labels:?} {hub} {line}");
}
`,
hint: 'Build the suffix once. For each label, stamp it, add it to the line, and only then push it into the new list.',
wrong: [['if !label.ends_with(&suffix) {', 'if true {']] }
]
} satisfies Chapter;
