# Testing a game

| Command | What it does |
| --- | --- |
| `npm test` | Unit tests, and that `index.html` matches `src/` |
| `npm run coverage` | 100% of lines, branches and functions in the tested files |
| `npm run mutation` | Changes the rules in small ways and expects a test to notice each |
| `npm run browser` | Plays the built page in a headless browser |

`package.json` names the tested files in two places: the `--test-coverage-include` options, and `"mutation"`, which maps each file to the tests that check it. Add new rule files to both.

## Unit tests

- Say what the player would see in the test's name: "a pinned piece can't move", not "moves() returns []".
- Build positions from small drawings (`board(core, '.xo', 'x..')`), so a failure can be read.
- Give code that reads the time a clock as a parameter, and pass `() => (t += 1)`.
- **Recorded games** pin behaviour while you restructure: play seeded games, save what happened, compare. They show that something changed, not that it is right, so keep tests of the real rules beside them. Compare item by item, so a test stops at the first difference.
- For anything with a reference (a published engine, an official rule book, known counts such as perft numbers), test against that rather than against your own output.

## Mutation testing

`scripts/mutation.mjs` lets StrykerJS work out the changes but runs them itself on the plain code. Stryker's own runner executes a copy with every change built in, about ten times slower for tight loops, and counts a slowed-down test that times out as a success.

- `Unnoticed src/rules.js:40:12 ArithmeticOperator: a + b -> a - b` means no test failed. Write a test that would, or **simplify the code so the difference can't exist**. Many leftovers point at code that isn't needed.
- Changes that truly make no difference: `// Stryker disable next-line <Mutator>: <why>`. Use it rarely and say why.
- Keep display data (names, colours) out of the rules file, or test it.
- It runs at the lowest priority on half the cores (`JOBS=4` for fewer). Set `STRYKER_DIR` to a folder with Stryker installed to skip installing it each time.
- Never run it and a timing or a match at the same time.

## Browser tests

Each file in `test-browser/` is one async function run in the page, in order, with a reload in between, so saved games are tested as well. `scripts/browser.sh test-browser/3-everyone.js` runs one. `testlib/hooks.js` puts `window.T` into the test build only. Give it `state`, `g`, `tick(n)`, `busy` and `mine()`.

- Wait for a condition, never for a fixed time. Wait until the computer has finished thinking before judging.
- A script that plays whole games needs a player that always makes progress, or it will circle forever. Report how a stuck game looks before raising a limit.
- A script may depend on the save left by the one before it, so running it alone can fail for that reason only.
- Test pictures use `#seed=1`; saves are switched off then.
- `browser.sh` writes and deletes `scratch.html`. If the folder already has a file of that name that isn't yours, change the name first.

## CI

`.github/workflows/test.yml` needs **Node 24**: `--test-isolation=none` does not exist in Node 22, and there every mutation run fails.
