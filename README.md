# leetcode-helper-ui

Frontend for unraveling LeetCode questions step by step. It needs the
[leetcode-helper](https://github.com/pedrohrbarros/leetcode-helper) backend.

## Stack

- [Next.js](https://nextjs.org) with TypeScript
- [Bun](https://bun.com) to install packages and run scripts
- CSS Modules for styles
- [CodeMirror](https://codemirror.net) for the code windows

## Getting started

1. Start the backend, which runs at http://localhost:3001.
2. Copy `.env.example` to `.env.local`.
3. Install the dependencies and start the app:

```bash
bun install
bun run dev
```

The app runs at http://localhost:3000.

## Scripts

| Script | What it does |
|---|---|
| `bun run dev` | Starts the app and updates it on changes |
| `bun run build` | Creates the production build and checks types |
| `bun run start` | Runs the production build |
| `bun run lint` | Checks the code for common problems |

## Configuration

| Environment variable | Default | Description |
|---|---|---|
| `API_URL` | Required | Address of the leetcode-helper backend |

## Pages

| Path | What it shows |
|---|---|
| `/` | Signed out: the sign-in screen. Signed in: the sidebar with the user's sessions, or a "New session" button if there are none |
| `/sessions/new` | Question search with suggestions as you type. Picking one creates a session and opens it |
| `/sessions/:id` | The question, split into parts, next to a panel for the full solution. Clicking a part opens a code window below it |
| `/api/questions?text=` | Not a page: returns the suggestions as JSON |
| `/api/sessions/:id/codes` | Not a page: saves the code of one part (`PUT`) |

The search works with the mouse or the keyboard: arrow keys to move, Enter to pick, Escape to clear. It
waits for a 300 ms pause in typing before searching.

Questions that need LeetCode Premium appear in the search but can't be picked, because their text isn't
available.

The sidebar lists the last used sessions first and shows when each one was created, in the user's time zone.
The trash button next to a session in the sidebar deletes it and its code, after asking for confirmation. This
can't be undone.

### Layout

The button in the top left corner hides or shows the sidebar. It starts hidden when a question is open, to
leave more space for it, and visible on the other pages. The icon in the top right corner opens this
repository on GitHub.

Drag the line between two columns to resize them, or double-click it to go back to the default width. With the
keyboard, select the line with Tab and use the left and right arrow keys. The widths are kept in the browser's
`localStorage`, so each device has its own. The columns' CSS sets their smallest and largest widths.

On narrow screens the columns are stacked and can't be resized.

### Writing the full solution

The panel to the right of the question is for the complete answer. It works like the code window of a part and
shares its language, but keeps its own code. It's saved as part 999, a position that no real part reaches.

The panel starts with LeetCode's starting code for the chosen language, which is only saved after the user
changes it.

### Testing the solution

"Test" runs the full solution on the question's examples, in JavaScript or Python3, and shows each answer next
to the expected one. It uses the same sandbox as "Run", and all examples together have 10 seconds.

- The backend sends the inputs and a `signature` that describes the function or class to call.
  `public/code-worker.js` turns the inputs into values, including linked lists and trees, and calls it.
- LeetCode only writes the expected answers in the question's text, so `src/examples.ts` reads them from there.
  When that fails, the answer is shown without a verdict.
- The same values in another order get their own message, because only the question's text says if any order is
  accepted. When a question accepts several different answers, a correct one can still show as different.
- Passing the examples doesn't mean LeetCode accepts the solution, because its other tests aren't public.
- Some questions can't be tested, such as Linked List Cycle, because LeetCode prepares their input with code
  that it doesn't share. The panel says so, and "Run" still works.

### Solving a question in parts

Each paragraph, list item, example and image of the question is a part. Headings such as "Example 1:" can't
be opened. All code windows share the same language, and each part keeps separate code for each language.

Parts that already have code always show "Continue". The others show "Solve", which only appears on hover when
using a mouse. If that code is in another language, the
window says which one.

### Saving code

`src/code-saver.ts` saves a part's code 1 second after the user stops typing, or right away when they switch
tabs or open another page. Each save sends the whole code of that part. When the session is opened again, the
windows contain the saved code and start in the language used last.

- The window shows "Saving…", "Saved" or what went wrong. After a failure, typing or "Try again" saves again.
- The browser asks before closing the tab while something is unsaved.
- Code can have up to 50,000 characters. The backend sets this limit, so change it in both projects.
- The code also stays in memory while the tab is open, so moving between pages never brings back an older
  version or loses code that couldn't be saved.
- If a session is open in two tabs, the last save wins. Reload a tab to see code written in the other one.
- Parts are identified by their position, so code can appear under another part if LeetCode adds or removes a
  paragraph.

### Running code

JavaScript and Python3 run in the browser, one part at a time. The output shows everything the code prints,
then the value of its last line, or the error.

- `public/code-worker.js` runs the code. Python uses [Pyodide](https://pyodide.org), which is downloaded from
  a CDN on the first run. To update it, change the version in `pyodide_url`.
- `src/code-runner.ts` starts that file in a sandboxed `iframe`, so the code can't reach the page, its cookies
  or the user's session.
- Code stops after 10 seconds, and only the first 1000 lines it prints are shown.
- As on LeetCode, common Python modules such as `typing` and `collections` are already imported.

To add a language, add it to `runners` in `public/code-worker.js` and to `runnable_languages` in
`src/code-runner.ts`.

The question is HTML from LeetCode. `src/question-parts.tsx` only lets known tags and `http(s)` links reach the
page.

## Signing in

This app passes requests to `/auth/...` on to the backend (`rewrites` in `next.config.ts`), so the browser
saves the HTTP-only `session` cookie on this app's address. The Next.js server then reads the cookie and
forwards it to the backend, which decides whether it's valid.

"Sign out" first saves any unsaved code, then calls the backend's `/auth/logout`, which removes the cookie. If
some code can't be saved, it asks before signing out. It only signs out of this app, not of GitHub, so signing
in again may not ask for a password.

## Deployment

The app is deployed on Vercel at https://leetcode-helper-ui.vercel.app. Set `API_URL` to the address of the
deployed backend. It's read during the build, so redeploy after changing it.

The backend's `GITHUB_CALLBACK_URL` must use this app's address:
`https://leetcode-helper-ui.vercel.app/auth/github/callback`.

## Design

The theme is black and green. Its colors are CSS variables in `src/app/globals.css`; use them instead
of writing colors in components.

The logo is a tangled thread that unravels into steps. The `Logo` component takes the color of the
surrounding text. The icons in `src/app` repeat the same shape, so change them all together:

| File | Used by |
|---|---|
| `icon.svg` | Browser tabs |
| `favicon.ico` | Browsers and services that don't support SVG icons (16, 32 and 48 px) |
| `apple-icon.png` | iPhone and iPad home screens (180 px) |

## Code conventions

| Kind | Style | Example |
|---|---|---|
| Variables, parameters and CSS classes | `snake_case` | `api_url`, `sign_in` |
| Functions | `camelCase` | `getSession` |
| Components, classes and types | `PascalCase` | `Logo` |

React requires component names to start with a capital letter. Names defined by libraries keep their
original style.

## Project structure

```
public/
  code-worker.js      Runs JavaScript and Python code
src/
  app/
    api/questions/    Suggestions for the question search
    api/sessions/[id]/codes/   Passes the code to save on to the backend
    error.tsx         Message shown when the backend can't be reached
    globals.css       Theme colors and base styles
    favicon.ico, icon.svg, apple-icon.png   Icons made from the logo
    layout.tsx        Fonts, page title and base HTML
    page.tsx          Chooses between the sign-in screen and the workspace
    sessions/[id]/    A session's question
    sessions/new/     Question search
  components/
    code-editor.tsx   Code editor, its colors and the highlighting for each language
    code-runner.tsx   Test and Run buttons and their output
    code-window.tsx   Language picker, code editor and output
    example-result.tsx    Result of one example
    github-link.tsx   GitHub icon with a link to this repository
    delete-session.tsx    Delete button and its confirmation
    logo.tsx          Logo
    question-part.tsx     One part of the question and its code window
    question-parts.tsx    All parts of the question
    question-search.tsx   Question search with suggestions
    resize-handle.tsx     Line that resizes the column before it
    save-status.tsx   Whether the code is saved
    session-date.tsx  When a session was created
    session-view.tsx  The question and the full solution, sharing one language
    sign-in.tsx       Sign-in screen
    sign-out.tsx      Sign-out button
    solution-panel.tsx    Code panel for the full solution
    workspace.tsx     Top bar and sidebar with the user's sessions, around each page's content
  actions.ts          Creates and deletes sessions
  api.ts              Requests to the backend
  question-parts.tsx  Splits a question's HTML into parts
  code-runner.ts      Starts and stops code in an isolated sandbox
  code-saver.ts       Saves code when the user stops typing
  column-widths.ts    Changes, saves and restores the width of the columns
  compare-answers.ts  Compares an answer with the expected one
  config.ts           Reads and checks the environment variables
  examples.ts         Reads the expected answers from the question's text
  use-code.ts         Connects a code window to its saved code
  use-local-date.ts   Formats dates in the user's time zone
```
