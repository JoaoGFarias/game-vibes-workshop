# Speed and release

## Speed

- Music gets an `AudioContext` of its own with `latencyHint: 'playback'`; sound effects keep the quick one. In one game gaps fell from 5% to under 1%. Notes go in a little ahead, bit by bit.
- Count draw calls (`renderer.info.render.calls`). Merge parts that never move with `fuse(group)` and draw many copies with `InstancedMesh`; 1,500 calls became under 500 in one game with no visible change.
- Redraw shadows only when something moved (`shadows(moving)`).
- The frame lowers sharpness when pictures come late and raises it again, draws less often behind a still screen, and at half rate while a board waits (`resting()`).
- In hot loops over typed arrays, `for (let k = 4; k--;)` over a prepared list beat `for...of` by half. Measure before and after; most code doesn't matter.

## Before publishing

- **No links in the repository.** Omarchy's installer leaves symbolic links out, so a file that is a link is missing on the player's computer. Use a copy and a test that both are the same.
- **Look at the address in your commits** (`git log --format=%ae`) before the first push. GitHub's no-reply address keeps your own out of public history.

- [ ] `npm run check` and `npm run browser` pass
- [ ] Every screen looked at in a dark and a light theme, and in German or French, and Chinese
- [ ] A whole game played, ended, and **played again**; a saved game continued after a reload
- [ ] `Esc` and `Q` lead back to the list from everywhere
- [ ] `icon.svg` reads at 32 pixels; `README.md` has a picture, the keys, how to build and test, and what is *not* checked
- [ ] Licences and credits for anything that isn't yours. Ideas may come from anywhere; code and art only where the licence allows
- [ ] `LICENSE`, and `LICENSE-omarchy` with the notice of the template the frame came from
- [ ] The name and the idea looked up (Steam, itch.io, GitHub) before much is written: two good ones of ours were taken
- [ ] No personal paths, names or addresses: `git grep -nE "/home/|@"`
- [ ] The owner has said yes to a public repository

The repository is named `omarchy-<name>-game`, with `index.html` and `icon.svg` at the top, and then `omarchy games vibes install <url>` installs it. Everyone who installs it runs the code, so publish only what the tests passed on.
- **Say what the game is in its page.** Beside the description: `<meta name="game-category" content="board">`, `game-players` ("1-2"), `game-input` ("keyboard mouse gamepad", each enough by itself) and, only for adults, `game-adult` with the reason. Proposed to the plugin Game Hunter on 2 January 2027 (smolamSK/omarchy-gamehunt, pull request 2); until somebody reads them they do no harm.

## Versions

- One source: `version` in `package.json`. The build puts it where the code says `'@version'`; the options, the log and the saves show it, and `test/version.test.js` fails if they differ.
- What a player notices goes under "## Next" in `CHANGELOG.md`, in the same change. MAJOR: saves, best scores or shared codes from before no longer work or compare. MINOR: something new, or changed rules. PATCH: repairs, speed, texts. Tests and documents alone make no version.
- `npm run release -- minor` refuses with uncommitted work, with nothing under Next, or if GitHub's tests for that commit aren't green. It commits and makes an annotated tag (`same` keeps the number, for a first tag). Then `git push --follow-tags`.
- A pushed tag is never moved. A mistake gets a new number.
- `omarchy games vibes install` always clones the newest state of the main branch and can't take a tag. So `main` must always be playable.

## Afterwards

- Look at the first CI run rather than assuming it passed. Queued is not passed.
- Changing stored data? Read the old form too, or players lose their saves.
- When a computer player changes, say so: people's results against it no longer compare.

## While working

- Heavy runs go at low priority (`nice -n 19`) with a sensible number of jobs; somebody else may be using the computer.
- Several helpers at once: one folder each for the game and one each for temporary files. Two scripts called `w.py` in a shared folder, and one helper ran the other's.
- Never `cp` onto a path others share: it may be a link to somewhere else.
- On a laptop, watch the battery: hours of tests can use more than the charger gives. Hold long runs while it is low or draining.
- Look at a file before deleting it, above all in a game's folder: `scratch.html` may be the owner's.
- Third-party programs may change the desktop when first run; AppImages can be picked up and moved by an AppImage helper. Unpack them in a cache folder (`--appimage-extract`) and run what is inside.

## Outside Omarchy

- **On a website:** the page needs only `three.min.js` in the folder above it. `onWeb` in `src/shared/kit.js` tells a website from Game Vibes, and then Q and Escape go to `../` instead of back in the history. To try it, serve it on `127.0.0.2` (`python3 -m http.server --bind 127.0.0.2`): only your computer can reach that, and the game takes it for a website.
- **As a download for Windows, Mac and Linux:** a zip with `index.html` (its `src="../three.min.js"` changed to `src="three.min.js"`), `three.min.js`, the licences of the game, the frame and three.js, and a short README. Attach it to a GitHub release under the same name each time, so that `releases/latest/download/<name>.zip` keeps working.
- **Violence:** GitHub's rules cover Pages and repositories. Read them before you publish, put a page with a warning before a game for adults, and don't show in the picture what the warning is about.
- **On itch.io:** a zip with `index.html` at the top and everything beside it. The game runs in a frame there, so there is no list to go back to: make `canLeave` always false in that package, or Q leads players to an empty page. Try it inside an `<iframe>` of the size you will give on the page. Let a script make the package from the finished `index.html`, and let it stop when a text it replaces isn't there exactly once.
- **Shops have rules about AI.** itch.io wants it declared; some portals and jams exclude it, code included. Read the page of the shop or jam itself, not a list that mentions it.
