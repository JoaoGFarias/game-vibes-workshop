# Code rules

For every game, new and old. The aim is code that a person or an agent can read once and change safely. Players must not notice a refactoring.

1. **Rules are pure functions on plain state.** Seeded dice, no drawing, no page. They return what happened as events, or refuse a move and change nothing.
2. **Content is data.** Levels, houses, songs, cases and words are tables or JSON, and tests check them.
3. **Input, drawing, sound and saving stay at the edges.** They read the state and play the events. They decide nothing.
4. **One statement per line, and names that say what they mean.** `betAt(player)`, not `b(p)`. Short names are fine for a loop counter or a coordinate.
5. **Extract a function when it has a name worth having or is used twice.** No class hierarchies, and no splitting just to make functions shorter.

## Refactoring a game

- Start with `npm run tidy` (`scripts/tidy.mjs`): Prettier puts one statement on each line, `const a = 1, b = 2` becomes two statements, and the file is written only if the syntax trees before and after are equal. That proof replaces pictures and recorded rounds for this step.
- A formatter can widen a Stryker exception without a word: `disable next-line` holds for one line, and a `restore` at the end of a block is never read. The tool takes care of both. Compare how many changes are left out before and after; one game would have gone from 16 to 88.
- One file, or one idea, for each commit. All tests pass before every push.
- Don't change rules, numbers or texts in the same commit. Recorded rounds must still play out exactly as before: that is the proof that nothing changed.
- Change `src/shared/` in the master copy only, and then copy it to every game.
- Compare pictures of the same seeded scene before and after, since tests don't see the drawing.
- Run the mutation tests of a changed rules file. Simpler code often leaves fewer unnoticed changes; delete exceptions that are no longer needed.

### Names

`scripts/refactor/short.mjs <game>` lists names of one or two letters that live over many lines. Write a list (`src/rules.js:120 b board`, `src/rules.js:10-400 p player`, `* g game` for a name all parts share) and run `scripts/refactor/names.sh <game folder> <list>`. It renames within scope, in the tests too, and proves with syntax trees that nothing else changed.

- The same thing has the same name in every file: the state of a round is `game` (or the game's own word: `race`, `world`, `visit`), a 2D drawing context is `ink` or `pen`, what was read back is `saved`.
- Leave `i`, `j`, `x`, `y`, `z`, `dx`, `a` and `b` in a sort, `t` for a share of time. A wrong name is worse than a short one.
- The tool lists comments that still use an old name. Correct them by hand.

### Long functions

`scripts/refactor/long.mjs <game>` lists functions with many lines or many decisions. In all our games the worst were the same: `draw`, `update`, `tick`, and the function that plays events.

- A function that does ten jobs in a row becomes ten calls, so that it reads as a list of steps. Write a plan (`drawFlames | first words of the first line | first words of the last line | What it does.`) and run `scripts/refactor/lift.sh <game folder> <src/file.js> <plan>`. It works out the parameters, and refuses a cut that a `return`, a `break` or a callback would make wrong.
- A chain of `if (event.type === 'a') … else if …` becomes a table with one function for each event: `node scripts/refactor/table.mjs <file> <function> <TABLE>`.
- `neat.mjs` then puts the parameters in the caller's order and takes parts of an object (`me`, `city`) out inside. `unused.mjs` finds what the caller no longer needs.
- More than six parameters mean that the cut is in the wrong place, or that some values belong together in an object.
- Leave alone: hot inner loops of a computer player, long lists of shapes, a function that is long but does one thing.
- Every lifted function adds one or two mutations, and no other: compare the lists of `mutants.mjs` before and after.
- `if (…) { …; return; }` at the top of an `update` is good as it is. Lift out what stands inside the braces, not the test and the `return`.
- Tests of rules don't see drawing. After lifting parts out of `draw`, run the browser checks before you push.
- `unknown.mjs <game> <revision>` names what the page uses and nobody declares. Run it after `table.mjs`: a lost parameter called `event` becomes the browser's own `event`, so there is no error and all unit tests pass, but the choice at the end of a house never appeared. Only the browser checks saw it. Prefer names the browser doesn't have.
