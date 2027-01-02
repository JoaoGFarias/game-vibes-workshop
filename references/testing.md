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

### Checks that don't stop a test

Import `{ test, assert }` from `testlib/soft.js`, not from Node. Every check of a test then runs, and at the end the test fails with the whole list and the place of each, so one run shows all that is wrong.

- `assert.must.ok(x)` and `assert.fail()` stop at once. Use them where the rest makes no sense without it. Rarely needed: if the code then breaks by itself, what was collected before is shown too.
- Twenty failures stop a test, so that `while (...) assert.ok(...)` still ends.
- `SOFT=off` stops at the first failure. The mutation runner sets it, as it only needs to know whether something fails.
- `CHECKS=<file> npm test` writes how many checks each test ran. A test with 0 tests nothing.
- `test/soft.test.js` proves that a failure is never swallowed, and that no test file goes round the helper.

## Games that never stand still

- By default a headless browser draws without the graphics card: two pictures a second on a busy computer, on five processor cores. `scripts/browser-gpu.json` makes it use the card, and checks that took minutes take seconds. Still write them for a slow computer. Wait for something in the game to happen (`until(() => car.moved)`), never for a fixed time; a limit on the whole script fails on a busy computer too, so watch for a game that stops making progress. Close the browser after each check: an open page keeps drawing.
- Send keys to the element in focus (`document.activeElement`), not to `window`: a real key press goes there, and a button may take it. Wait a few frames after a screen changes before a gamepad press.
- Open the page with something before it in the history (`history.length` above 1), or an accidental "leave the game" stays hidden.
- A check that waits to see a short-lived state (a screen that opens and closes again within one frame) misses it. Compare the game's state before and after instead.
- Let the page's address set up a scene (place, enemies, theme) and take pictures early. In one game they showed a building standing inside the maze and missing floors, which no unit test had noticed.
- A game that pauses when it loses the focus also pauses under a screenshot tool. Give the scene address a way round it.
- The starter runs only from a copy beside `three.min.js` (`~/Games/vibes/<name>`), not from inside this skill.
- `#seed=1` runs don't save. Tests of saving need a run without a seed.
- Levels with keys, doors or switches need a solver that walks each one from the start and proves that the exit can be reached and the key is needed. Placing each key where it could be reached at that moment is not enough: in one trial 9 of 1,000 generated dungeons still could not be finished.

For a living world (traffic, crowds, a story), unit tests of the parts leave most of the whole untested.

- **Write a bot** that plays by the same inputs a player has: follow the arrow, take the nearest car, shoot who shoots. It needn't be clever. Run it through the whole game from several seeds. What it can't finish is either unfair or broken, so trace it before changing numbers: print where it is and what it wants every few seconds. Teach the bot what any person would do, such as leaving a car that burns, and fix the game for the rest.
- **Record one whole playthrough**, and compare a fingerprint of everything that moves every ten seconds, stopping at the first difference. It proves the game can be finished, and notices almost any change to the rules within a second. It needs all luck to come from one seeded source. Record again when a change is meant, after reading what changed.
- **Put the story in data**: a list of jobs, each a list of steps. Tests can then do every step of every job by placing people and cars where the step wants them, and check that every word and place it names exists.

## Mutation testing

`scripts/mutation.mjs` lets StrykerJS work out the changes but runs them itself on the plain code. Stryker's own runner executes a copy with every change built in, about ten times slower for tight loops, and counts a slowed-down test that times out as a success.

A test file that isn't in the `"mutation"` list doesn't count: coverage stays at 100% while the mutation run reports gaps your tests already close. When you add a test file, add it to the list of every file it exercises.

The tests of a file run one after the other until one notices, so list the quick exact ones first and whole recorded games last. `bash scripts/mutation.sh src/rules.js` tries one file. Recorded games hide gaps: they notice a change by accident in one game and miss it in the next that shares the code, so every module needs exact cases of its own.

Leave tables that only an eye can judge (how far an arm swings in a fight scene) out of the list, test what can be tested about them (every scene ends, nobody leaves the board), and say so in the README. Thousands of harmless unnoticed changes hide the few that matter.

- `Unnoticed src/rules.js:40:12 ArithmeticOperator: a + b -> a - b` means no test failed. Write a test that would, or **simplify the code so the difference can't exist**. Many leftovers point at code that isn't needed.
- Changes that truly make no difference: `// Stryker disable next-line <Mutator>: <why>`. Use it rarely and say why.
- Keep display data (names, colours) out of the rules file, or test it.
- It runs at the lowest priority on half the cores (`JOBS=4` for fewer). Set `STRYKER_DIR` to a folder with Stryker installed to skip installing it each time.
- Never run it and a timing or a match at the same time.
- Files that compare measured numbers (metres, seconds) can be listed under `"mutationLimits"` in `package.json`. There a change of `<` to `<=` that nobody notices is counted apart, as a limit. Say so in the README.
- A change can turn a loop into one that fills the memory, and a GitHub runner then dies with "received a shutdown signal" and no failed test. The runs are capped at 1.5 GB for that reason.
- A search that is only made slower by a change still gives the right answer, so record how many positions it looked at too. That closes most of what is left in a computer player.
- Many leftovers show code that isn't needed: a limit that can't be reached, a default nobody uses, a start value that is always replaced. Take it out before writing a test or an exception for it.

## Browser tests

