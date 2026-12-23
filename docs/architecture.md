# Architecture

Borrowby is a set of static pages. `next build` turns the lesson files into one HTML page per lesson, and everything that depends on the learner happens in the browser. There is no server and no database. The only outside service is the Rust Playground, which compiles and runs the learner's code.

## Folders

| Folder | Contents |
| --- | --- |
| `content/` | One folder per course and one file per chapter. `content/index.ts` lists the published courses. |
| `src/app/` | The pages. They pick the data and pass it to a feature. |
| `src/features/` | The home page, the course page and the lesson page |
| `src/components/ui/` | Buttons, meters, icons, code blocks and other parts that know nothing about lessons |
| `src/components/site/` | Parts that appear on several pages, such as the header and the legal links |
| `src/components/content/`, `figures/` | The lesson text renderer and the drawings |
| `src/lib/course/` | Lesson types, the course list and the choice of the next lesson |
| `src/lib/game/` | XP, gems, quests and streaks |
| `src/lib/progress/` | Loading, saving, exporting and importing progress |
| `src/lib/playground/` | The Playground request and the reading of its reply |
| `src/styles/` | Design tokens and base styles |
| `exercises/`, `projects/` | Cargo packages with one file per coding task |
| `tools/` | Scripts that check lessons and generate files |
| `tests/` | Unit tests and browser tests |

## Lesson data

Lessons are TypeScript objects, described in [writing-lessons.md](writing-lessons.md). They reach the browser in two ways:

- Each lesson page contains only its own text, code and tests.
- `tools/catalog.mjs` writes `src/generated/catalog.json`, a list of all courses, chapters and lesson titles without the text. Navigation, quests and progress use this list, so no page has to load the whole course. The `dev`, `build`, `typecheck` and `notices` commands create it.

Exercise files come from the same objects, through `npm run exercises`.

## What happens on Submit

```mermaid
sequenceDiagram
    participant E as Code editor
    participant P as Rust Playground
    participant S as Saved progress
    opt The task has an expected output
        E->>P: Run the program
        P-->>E: Output
    end
    E->>P: Run the program with the lesson's tests
    P-->>E: Test results
    E->>E: Build the report
    E->>S: Record a pass or a failed try
```

If the Playground can't be reached within 20 seconds, the lesson shows the command to test the exercise file locally. The learner can then mark the lesson as complete. It pays XP, but doesn't count as a first try.

## Saved progress

Progress is one JSON object in local storage, under the key `ferrous-labs`. Lessons are stored as `chapter/lesson`, without the course, which is why chapter ids have to be unique across courses.

- `cleanProgress` in `src/lib/game/progress.ts` turns anything read from storage or from an export file into a valid state. Add a default there for every new field, so that old saves keep loading.
- `updateProgress` in `src/lib/progress/store.ts` makes every change except an import, which uses `replaceProgress`. Both save the result and update the page, and other open tabs pick it up.
- Pages are built with the state of a new learner, and the saved state follows once the page has loaded. A small script in the page head sets the theme before the first paint.

The functions in `src/lib/game/` don't touch the page or the storage, so the unit tests run them directly in Node.

## Design system

`src/styles/tokens.css` defines every colour, space and size for both themes. Use these tokens in components instead of raw values. Blue is reserved for links, focus, progress and the current position. Run `npm run dev` and open `/design` to see the shared parts.

## Workflows

- `check.yml` runs on pushes to `main` and on pull requests. One job tests the app, and the other verifies all lessons with the latest stable Rust.
- `pages.yml` publishes the site to GitHub Pages. It only starts by hand, and stops while the operator's details in `src/config/operator.ts` are empty.
