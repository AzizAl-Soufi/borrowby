# Writing lessons

This guide covers the lesson format, the story and the style rules. `npm run verify` enforces most of the format and compiles every piece of Rust code. Use the Ownership chapter, `content/rust/ch03.ts`, as a model.

## Courses

Each folder in `content/` is one course. Its `index.ts` holds the title, the summary and the levels with their chapters. `content/index.ts` lists the published courses in the order of the landing page.

| Field | Meaning |
| --- | --- |
| `id` | The address of the course, `/learn/<id>/` |
| `kind` | `'course'`, or `'project'` for a guided project |
| `emblem` | The figure on its card |
| `folder` | The Cargo package for its exercise files |
| `edition` | The Rust edition of that package |
| `after` | Optional list of courses to take first |

## Chapter files

Each chapter is one file in the folder of its course:

```ts
import type { Chapter } from '../../src/lib/course/types.ts';

export default {
  id, title, summary,
  lessons: [/* steps */],
  challenges: [/* two */],
} satisfies Chapter;
```

A new file also needs an import and an entry in the `index.ts` of its course. An optional chapter is not suggested to learners who are already past it. Chapter ids are unique across all courses, because progress is saved as `chapter/lesson`. The fields are typed in `src/lib/course/types.ts`.

### Fields every lesson has

| Field | Meaning |
| --- | --- |
| `id` | Permanent. Saved progress refers to it, so never change or reuse one. |
| `bin` | Name of the exercise file, `chNN_SS_slug`, starting with the chapter id. `SS` is the position when the lesson was written. Don't renumber it. |
| `title` | Shown in the lesson list |
| `type` | `'code'` or `'quiz'` |
| `kind` | `'step'` or `'challenge'` |
| `difficulty` | 1 to 10. XP is calculated from it. |
| `body` | The text, as a `String.raw` template |
| `snippets` | The proof for every claim about output or errors, described below |
| `tip` | Optional short extra |

### Code lessons

| Field | Meaning |
| --- | --- |
| `task` | List of requirements. Challenges leave it out, because their body is the specification. |
| `starter` | The code the learner begins with. It must not pass the tests. |
| `starterError` | An error code such as `E0382`, or part of a message. Set it when the starter is meant to fail with that error. Without it, the starter must compile and fail a test. |
| `tests` | Rust tests, without the surrounding module |
| `solution` | Must pass the tests and compile without warnings |
| `wrong` | Pairs of `[from, to]` edits that turn the solution into a likely mistake. The tests must reject each one. |
| `expected` | Optional exact output of `main` |
| `hint` | Points at the idea without giving the answer |

### Quiz lessons

A quiz has a `question`, three or four `options`, the index of the right one in `answer`, and an `explain` text. `why` holds one explanation per wrong option and `null` for the right one. `code` is optional and must appear in a snippet. `more` can hold one further question of the same shape.

### Guided projects

A project is a course with `kind: 'project'` and its own Cargo package, such as `content/parcel-cli/`. While lessons are missing, `draft: true` on a chapter lifts the rule about challenges and stops the chapter from paying gems. Pin its crates to the versions on the [Rust Playground](https://play.rust-lang.org), because the Playground compiles the learner's code.

## Text format

- `~x~` marks inline code. Backticks also work in question fields.
- Code blocks start with `~~~rust` or `~~~text`. A `~~~predict` block holds a question, a line with `---`, and the answer.
- Headings use `###`. Lists, tables and `> Remember: ...` work as usual.
- `![caption](fig:key)` inserts a figure from `src/components/figures/`.

## Prove every claim

Each code block that should compile or fail, and each compiler message or panic you quote, needs a matching entry in `snippets`:

```js
{ compiles, code, errorCode, stdout, panics, stderr, warning, release, test }
```

Only `compiles` and `code` are required. Paste messages exactly as `rustc` prints them. You can shorten them with a line of `...`, but keep the line numbers.

## Steps

- Teach one idea. If a step needs two, split it.
- Write 150 to 280 words, not counting code, with one or two short examples. `verify` accepts 130 to 300.
- Follow the text with a task that takes 2 to 8 minutes and uses the idea just taught.
- Use only what this step and earlier ones have covered.
- Vary the tasks: fix an error, complete a function, predict then change, refactor, find a bug.
- Aim for about three code tasks to one quiz in a chapter.

## Challenges

Each chapter ends with two, except one marked `optional: true`, such as the intro. The body is a specification of 60 to 150 words with a signature and examples, and teaches nothing new. Give it 6 to 10 tests. It should be harder than the steps, and the hint only opens after two failed tries.

## Difficulty

| Score | Use it for |
| --- | --- |
| 1 to 2 | First steps and syntax |
| 3 to 4 | Ownership and other basics |
| 5 to 6 | Intermediate topics |
| 7 to 8 | Advanced topics |
| 9 to 10 | The hardest late chapters only |

Challenges sit one or two points above the steps of their chapter.

## Story

The learner has just joined Crateline, a small parcel delivery company that is moving its backend to Rust. Tasks are tickets from four colleagues: one sentence of context, then the job.

- Mara runs the depot: intake, vans, routes and shelves.
- Idris owns billing: invoices and payments.
- Noor leads the courier app: couriers, scans and lockers.
- Pim works in support: tracking pages and customer questions.

Reuse these shapes and add fields only when a lesson needs them:

```rust
struct Parcel { code: String, city: String, grams: u32 }
enum Status { Received, Sorted, OutForDelivery { courier: u32 }, InLocker { locker: u32 }, Delivered }
struct Courier { id: u32, name: String }
struct Locker { number: u32, parcel: Option<String> }
struct Invoice { customer: String, cents: u64 }
```

Tracking codes look like `CL-4821`, hubs like `NORTH`, and a scan like `CL-4821@NORTH`. Money is in cents.

## Style

Write short, plain sentences for a working engineer who is new to Rust. Address the reader as "you", use the present tense, and explain why a rule exists.

`verify` rejects some habits so that all chapters read alike: the words "real", "really" and "quiet", arrows and dots between words, more than one em dash in a paragraph, sentences of one or two words, and chapter or lesson numbers in the text. Refer to "the Borrowing chapter" instead.

Write everything yourself. Don't copy text, tasks, names or story ideas from another course.
