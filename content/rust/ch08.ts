import type { Chapter } from '../../src/lib/course/types.ts';

export default {
id: 'ch08', title: 'Collections and iterators', summary: 'Lists, maps, sets, queues and heaps, with closures and iterator chains.',
lessons: [

{ id: 'vec', bin: 'ch08_01_vec', title: 'A list that grows', type: 'code', kind: 'step', difficulty: 3,
body: String.raw`You do not know how many parcels will arrive at the depot today. An array needs its length before the program runs, so it cannot hold them.

~Vec<T>~ is a growable list of one type. Its items live on the heap, and the stack holds a pointer, a length and a capacity, the same three fields a ~String~ has.

~~~rust
fn main() {
    let mut v = vec![10, 20, 30];
    v.push(40);
    let last = v.pop();
    println!("{last:?} {}", v.len()); // Some(40) 3
}
~~~

~vec![...]~ builds a list with these items. ~push~ adds at the end. ~pop~ removes the last item and returns it in an ~Option~, because the list might be empty. ~Vec::new()~ gives an empty list, and its type comes from what you push.

When the block is full, ~push~ gets a larger one, moves every item across and frees the old block. The capacity grows in big steps, so this does not happen on every push. If you know the final size, ~Vec::with_capacity(n)~ reserves it once.

Index with ~v[i]~, which panics when ~i~ is too large. ~v.get(i)~ returns an ~Option~ in place of that, as arrays do.

~~~predict
You write ~let a = vec![String::from("x")]; let b = a;~. Can you still use ~a~?
---
You cannot, because a ~Vec~ owns heap data, so assignment moves it, as it does a ~String~.
~~~`,
task: ['The last parcel loaded into a van is the first one out', '`unload` removes up to two parcels from the end and returns them in the order they came out', 'It must not panic on a short load'],
extra: ['Print `van.capacity()` after each of ten pushes and watch how rarely it changes'],
starter: String.raw`fn unload(van: &mut Vec<String>) -> Vec<String> {
    let mut out = Vec::new();
    // take from the end, twice at most
    out
}

fn main() {
    let mut van = vec![String::from("CL-1"), String::from("CL-2"), String::from("CL-3")];
    println!("{:?} {:?}", unload(&mut van), van);
}
`,
expected: '["CL-3", "CL-2"] ["CL-1"]',
tests: String.raw`fn load(codes: &[&str]) -> Vec<String> {
    let mut van = Vec::new();
    for c in codes {
        van.push(c.to_string());
    }
    van
}

#[test]
fn takes_two_from_the_end() {
    let mut van = load(&["a", "b", "c"]);
    assert_eq!(unload(&mut van), load(&["c", "b"]));
    assert_eq!(van, load(&["a"]));
}

#[test]
fn takes_what_there_is() {
    let mut van = load(&["a"]);
    assert_eq!(unload(&mut van), load(&["a"]));
    assert!(van.is_empty());
}

#[test]
fn empty_van() {
    assert!(unload(&mut Vec::new()).is_empty());
}`,
solution: String.raw`fn unload(van: &mut Vec<String>) -> Vec<String> {
    let mut out = Vec::new();
    for _ in 0..2 {
        if let Some(parcel) = van.pop() {
            out.push(parcel);
        }
    }
    out
}

fn main() {
    let mut van = vec![String::from("CL-1"), String::from("CL-2"), String::from("CL-3")];
    println!("{:?} {:?}", unload(&mut van), van);
}
`,
hint: '`pop` already tells you with its `Option` whether there was anything to take.',
wrong: [['0..2', '0..1']],
snippets: [
{ compiles: true, stdout: 'Some(40) 3', code: String.raw`fn main() {
    let mut v = vec![10, 20, 30];
    v.push(40);
    let last = v.pop();
    println!("{last:?} {}", v.len());
}` },
{ compiles: false, errorCode: 'E0382', code: String.raw`fn main() {
    let a = vec![String::from("x")];
    let b = a;
    println!("{a:?}");
}` }] },

{ id: 'vec-loops', bin: 'ch08_02_vec_loops', title: 'Visiting every item', type: 'code', kind: 'step', difficulty: 3,
body: String.raw`To visit every item of a list, borrow it. ~&v~ lends the items for reading, and ~&mut v~ lends them for changing:

~~~rust
fn main() {
    let mut v = vec![10, 20, 30];
    for x in &mut v {
        *x += 1;
    }
    let mut total = 0;
    for x in &v {
        total += x;
    }
    println!("{v:?} {total}"); // [11, 21, 31] 63
}
~~~

In the first loop, ~x~ is a ~&mut i32~. ~*x~ is the number behind it, so ~*x += 1~ changes the item inside the list. The second loop only reads.

~for x in v~ without ~&~ would move the list into the loop, and you could not use it afterwards.

The same three choices appear in function signatures.

| The function | Parameter type |
| --- | --- |
| only reads the items | ~&[T]~, a slice as in the Borrowing chapter |
| changes items but not their number | ~&mut [T]~ |
| adds or removes items | ~&mut Vec<T>~ |

A slice parameter is the friendliest of these. A caller can pass a whole list, part of one or an array, because all of them lend a run of items.

> Remember: borrow to read, and use ~&mut~ to edit.`,
task: ['Every parcel in the cold room gets 150 grams of packing added', '`pack` adds it to each weight in place', 'It returns the new total weight'],
starter: String.raw`fn pack(weights: &mut [u32]) -> u32 {
    let mut total = 0;
    for grams in weights {
        total += *grams + 150;
    }
    total
}

fn main() {
    let mut weights = vec![500, 1000];
    let total = pack(&mut weights);
    println!("{weights:?} {total}");
}
`,
expected: '[650, 1150] 1800',
tests: String.raw`#[test]
fn changes_each_weight() {
    let mut w = vec![500, 1000];
    assert_eq!(pack(&mut w), 1800);
    assert_eq!(w, vec![650, 1150]);
}

#[test]
fn works_on_an_array() {
    let mut w = [0, 0, 1];
    assert_eq!(pack(&mut w), 451);
    assert_eq!(w, [150, 150, 151]);
}

#[test]
fn nothing_to_pack() {
    assert_eq!(pack(&mut []), 0);
}`,
solution: String.raw`fn pack(weights: &mut [u32]) -> u32 {
    let mut total = 0;
    for grams in weights {
        *grams += 150;
        total += *grams;
    }
    total
}

fn main() {
    let mut weights = vec![500, 1000];
    let total = pack(&mut weights);
    println!("{weights:?} {total}");
}
`,
hint: 'The starter computes the new weight but never stores it back.',
wrong: [['total += *grams;', 'total = *grams;']],
snippets: [
{ compiles: true, stdout: '[11, 21, 31] 63', code: String.raw`fn main() {
    let mut v = vec![10, 20, 30];
    for x in &mut v {
        *x += 1;
    }
    let mut total = 0;
    for x in &v {
        total += x;
    }
    println!("{v:?} {total}");
}` }] },

{ id: 'vec-resize', bin: 'ch08_03_resize_loop', title: 'Resizing while looping', type: 'code', kind: 'step', difficulty: 4,
body: String.raw`Adding to a list while a loop reads it looks harmless:

~~~rust
fn main() {
    let mut queue = vec![1, 2];
    for job in &queue {
        queue.push(job + 1);
    }
}
~~~

~~~text
error[E0502]: cannot borrow ${'`'}queue${'`'} as mutable because it is also borrowed as immutable
 --> src/main.rs:4:9
  |
3 |       for job in &queue {
  |       -          ------
  |       |          |
  |       |          immutable borrow occurs here
  |  _____|          immutable borrow later used here
  | |
4 | |         queue.push(job + 1);
  | |         ^^^^^^^^^^^^^^^^^^^ mutable borrow occurs here
5 | |     }
  | |_____- this for loop borrows ${'`'}queue${'`'} immutably, preventing mutation within its body
  |
  = help: consider using an index-based loop instead, or collecting modifications into a separate collection
~~~

The loop holds a shared borrow until it ends, and ~push~ needs a mutable one. Growing could move all items to a new block, and the loop would read freed memory. Java throws ~ConcurrentModificationException~ while running. C++ compiles it and misbehaves.

- Collect the new items in a second ~Vec~ and ~append~ it afterwards: choose this when the new items come from the old ones.
- Loop over indexes with ~for i in 0..queue.len()~: choose this when you must change the list as you go. The range is fixed before the first pass.

For removing, ~v.remove(i)~ takes out one item and shifts the rest down. ~retain~ keeps only the items that pass a test, such as ~v.retain(|x| x % 2 == 0)~. The ~|x|~ part is a closure, covered soon.

| You need | Use |
| --- | --- |
| a fixed count known in advance | an array |
| items added or removed | ~Vec~ |
| lookup by name | ~HashMap~ |`,
task: ['A failed delivery goes back into the queue as one retry per failed job', '`requeue` appends `job + 100` for every job already in the list, and must compile'],
starterError: 'E0502',
starter: String.raw`fn requeue(queue: &mut Vec<u32>) {
    for job in queue.iter() {
        queue.push(job + 100);
    }
}

fn main() {
    let mut queue = vec![1, 2];
    requeue(&mut queue);
    println!("{queue:?}");
}
`,
expected: '[1, 2, 101, 102]',
tests: String.raw`#[test]
fn adds_one_retry_per_job() {
    let mut q = vec![1, 2];
    requeue(&mut q);
    assert_eq!(q, vec![1, 2, 101, 102]);
}

#[test]
fn empty_queue_stays_empty() {
    let mut q = Vec::new();
    requeue(&mut q);
    assert!(q.is_empty());
}`,
solution: String.raw`fn requeue(queue: &mut Vec<u32>) {
    for i in 0..queue.len() {
        queue.push(queue[i] + 100);
    }
}

fn main() {
    let mut queue = vec![1, 2];
    requeue(&mut queue);
    println!("{queue:?}");
}
`,
hint: 'The loop must not hold a borrow of the list while you push.',
wrong: [['0..queue.len()', '0..1']],
snippets: [
{ compiles: false, errorCode: 'E0502', code: String.raw`fn main() {
    let mut queue = vec![1, 2];
    for job in &queue {
        queue.push(job + 1);
    }
}` },
{ compiles: true, stdout: '[1, 2, 2, 3] [2, 2]', code: String.raw`fn main() {
    let mut queue = vec![1, 2];
    let mut more = Vec::new();
    for job in &queue {
        more.push(job + 1);
    }
    queue.append(&mut more);
    let mut even = queue.clone();
    even.retain(|x| x % 2 == 0);
    println!("{queue:?} {even:?}");
}` }] },

{ id: 'map-basics', bin: 'ch08_04_hashmap', title: 'Keys and values', type: 'code', kind: 'step', difficulty: 3,
body: String.raw`Mara wants the shelf of a parcel by its tracking code. Searching a list item by item gets slower as the list grows. You want to jump straight to the code.

~HashMap<K, V>~ maps keys to values. It is not loaded by default, so you import it with ~use~.

~~~rust
use std::collections::HashMap;

fn main() {
    let mut stock = HashMap::new();
    stock.insert("tape", 3);
    stock.insert("box", 8);
    println!("{:?} {:?} {}", stock.get("tape"), stock.get("glue"), stock.len());
    // Some(3) None 2
}
~~~

~insert~ adds a pair, or replaces the value of a key that already exists. ~get~ returns an ~Option~ holding a reference to the value. A missing key is a normal answer, not an error.

~stock["glue"]~ also reads a value, but panics on a missing key. Use it only when a missing key would be a bug.

~insert~ takes both parts by value. A ~String~ key moves into the map, which then owns it and drops it with the map. With ~&str~ keys, the map only borrows the text, and the text must outlive the map. Choose owned keys when the map is kept for a long time, and borrowed keys for a quick lookup over data you already hold.

~contains_key~ answers yes or no when you do not need the value. ~remove~ takes a pair out and returns the value in an ~Option~.`,
task: ['`shelve` stores a parcel on a shelf and reports where it was before', 'It returns `"new"` for an unknown code and `"moved from <shelf>"` otherwise'],
starter: String.raw`use std::collections::HashMap;

fn shelve(shelves: &mut HashMap<String, u32>, code: &str, shelf: u32) -> String {
    shelves.insert(code.to_string(), shelf);
    String::from("new")
}

fn main() {
    let mut shelves = HashMap::new();
    println!("{}", shelve(&mut shelves, "CL-1", 4));
    println!("{}", shelve(&mut shelves, "CL-1", 9));
}
`,
expected: 'new\nmoved from 4',
tests: String.raw`#[test]
fn stores_a_new_parcel() {
    let mut m = HashMap::new();
    assert_eq!(shelve(&mut m, "CL-1", 4), "new");
    assert_eq!(m.get("CL-1"), Some(&4));
}

#[test]
fn reports_the_old_shelf() {
    let mut m = HashMap::new();
    shelve(&mut m, "CL-1", 4);
    assert_eq!(shelve(&mut m, "CL-1", 9), "moved from 4");
    assert_eq!(m["CL-1"], 9);
    assert_eq!(m.len(), 1);
}`,
solution: String.raw`use std::collections::HashMap;

fn shelve(shelves: &mut HashMap<String, u32>, code: &str, shelf: u32) -> String {
    let answer = match shelves.get(code) {
        Some(old) => format!("moved from {old}"),
        None => String::from("new"),
    };
    shelves.insert(code.to_string(), shelf);
    answer
}

fn main() {
    let mut shelves = HashMap::new();
    println!("{}", shelve(&mut shelves, "CL-1", 4));
    println!("{}", shelve(&mut shelves, "CL-1", 9));
}
`,
hint: 'Look the code up before you overwrite it.',
wrong: [['shelves.insert(code.to_string(), shelf);', '']],
snippets: [
{ compiles: true, stdout: 'Some(3) None 2', code: String.raw`use std::collections::HashMap;

fn main() {
    let mut stock = HashMap::new();
    stock.insert("tape", 3);
    stock.insert("box", 8);
    println!("{:?} {:?} {}", stock.get("tape"), stock.get("glue"), stock.len());
}` },
{ compiles: true, panics: 'panicked', code: String.raw`use std::collections::HashMap;

fn main() {
    let stock: HashMap<&str, u32> = HashMap::new();
    println!("{}", stock["glue"]);
}` }] },

{ id: 'hashmap', bin: 'ch08_05_entry', title: 'The entry API', type: 'code', kind: 'step', difficulty: 4,
tip: "When you see `contains_key` followed by `insert` in a review, suggest `entry`. It says the same in one step and searches the map once. Source: Clippy documentation, map_entry.",
body: String.raw`Counting needs two cases: the key is new, or it is there already. ~entry(key).or_insert(default)~ handles both. It means "give me the slot for this key, and fill it with the default if it is empty".

~~~rust
use std::collections::HashMap;

fn main() {
    let mut stock = HashMap::new();
    stock.insert("tape", 3);
    *stock.entry("tape").or_insert(0) += 1;
    *stock.entry("glue").or_insert(0) += 1;
    println!("{} {}", stock["tape"], stock["glue"]); // 4 1
}
~~~

![entry finds the slot once. An empty slot is filled with the default, and both paths hand back a mutable reference.](fig:entry)

The result is a ~&mut V~, so you write through it with ~*~. You could call ~get~ and then ~insert~, but that looks the key up twice.

In Python this is ~counts[name] += 1~ on a ~defaultdict~. In JavaScript you write ~map.set(k, (map.get(k) ?? 0) + 1)~, and Go gives a zero for a missing key on its own.

The default can be a collection. ~or_default()~ uses the empty value of the type, so ~groups.entry(city).or_default().push(code)~ creates the list when the first code needs it.

The order in which a ~HashMap~ yields its entries differs from run to run. Sort the result when order matters, or use ~BTreeMap~, which keeps keys sorted.

~~~predict
A map holds ~"a": 1~, and you call ~map.entry("a").or_insert(9)~. What is the value afterwards?
---
It is still 1. The default is only used when the slot is empty.
~~~`,
task: ['Noor groups the scans of the day by hub', '`group` takes pairs of hub and code and returns the codes of each hub in scan order'],
extra: ['Switch to `HashMap` and print the whole result several times. What changes between runs?'],
starter: String.raw`use std::collections::BTreeMap;

fn group(scans: &[(&str, &str)]) -> BTreeMap<String, Vec<String>> {
    let mut hubs = BTreeMap::new();
    for &(hub, code) in scans {
        hubs.insert(hub.to_string(), vec![code.to_string()]);
    }
    hubs
}

fn main() {
    println!("{:?}", group(&[("NORTH", "CL-1"), ("EAST", "CL-2"), ("NORTH", "CL-3")]));
}
`,
expected: '{"EAST": ["CL-2"], "NORTH": ["CL-1", "CL-3"]}',
tests: String.raw`#[test]
fn keeps_every_code_of_a_hub() {
    let g = group(&[("N", "a"), ("E", "b"), ("N", "c")]);
    assert_eq!(g["N"], vec!["a", "c"]);
    assert_eq!(g["E"], vec!["b"]);
    assert_eq!(g.len(), 2);
}

#[test]
fn no_scans() {
    assert!(group(&[]).is_empty());
}`,
solution: String.raw`use std::collections::BTreeMap;

fn group(scans: &[(&str, &str)]) -> BTreeMap<String, Vec<String>> {
    let mut hubs: BTreeMap<String, Vec<String>> = BTreeMap::new();
    for &(hub, code) in scans {
        hubs.entry(hub.to_string()).or_default().push(code.to_string());
    }
    hubs
}

fn main() {
    println!("{:?}", group(&[("NORTH", "CL-1"), ("EAST", "CL-2"), ("NORTH", "CL-3")]));
}
`,
hint: 'Ask for the slot of the hub, let it start empty, and push into it. Name the map type if the compiler asks for it.',
wrong: [['.push(code.to_string());', '.push(hub.to_string());']],
snippets: [
{ compiles: true, stdout: '4 1', code: String.raw`use std::collections::HashMap;

fn main() {
    let mut stock = HashMap::new();
    stock.insert("tape", 3);
    *stock.entry("tape").or_insert(0) += 1;
    *stock.entry("glue").or_insert(0) += 1;
    println!("{} {}", stock["tape"], stock["glue"]);
}` },
{ compiles: true, stdout: '1', code: String.raw`use std::collections::HashMap;
fn main() {
    let mut map = HashMap::new();
    map.insert("a", 1);
    map.entry("a").or_insert(9);
    println!("{}", map["a"]);
}` }] },

{ id: 'map-borrow', bin: 'ch08_06_map_borrow', title: 'Holding a value of a map', type: 'code', kind: 'step', difficulty: 4,
body: String.raw`~get~ does not give you a copy of the value. It lends you a reference into the map. Watch what happens when the map changes while you still hold it:

~~~rust
use std::collections::HashMap;

fn main() {
    let mut stock = HashMap::new();
    stock.insert("tape", 3);
    let tape = stock.get("tape");
    stock.insert("glue", 1);
    println!("{tape:?}");
}
~~~

~~~text
error[E0502]: cannot borrow ${'`'}stock${'`'} as mutable because it is also borrowed as immutable
 --> src/main.rs:7:5
  |
6 |     let tape = stock.get("tape");
  |                ----- immutable borrow occurs here
7 |     stock.insert("glue", 1);
  |     ^^^^^^^^^^^^^^^^^^^^^^^ mutable borrow occurs here
8 |     println!("{tape:?}");
  |                ---- immutable borrow later used here
~~~

An insert may move every entry to a bigger table, and then your reference would point at freed memory. The compiler blocks the insert while the reference is in use.

- Copy the value out with ~.copied()~: choose this for numbers and other small values. It turns ~Option<&u32>~ into ~Option<u32>~, which borrows nothing.
- Read the value after the insert: choose this when the order does not matter to you.

For a value that is not ~Copy~, such as a ~String~, ~.cloned()~ makes an owned duplicate. The rule is the one from the Borrowing chapter: many readers or one writer, never both.`,
task: ['A parcel replaces a damaged one and takes over its locker number', '`take_over` stores the new code with the old number and returns that number, or `None` for an unknown old code', 'The old code must disappear from the map or stay, as the starter has it'],
starterError: 'E0502',
starter: String.raw`use std::collections::HashMap;

fn take_over(lockers: &mut HashMap<String, u32>, old: &str, new: &str) -> Option<u32> {
    let number = lockers.get(old)?;
    lockers.insert(new.to_string(), *number);
    Some(*number)
}

fn main() {
    let mut lockers = HashMap::new();
    lockers.insert(String::from("CL-1"), 12);
    println!("{:?}", take_over(&mut lockers, "CL-1", "CL-2"));
}
`,
expected: 'Some(12)',
tests: String.raw`#[test]
fn shares_the_number() {
    let mut m = HashMap::new();
    m.insert(String::from("a"), 12);
    assert_eq!(take_over(&mut m, "a", "b"), Some(12));
    assert_eq!(m.get("b"), Some(&12));
    assert_eq!(m.get("a"), Some(&12));
}

#[test]
fn unknown_code_changes_nothing() {
    let mut m = HashMap::new();
    assert_eq!(take_over(&mut m, "a", "b"), None);
    assert!(m.is_empty());
}`,
solution: String.raw`use std::collections::HashMap;

fn take_over(lockers: &mut HashMap<String, u32>, old: &str, new: &str) -> Option<u32> {
    let number = lockers.get(old).copied()?;
    lockers.insert(new.to_string(), number);
    Some(number)
}

fn main() {
    let mut lockers = HashMap::new();
    lockers.insert(String::from("CL-1"), 12);
    println!("{:?}", take_over(&mut lockers, "CL-1", "CL-2"));
}
`,
hint: 'Get the number out of the map as a value of its own before you insert.',
wrong: [['lockers.insert(new.to_string(), number);', '']],
snippets: [
{ compiles: false, errorCode: 'E0502', code: String.raw`use std::collections::HashMap;

fn main() {
    let mut stock = HashMap::new();
    stock.insert("tape", 3);
    let tape = stock.get("tape");
    stock.insert("glue", 1);
    println!("{tape:?}");
}` },
{ compiles: true, stdout: 'Some(3)', code: String.raw`use std::collections::HashMap;
fn main() {
    let mut stock = HashMap::new();
    stock.insert("tape", 3);
    let tape = stock.get("tape").copied();
    stock.insert("glue", 1);
    println!("{tape:?}");
}` }] },

{ id: 'sets', bin: 'ch08_20_sets', title: 'Have I seen this one', type: 'code', kind: 'step', difficulty: 4,
tip: "The default hash is chosen to resist attacks, not for top speed. Change it only if a profile shows hashing at the top and no outsider controls the keys. Source: The Rust Performance Book, by Nicholas Nethercote and others.",
body: String.raw`A courier can scan the same label twice. To notice that, you need to remember which codes you have seen. A ~Vec~ can do it, but each check walks the whole list.

~HashSet<T>~ holds each value at most once and finds it by hash, like a ~HashMap~ with keys and no values. ~insert~ answers with a ~bool~: ~true~ when the value is new, ~false~ when it was already there. ~contains~ only asks.

~~~rust
use std::collections::HashSet;

fn main() {
    let mut seen = HashSet::new();
    println!("{} {}", seen.insert("CL-1"), seen.insert("CL-1")); // true false
    println!("{} {}", seen.contains("CL-1"), seen.len()); // true 1
}
~~~

Because ~insert~ already reports whether the value was there, you do not need ~contains~ before it.

Two sets can be compared. ~union~ gives what is in either, ~intersection~ what is in both, and ~difference~ what is in the first and missing from the second. Each yields items one by one, so you can loop over it, or ~count~ how many there are:

~~~rust
use std::collections::HashSet;

fn main() {
    let listed = HashSet::from(["CL-1", "CL-2"]);
    let loaded = HashSet::from(["CL-2", "CL-3"]);
    println!("{}", listed.union(&loaded).count()); // 3
    println!("{}", listed.intersection(&loaded).count()); // 1
    for code in listed.difference(&loaded) {
        println!("missing {code}"); // missing CL-1
    }
}
~~~

Like a ~HashMap~, a set has no fixed order, so do not rely on the order of a loop over it.`,
task: ['Noor wants the labels that were scanned more than once', '`repeats` returns each such code one time, in the order in which its second scan arrived'],
starter: String.raw`use std::collections::HashSet;

fn repeats(scans: &[&str]) -> Vec<String> {
    let mut seen = HashSet::new();
    let mut found = Vec::new();
    for &code in scans {
        seen.insert(code);
    }
    found
}

fn main() {
    println!("{:?}", repeats(&["CL-1", "CL-2", "CL-1", "CL-1", "CL-2"]));
}
`,
expected: '["CL-1", "CL-2"]',
tests: String.raw`#[test]
fn lists_each_repeat_once() {
    assert_eq!(repeats(&["a", "a", "a", "a"]), vec!["a"]);
}

#[test]
fn follows_the_second_scan() {
    assert_eq!(repeats(&["a", "b", "b", "a"]), vec!["b", "a"]);
}

#[test]
fn single_scans_are_left_out() {
    assert!(repeats(&["a", "b", "c"]).is_empty());
}`,
solution: String.raw`use std::collections::HashSet;

fn repeats(scans: &[&str]) -> Vec<String> {
    let mut seen = HashSet::new();
    let mut reported = HashSet::new();
    let mut found = Vec::new();
    for &code in scans {
        if !seen.insert(code) && reported.insert(code) {
            found.push(code.to_string());
        }
    }
    found
}

fn main() {
    println!("{:?}", repeats(&["CL-1", "CL-2", "CL-1", "CL-1", "CL-2"]));
}
`,
hint: 'The answer of `insert` tells you that a code is a repeat. A second set can remember what you have already reported.',
wrong: [[' && reported.insert(code)', ''], ['!seen.insert(code)', 'seen.insert(code)']],
snippets: [
{ compiles: true, stdout: 'true false\ntrue 1', code: String.raw`use std::collections::HashSet;

fn main() {
    let mut seen = HashSet::new();
    println!("{} {}", seen.insert("CL-1"), seen.insert("CL-1"));
    println!("{} {}", seen.contains("CL-1"), seen.len());
}` },
{ compiles: true, stdout: '3\n1\nmissing CL-1', code: String.raw`use std::collections::HashSet;

fn main() {
    let listed = HashSet::from(["CL-1", "CL-2"]);
    let loaded = HashSet::from(["CL-2", "CL-3"]);
    println!("{}", listed.union(&loaded).count());
    println!("{}", listed.intersection(&loaded).count());
    for code in listed.difference(&loaded) {
        println!("missing {code}");
    }
}` }] },

{ id: 'queue', bin: 'ch08_21_queue', title: 'First in, first out', type: 'code', kind: 'step', difficulty: 4,
body: String.raw`Parcels at the counter should be served in the order they came. A ~Vec~ is a good **stack**: ~push~ and ~pop~ both work at the end, so the last item in is the first out. A **queue** takes from the other end.

You could write ~line.remove(0)~ on a ~Vec~. It works, and it gets slow as the list grows, because every later item has to shift down one place to close the gap.

~VecDeque<T>~ is a double-ended queue. It can add and remove at both ends without shifting the rest. It keeps its items in a ring buffer: a block of memory where the front can move forward and new items wrap around to the free space.

~~~rust
use std::collections::VecDeque;

fn main() {
    let mut line = VecDeque::new();
    line.push_back("Ann");
    line.push_back("Bo");
    println!("{:?} {}", line.pop_front(), line.len()); // Some("Ann") 1
}
~~~

| You want | Use |
| --- | --- |
| last in, first out | ~Vec~ with ~push~ and ~pop~ |
| first in, first out | ~VecDeque~ with ~push_back~ and ~pop_front~ |

Like ~pop~, ~pop_front~ returns an ~Option~, because the queue may be empty.

The standard library also has ~LinkedList~. Its own documentation says that ~Vec~ or ~VecDeque~ is almost always better, since items stored side by side are faster to work through and take less memory. Reach for it only when you have measured a reason.`,
task: ['Mara sends vans out in turn: the van at the front takes a trip and joins the back of the line', '`dispatch` returns the van number of each trip, and stops early if there are no vans'],
starter: String.raw`use std::collections::VecDeque;

fn dispatch(vans: &mut VecDeque<u32>, trips: u32) -> Vec<u32> {
    let mut order = Vec::new();
    for _ in 0..trips {
        // send the front van, then put it at the back
    }
    order
}

fn main() {
    let mut vans = VecDeque::from([1, 2, 3]);
    println!("{:?} {:?}", dispatch(&mut vans, 4), vans);
}
`,
expected: '[1, 2, 3, 1] [2, 3, 1]',
tests: String.raw`#[test]
fn takes_turns() {
    let mut vans = VecDeque::from([1, 2, 3]);
    assert_eq!(dispatch(&mut vans, 4), vec![1, 2, 3, 1]);
    assert_eq!(vans, VecDeque::from([2, 3, 1]));
}

#[test]
fn one_van_does_every_trip() {
    let mut vans = VecDeque::from([7]);
    assert_eq!(dispatch(&mut vans, 3), vec![7, 7, 7]);
}

#[test]
fn no_vans_means_no_trips() {
    assert!(dispatch(&mut VecDeque::new(), 5).is_empty());
}`,
solution: String.raw`use std::collections::VecDeque;

fn dispatch(vans: &mut VecDeque<u32>, trips: u32) -> Vec<u32> {
    let mut order = Vec::new();
    for _ in 0..trips {
        if let Some(van) = vans.pop_front() {
            order.push(van);
            vans.push_back(van);
        }
    }
    order
}

fn main() {
    let mut vans = VecDeque::from([1, 2, 3]);
    println!("{:?} {:?}", dispatch(&mut vans, 4), vans);
}
`,
hint: 'One end gives the van and the other takes it back. Handle the case where there is none.',
wrong: [['vans.push_back(van);', 'vans.push_front(van);'], ['vans.pop_front()', 'vans.pop_back()'], ['vans.push_back(van);', '']],
snippets: [
{ compiles: true, stdout: 'Some("Ann") 1', code: String.raw`use std::collections::VecDeque;

fn main() {
    let mut line = VecDeque::new();
    line.push_back("Ann");
    line.push_back("Bo");
    println!("{:?} {}", line.pop_front(), line.len());
}` }] },

{ id: 'sorted-map', bin: 'ch08_22_sorted_map', title: 'A map in key order', type: 'code', kind: 'step', difficulty: 5,
body: String.raw`A ~HashMap~ is fast at finding one key and has no useful order. Some questions are about order: which lockers lie between 10 and 20, or what comes first.

~BTreeMap~ keeps its keys sorted at all times. ~insert~, ~get~ and ~entry~ work as you know them, and a loop visits the keys from smallest to largest, the same way on every run.

It also has ~range~, which yields only the pairs whose keys fall inside a range. It goes to the start of the range without looking at all the earlier keys.

~~~rust
use std::collections::BTreeMap;

fn main() {
    let mut scans = BTreeMap::new();
    scans.insert(14, "EAST");
    scans.insert(9, "NORTH");
    scans.insert(17, "WEST");
    println!("{scans:?}"); // {9: "NORTH", 14: "EAST", 17: "WEST"}
    for (hour, hub) in scans.range(10..=17) {
        println!("{hour} {hub}"); // 14 EAST, then 17 WEST
    }
}
~~~

A range whose start is after its end makes ~range~ panic, so check limits that a person typed.

The two maps ask different things of a key. ~HashMap~ needs ~Hash~ and ~Eq~, to compute where the key goes. ~BTreeMap~ needs ~Ord~, which means that any two keys can be put in order.

| Pick | When |
| --- | --- |
| ~HashMap~ | you look up single keys |
| ~BTreeMap~ | you need sorted output, a range, or the smallest and largest key |

~BTreeSet~ is the matching set: each value once, kept in order.`,
task: ['Noor prints the occupied lockers of one wall, which covers a span of numbers', '`wall` returns `<number> <code>` for each locker from `first` to `last`, both included, lowest number first'],
starter: String.raw`use std::collections::BTreeMap;

fn wall(lockers: &BTreeMap<u32, String>, first: u32, last: u32) -> Vec<String> {
    let mut lines = Vec::new();
    for (number, code) in lockers {
        lines.push(format!("{number} {code}"));
    }
    lines
}

fn main() {
    let mut lockers = BTreeMap::new();
    lockers.insert(20, String::from("CL-3"));
    lockers.insert(4, String::from("CL-1"));
    lockers.insert(12, String::from("CL-2"));
    println!("{:?}", wall(&lockers, 4, 12));
}
`,
expected: '["4 CL-1", "12 CL-2"]',
tests: String.raw`fn filled() -> BTreeMap<u32, String> {
    let mut m = BTreeMap::new();
    for n in [30, 5, 18, 11] {
        m.insert(n, format!("CL-{n}"));
    }
    m
}

#[test]
fn includes_both_ends() {
    assert_eq!(wall(&filled(), 5, 18), vec!["5 CL-5", "11 CL-11", "18 CL-18"]);
}

#[test]
fn may_be_empty() {
    assert!(wall(&filled(), 19, 29).is_empty());
}`,
solution: String.raw`use std::collections::BTreeMap;

fn wall(lockers: &BTreeMap<u32, String>, first: u32, last: u32) -> Vec<String> {
    let mut lines = Vec::new();
    for (number, code) in lockers.range(first..=last) {
        lines.push(format!("{number} {code}"));
    }
    lines
}

fn main() {
    let mut lockers = BTreeMap::new();
    lockers.insert(20, String::from("CL-3"));
    lockers.insert(4, String::from("CL-1"));
    lockers.insert(12, String::from("CL-2"));
    println!("{:?}", wall(&lockers, 4, 12));
}
`,
hint: 'The map can hand you only the keys between two limits. Mind whether the upper limit counts.',
wrong: [['first..=last', 'first..last'], ['first..=last', 'first..']],
snippets: [
{ compiles: true, stdout: '{9: "NORTH", 14: "EAST", 17: "WEST"}\n14 EAST\n17 WEST', code: String.raw`use std::collections::BTreeMap;

fn main() {
    let mut scans = BTreeMap::new();
    scans.insert(14, "EAST");
    scans.insert(9, "NORTH");
    scans.insert(17, "WEST");
    println!("{scans:?}");
    for (hour, hub) in scans.range(10..=17) {
        println!("{hour} {hub}");
    }
}` }] },

{ id: 'closures', bin: 'ch08_07_closures', title: 'Closures and capture', type: 'quiz', kind: 'step', difficulty: 4,
body: String.raw`A list must be filtered by a limit that the user chose. A plain ~fn~ cannot see the local variables around it. A **closure** can: it is a function written inline, with parameters between ~|~ marks.

~~~rust
fn main() {
    let limit = 10;
    let small = |x: i32| x < limit;
    println!("{} {}", small(3), small(30)); // true false
}
~~~

~limit~ is not a parameter. The closure **captures** it. It takes the weakest access that its body needs.

| The body | Captures by |
| --- | --- |
| reads a variable | ~&~ |
| changes it | ~&mut~ |
| moves it away | value |

The borrow rules apply to what it holds. A closure that changes a variable must be ~mut~ itself, and it keeps that borrow until its last call:

~~~rust
fn main() {
    let mut n = 0;
    let mut inc = || n += 1;
    println!("{n}");
    inc();
}
~~~

~~~text
error[E0502]: cannot borrow ${'`'}n${'`'} as immutable because it is also borrowed as mutable
 --> src/main.rs:4:16
  |
3 |     let mut inc = || n += 1;
  |                   -- - first borrow occurs due to use of ${'`'}n${'`'} in closure
  |                   |
  |                   mutable borrow occurs here
4 |     println!("{n}");
  |                ^ immutable borrow occurs here
5 |     inc();
  |     --- mutable borrow later used here
~~~

Move the print below ~inc()~ when you want the new value. Create the closure after the print when you want the old one first.

A JavaScript closure keeps any variable alive and shares it freely. Java allows only variables that never change. Rust allows changes, and tracks who holds what.`,
question: 'What does this print?',
code: 'let mut factor = 3;\nlet times = |x| x * factor;\nprint!("{} ", times(1));\nfactor = 6;\nprintln!("{factor}");',
options: ['A compile error', '`3 3`', '`3 6`', '`6 6`'],
answer: 2,
explain: 'The borrow held by `times` ends after its only call, so `factor` may then change.',
why: ['The closure is not used after the change, so its borrow has ended.', 'The assignment does happen.', null, 'The first call ran while `factor` was still 3.'],
more: [
{ question: '`let name = String::from("Ada"); let hi = || println!("hi {name}"); hi(); println!("{name}");` What happens?', options: ['It prints both lines', 'A compile error, since `name` moved', 'It prints only the first line', 'A panic'], answer: 0, explain: 'The closure only reads `name`, so it borrows it, and the owner can still be used.', why: [null, 'Reading needs a shared borrow, not a move.', 'The second `println!` runs as well.', 'Nothing here can fail while running.'] }],
snippets: [
{ compiles: true, stdout: 'true false', code: String.raw`fn main() {
    let limit = 10;
    let small = |x: i32| x < limit;
    println!("{} {}", small(3), small(30));
}` },
{ compiles: false, errorCode: 'E0502', code: String.raw`fn main() {
    let mut n = 0;
    let mut inc = || n += 1;
    println!("{n}");
    inc();
}` },
{ compiles: true, stdout: '3 6', code: String.raw`fn main() {
    let mut factor = 3;
    let times = |x| x * factor;
    print!("{} ", times(1));
    factor = 6;
    println!("{factor}");
}` },
{ compiles: true, stdout: 'hi Ada\nAda', code: String.raw`fn main() {
    let name = String::from("Ada");
    let hi = || println!("hi {name}");
    hi();
    println!("{name}");
}` }] },

{ id: 'move-closures', bin: 'ch08_08_move_closures', title: 'move', type: 'code', kind: 'step', difficulty: 5,
tip: "To move one value and clone another, prepare them in a block just before the closure: `{ let name = name.clone(); move || greet(&name) }`. The copies then live next to the code that uses them. Source: Rust Design Patterns, Pass variables to closure.",
body: String.raw`A closure borrows by default. That is a problem when the closure has to outlive the variables it uses. ~move~ in front of the parameters forces it to take what it captures by value:

~~~rust
fn greeter(name: String) -> impl Fn() -> String {
    move || format!("hi {name}")
}

fn main() {
    let hello = greeter(String::from("Ada"));
    println!("{}", hello()); // hi Ada
}
~~~

~greeter~ returns the closure, so the closure lives longer than the function call. A borrow of ~name~ would dangle, as in the Borrowing chapter. With ~move~, the closure owns the string.

~impl Fn() -> String~ means "some callable that returns a ~String~". Every closure has its own unnamed type, so this is how a signature names one.

Without ~move~, the compiler refuses with ~error[E0373]: closure may outlive the current function~, and suggests the keyword.

~move~ changes how the closure holds its captures, not what it does with them. It can still only read them, and be called many times. For a ~Copy~ value such as a number, the closure gets its own copy, and later changes to the original are not seen.

Threads need ~move~ for the same reason, as the Concurrency chapter shows.

> Remember: closures borrow by default, and ~move~ takes ownership.`,
task: ['Every depot prints tags with its own prefix', 'Make `tagger` compile: it returns a closure that turns a number into `<hub>-<number>`'],
extra: ['Add `move` to a closure that reads a `mut` number, change the number afterwards, and predict what the closure still sees'],
starterError: 'E0373',
starter: String.raw`fn tagger(hub: String) -> impl Fn(u32) -> String {
    |number| format!("{hub}-{number}")
}

fn main() {
    let north = tagger(String::from("NORTH"));
    println!("{}", north(7));
}
`,
expected: 'NORTH-7',
tests: String.raw`#[test]
fn prefixes_the_number() {
    let north = tagger(String::from("NORTH"));
    assert_eq!(north(7), "NORTH-7");
    assert_eq!(north(8), "NORTH-8");
}

#[test]
fn each_tagger_keeps_its_own_hub() {
    let a = tagger(String::from("A"));
    let b = tagger(String::from("B"));
    assert_eq!(a(1) + &b(1), "A-1B-1");
}`,
solution: String.raw`fn tagger(hub: String) -> impl Fn(u32) -> String {
    move |number| format!("{hub}-{number}")
}

fn main() {
    let north = tagger(String::from("NORTH"));
    println!("{}", north(7));
}
`,
hint: 'The closure leaves the function, but `hub` is a local of that function.',
wrong: [['{hub}-{number}', '{hub}{number}']],
snippets: [
{ compiles: true, stdout: 'hi Ada', code: String.raw`fn greeter(name: String) -> impl Fn() -> String {
    move || format!("hi {name}")
}

fn main() {
    let hello = greeter(String::from("Ada"));
    println!("{}", hello());
}` },
{ compiles: false, errorCode: 'E0373', code: String.raw`fn main() {
    fn label(id: u32) -> impl Fn() -> String {
        || format!("job {id}")
    }
}` }] },

{ id: 'closure-params', bin: 'ch08_09_closure_params', title: 'Taking a closure', type: 'code', kind: 'step', difficulty: 5,
body: String.raw`Closures are mostly passed straight to a function: what to keep, how to change an item, how to order two items.

~~~rust
fn main() {
    let mut fruit = vec!["banana", "kiwi", "apple"];
    fruit.sort_by_key(|f| f.len());
    println!("{fruit:?}"); // ["kiwi", "apple", "banana"]
}
~~~

~sort_by_key~ calls your closure to get the value to sort by.

Your own function can accept a closure too, with ~impl Fn~ followed by the parameter and result types:

~~~rust
fn apply_twice(n: u32, f: impl Fn(u32) -> u32) -> u32 {
    f(f(n))
}

fn main() {
    let step = 3;
    println!("{}", apply_twice(6, |x| x + step)); // 12
}
~~~

The closure adds ~step~ each time, so 6 becomes 9 and then 12.

There are three forms, by what the closure does with its captures.

| Bound | The closure | You may call it |
| --- | --- | --- |
| ~Fn~ | only reads | many times |
| ~FnMut~ | changes what it captured | many times, through ~mut~ |
| ~FnOnce~ | gives something away | once |

Ask for the loosest one your function can live with. If you call the closure once, ~FnOnce~ accepts every closure.

You never write the captured values into the signature. The function only says what it passes in and what it needs back.`,
task: ['Idris applies different price rules to the same list of amounts', '`charge` applies the rule to each amount and returns the total in cents'],
starter: String.raw`fn charge(cents: &[u64], rule: impl Fn(u64) -> u64) -> u64 {
    let mut total = 0;
    for &amount in cents {
        total += amount;
    }
    total
}

fn main() {
    let fee = 50;
    println!("{}", charge(&[100, 200], |c| c + fee));
}
`,
expected: '400',
tests: String.raw`#[test]
fn applies_a_fee_to_each_amount() {
    let fee = 50;
    assert_eq!(charge(&[100, 200], |c| c + fee), 400);
}

#[test]
fn applies_a_discount() {
    assert_eq!(charge(&[100, 200], |c| c / 2), 150);
}

#[test]
fn nothing_to_charge() {
    assert_eq!(charge(&[], |c| c + 1), 0);
}`,
solution: String.raw`fn charge(cents: &[u64], rule: impl Fn(u64) -> u64) -> u64 {
    let mut total = 0;
    for &amount in cents {
        total += rule(amount);
    }
    total
}

fn main() {
    let fee = 50;
    println!("{}", charge(&[100, 200], |c| c + fee));
}
`,
hint: 'A closure parameter is called like any function.',
wrong: [['total += rule(amount);', 'total = rule(total + amount);']],
snippets: [
{ compiles: true, stdout: '["kiwi", "apple", "banana"]', code: String.raw`fn main() {
    let mut fruit = vec!["banana", "kiwi", "apple"];
    fruit.sort_by_key(|f| f.len());
    println!("{fruit:?}");
}` },
{ compiles: true, stdout: '12', code: String.raw`fn apply_twice(n: u32, f: impl Fn(u32) -> u32) -> u32 {
    f(f(n))
}

fn main() {
    let step = 3;
    println!("{}", apply_twice(6, |x| x + step));
}` }] },

{ id: 'adapters', bin: 'ch08_10_lazy', title: 'Iterators are lazy', type: 'quiz', kind: 'step', difficulty: 4,
body: String.raw`Guess the output of this program before you read on:

~~~rust
fn main() {
    let nums = [1, 2, 3, 4];
    let chain = nums.iter().map(|x| {
        print!("m{x} ");
        x * 10
    });
    print!("start ");
    for y in chain.take(2) {
        print!("got{y} ");
    }
}
~~~

It prints ~start m1 got10 m2 got20~. The closure given to ~map~ did not run when ~map~ was called, and items 3 and 4 were never touched.

An **iterator** yields one item each time it is asked, through a method called ~next~. When nothing is left it returns ~None~. It remembers its position, so calling ~next~ yourself needs a ~mut~ binding. A ~for~ loop calls ~next~ for you.

An **adapter** such as ~map~, ~filter~ or ~take~ wraps one iterator in another and does no work yet. A **consumer** such as a ~for~ loop, ~sum~ or ~collect~ asks for items.

![The consumer asks for one item, and the request travels up the chain. One item then travels down.](fig:pipeline)

The loop asks ~take~, which asks ~map~, which asks ~iter~. The number 1 comes down, passes through the whole chain, and only then is the second item requested. No temporary list is built. After two items, ~take~ stops asking.

In JavaScript, each ~array.map~ builds a complete new array. Python generators and Java streams are lazy in the way Rust is.

So ~(1..).map(|x| x * 2).take(3)~ finishes, although its range has no end.`,
question: 'What does this print?',
code: 'let found = [1, 2, 3, 4]\n    .iter()\n    .inspect(|x| print!("a{x} "))\n    .filter(|x| **x % 2 == 0)\n    .inspect(|x| print!("b{x} "))\n    .next();',
options: ['`a1 a2 a3 a4 b2 b4 `', '`a1 a2 b2 `', '`b2 a1 a2 `', 'Nothing'],
answer: 1,
explain: '`next` needs one item. 1 is rejected, 2 passes, and then nobody asks for more. `inspect` only looks at items.',
why: ['Items do not finish one stage before the next stage starts.', null, 'An item passes the first stage before it reaches the second.', '`next` is a consumer, so it pulls.'],
snippets: [
{ compiles: true, stdout: 'start m1 got10 m2 got20 ', code: String.raw`fn main() {
    let nums = [1, 2, 3, 4];
    let chain = nums.iter().map(|x| {
        print!("m{x} ");
        x * 10
    });
    print!("start ");
    for y in chain.take(2) {
        print!("got{y} ");
    }
}` },
{ compiles: true, stdout: 'a1 a2 b2 ', code: String.raw`fn main() {
    let found = [1, 2, 3, 4]
        .iter()
        .inspect(|x| print!("a{x} "))
        .filter(|x| **x % 2 == 0)
        .inspect(|x| print!("b{x} "))
        .next();
}` },
{ compiles: true, stdout: '[2, 4, 6] Some(5)', code: String.raw`fn main() {
    let first: Vec<u32> = (1..).map(|x| x * 2).take(3).collect();
    let v = vec![5, 6];
    let mut it = v.iter();
    println!("{first:?} {:?}", it.next());
}` }] },

{ id: 'chains', bin: 'ch08_11_chains', title: 'Building a chain', type: 'code', kind: 'step', difficulty: 4,
body: String.raw`Most chains in working code have three parts: a source, one or two adapters that choose and change items, and a consumer. Reading from top to bottom then tells the story of the data.

~~~rust
fn main() {
    let lines = ["ada", "", "bob", "cy"];
    let names: Vec<String> = lines
        .iter()
        .filter(|line| !line.is_empty())
        .map(|line| line.to_uppercase())
        .take(2)
        .collect();
    println!("{names:?}"); // ["ADA", "BOB"]
}
~~~

The empty line is dropped by ~filter~, so it never reaches ~map~. After two names, ~take~ ends the pass, and ~cy~ is never converted. Put cheap filters before costly steps, because every item a filter rejects is work saved further down.

The order of ~filter~ and ~take~ matters. ~take(2)~ first and ~filter~ second would look at two lines and keep only the ones with text, which gives a single name here.

~filter~ hands its closure a reference to each item. Over ~iter()~ of numbers, the closure therefore receives a reference to a reference, and ~**x~ reads the number. ~map~ receives the item itself.

~collect~ builds the list at the end. You tell it what to build with a type on the variable, here ~Vec<String>~.`,
task: ['The courier app shows the next three parcels that fit a bike', '`bike_load` keeps weights of at most 5000 grams, converts them to whole kilograms rounded up, and returns the first three'],
starter: String.raw`fn bike_load(grams: &[u32]) -> Vec<u32> {
    grams.iter().take(3).map(|g| g / 1000).collect()
}

fn main() {
    println!("{:?}", bike_load(&[9000, 1200, 500, 7000, 5000, 100]));
}
`,
expected: '[2, 1, 5]',
tests: String.raw`#[test]
fn skips_heavy_parcels_before_counting() {
    assert_eq!(bike_load(&[9000, 1200, 500, 7000, 5000, 100]), vec![2, 1, 5]);
}

#[test]
fn rounds_up() {
    assert_eq!(bike_load(&[1, 1000, 1001]), vec![1, 1, 2]);
}

#[test]
fn may_find_fewer_than_three() {
    assert_eq!(bike_load(&[5001, 2000]), vec![2]);
}`,
solution: String.raw`fn bike_load(grams: &[u32]) -> Vec<u32> {
    grams
        .iter()
        .filter(|g| **g <= 5000)
        .map(|g| g.div_ceil(1000))
        .take(3)
        .collect()
}

fn main() {
    println!("{:?}", bike_load(&[9000, 1200, 500, 7000, 5000, 100]));
}
`,
hint: 'Choose first, then change, then cut. `g.div_ceil(1000)` divides and rounds up.',
wrong: [['<= 5000', '< 5000'], ['g.div_ceil(1000)', 'g / 1000']],
snippets: [
{ compiles: true, stdout: '["ADA", "BOB"]', code: String.raw`fn main() {
    let lines = ["ada", "", "bob", "cy"];
    let names: Vec<String> = lines
        .iter()
        .filter(|line| !line.is_empty())
        .map(|line| line.to_uppercase())
        .take(2)
        .collect();
    println!("{names:?}");
}` },
{ compiles: true, stdout: '["ADA"]', code: String.raw`fn main() {
    let lines = ["ada", "", "bob", "cy"];
    let names: Vec<String> = lines
        .iter()
        .take(2)
        .filter(|line| !line.is_empty())
        .map(|line| line.to_uppercase())
        .collect();
    println!("{names:?}");
}` }] },

{ id: 'iter-ways', bin: 'ch08_12_three_iters', title: 'Three ways to start', type: 'quiz', kind: 'step', difficulty: 4,
body: String.raw`A chain over a list starts in one of three ways. The choice decides what the items are and what happens to the list.

| Call | Items are | The list afterwards |
| --- | --- | --- |
| ~v.iter()~ | ~&T~ | unchanged |
| ~v.iter_mut()~ | ~&mut T~ | maybe changed |
| ~v.into_iter()~ | ~T~ | moved away |

Use ~iter~ to read, which is the common case. Use ~iter_mut~ to edit items in place. Use ~into_iter~ when you are done with the list and want to move its owned items, such as strings, into something new without cloning.

~~~rust
fn main() {
    let v = vec![1, 2, 3];
    let big: Vec<i32> = v.iter().map(|x| x * 2).filter(|x| *x > 2).collect();
    println!("{big:?} {v:?}"); // [4, 6] [1, 2, 3]
}
~~~

Laziness causes one common mistake: an adapter with no consumer.

~~~rust
fn main() {
    let v = vec![1, 2];
    v.iter().map(|x| println!("{x}"));
}
~~~

~~~text
warning: unused ${'`'}Map${'`'} that must be used
 --> src/main.rs:3:5
  |
3 |     v.iter().map(|x| println!("{x}"));
  |     ^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^
  |
  = note: iterators are lazy and do nothing unless consumed
...
~~~

The program compiles and prints nothing, and the warning is the only sign. Use ~for x in &v~ when the point is the side effect, such as printing. Add a consumer such as ~collect~ when you want the mapped values.

> Remember: nothing runs until a consumer pulls.`,
question: 'What does `vec![1, 2].iter().map(|x| println!("{x}"));` do when run?',
options: ['Prints 1 and then 2', 'Prints nothing at all', 'Prints only the 1', 'Does not compile'],
answer: 1,
explain: '`map` is lazy and nothing consumes it. The compiler warns.',
why: ['`map` is lazy, so without a consumer the closure never runs.', null, 'Nothing asks for any item, not even the first.', 'It compiles with a warning.'],
more: [
{ question: 'You move the codes of `names: Vec<String>` into a new list and no longer need `names`. Which call fits?', options: ['`names.iter()`', '`names.iter_mut()`', '`names.into_iter()`', '`names.len()`'], answer: 2, explain: '`into_iter` hands over the owned strings, so nothing is cloned.', why: ['`iter` only lends each string.', '`iter_mut` lends each string for editing.', null, '`len` only counts the items.'] }],
snippets: [
{ compiles: true, stdout: '[4, 6] [1, 2, 3]', code: String.raw`fn main() {
    let v = vec![1, 2, 3];
    let big: Vec<i32> = v.iter().map(|x| x * 2).filter(|x| *x > 2).collect();
    println!("{big:?} {v:?}");
}` },
{ compiles: true, warning: 'must be used', code: String.raw`fn main() {
    let v = vec![1, 2];
    v.iter().map(|x| println!("{x}"));
}` }] },

{ id: 'iter-pairs', bin: 'ch08_26_iter_pairs', title: 'Several items at once', type: 'code', kind: 'step', difficulty: 4,
body: String.raw`Some jobs need more than one item per step: a code with its weight from a second list, or a stop with the stop after it. Index arithmetic can do this, and it is where off-by-one mistakes come from.

~a.iter().zip(&b)~ walks two lists together and yields pairs. On a slice, ~windows(2)~ shows each item with its neighbour, and ~chunks(2)~ cuts the list into groups:

~~~rust
fn main() {
    let times = [3, 7, 12];
    let gaps: Vec<u32> = times.windows(2).map(|w| w[1] - w[0]).collect();
    println!("{gaps:?}"); // [4, 5]
    for group in times.chunks(2) {
        print!("{group:?} "); // [3, 7] [12]
    }
}
~~~

Windows overlap, and chunks do not. A list shorter than the window gives no windows at all. The last chunk may be smaller than the rest. A size of zero makes either method panic.

The mistake to watch is in ~zip~. It stops when the **shorter** side ends, and the rest of the longer side is dropped without a warning:

~~~rust
fn main() {
    let vans = ["V1", "V2", "V3"];
    let drivers = ["Ann", "Bo"];
    for (van, driver) in vans.iter().zip(&drivers) {
        print!("{van}:{driver} "); // V1:Ann V2:Bo
    }
}
~~~

Van ~V3~ has vanished from the output. If the two lists are meant to match one to one, that is a fault in your data, and only your code can notice it. Decide what a difference in length should mean before you pair them.

> Remember: ~zip~ ends with the shorter list.`,
task: ['Noor gets the codes and the weights of a delivery as two lists', '`manifest` returns one line per parcel, such as `CL-1 500 g`', 'If the lists differ in length, a parcel is missing its partner, so return `None`'],
starter: String.raw`fn manifest(codes: &[&str], grams: &[u32]) -> Option<Vec<String>> {
    None
}

fn main() {
    println!("{:?}", manifest(&["CL-1", "CL-2"], &[500, 750]));
}
`,
tests: String.raw`#[test]
fn pairs_each_code_with_its_weight() {
    let lines = manifest(&["CL-1", "CL-2"], &[500, 750]);
    assert_eq!(lines, Some(vec![String::from("CL-1 500 g"), String::from("CL-2 750 g")]));
}

#[test]
fn refuses_a_missing_weight() {
    assert_eq!(manifest(&["CL-1", "CL-2"], &[500]), None);
}

#[test]
fn refuses_a_missing_code() {
    assert_eq!(manifest(&["CL-1"], &[500, 750]), None);
}

#[test]
fn accepts_an_empty_delivery() {
    assert_eq!(manifest(&[], &[]), Some(Vec::new()));
}`,
solution: String.raw`fn manifest(codes: &[&str], grams: &[u32]) -> Option<Vec<String>> {
    if codes.len() != grams.len() {
        return None;
    }
    let lines = codes
        .iter()
        .zip(grams)
        .map(|(code, g)| format!("{code} {g} g"))
        .collect();
    Some(lines)
}

fn main() {
    println!("{:?}", manifest(&["CL-1", "CL-2"], &[500, 750]));
}
`,
hint: 'Compare the lengths first. After that, the pairs can go through `map`.',
wrong: [['codes.len() != grams.len()', 'codes.len() < grams.len()'], ['codes.len() != grams.len()', 'false']],
snippets: [
{ compiles: true, stdout: '[4, 5]\n[3, 7] [12] ', code: String.raw`fn main() {
    let times = [3, 7, 12];
    let gaps: Vec<u32> = times.windows(2).map(|w| w[1] - w[0]).collect();
    println!("{gaps:?}");
    for group in times.chunks(2) {
        print!("{group:?} ");
    }
}` },
{ compiles: true, stdout: 'V1:Ann V2:Bo ', code: String.raw`fn main() {
    let vans = ["V1", "V2", "V3"];
    let drivers = ["Ann", "Bo"];
    for (van, driver) in vans.iter().zip(&drivers) {
        print!("{van}:{driver} ");
    }
}` }] },

{ id: 'iter-search', bin: 'ch08_27_iter_search', title: 'Stop at the first answer', type: 'code', kind: 'step', difficulty: 4,
body: String.raw`Many questions about a list are settled before its end. Is any parcel too heavy? Where is the first one? These consumers stop as soon as they know.

| Call | Answers | Gives |
| --- | --- | --- |
| ~find(f)~ | which item passes first | ~Option~ with the item |
| ~position(f)~ | where it is, counting from 0 | ~Option<usize>~ |
| ~any(f)~ | does at least one pass | ~bool~ |
| ~all(f)~ | does every one pass | ~bool~ |

~~~rust
fn main() {
    let grams = [300, 9000, 500];
    println!("{:?}", grams.iter().find(|g| **g > 1000)); // Some(9000)
    let none: [u32; 0] = [];
    println!("{}", none.iter().any(|g| *g > 1000)); // false
    println!("{}", none.iter().all(|g| *g > 1000)); // true
}
~~~

The last two lines surprise people. ~any~ looks for one item that passes, and an empty list has none. ~all~ looks for one item that fails, finds none and says ~true~. If an empty list should not pass your check, you have to say so yourself.

~filter~ and ~take_while~ also differ in when they stop. ~filter~ tests every item and keeps each one that passes. ~take_while~ ends at the first one that fails:

~~~rust
fn main() {
    let grams = [300, 9000, 500];
    let light: Vec<&u32> = grams.iter().filter(|g| **g < 1000).collect();
    let front: Vec<&u32> = grams.iter().take_while(|g| **g < 1000).collect();
    println!("{light:?} {front:?}"); // [300, 500] [300]
}
~~~

When you need to see the next item without taking it, ~peekable()~ gives an iterator that has a ~peek~ method.

> Remember: on an empty list, ~any~ is false and ~all~ is true.`,
task: ['Mara checks a sack before it leaves the depot', '`first_heavy` returns the index of the first parcel above `limit` grams', '`ready` is true when the sack holds at least one code and every code starts with `CL-`'],
starter: String.raw`fn first_heavy(grams: &[u32], limit: u32) -> Option<usize> {
    None
}

fn ready(codes: &[&str]) -> bool {
    false
}

fn main() {
    println!("{:?} {}", first_heavy(&[300, 9000], 5000), ready(&["CL-1"]));
}
`,
tests: String.raw`#[test]
fn finds_the_first_heavy_parcel() {
    assert_eq!(first_heavy(&[300, 9000, 7000], 5000), Some(1));
}

#[test]
fn the_limit_itself_is_allowed() {
    assert_eq!(first_heavy(&[5000, 200], 5000), None);
}

#[test]
fn accepts_a_sack_of_our_codes() {
    assert!(ready(&["CL-1", "CL-2"]));
}

#[test]
fn one_foreign_code_is_enough_to_refuse() {
    assert!(!ready(&["CL-1", "LOC-2"]));
}

#[test]
fn an_empty_sack_is_not_ready() {
    assert!(!ready(&[]));
}`,
solution: String.raw`fn first_heavy(grams: &[u32], limit: u32) -> Option<usize> {
    grams.iter().position(|&g| g > limit)
}

fn ready(codes: &[&str]) -> bool {
    !codes.is_empty() && codes.iter().all(|code| code.starts_with("CL-"))
}

fn main() {
    println!("{:?} {}", first_heavy(&[300, 9000], 5000), ready(&["CL-1"]));
}
`,
hint: 'One question asks where, the other asks about every item. Think about the empty sack.',
wrong: [['!codes.is_empty() && ', ''], ['.all(', '.any('], ['g > limit', 'g >= limit']],
snippets: [
{ compiles: true, stdout: 'Some(9000)\nfalse\ntrue', code: String.raw`fn main() {
    let grams = [300, 9000, 500];
    println!("{:?}", grams.iter().find(|g| **g > 1000));
    let none: [u32; 0] = [];
    println!("{}", none.iter().any(|g| *g > 1000));
    println!("{}", none.iter().all(|g| *g > 1000));
}` },
{ compiles: true, stdout: '[300, 500] [300]', code: String.raw`fn main() {
    let grams = [300, 9000, 500];
    let light: Vec<&u32> = grams.iter().filter(|g| **g < 1000).collect();
    let front: Vec<&u32> = grams.iter().take_while(|g| **g < 1000).collect();
    println!("{light:?} {front:?}");
}` }] },

{ id: 'collect', bin: 'ch08_13_collect', title: 'collect and its target', type: 'code', kind: 'step', difficulty: 4,
tip: "Do not collect a list only to loop over it again. Keep the chain going, or return `impl Iterator<Item = T>`, and you save an allocation. Source: The Rust Performance Book, by Nicholas Nethercote and others.",
body: String.raw`A **consumer** pulls all items and produces one value. ~collect~ gathers items into a collection, and ~sum~ adds them.

~collect~ can make a ~Vec~, a ~String~, a ~HashMap~ and more. It learns which from the type you ask for:

~~~rust
use std::collections::HashMap;

fn main() {
    let word: String = ['a', 'b'].iter().collect();
    let ages: HashMap<&str, u8> = [("ann", 30), ("bob", 41)].into_iter().collect();
    println!("{word} {}", ages.len()); // ab 2
}
~~~

Characters join into text. Pairs become a map, with the first part as the key. With no target type, inference gives up:

~~~rust
fn main() {
    let v = [1, 2, 3];
    let doubled = v.iter().map(|x| x * 2).collect();
}
~~~

~~~text
error[E0283]: type annotations needed
 --> src/main.rs:3:9
  |
3 |     let doubled = v.iter().map(|x| x * 2).collect();
  |         ^^^^^^^                           ------- type must be known at this point
...
~~~

- Annotate the variable, as in ~let doubled: Vec<i32>~: choose this for a binding.
- Write ~collect::<Vec<_>>()~: choose this inside a longer expression. ~_~ asks the compiler to fill in the item type.

~~~predict
What does ~[1, 2, 3].iter().filter(|x| **x > 5).sum::<i32>()~ give, when nothing passes the filter?
---
It gives 0, the starting value of a sum. An empty input is not an error.
~~~

The same chain can build different things in different places, so the compiler refuses to guess. A method called on the result does not help, because many collections share names such as ~len~.`,
task: ['Support wants a lookup from tracking code to city', '`city_index` builds the map from a list of pairs with one chain, and must compile'],
starterError: 'type annotations needed',
starter: String.raw`use std::collections::HashMap;

fn city_index(rows: &[(&str, &str)]) -> usize {
    let index = rows.iter().map(|&(code, city)| (code, city)).collect();
    index.len()
}

fn main() {
    println!("{}", city_index(&[("CL-1", "Oslo"), ("CL-2", "Bergen"), ("CL-1", "Moss")]));
}
`,
expected: '2',
tests: String.raw`#[test]
fn a_repeated_code_counts_once() {
    assert_eq!(city_index(&[("a", "x"), ("b", "y"), ("a", "z")]), 2);
}

#[test]
fn empty_input() {
    assert_eq!(city_index(&[]), 0);
}`,
solution: String.raw`use std::collections::HashMap;

fn city_index(rows: &[(&str, &str)]) -> usize {
    let index: HashMap<&str, &str> = rows.iter().map(|&(code, city)| (code, city)).collect();
    index.len()
}

fn main() {
    println!("{}", city_index(&[("CL-1", "Oslo"), ("CL-2", "Bergen"), ("CL-1", "Moss")]));
}
`,
hint: 'Tell the compiler which collection has one entry for each code.',
wrong: [['index.len()', 'rows.len()']],
snippets: [
{ compiles: true, stdout: 'ab 2', code: String.raw`use std::collections::HashMap;

fn main() {
    let word: String = ['a', 'b'].iter().collect();
    let ages: HashMap<&str, u8> = [("ann", 30), ("bob", 41)].into_iter().collect();
    println!("{word} {}", ages.len());
}` },
{ compiles: false, errorCode: 'E0283', code: String.raw`fn main() {
    let v = [1, 2, 3];
    let doubled = v.iter().map(|x| x * 2).collect();
}` },
{ compiles: true, stdout: '0 3', code: String.raw`fn main() {
    let v = [1, 2, 3];
    let none: i32 = v.iter().filter(|x| **x > 5).sum();
    let all = v.iter().collect::<Vec<_>>();
    println!("{none} {}", all.len());
}` }] },

{ id: 'collect-results', bin: 'ch08_14_collect_results', title: 'Collecting results', type: 'code', kind: 'step', difficulty: 5,
body: String.raw`This trick is worth remembering. An iterator of ~Result~ items can be collected into a ~Result~ that holds a whole list. You get all the values, or the **first error**.

~~~rust
use std::num::ParseIntError;

fn main() {
    let good: Result<Vec<u8>, ParseIntError> = "1 2".split(' ').map(|s| s.parse()).collect();
    let bad: Result<Vec<u8>, ParseIntError> = "1 x".split(' ').map(|s| s.parse()).collect();
    println!("{good:?} {}", bad.is_err()); // Ok([1, 2]) true
}
~~~

~split~ yields the pieces, and ~map~ parses each one. ~collect~ stops at the first failure. The items after it are never parsed, because the chain is lazy.

The same types that describe one failure now describe a whole batch. With ~?~ from the Errors chapter after the call, one line reads a list safely:

~~~rust
let numbers: Vec<u8> = text.split(' ').map(|s| s.parse()).collect::<Result<_, _>>()?;
~~~

The two ~_~ marks ask the compiler to fill in the list type and the error type.

Java has ~Collectors.toList~ but no built-in way to stop at the first failed item. In JavaScript, ~map~ with ~Number~ gives ~NaN~ for bad text and carries on, and the bad value surfaces much later.

An ~Option~ works the same way: a chain of ~Option~ items collects into an ~Option~ of a list, which is ~None~ if any item is ~None~.`,
task: ['A manifest lists parcel weights as `120, 80,45`', '`weights` returns all of them, or an error if any item is bad'],
starter: String.raw`use std::num::ParseIntError;

fn weights(text: &str) -> Result<Vec<u32>, ParseIntError> {
    let mut all = Vec::new();
    for piece in text.split(',') {
        all.push(piece.parse().unwrap_or(0));
    }
    Ok(all)
}

fn main() {
    println!("{:?}", weights("120, 80,45"));
}
`,
expected: 'Ok([120, 80, 45])',
tests: String.raw`#[test]
fn parses_with_spaces() {
    assert_eq!(weights("120, 80,45"), Ok(vec![120, 80, 45]));
}

#[test]
fn one_bad_item_fails_all() {
    assert!(weights("120, two, 3").is_err());
}

#[test]
fn a_trailing_comma_is_bad() {
    assert!(weights("120,").is_err());
}`,
solution: String.raw`use std::num::ParseIntError;

fn weights(text: &str) -> Result<Vec<u32>, ParseIntError> {
    text.split(',').map(|s| s.trim().parse()).collect()
}

fn main() {
    println!("{:?}", weights("120, 80,45"));
}
`,
hint: 'Let `collect` build the `Result` that the signature asks for. Each piece may carry spaces.',
wrong: [['.map(|s| s.trim().parse()).collect()', '.filter_map(|s| s.trim().parse().ok()).map(Ok).collect()']],
snippets: [
{ compiles: true, stdout: 'Ok([1, 2]) true', code: String.raw`use std::num::ParseIntError;

fn main() {
    let good: Result<Vec<u8>, ParseIntError> = "1 2".split(' ').map(|s| s.parse()).collect();
    let bad: Result<Vec<u8>, ParseIntError> = "1 x".split(' ').map(|s| s.parse()).collect();
    println!("{good:?} {}", bad.is_err());
}` },
{ compiles: true, stdout: '2', code: String.raw`fn run(text: &str) -> Result<usize, std::num::ParseIntError> {
    let numbers: Vec<u8> = text.split(' ').map(|s| s.parse()).collect::<Result<_, _>>()?;
    Ok(numbers.len())
}
fn main() {
    println!("{}", run("1 2").unwrap());
}` }] },

{ id: 'fold', bin: 'ch08_15_fold', title: 'fold and other consumers', type: 'code', kind: 'step', difficulty: 5,
body: String.raw`~fold~ is the general consumer. It takes a starting value and a closure with two parameters: the result so far, and the next item. Whatever the closure returns is the result for the following item.

~~~rust
fn main() {
    let tags = ["go", "rust"];
    let line = tags.iter().fold(String::new(), |mut text, tag| {
        if !text.is_empty() {
            text.push(' ');
        }
        text.push_str(tag);
        text
    });
    println!("{line}"); // go rust
}
~~~

The first call receives an empty string and pushes ~go~. The second receives ~go~, adds a space and pushes ~rust~. The same ~String~ moves through every call, so no new text is built for each tag.

For this job, ~tags.join(" ")~ is shorter and says what it does. Reach for ~fold~ when no named consumer fits, such as keeping two numbers in one pass.

| Consumer | Gives |
| --- | --- |
| ~count()~ | how many items |
| ~max()~, ~min()~ | an ~Option~ with the item |
| ~find(f)~ | the first item that passes, or ~None~ |
| ~any(f)~, ~all(f)~ | a ~bool~ |

~find~, ~any~ and ~all~ stop as soon as the answer is known.

Use a plain ~for~ loop when the body mainly does things, such as printing or writing files. A chain fits when you are computing a value.`,
task: ['Mara wants two numbers about a sack in one pass', '`summary` returns the total grams and the heaviest parcel, using `fold`', 'An empty sack gives `(0, 0)`'],
extra: ['Write it again with `sum` and `max`, and decide which you would rather review'],
starter: String.raw`fn summary(grams: &[u32]) -> (u32, u32) {
    grams.iter().fold((0, 0), |(total, heaviest), &g| (total, heaviest))
}

fn main() {
    println!("{:?}", summary(&[300, 1200, 500]));
}
`,
expected: '(2000, 1200)',
tests: String.raw`#[test]
fn adds_and_finds_the_heaviest() {
    assert_eq!(summary(&[300, 1200, 500]), (2000, 1200));
}

#[test]
fn the_heaviest_may_come_first() {
    assert_eq!(summary(&[9, 1]), (10, 9));
}

#[test]
fn empty_sack() {
    assert_eq!(summary(&[]), (0, 0));
}`,
solution: String.raw`fn summary(grams: &[u32]) -> (u32, u32) {
    grams.iter().fold((0, 0), |(total, heaviest), &g| (total + g, heaviest.max(g)))
}

fn main() {
    println!("{:?}", summary(&[300, 1200, 500]));
}
`,
hint: 'The closure returns a new pair. Two numbers have a `max` method that gives the larger one.',
wrong: [['heaviest.max(g)', 'g']],
snippets: [
{ compiles: true, stdout: 'go rust', code: String.raw`fn main() {
    let tags = ["go", "rust"];
    let line = tags.iter().fold(String::new(), |mut text, tag| {
        if !text.is_empty() {
            text.push(' ');
        }
        text.push_str(tag);
        text
    });
    println!("{line}");
}` },
{ compiles: true, stdout: 'go rust Some(3)', code: String.raw`fn main() {
    println!("{} {:?}", ["go", "rust"].join(" "), [1, 2, 3].iter().max());
}` }] },

{ id: 'sorting', bin: 'ch08_16_sorting', title: 'Sorting with a tie rule', type: 'code', kind: 'step', difficulty: 5,
body: String.raw`~sort_by~ takes a closure that compares two items. ~cmp~ compares values, and ~then_with~ settles a tie:

~~~rust
fn main() {
    let mut list = vec![("b", 1), ("d", 2), ("a", 1)];
    list.sort_by(|a, b| b.1.cmp(&a.1).then_with(|| a.0.cmp(&b.0)));
    println!("{list:?}"); // [("d", 2), ("a", 1), ("b", 1)]
}
~~~

Comparing ~b~ with ~a~ sorts counts from high to low. Comparing ~a~ with ~b~ sorts names from A to Z. ~truncate(n)~ then keeps at most ~n~ items, and it is safe when the list is shorter.

You cannot sort a map in place:

~~~rust
use std::collections::HashMap;

fn main() {
    let mut counts: HashMap<&str, u32> = HashMap::new();
    counts.insert("go", 2);
    counts.sort_by(|a, b| b.1.cmp(&a.1));
}
~~~

~~~text
error[E0599]: no method named ${'`'}sort_by${'`'} found for struct ${'`'}HashMap<K, V, S, A>${'`'} in the current scope
 --> src/main.rs:6:12
  |
6 |     counts.sort_by(|a, b| b.1.cmp(&a.1));
  |            ^^^^^^^ method not found in ${'`'}HashMap<&str, u32>${'`'}
~~~

A hash map places entries by their hash, so it has nothing to sort. Move them out with ~counts.into_iter().collect()~ and sort that list of pairs. ~into_iter~ hands over owned keys, so nothing is cloned.

Without a tie rule, equal counts would keep the map's random order, and your output would differ between runs.

~sort_by~ changes the list in place and returns nothing, so the list must be ~mut~. Keep the sort on its own line, and start a new chain afterwards if you want to keep only part of each pair.`,
task: ['The depot screen ranks couriers by parcels delivered', '`ranking` returns the names, most deliveries first, with ties from A to Z'],
starter: String.raw`use std::collections::HashMap;

fn ranking(done: HashMap<String, u32>) -> Vec<String> {
    let list: Vec<(String, u32)> = done.into_iter().collect();
    list.into_iter().map(|(name, _)| name).collect()
}

fn main() {
    let mut done = HashMap::new();
    done.insert(String::from("Bo"), 4);
    done.insert(String::from("Ann"), 4);
    done.insert(String::from("Cy"), 9);
    println!("{:?}", ranking(done));
}
`,
expected: '["Cy", "Ann", "Bo"]',
tests: String.raw`fn map(rows: &[(&str, u32)]) -> HashMap<String, u32> {
    rows.iter().map(|&(n, c)| (n.to_string(), c)).collect()
}

#[test]
fn most_deliveries_first() {
    assert_eq!(ranking(map(&[("a", 1), ("b", 3), ("c", 2)])), vec!["b", "c", "a"]);
}

#[test]
fn ties_are_alphabetical() {
    let rows = [("f", 1), ("e", 1), ("d", 1), ("c", 1), ("b", 1), ("a", 1)];
    assert_eq!(ranking(map(&rows)), vec!["a", "b", "c", "d", "e", "f"]);
}

#[test]
fn nobody_yet() {
    assert!(ranking(map(&[])).is_empty());
}`,
solution: String.raw`use std::collections::HashMap;

fn ranking(done: HashMap<String, u32>) -> Vec<String> {
    let mut list: Vec<(String, u32)> = done.into_iter().collect();
    list.sort_by(|a, b| b.1.cmp(&a.1).then_with(|| a.0.cmp(&b.0)));
    list.into_iter().map(|(name, _)| name).collect()
}

fn main() {
    let mut done = HashMap::new();
    done.insert(String::from("Bo"), 4);
    done.insert(String::from("Ann"), 4);
    done.insert(String::from("Cy"), 9);
    println!("{:?}", ranking(done));
}
`,
hint: 'Sort the pairs before you drop the counts. Compare the counts first, then the names.',
wrong: [['b.1.cmp(&a.1)', 'a.1.cmp(&b.1)'], ['.then_with(|| a.0.cmp(&b.0))', '']],
snippets: [
{ compiles: true, stdout: '[("d", 2), ("a", 1), ("b", 1)]', code: String.raw`fn main() {
    let mut list = vec![("b", 1), ("d", 2), ("a", 1)];
    list.sort_by(|a, b| b.1.cmp(&a.1).then_with(|| a.0.cmp(&b.0)));
    println!("{list:?}");
}` },
{ compiles: false, errorCode: 'E0599', code: String.raw`use std::collections::HashMap;

fn main() {
    let mut counts: HashMap<&str, u32> = HashMap::new();
    counts.insert("go", 2);
    counts.sort_by(|a, b| b.1.cmp(&a.1));
}` }] },

{ id: 'float-order', bin: 'ch08_23_float_order', title: 'Why floats will not sort', type: 'code', kind: 'step', difficulty: 5,
tip: "Avoid `==` on computed floats. Two routes to the same answer can differ in the last digits, so ask if the difference is small enough. Source: Clippy documentation, float_cmp.",
body: String.raw`Distances and temperatures arrive as ~f64~, and the obvious call is refused:

~~~rust
fn main() {
    let mut km: Vec<f64> = vec![2.5, 0.8, 4.0];
    km.sort();
    println!("{km:?}");
}
~~~

~~~text
error[E0277]: the trait bound ${'`'}f64: Ord${'`'} is not satisfied
 --> src/main.rs:3:8
  |
3 |     km.sort();
  |        ^^^^ the trait ${'`'}Ord${'`'} is not implemented for ${'`'}f64${'`'}
...
~~~

~sort~ needs ~Ord~, a promise that any two values can be put in order. Floats cannot make it because of ~NaN~, "not a number", which you get from ~0.0 / 0.0~. ~NaN~ is not smaller than, larger than or equal to any number, itself included. So ~a.partial_cmp(&b)~ on floats returns an ~Option~, and it is ~None~ when a ~NaN~ is involved.

For sorting, use ~total_cmp~. It puts every ~f64~ in one fixed order, so it fits ~sort_by~:

~~~rust
fn main() {
    let mut km: Vec<f64> = vec![2.5, 0.8, 4.0];
    km.sort_by(|a, b| a.total_cmp(b));
    println!("{km:?}"); // [0.8, 2.5, 4.0]
}
~~~

A ~NaN~ with a positive sign sorts after every number and one with a negative sign before, so check your data if ~NaN~ should not be there.

The same missing ~Ord~ stops ~f64~ from being a key of a ~BTreeMap~. For money and weights, whole numbers such as cents and grams avoid the question.`,
task: ['The route planner shows the longest legs first', 'Make `longest_first` compile and sort the distances from large to small'],
starterError: 'E0277',
starter: String.raw`fn longest_first(km: &mut [f64]) {
    km.sort();
}

fn main() {
    let mut km = [2.5, 0.8, 4.0];
    longest_first(&mut km);
    println!("{km:?}");
}
`,
expected: '[4.0, 2.5, 0.8]',
tests: String.raw`#[test]
fn large_to_small() {
    let mut km = [2.5, 0.8, 4.0, 2.25];
    longest_first(&mut km);
    assert_eq!(km, [4.0, 2.5, 2.25, 0.8]);
}

#[test]
fn keeps_repeated_distances() {
    let mut km = [1.5, 3.0, 1.5];
    longest_first(&mut km);
    assert_eq!(km, [3.0, 1.5, 1.5]);
}`,
solution: String.raw`fn longest_first(km: &mut [f64]) {
    km.sort_by(|a, b| b.total_cmp(a));
}

fn main() {
    let mut km = [2.5, 0.8, 4.0];
    longest_first(&mut km);
    println!("{km:?}");
}
`,
hint: 'Give `sort_by` a comparison that works for floats, and think about which argument goes first for a descending order.',
wrong: [['b.total_cmp(a)', 'a.total_cmp(b)'], ['km.sort_by(|a, b| b.total_cmp(a));', 'km.reverse();']],
snippets: [
{ compiles: false, errorCode: 'E0277', code: String.raw`fn main() {
    let mut km: Vec<f64> = vec![2.5, 0.8, 4.0];
    km.sort();
    println!("{km:?}");
}` },
{ compiles: true, stdout: '[0.8, 2.5, 4.0]', code: String.raw`fn main() {
    let mut km: Vec<f64> = vec![2.5, 0.8, 4.0];
    km.sort_by(|a, b| a.total_cmp(b));
    println!("{km:?}");
}` }] },

{ id: 'heap', bin: 'ch08_24_heap', title: 'Always the biggest next', type: 'code', kind: 'step', difficulty: 5,
body: String.raw`Jobs keep arriving, and each time a worker is free you want the most urgent one. Sorting the whole list after every arrival repeats most of the work.

~BinaryHeap<T>~ keeps just enough order to hand you the largest item. ~push~ adds one, ~peek~ looks at the largest, and ~pop~ removes it. A push or a pop takes a number of steps that grows with the logarithm of the size, so a heap a thousand times larger needs only a few more.

~~~rust
use std::collections::BinaryHeap;

fn main() {
    let mut heap = BinaryHeap::new();
    heap.push(2);
    heap.push(9);
    heap.push(5);
    println!("{:?} {:?}", heap.pop(), heap.pop()); // Some(9) Some(5)
}
~~~

For the smallest first, wrap each item in ~Reverse~, which turns comparisons around:

~~~rust
use std::cmp::Reverse;
use std::collections::BinaryHeap;

fn main() {
    let mut heap = BinaryHeap::new();
    heap.push(Reverse(9));
    heap.push(Reverse(2));
    if let Some(Reverse(n)) = heap.pop() {
        println!("{n}"); // 2
    }
}
~~~

A loop over ~heap.iter()~ visits the items in no promised order. Only ~pop~ and ~peek~ respect the ranking.

Use a heap when arrivals and removals are mixed. If all items are there at the start and you want them all in order, one sort of a ~Vec~ is simpler.`,
task: ['Each parcel has a promised delivery hour, and a free van takes the earliest one that is waiting', '`dispatch` reads events in order: `Some(hour)` is a parcel arriving, `None` is a van leaving', 'Return the hour each van took. A van that finds nothing adds nothing'],
starter: String.raw`use std::collections::BinaryHeap;

fn dispatch(events: &[Option<u32>]) -> Vec<u32> {
    let mut waiting = BinaryHeap::new();
    let mut taken = Vec::new();
    for &event in events {
        match event {
            Some(hour) => waiting.push(hour),
            None => {
                if let Some(hour) = waiting.pop() {
                    taken.push(hour);
                }
            }
        }
    }
    taken
}

fn main() {
    println!("{:?}", dispatch(&[Some(15), Some(9), Some(12), None, Some(8), None]));
}
`,
expected: '[9, 8]',
tests: String.raw`#[test]
fn earliest_first_as_parcels_arrive() {
    let got = dispatch(&[Some(15), Some(9), Some(12), None, Some(8), None, None]);
    assert_eq!(got, vec![9, 8, 12]);
}

#[test]
fn two_parcels_may_share_an_hour() {
    assert_eq!(dispatch(&[Some(10), Some(10), None, None]), vec![10, 10]);
}

#[test]
fn an_early_van_takes_nothing() {
    assert_eq!(dispatch(&[None, Some(11), None, None]), vec![11]);
}`,
solution: String.raw`use std::cmp::Reverse;
use std::collections::BinaryHeap;

fn dispatch(events: &[Option<u32>]) -> Vec<u32> {
    let mut waiting = BinaryHeap::new();
    let mut taken = Vec::new();
    for &event in events {
        match event {
            Some(hour) => waiting.push(Reverse(hour)),
            None => {
                if let Some(Reverse(hour)) = waiting.pop() {
                    taken.push(hour);
                }
            }
        }
    }
    taken
}

fn main() {
    println!("{:?}", dispatch(&[Some(15), Some(9), Some(12), None, Some(8), None]));
}
`,
hint: 'The heap gives the largest value first. Wrap the hours so that an early hour counts as large, and unwrap them on the way out.',
wrong: [['if let Some(Reverse(hour)) = waiting.pop()', 'if let Some(&Reverse(hour)) = waiting.peek()']],
snippets: [
{ compiles: true, stdout: 'Some(9) Some(5)', code: String.raw`use std::collections::BinaryHeap;

fn main() {
    let mut heap = BinaryHeap::new();
    heap.push(2);
    heap.push(9);
    heap.push(5);
    println!("{:?} {:?}", heap.pop(), heap.pop());
}` },
{ compiles: true, stdout: '2', code: String.raw`use std::cmp::Reverse;
use std::collections::BinaryHeap;

fn main() {
    let mut heap = BinaryHeap::new();
    heap.push(Reverse(9));
    heap.push(Reverse(2));
    if let Some(Reverse(n)) = heap.pop() {
        println!("{n}");
    }
}` }] },

{ id: 'choose-collection', bin: 'ch08_25_choose_collection', title: 'Picking a collection', type: 'quiz', kind: 'step', difficulty: 5,
body: String.raw`Start from the question your code asks most often, and pick the collection that answers it directly.

| The job | Collection |
| --- | --- |
| items in the order you added them, read by position | ~Vec~ |
| last in, first out | ~Vec~ |
| first in, first out, or work at both ends | ~VecDeque~ |
| find a value by its key | ~HashMap~ |
| the same, with keys kept in order or taken by range | ~BTreeMap~ |
| "have I seen this?" | ~HashSet~ |
| the same, listed in order | ~BTreeSet~ |
| always take the largest next | ~BinaryHeap~ |

When nothing in the table stands out, use a ~Vec~. The documentation of the standard library gives the same advice: ~Vec~ and ~HashMap~ cover most needs. A short list that you search from end to end is often fine, and it is the simplest thing to read.

The common mistake is to force one collection into every job. A ~Vec~ used as a queue shifts its items on every removal from the front. A ~Vec~ used as a lookup table walks the list on every search. A ~HashMap~ whose keys you collect and sort before each report would rather be a ~BTreeMap~.

You may also need two at once. A ~VecDeque~ can hold the waiting parcels in order, while a ~HashSet~ remembers which codes are already in the line. Then you must update both together, so keep them inside one struct and change them only through its methods.

> Remember: choose by the operation you do most.`,
question: 'Support tickets arrive all day, and an agent always takes the one with the highest priority number. Which collection fits?',
options: ['`VecDeque`', '`BinaryHeap`', '`HashSet`', '`HashMap`'],
answer: 1,
explain: 'A heap takes new items at any time and gives the largest one back without sorting everything again.',
why: ['A queue hands out tickets by arrival, not by priority.', null, 'A set has no order and cannot say which item is largest.', 'Finding the largest key means looking at every entry.'],
more: [
{ question: 'A report lists parcels per delivery date, oldest first, and often asks for one week. What do you use?', options: ['`HashMap`', '`BinaryHeap`', '`BTreeMap`', '`VecDeque`'], answer: 2, explain: 'The dates stay sorted, and `range` yields the days of one week.', why: ['The dates would come out in no useful order.', 'A heap only offers its largest item and has no ranges.', null, 'Dates that arrive late would not be in order.'] }] },

{ id: 'task-words', bin: 'ch08_17_common_words', title: 'The most common words', type: 'code', kind: 'step', difficulty: 6,
body: String.raw`Pim wants to see which words come up most in support messages. The steps are simple to say: clean, count, sort, cut. Each has one detail that goes wrong if you skip it.

~split_whitespace~ yields the pieces between spaces. ~trim_matches~ strips characters from both ends while a test holds, and ~to_lowercase~ makes ~Van~ equal to ~van~:

~~~rust
fn main() {
    let words: Vec<String> = "Go, go!  Stop."
        .split_whitespace()
        .map(|w| w.trim_matches(|c: char| !c.is_alphanumeric()).to_lowercase())
        .collect();
    println!("{words:?}"); // ["go", "go", "stop"]
}
~~~

A piece such as ~-~ becomes empty after trimming. Skip it, or it will be counted as a word.

Then count every word into a ~HashMap~ with ~entry~. Turn the map into a ~Vec~ of pairs, because a map has no order to sort. Sort with a tie rule, and cut the list with ~truncate~.

A short input with a tie and a lone dash checks all the rules at once. Because the sort has a tie rule, the expected list is exact, and a test can compare it with ~assert_eq!~. Without that rule, a test could pass on your machine and fail on the next run.`,
task: ['`top_words(text, n)` returns up to `n` pairs of word and count', 'Ignore case and punctuation at the ends, and skip empty words', 'Highest count first, ties from A to Z'],
starter: String.raw`use std::collections::HashMap;

fn top_words(text: &str, n: usize) -> Vec<(String, u32)> {
    Vec::new()
}

fn main() {
    for (word, count) in top_words("Van late. The van is LATE - very late!", 2) {
        println!("{word} {count}");
    }
}
`,
expected: 'late 3\nvan 2',
tests: String.raw`fn pair(w: &str, c: u32) -> (String, u32) {
    (w.to_string(), c)
}

#[test]
fn ignores_case_and_punctuation() {
    assert_eq!(top_words("Go, go! GO.", 5), vec![pair("go", 3)]);
}

#[test]
fn ties_are_alphabetical() {
    let got = top_words("d c b a d", 3);
    assert_eq!(got, vec![pair("d", 2), pair("a", 1), pair("b", 1)]);
}

#[test]
fn skips_bare_punctuation() {
    assert_eq!(top_words("- hi -", 5), vec![pair("hi", 1)]);
}`,
solution: String.raw`use std::collections::HashMap;

fn top_words(text: &str, n: usize) -> Vec<(String, u32)> {
    let mut counts = HashMap::new();
    for raw in text.split_whitespace() {
        let word = raw.trim_matches(|c: char| !c.is_alphanumeric()).to_lowercase();
        if !word.is_empty() {
            *counts.entry(word).or_insert(0) += 1;
        }
    }
    let mut list: Vec<(String, u32)> = counts.into_iter().collect();
    list.sort_by(|a, b| b.1.cmp(&a.1).then_with(|| a.0.cmp(&b.0)));
    list.truncate(n);
    list
}

fn main() {
    for (word, count) in top_words("Van late. The van is LATE - very late!", 2) {
        println!("{word} {count}");
    }
}
`,
hint: 'Count, then collect the pairs, sort them and cut the list.',
wrong: [['if !word.is_empty()', 'if true']],
snippets: [
{ compiles: true, stdout: '["go", "go", "stop"]', code: String.raw`fn main() {
    let words: Vec<String> = "Go, go!  Stop."
        .split_whitespace()
        .map(|w| w.trim_matches(|c: char| !c.is_alphanumeric()).to_lowercase())
        .collect();
    println!("{words:?}");
}` }] }
],

challenges: [
{ id: 'load-vans', bin: 'ch08_18_load_vans', title: 'Load the vans', type: 'code', kind: 'challenge', difficulty: 6,
body: String.raw`Mara loads parcels into vans in the order they arrive. A van takes parcels until the next one would push it over ~limit~ grams, and then the next van starts. A parcel heavier than the limit goes to no van and is listed apart.

Your job is to write ~load~. It returns the vans, each with its weights in order, and the refused weights in order. No van is empty.

~~~rust
fn load(weights: &[u32], limit: u32) -> (Vec<Vec<u32>>, Vec<u32>)
~~~

~~~text
[4, 5, 3, 12, 6], limit 10
  vans:    [[4, 5], [3, 6]]
  refused: [12]
~~~

A refused parcel does not close the van that is being loaded.`,
starter: String.raw`fn load(weights: &[u32], limit: u32) -> (Vec<Vec<u32>>, Vec<u32>) {
    todo!()
}

fn main() {
    println!("{:?}", load(&[4, 5, 3, 12, 6], 10));
}
`,
tests: String.raw`#[test]
fn follows_the_example() {
    assert_eq!(load(&[4, 5, 3, 12, 6], 10), (vec![vec![4, 5], vec![3, 6]], vec![12]));
}

#[test]
fn may_fill_a_van_exactly() {
    assert_eq!(load(&[6, 4, 1], 10).0, vec![vec![6, 4], vec![1]]);
}

#[test]
fn a_parcel_at_the_limit_fits() {
    assert_eq!(load(&[10], 10), (vec![vec![10]], vec![]));
}

#[test]
fn does_not_go_back_to_an_earlier_van() {
    assert_eq!(load(&[8, 5, 2], 10).0, vec![vec![8], vec![5, 2]]);
}

#[test]
fn refused_parcels_make_no_empty_van() {
    assert_eq!(load(&[11, 20], 10), (vec![], vec![11, 20]));
}

#[test]
fn no_parcels() {
    assert_eq!(load(&[], 10), (vec![], vec![]));
}`,
solution: String.raw`fn load(weights: &[u32], limit: u32) -> (Vec<Vec<u32>>, Vec<u32>) {
    let mut vans = Vec::new();
    let mut refused = Vec::new();
    let mut van = Vec::new();
    let mut used = 0;
    for &grams in weights {
        if grams > limit {
            refused.push(grams);
            continue;
        }
        if used + grams > limit {
            vans.push(van);
            van = Vec::new();
            used = 0;
        }
        used += grams;
        van.push(grams);
    }
    if !van.is_empty() {
        vans.push(van);
    }
    (vans, refused)
}

fn main() {
    println!("{:?}", load(&[4, 5, 3, 12, 6], 10));
}
`,
hint: 'Keep the current van and its weight. Push it when the next parcel does not fit, and once more at the end.',
wrong: [['used + grams > limit', 'used + grams >= limit'], ['if !van.is_empty() {', 'if true {']] },

{ id: 'top-customers', bin: 'ch08_19_top_customers', title: 'The biggest customers', type: 'code', kind: 'challenge', difficulty: 7,
body: String.raw`Idris has payment lines such as ~ada:250~, a customer and an amount in cents, and wants the biggest payers.

Your job is to write ~top~. It adds up the cents per customer and returns at most ~n~ pairs, largest total first, ties from A to Z. A line without ~:~ or with a bad number fails the whole call. The error is the number of the first bad line, counted from 1. ~iter().enumerate()~ gives each item with its index from 0.

~~~rust
fn top(lines: &[&str], n: usize) -> Result<Vec<(String, u64)>, usize>
~~~

~~~text
["bo:5", "ada:250", "bo:300"], 2  Ok([("bo", 305), ("ada", 250)])
["bo:5", "ada"], 2                Err(2)
~~~`,
starter: String.raw`use std::collections::HashMap;

fn top(lines: &[&str], n: usize) -> Result<Vec<(String, u64)>, usize> {
    todo!()
}

fn main() {
    println!("{:?}", top(&["bo:5", "ada:250", "bo:300"], 2));
}
`,
tests: String.raw`fn pair(w: &str, c: u64) -> (String, u64) {
    (w.to_string(), c)
}

#[test]
fn adds_up_each_customer() {
    let got = top(&["bo:5", "ada:250", "bo:300"], 2);
    assert_eq!(got, Ok(vec![pair("bo", 305), pair("ada", 250)]));
}

#[test]
fn cuts_to_n() {
    assert_eq!(top(&["a:1", "b:2", "c:3"], 1), Ok(vec![pair("c", 3)]));
}

#[test]
fn ties_are_alphabetical() {
    let got = top(&["f:1", "e:1", "d:1", "c:1", "b:1", "a:1"], 3);
    assert_eq!(got, Ok(vec![pair("a", 1), pair("b", 1), pair("c", 1)]));
}

#[test]
fn a_missing_colon_names_the_line() {
    assert_eq!(top(&["bo:5", "ada"], 2), Err(2));
}

#[test]
fn a_bad_number_names_the_first_bad_line() {
    assert_eq!(top(&["bo:x", "ada"], 2), Err(1));
    assert_eq!(top(&["bo:1", "bo:2", "bo:-3"], 0), Err(3));
}

#[test]
fn no_lines() {
    assert_eq!(top(&[], 3), Ok(vec![]));
}`,
solution: String.raw`use std::collections::HashMap;

fn top(lines: &[&str], n: usize) -> Result<Vec<(String, u64)>, usize> {
    let mut totals: HashMap<String, u64> = HashMap::new();
    for (i, line) in lines.iter().enumerate() {
        let (name, cents) = line.split_once(':').ok_or(i + 1)?;
        let cents: u64 = cents.parse().map_err(|_| i + 1)?;
        *totals.entry(name.to_string()).or_insert(0) += cents;
    }
    let mut list: Vec<(String, u64)> = totals.into_iter().collect();
    list.sort_by(|a, b| b.1.cmp(&a.1).then_with(|| a.0.cmp(&b.0)));
    list.truncate(n);
    Ok(list)
}

fn main() {
    println!("{:?}", top(&["bo:5", "ada:250", "bo:300"], 2));
}
`,
hint: 'Total first in a map, turning each failure into the line number. Then sort the pairs.',
wrong: [['.then_with(|| a.0.cmp(&b.0))', ''], ['*totals.entry(name.to_string()).or_insert(0) += cents;', 'totals.insert(name.to_string(), cents);']] }
]
} satisfies Chapter;
