---
name: game-vibes-workshop
description: Build and maintain larger Omarchy Game Vibes games properly - source split into tested modules with a one-file build, unit tests with full coverage and mutation testing, headless browser tests, six languages (Chinese among them), accessibility, a log, difficulty levels and computer opponents (search, Monte Carlo, small neural networks in WebAssembly), performance, and publishing. Includes a working starter game. Use when making a Game Vibes game that is more than a quick toy, adding tests, languages, accessibility, logging or AI to one, making its computer opponent stronger or fairer, or preparing one for release. For a quick single-file game, omarchy-make-game is enough; load it alongside this for the frame, the look and three.js.
---

# Game Vibes workshop

Omarchy's own **omarchy-make-game** skill is the authority on what a game must do: the frame, `PALETTE`, `Esc`/`P`/`Q` always leading back, no network, checking pictures. This skill adds what a game needs once it grows past a few hundred lines. Where they overlap, follow the official one.

Read only what the task needs:

| Doing | Read |
| --- | --- |
| Tests, coverage, mutation, browser checks, CI | `references/testing.md` |
| Languages, screen readers, gamepad, motion, colour, the log | `references/for-everyone.md` |
| A computer opponent, difficulty levels, neural networks | `references/computer-players.md` |
| A world to walk or drive in, a story, balance, files from other players | `references/worlds.md` |
| Anything that moves, falls, crashes or is aimed at | `references/physics.md` |
| Speed, publishing, updating a published game | `references/release.md` |
| Writing, tidying or refactoring code (tools in `scripts/refactor/`) | `references/code-rules.md` |

## Starting

```bash
SKILL_DIR/scripts/new-game.sh gem-rush "Gem Rush"     # makes ~/Games/vibes/gem-rush, a small working game
cd ~/Games/vibes/gem-rush && npm test                  # nothing to install; Node 24 or newer
```

It is a complete tiny game (collect gems against the clock) with everything below in place. Replace the rules, drawing and words; keep the rest.

```
src/page.html      the page: styles, screens, SETTINGS, ACTIONS, and the list of parts
src/rules.js       the rules and any computer player: no drawing, no page, all tested
src/game.js        drawing, sound and input: build, resized, reset, update, draw
src/words.js       every text, by language
src/shared/        the same in every game: frame, kit, languages, options, log, effects
scripts/build.mjs  joins them into index.html, the one file Game Vibes opens
test/              unit tests          test-browser/   scripts that play the real page
```

- **Edit `src/`, never `index.html`**, then `npm run build`. `npm test` fails if they differ. Commit both: Game Vibes installs `index.html` straight from the repository.
- `// @include name.js` in the page becomes that file without its `import` lines and the word `export`, so parts can import from each other for the tests (no `as` names: in the page there is only one scope). All parts share one scope, so two may not use the same name; the build stops if they do. `'@file name'` becomes that file's bytes as base64.
- With several games, keep one copy of `src/shared/` as the master, change it there, and copy it to the others. Compare the copies with a script now and then (a checksum of each file is enough): copies drift, and the older-looking one may be the better.

## The rules that saved the most trouble

1. **Separate rules from drawing first.** Rules take the state and a source of chance (`pick(n)`), and return what happened as data (`'gem'`, `[{ type: 'slide', path }]`). The page turns that into motion and sound. This makes tests, undo, replays, saved games, computer players and screen reader texts all easy; adding it later is a rewrite.
2. **Take chance from one seeded function**, never `Math.random()` in rules, so a round can be replayed and recorded.
3. **Check a saved game before going back to it**, by replaying its moves or checking every field, and start fresh if it doesn't hold up.
4. **Measure instead of guessing.** "The new opponent is stronger" or "this is faster" needs a match or a timing, on a quiet computer, against the version players have now.
5. **A failing check is a question, not a nuisance.** Find out whether the game or the check is wrong before changing either. A time limit is rarely the real reason.
6. **Look at every screen** in a dark and a light theme and in the longest language and in Chinese before calling it done.

## Keys that are taken

`Esc`, `P` and `Q` lead out of the game. `M` is sound, `?` help, `O` options, `I` reads out where things stand. Game Vibes Studio uses `R`, `V` and `F` on the title, pause and end screens, so don't use them there: `N` starts a new game and `G` gives up in the games this came from. Leave `Tab` alone; it moves the focus.
