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