Each file in `test-browser/` is one async function run in the page, in order, with a reload in between, so saved games are tested as well. `scripts/browser.sh test-browser/3-everyone.js` runs one. `testlib/hooks.js` puts `window.T` into the test build only. Give it `state`, `g`, `tick(n)`, `busy`, `mine()`, `words` and `end()`.

- Wait for a condition, never for a fixed time. Wait until the computer has finished thinking before judging.
- A script that plays whole games needs a player that always makes progress, or it will circle forever. Report how a stuck game looks before raising a limit.
- A script may depend on the save left by the one before it, so running it alone can fail for that reason only.
- Test pictures use `#seed=1`; saves are switched off then.
- `browser.sh` writes and deletes `scratch.html`. If the folder already has a file of that name that isn't yours, change the name first.
- Pretend presses must last whole frames (wait for two `requestAnimationFrame`s), not a number of milliseconds: a busy computer can skip a short press altogether. Wait until the game is idle first, or the press is rightly ignored.
- When a check fails on one item only, don't blame the timing before looking: one such failure was a list whose highlight moved in the rules but wasn't redrawn. If the page is redrawn only when a summary of the state changes, everything that shows must be in that summary.
- An item that can't fail (`out.shoots = true`) is worse than none.
- For anything that is won by repeated presses, press until it happens, with an upper limit. A number of presses that is enough here is too few on a slow runner.
- To count the lines of a text, compare where its boxes begin and end. Two fonts on one line have boxes of different height, and a check by rounded bottoms calls that two lines.
- One browser run per game at a time: two at once share a session and disturb each other.
- Wait for the state you need (`until(() => T.form || T.state === 'playing')`), not for the first change. A check that looks a moment too early passes here and fails on a slow computer.
- A new chapter or mode goes into the language check the day it is made, or nobody notices cut-off texts in it.
- **Play the whole game on video once before a release**, with programs that reach the real ending, and look at it as a stranger would. Fifteen games with every test green still had wrong sentences on their last pages, a boss that never acted and a camera behind a van.
- The page at the end is checked in every situation: won, lost, last level, nothing left to play, and again after the story is over. What it says about a key is what the key does.
- A control that a README promises gets a check or is not promised. One game claimed the mouse for weeks.

## CI

`.github/workflows/test.yml` needs **Node 24**: `--test-isolation=none` does not exist in Node 22, and there every mutation run fails.

Every push runs everything, in three kinds of jobs side by side:

- **Unit tests and coverage**, which also fail when `index.html` isn't what `src/` makes. Run `npm run build` before every push: unit tests don't notice two files using the same name, and a browser then refuses the whole page. (The build puts the parts in a strict block, so that it also notices two functions; a plain `new Function` lets those pass.)
- **Browser checks.** The runner has neither three.js nor a graphics card. The job fetches the file Omarchy ships, at a fixed commit and with a checksum, puts it beside the checkout, and lets Chrome draw in software (`--use-angle=swiftshader`). `THRIFT=8` makes `scripts/browser.sh` draw only every eighth picture, and makes each wait in a script also wait for pictures: a frame's `dt` is capped, so the game's clock falls behind the wall clock when pictures come slowly. A check that waits for a fixed time and then looks fails there; wait for the event itself.
- **Mutation tests**, split into `"mutationParts"` in `package.json` (`PART=2/6` is the second sixth). Aim at five to ten minutes a part. GitHub's free plan runs 20 jobs at once, and a private repository uses up the account's free minutes.

A newer push cancels the run of the older one on the same branch, so a cancelled run says nothing about the tests. A script that presses the pad's Start on the title screen leaves the page (that is the way back to Game Vibes): stop early, and say why, when a round doesn't start.

The runner is worth having for its differences too. Its sound ran at 44,100 Hz and showed that a game had made its reverb for 48,000 and stopped with an error on any other computer. Ask for the rate you made the sounds for: `new AudioContext({ sampleRate: 48000 })`.
- Private repositories pay for minutes, and mutation tests use most of them. While a game is private its mutation tests run on your computer: a whole run, or one file at a time, writes `mutation-results.json` with a fingerprint of each file and its tests. Commit it. `node scripts/mutation-current.mjs` lists what is out of date, and the workflow prints the same. Once the repository is public, where minutes are free, the workflow runs them on every push again; `gh workflow run test.yml` runs them any time.
- When every job fails within seconds and has no steps, the account is out of minutes: `gh api repos/<repo>/check-runs/<job>/annotations` says so.

## Measuring speed

- Start the browser with `--disable-frame-rate-limit --disable-gpu-vsync --enable-precise-memory-info`. Without them every game shows the screen's own pace (or 30 pictures a second in power-saver mode) and the same rounded memory. If all games give the same number, you measured the browser: try an empty page.
- Write down the power mode (`powerprofilesctl get`) and the load (`uptime`) beside the numbers, and compare only numbers taken alike.

## Labels over the scene: force the widest case

A check that only looks at the hand, map or score that happens to come up finds an overlap once in fifty runs, and then looks flaky. It isn't: it found a real fault. Before running it again, read which two elements it names.

- Set the worst case by hand: the longest word for each state, the largest number, everybody showing something at once, in every language, in the smallest window.
- Compare every label with every other one, also those in the middle of the scene.
- A screen that is drawn anew only on a change needs a real change (press a key), or the check measures the old text.
- First show that the new check fails on the old game.
- Moving one label away can push it onto its other neighbour, so measure all pairs again after each change.
- A push of many repositories of one organisation shares one queue of GitHub jobs: runs may wait half an hour without anything being wrong.
