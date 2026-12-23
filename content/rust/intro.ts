import type { Chapter } from '../../src/lib/course/types.ts';

export default {
id: 'intro', title: 'Before you start', summary: 'What Rust is good at, how the lessons work and how to set up your computer.',
optional: true,
lessons: [

{ id: 'run-it', bin: 'intro_01_run_it', title: 'Change a running program', type: 'code', kind: 'step', difficulty: 1,
body: String.raw`This is a complete Rust program, and the editor holds one much like it:

~~~rust
fn main() {
    let boxes = 12;
    let per_van = 5;
    println!("{} full vans", boxes / per_van);
}
~~~

It prints ~2 full vans~. You don't have to understand every sign yet, because the coming lessons take them one at a time. This lesson is about the page you are looking at.

The text explains one idea, and the task sits below it. The editor is next to the text on a computer and below it on a phone.

- **Run** compiles your code and shows what it prints. Use it as often as you like, because it never counts as a try.
- **Submit** also runs a few tests on your code. When they pass, the lesson is done.
- **Hint** points you in the right direction and costs nothing.
- **Solution** shows one way to do it, for half the XP.
- **Reset** brings back the code you started with.

Run and Submit send your code to the public Rust Playground, which compiles it and returns the result. So you need an internet connection, and you should not paste secrets or code from work.

What you type is saved in this browser. You can leave in the middle of a task and find it unchanged later.

> Remember: Run to look, and Submit to check.`,
task: ['Press Run and read the output', 'The depot has 40 boxes today, so change the number in `boxes`', 'Press Run again, then Submit'],
starter: String.raw`fn boxes() -> u32 {
    12
}

fn main() {
    println!("{} boxes to load", boxes());
}
`,
expected: '40 boxes to load',
tests: String.raw`#[test]
fn counts_todays_boxes() {
    assert_eq!(boxes(), 40);
}`,
solution: String.raw`fn boxes() -> u32 {
    40
}

fn main() {
    println!("{} boxes to load", boxes());
}
`,
hint: 'Only the number on the second line changes.',
wrong: [['40', '4']],
snippets: [
{ compiles: true, stdout: '2 full vans', code: String.raw`fn main() {
    let boxes = 12;
    let per_van = 5;
    println!("{} full vans", boxes / per_van);
}` }] },

{ id: 'why-rust', bin: 'intro_02_why_rust', title: 'Why learn Rust', type: 'quiz', kind: 'step', difficulty: 1,
body: String.raw`Most languages make you choose. C and C++ give you speed and control over memory, and leave you to free it at the right moment. Java, Go, Python and JavaScript manage memory for you, with a runtime that works while your program does.

Rust takes a third way. Every value has one owner, and the compiler adds the cleanup at the point where that owner goes out of scope. No garbage collector runs beside your program, and you don't free memory by hand.

The same checks rule out whole groups of bugs before the program starts:

- using memory after it was freed
- two threads changing the same data without coordination
- forgetting that a value may be missing

Code marked ~unsafe~ can step around some of these checks. Most programs need little or none of it.

This makes Rust a good fit for command line tools, network services, embedded devices and parts of other programs that must be fast. Android includes Rust code, and the Linux kernel accepts it.

You pay for this in two ways. The compiler rejects programs that other languages would let you run, so the first weeks feel slow. Larger projects also take a while to compile. For a short script that you use once, Python is often the better tool.

What you learn also helps elsewhere. After Rust, you notice in any language who owns a value and who may change it.

> Remember: Rust moves many mistakes from the running program to the compiler.`,
question: 'How does Rust free memory that a program no longer needs?',
options: ['A garbage collector looks for it while the program runs', 'You call a function to free it', 'The compiler adds the cleanup where the owner of a value goes out of scope', 'It is kept until the program ends'],
answer: 2,
explain: 'The place is known at compile time, so nothing has to search for unused memory later.',
why: ['Rust has no garbage collector.', 'That is the way of C. In Rust you rarely do it yourself.', null, 'A long-running service would then use more and more memory.'],
more: [
{ question: 'For which job is Rust the weakest choice?',
options: ['A network service that must answer fast', 'A script that renames ten files once', 'A command line tool for many users', 'Code for a small device with little memory'],
answer: 1,
explain: 'For a small job that you do once, the time you spend writing it matters most, and a scripting language is quicker there.',
why: ['Speed without garbage collection pauses suits a service.', null, 'Users get one executable and need no runtime.', 'Rust can work without a runtime and gives you control over memory.'] }] },

{ id: 'compiler-helps', bin: 'intro_03_compiler_helps', title: 'Let the compiler find it', type: 'code', kind: 'step', difficulty: 2,
body: String.raw`Your team adds a third size of box. Somewhere in the code, a function still knows only two. In many languages you find out when a customer does. Here is what Rust does:

~~~rust
enum Size {
    Small,
    Large,
    Huge,
}

fn price(size: Size) -> u32 {
    match size {
        Size::Small => 4,
        Size::Large => 9,
    }
}

fn main() {
    println!("{}", price(Size::Huge));
}
~~~

~~~text
error[E0004]: non-exhaustive patterns: ${'`'}Size::Huge${'`'} not covered
  --> src/main.rs:8:11
   |
 8 |     match size {
   |           ^^^^ pattern ${'`'}Size::Huge${'`'} not covered
   |
...
~~~

~enum~ lists the values that a ~Size~ can have. ~match~ picks the line for the value it gets, much like ~switch~ in other languages. The difference is that a ~match~ must handle every value. The program does not start until it does.

The message names the missing value and the line. So you can add a value to the list, compile, and let the errors show you each place that needs a decision.

Many tasks in this course work like that. You get code that does not compile, read the message and repair it. An error from the compiler is part of the work and no sign that you failed.

Enums get a whole chapter later. For now, copying the shape of the lines above is enough.

> Remember: the compiler tells you what you forgot, and where.`,
task: ['The depot got a new kind of vehicle, and the program no longer compiles', 'Press Run and read which value is missing', 'Add a line for it: a bike carries 3 parcels'],
starterError: 'E0004',
starter: String.raw`enum Vehicle {
    Van,
    Truck,
    Bike,
}

fn capacity(vehicle: Vehicle) -> u32 {
    match vehicle {
        Vehicle::Van => 80,
        Vehicle::Truck => 400,
    }
}

fn main() {
    println!("{}", capacity(Vehicle::Van));
    println!("{}", capacity(Vehicle::Truck));
    println!("{}", capacity(Vehicle::Bike));
}
`,
expected: '80\n400\n3',
tests: String.raw`#[test]
fn a_bike_carries_three() {
    assert_eq!(capacity(Vehicle::Bike), 3);
}

#[test]
fn the_others_stay_the_same() {
    assert_eq!(capacity(Vehicle::Van), 80);
    assert_eq!(capacity(Vehicle::Truck), 400);
}`,
solution: String.raw`enum Vehicle {
    Van,
    Truck,
    Bike,
}

fn capacity(vehicle: Vehicle) -> u32 {
    match vehicle {
        Vehicle::Van => 80,
        Vehicle::Truck => 400,
        Vehicle::Bike => 3,
    }
}

fn main() {
    println!("{}", capacity(Vehicle::Van));
    println!("{}", capacity(Vehicle::Truck));
    println!("{}", capacity(Vehicle::Bike));
}
`,
hint: 'The new line has the same shape as the two above it, with the missing value in front and 3 at the end.',
wrong: [['Vehicle::Bike => 3', '_ => 80'], ['        Vehicle::Bike => 3,\n', '']],
snippets: [
{ compiles: false, errorCode: 'E0004', code: String.raw`enum Size {
    Small,
    Large,
    Huge,
}

fn price(size: Size) -> u32 {
    match size {
        Size::Small => 4,
        Size::Large => 9,
    }
}

fn main() {
    println!("{}", price(Size::Huge));
}` }] },

{ id: 'xp-and-quests', bin: 'intro_04_xp_and_quests', title: 'XP, gems and quests', type: 'quiz', kind: 'step', difficulty: 1,
body: String.raw`Each chapter is a row of short steps. A step teaches one idea and ends with a code task or a quiz. In the main chapters, two challenges follow. They teach nothing new and ask you to combine what you know.

No lesson is locked. You can skip this intro, jump to a later chapter or come back to an old one.

| You get | For |
| --- | --- |
| XP | every lesson you finish, more for a harder one |
| a new level | every 100 XP |
| gems | challenges, quests and finished chapters |
| a longer day streak | finishing at least one lesson that day |

A failed Submit costs no XP, and you can try again as often as you need. Only opening the solution before you pass lowers the reward, to half. The app also counts how many lessons in a row you pass on the first try.

Three **daily quests** arrive at midnight, such as finishing three steps. Each chapter has a quest of its own as well.

Gems buy a **streak freeze** for 30 gems. It covers one day that you miss, and you can hold two. That is the only thing gems are for, so you lose nothing if you ignore them.

There is no account. Your progress lives in this browser, and clearing the browser data deletes it. Export, at the bottom of the home page, saves it to a file that you can import again.

> Remember: a failed try is free, and Export is your backup.`,
question: 'You submit a task three times before it passes, and you never open the solution. How much XP do you get?',
options: ['None', 'Half', 'A third', 'All of it'],
answer: 3,
explain: 'Failed tries do not lower the XP. They only end your run of first tries.',
why: ['A passed lesson always pays XP.', 'Half is for opening the solution first.', 'The number of tries does not change the reward.', null],
more: [
{ question: 'You want to continue on another computer. What do you do?',
options: ['Sign in there', 'Export your progress and import it there', 'Nothing, because it syncs by itself', 'Start again, because it cannot be moved'],
answer: 1,
explain: 'The progress is stored in one browser. The exported file carries it to the next.',
why: ['The course has no accounts.', null, 'Nothing about your progress is stored on a server.', 'Export and Import exist for this.'] }] },

{ id: 'install', bin: 'intro_05_install', title: 'Rust on your own computer', type: 'quiz', kind: 'step', difficulty: 1,
body: String.raw`You can finish the course in the browser, so this step can wait. Install Rust when you want your own editor, work without a connection or start a project of your own.

The official installer is **rustup**. On macOS and Linux, run this in a terminal and follow the instructions on the screen:

~~~sh
curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh
~~~

On Windows, download ~rustup-init.exe~ from ~rust-lang.org/tools/install~ and start it. It may ask you to install the Visual Studio C++ Build Tools as well.

Then open a new terminal and check the result:

~~~sh
rustc --version
cargo --version
~~~

Both should print a version number. If the terminal does not know the command, it probably started before the installation, so open another one.

Rust also needs a **linker**, a program that joins the compiled parts into one file. Most computers of developers have one. If you see an error about it, ~xcode-select --install~ adds one on macOS, and the ~build-essential~ package does on Ubuntu.

For VS Code, install the extension **rust-analyzer**, published by rust-lang. It shows errors and types while you type.

If you have a copy of the course repository, every code task is also a file in ~exercises/src/bin/~. **Copy test command**, below the editor, gives you the command that tests it. Run it inside the ~exercises~ folder.

> Remember: rustup installs Rust, and ~rustc --version~ tells you that it worked.`,
question: 'You installed Rust, and the terminal that was open the whole time says `rustc: command not found`. What do you try first?',
options: ['Install Rust again', 'Open a new terminal', 'Install a linker', 'Install rust-analyzer'],
answer: 1,
explain: 'A terminal reads the list of program folders when it starts, so an old one does not know the new folder.',
why: ['The installation is probably fine.', null, 'A missing linker shows up later, when you build a program.', 'The extension helps your editor and does not change the terminal.'],
more: [
{ question: 'What do you need to install before you can do the next lesson in the browser?',
options: ['Nothing', 'rustup', 'VS Code', 'A linker'],
answer: 0,
explain: 'The Rust Playground compiles your code, so a browser and a connection are enough.',
why: [null, 'You need it only to compile on your own computer.', 'The page has its own editor.', 'The Playground has everything it needs to build your code.'] }] },
],
challenges: [],
} satisfies Chapter;
