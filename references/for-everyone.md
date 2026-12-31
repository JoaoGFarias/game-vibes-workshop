# For everyone

## Languages

- Six languages: `en`, `pt`, `es`, `fr`, `de` and `zh` (Simplified Chinese). Every text goes in `src/words.js`, one block for each language, with the same keys. In the page: `data-say="key"`. In code: `say('key', { n })`, or `fill(element, 'key')` when it names keys as `{Space}`.
- Counts are `{ one: '1 tile', other: '{n} tiles' }`. A language gives the forms it has: Chinese has only `{ other: '{n} 张牌' }`. Numbers in gaps are written the way the language does.
- Never join sentence pieces in code; other languages order them differently. Give each whole sentence a key. For separate items use `listed(parts, LANG)` and for separate sentences `sentences(lines, LANG)`, not `join(', ')` or `join('. ')`: Chinese has its own comma and full stop. Both leave out empty parts.
- In texts put together from a story's facts, a gap may never change a word outside itself (no "a/an", no gender or case that follows from it): give the gap ready forms instead ("den Schlüssel"). Then each gap can be tested alone; otherwise every combination has to be.
- `test/words.test.js` checks that every language has every key, with the same gaps and the right plural forms. `test-browser/4-languages.js` checks each screen in each language for cut-off text and for letters the fonts lack; German and French are the longest. It needs `words: WORDS[LANG]` and `end` in `testlib/hooks.js`; `end` finishes the round, so that the end screen has its words.
- Text drawn into textures needs translating too, and may need a smaller size to fit. Write it with `FACE` as the font (`ctx.font = `28px ${FACE}``), or, with fonts of the game's own, put `${LANG === 'zh' ? `${HAN}, ` : ''}` before the last one.
- To add a language: a block in `src/shared/words.js` (`language` is its own name for itself, which the options show), one in `src/words.js`, and its key in `turns` in `4-languages.js`, with `repeat` one higher. If the page needs a longer tag than the key, add it to `tagOf` in `src/shared/base.js`. Then look at every screen.
- If a machine translated it, say so in the README and invite corrections.

### Chinese

- The key is `zh` and the page says `zh-CN`. Without that tag, or without a Simplified font named in the list, the browser may use Japanese shapes for the same characters. They look almost right, so nobody who can't read them notices; `4-languages.js` compares them.
- Every Chinese system gets it. `zh-TW` and `zh-HK` read Traditional, but Simplified is easier for them than English.
- Use the wide marks `，。！？：；（）`, with no space after them, and a space around key names and Latin words: `按 {Space} 开始`. The gap for a name takes no space, since the name is Chinese: `轮到{who}`.
- A line may break after any character, so a narrow button or table cell turns into a column of single characters, and nothing counts as cut off. The shared styles keep short labels whole (`word-break: keep-all`), and the browser check counts their lines. Give new kinds of short label the same.
- Look up what players call things. Word-for-word translations of game terms are the commonest mistake: a domino's double is 双牌, a round is 局, and the seats are 左家 and 右家.
- The unit test refuses Traditional characters, narrow punctuation beside Chinese, and texts left in English. It can't tell whether a sentence is good.

## Screen readers and keyboard

- The browser's own speech (`speechSynthesis`) usually has no voice in Chromium on Linux. Never let a game depend on it: use captions and `tell`.
- The button that is lit must be the button in focus. A choice that moved only a highlight took the wrong card, because Space presses whatever has the focus.
- `mirror(name, cells, at, press)` keeps the board as real buttons, out of sight. Call it whenever the board changes. Arrow keys move the game's cursor and the focus follows.
- `tell(text)` is read when there is a pause: whose turn it is, what the opponent did, the first turn too. `urge(text)` is read at once, as the answer to a key.
- What a key changes on a screen must be said too: `urge` the new choice and what it means. Messages that only appear, such as a round's result or "pass the keyboard on", need a `tell`. `I` should answer at every moment of the game, not only when a move can be made.
- `I` reads out where things stand. Write that text so a player could play from it alone.
- Screens are dialogs: focus moves in when they open and what lies behind can't be reached. `Enter` on a focused button presses that button and doesn't start the round.
- Automated checks don't replace a try with a real screen reader. Say which one was done.
- Whatever can't be undone or weighs heavily needs a key of its own or a second press. In one of our games two quick presses of Space, meant to close a card, chose violence on the next.
- A game with a clock says `const pausesAway = () => true;`, and pauses when its window loses the focus.

## Seeing and moving

- `calm()` is true when the player or the system asks for less movement. Then skip shaking, spinning, flashing and camera moves, but keep what the player needs to follow the game.
- Nothing flashes more than three times a second. Slow blinks to two or fewer.
- Don't let colour alone carry meaning: add a shape, a mark or a word.
- For **text** use `var(--text)`, `--bright`, `--soft`, and `--red-text`, `--orange-text`, `--yellow-text`, `--green-text`. They are moved toward black or white until they can be read. The theme's raw yellow on a light theme is about 2:1, far too weak. Don't put background-coloured text on an accent-coloured button; use an outline.
- Look at everything at 640x360, about what 200% zoom leaves of a small screen. The shared styles get tighter below 420 pixels of height; give the game's own bars the same, and let the camera leave room for them. The title, pause and end screens must fit; the help and options scroll.
- Offer a slower speed in games of reaction, each with its own best score (`bestKey()`), and pause when the window loses focus.
- With a gamepad, the title, pause, end and options screens work by themselves: the stick goes from button to button, A presses, B goes back. So give every choice there a real button. `test-browser/5-gamepad.js` goes round all of them.
- For the game itself, `PAD` in the page maps a gamepad's buttons to keys. Go through `ACTIONS` and give a button to every one a round can't do without (end the turn, pass, buy): a list copied from another game once left two of ours that no gamepad could finish. Lists picked by number need a way through with left and right. Test it in the browser with a pretend one, as `5-gamepad.js` does, and hold each press for whole frames.
- Every key and button can be changed by the player (options, Controls). `shared/binds.js` turns what is pressed into the key the game was written with, so game code never knows: keep listening through `ACTIONS`, `isHeld` and `wasPressed`, or to the key codes `ACTIONS` lists. An action is named on that page by `a_<action>` in the words, or by the help table's row for its key; give every action one of the two. Write keys in texts as `{E}`: they then show the player's own. `Esc` can't be given away, because it is the way out.

## The log

`log('info', 'what', data)` keeps recent lines in memory, and the last part for the next start. Players read or save it from the options, so a report has something to go on. It never leaves the computer and drops file paths; don't log names or anything typed. When something breaks, the player is told once and the game carries on if it can.
