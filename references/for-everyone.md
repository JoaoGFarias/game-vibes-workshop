# For everyone

## Languages

- Every text goes in `src/words.js`, one block for each language, with the same keys. In the page: `data-say="key"`. In code: `say('key', { n })`, or `fill(element, 'key')` when it names keys as `{Space}`.
- Counts are `{ one: '1 tile', other: '{n} tiles' }`. Numbers in gaps are written the way the language does.
- Never join sentence pieces in code; other languages order them differently. Give each whole sentence a key.
- `test/words.test.js` checks that every language has every key, with the same gaps. `test-browser/4-languages.js` checks each screen in each language for cut-off text; German and French are the longest.
- Text drawn into textures needs translating too, and may need a smaller size to fit.
- If a machine translated it, say so in the README and invite corrections.

## Screen readers and keyboard

- `mirror(name, cells, at, press)` keeps the board as real buttons, out of sight. Call it whenever the board changes. Arrow keys move the game's cursor and the focus follows.
- `tell(text)` is read when there is a pause: whose turn it is, what the opponent did, the first turn too. `urge(text)` is read at once, as the answer to a key.
- `I` reads out where things stand. Write that text so a player could play from it alone.
- Screens are dialogs: focus moves in when they open and what lies behind can't be reached. `Enter` on a focused button presses that button and doesn't start the round.
- Automated checks don't replace a try with a real screen reader. Say which one was done.

## Seeing and moving

- `calm()` is true when the player or the system asks for less movement. Then skip shaking, spinning, flashing and camera moves, but keep what the player needs to follow the game.
- Nothing flashes more than three times a second. Slow blinks to two or fewer.
- Don't let colour alone carry meaning: add a shape, a mark or a word.
- For **text** use `var(--text)`, `--bright`, `--soft`, and `--red-text`, `--orange-text`, `--yellow-text`, `--green-text`. They are moved toward black or white until they can be read. The theme's raw yellow on a light theme is about 2:1, far too weak. Don't put background-coloured text on an accent-coloured button; use an outline.
- Offer a slower speed in games of reaction, each with its own best score (`bestKey()`), and pause when the window loses focus.
- `PAD` in the page maps a gamepad's buttons to keys. Go through `ACTIONS` and give a button to every one a round can't do without (end the turn, pass, buy): a list copied from another game once left two of ours that no gamepad could finish. Lists picked by number need a way through with left and right. Test it in the browser with a pretend one: replace `navigator.getGamepads` with a function that returns an object with `buttons` and `axes`.

## The log

`log('info', 'what', data)` keeps recent lines in memory, and the last part for the next start. Players read or save it from the options, so a report has something to go on. It never leaves the computer and drops file paths; don't log names or anything typed. When something breaks, the player is told once and the game carries on if it can.
