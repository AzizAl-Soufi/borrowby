<p>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/images/wordmark-dark.png">
    <img src="docs/images/wordmark-light.png" alt="Borrowby" width="220">
  </picture>
</p>

**Learn Rust by writing it.** Borrowby is a free, open source set of Rust courses for people who already program in another language. Each lesson explains one idea in a few short paragraphs, then gives you code to write and tests to pass.

[![Check](https://github.com/AzizAl-Soufi/borrowby/actions/workflows/check.yml/badge.svg)](https://github.com/AzizAl-Soufi/borrowby/actions/workflows/check.yml)
[![Code: MIT](https://img.shields.io/badge/code-MIT-black)](LICENSE)
[![Lessons: CC BY-SA 4.0](https://img.shields.io/badge/lessons-CC_BY--SA_4.0-black)](content/LICENSE.txt)

[Run it](#run-it) | [Courses](#courses) | [Use your own editor](#use-your-own-editor) | [How lessons are checked](#how-lessons-are-checked) | [Contributing](#contributing)

<p>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/images/lesson-dark.png">
    <img src="docs/images/lesson-light.png" alt="A lesson about error E0382. The explanation is on the left. On the right, the code editor shows a solution that passed its test.">
  </picture>
</p>

## Run it

Use Borrowby at [azizal-soufi.github.io/borrowby](https://azizal-soufi.github.io/borrowby/), or run it on your own computer. For that you need [Node.js](https://nodejs.org) 22.18 or newer.

```sh
git clone https://github.com/AzizAl-Soufi/borrowby.git
cd borrowby
npm ci
npm run dev
```

Then open <http://localhost:3000> and choose a course.

You don't have to install Rust. Run and Submit send your code to the public [Rust Playground](https://play.rust-lang.org), so they need an internet connection. [PRIVACY.md](PRIVACY.md) says what is sent.

## Courses

### Learn Rust

An optional intro and 20 chapters, with 371 steps and 40 challenges in total. You join Crateline, a small parcel delivery company that is moving its backend to Rust, and work through tickets from the depot, billing, the courier app and support.

| Level | Chapters |
| --- | --- |
| **Beginner** | First steps, Functions and control flow, Ownership, Borrowing, Structs and methods |
| **Intermediate** | Enums and matching, Errors, Collections and iterators, Traits and generics, Lifetimes and smart pointers, Modules, tests and concurrency, and a key-value store as a project |
| **Advanced** | Advanced traits, Ownership tools in depth, Macros, Unsafe Rust, Async from the inside, Concurrency in depth, Performance and API design, and a concurrent store as a project |

<p>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/images/chapters-dark.png">
    <img src="docs/images/chapters-light.png" alt="The five chapters of the beginner level, each with its lesson count and progress.">
  </picture>
</p>

### Build a parcel tracking CLI

A guided project for after the course. In 14 steps and 2 challenges you build a command-line tool that keeps parcels in a JSON file, with [clap](https://crates.io/crates/clap), [serde](https://crates.io/crates/serde), [thiserror](https://crates.io/crates/thiserror) and [csv](https://crates.io/crates/csv).

### HTTP From the Socket Up

A course for after Learn Rust. You write an HTTP/1.1 server on plain TCP with only the standard library, following [RFC 9110](https://www.rfc-editor.org/rfc/rfc9110) and [RFC 9112](https://www.rfc-editor.org/rfc/rfc9112). Seven of eight planned chapters are ready, with 85 steps and 14 challenges: Bytes on a connection, A request as a Rust type, Bodies with a known end, Answers, Bodies of unknown length, Open connections, and Input you cannot trust.

## How a lesson works

- **Steps** teach one idea each, mostly with a coding task and sometimes with a quiz.
- **Challenges** come at the end of each chapter after the intro. They give you a specification and tests, and the hint opens after two failed tries.
- **Run** shows what your program prints. **Submit** runs the tests.
- **Hints and solutions** are there when you are stuck. Opening the solution first halves the XP of that task.
- **XP, gems, daily quests and streaks** track your practice. No lesson is ever locked.

Your progress and code are saved in your browser. There are no accounts. Export and Import, at the bottom of the home page, move your progress to another browser or computer.

## Use your own editor

Every coding task is also a Rust file with its tests, so you can solve it in the editor you already use. This needs [Rust](https://rustup.rs).

```sh
cd exercises
cargo test --bin ch03_05_use_after_move
```

Open the file with the same name in `exercises/src/bin`, and repeat the command until the tests pass. The guided project has its own package in `projects/parcel-cli`, and the HTTP course has one in `projects/http`. Unsolved files fail on purpose, and code is not synced between the files and the browser.

## How lessons are checked

`npm run verify` compiles the course with your local Rust compiler. It fails if:

- a solution doesn't pass its tests, or compiles with warnings
- a starter already passes, or fails with a different error than the lesson describes
- the tests accept one of the typical wrong answers listed for the task
- a compiler message quoted in a lesson isn't what the compiler prints

The [Check workflow](.github/workflows/check.yml) runs this with the latest stable Rust on every pull request.

## Contributing

Found a mistake, an unclear sentence or a test that accepts a wrong answer? [Open an issue](https://github.com/AzizAl-Soufi/borrowby/issues/new/choose). To change something yourself, start with the contributing guide.

| Document | Read it to |
| --- | --- |
| [Contributing](CONTRIBUTING.md) | set up the project, run the checks and open a pull request |
| [Architecture](docs/architecture.md) | find your way around the code |
| [Writing lessons](docs/writing-lessons.md) | write or change a lesson |
| [Changelog](CHANGELOG.md) | see what changed in each version |
| [Security](SECURITY.md) | report a vulnerability privately |
| [Code of conduct](CODE_OF_CONDUCT.md) | know what is expected of everyone here |

## Licence

Copyright (c) 2026 Aziz Al-Soufi.

| Part | Licence |
| --- | --- |
| Lessons in `content/` | [CC BY-SA 4.0](content/LICENSE.txt). The Rust code in them is also under MIT. |
| All other code, exercises and projects | [MIT](LICENSE) |
| Geist fonts, Lucide icons | Their own licences, in [`fonts/`](fonts) |
| npm packages in the built site | [Third-party notices](THIRD-PARTY-NOTICES.txt) |

Compiler messages quoted in the lessons come from the Rust compiler, which is licensed under MIT or Apache-2.0.

Borrowby is an independent project. It is not affiliated with or endorsed by the Rust Foundation or the Rust Project.
