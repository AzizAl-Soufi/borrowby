# Contributing to Borrowby

Corrections are the most useful contribution: a compiler message that has changed, a task that accepts a wrong answer, a sentence that misled you. New lessons are welcome too, but open an issue first so we can agree on the idea before you write it.

## Report a problem

Use the [issue forms](https://github.com/AzizAl-Soufi/borrowby/issues/new/choose). For a lesson, include its title, the code you ran and what you expected. Report security problems privately, as described in [SECURITY.md](SECURITY.md).

## Set up the project

You need [Node.js](https://nodejs.org) 22.18 or newer. To change lessons you also need the latest stable [Rust](https://rustup.rs).

```sh
npm ci
npm run dev
```

The app opens at <http://localhost:3000>. The shared interface parts are shown at <http://localhost:3000/design>. Use them before you add a new one.

[docs/architecture.md](docs/architecture.md) explains how the code is organised.

## Check your change

| Command | What it checks |
| --- | --- |
| `npm run typecheck` | Types |
| `npm run lint` | ESLint rules |
| `npm test` | Game rules, saved progress, course data and Playground replies |
| `npm run build:pages`, then `npm run test:e2e` | The built site in a browser. Run `npx playwright install chromium` once before. |
| `npm run verify -- ch03` | The lessons of one chapter. `-- rust` checks a whole course, and no name checks all of them. |

After you add a coding lesson, run `npm run exercises` to create its exercise file. It keeps existing files. With `-- --force` it overwrites all of them, including your own solutions. After you change a dependency, run `npm run notices` to update the licence notices.

On Windows, use WSL for `build:pages` and `notices`, because they set environment variables the Unix way.

`verify` compiles every solution, starter and code sample with your local `rustc`. It fails when a solution does not pass its tests, when a starter already passes them, or when a compiler message quoted in a lesson no longer matches. Use the latest stable Rust, because messages change between releases.

## Rules that protect learners' progress

Progress is saved in the learner's browser under lesson ids. Breaking one of these loses work that nobody can restore:

- Never change or reuse an existing chapter id or lesson id. Chapter ids are unique across all courses.
- Never change the storage key `ferrous-labs`. It is the first name of the course and stays on purpose.
- Keep old export files importable.
- Change a starter only when it is wrong. Saved code is tied to its starter, so a new starter hides the code a learner wrote for it.

## Lessons

Read [docs/writing-lessons.md](docs/writing-lessons.md) before you edit one. Write your own text, tasks and tests. Don't copy or closely paraphrase another course, book or website, even one with an open licence, without raising it in the issue first.

Whatever tools you use, you are responsible for the text being correct and original.

## Pull requests

Every change reaches `main` through a pull request, including the maintainer's own. It is merged once the `app` and `lessons` checks pass on GitHub, and its branch is deleted afterwards.

Keep each pull request to one change and explain why it is needed. For a visible change, add screenshots at desktop and phone width, in the dark and the light theme.

## Licence of your contribution

You keep the copyright to your work. By opening a pull request you license it under the terms that already cover the files you change: CC BY-SA 4.0 for lesson text, with the Rust code in lessons also under MIT, and MIT for everything else. Only submit work you have the right to license this way.
