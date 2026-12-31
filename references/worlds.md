# Worlds, stories and balance

Lessons from larger games: two driving games, a shooter, a racing game, a creature game, an interrogation story and a first-person role-playing game.

## Build order

1. The rules without a page, and a bot that plays them. Simulate thousands of rounds before drawing anything: a balance table costs seconds and changes the design.
2. One place, made by hand, with its final look. Stop and let a person play it. Generators, more levels and more content wait for that answer.
3. Then content as data: levels, cases, creatures, tracks and chapters are tables or JSON that a checker can read. Add-ons are then more data.

## Places

- Prove that each place can be finished. A solver walks from the start, collects keys and reaches the exit. Test the solver too: give it three deliberately broken places, which it must refuse.
- Describe a place as rooms, doors and lists of things strewn by a seeded die, and let a script draw the grid. Four levels took one sitting that way, and a test checks that the drawn files match their descriptions.
- Let the solver also compare supplies with what must be fought, at every difficulty, and try each level from a bare start.
- Let the solver's own order drive a bot through the real rules. That finds what the solver assumes and the game doesn't allow.
- Moving step by step is replayed input to the same rules as moving freely, not a second set of rules.
- On a road, measure the place along the road by looking only at the neighbouring tiles. Bridges, laps, gates and rails follow from it.
- Give a player who gets stuck a way out that isn't reloading the page.

## Look

- Draw textures and models with small scripts, and look at the pictures before anything moves.
- Themes can make "yellow" red. Lamps, wood, skin and blood need a fixed hue, mixed only a little with the theme.
- Tell sides apart by shape as well (round and angular bases, an inlaid ring), and look at every game once in a nearly monochrome theme.
- Two-sided materials shade wrongly on faces whose corners run the wrong way round. Fix the order of the corners, not only the normal.
- Fewer samples per pixel in a costly shader (4 to 2) saved a third of the drawing time, with no visible loss.

## Balance

- Measure with bots of different skill, a clumsy one included (late by a quarter of a second, imprecise). The clumsy bot must finish without getting stuck, and the good bot must not be bored.
- Before making a level easier, look at how the bot loses. Twice it was the bot: it didn't climb out of a pool, and it stood in the frame of a shut door. A person would have done neither.
- When recorded rounds change, try the old bot on the new rules first. That tells a changed rule from a changed bot.
- After two failures in a row, make that one task a little easier, and say so on its card.
- Write down what the numbers should be before measuring, and report it when they are missed.

## Stories

- Save a story as its seed and its moves, and replay them on loading: small, and never inconsistent. The price is that a later change to the rules can break a story in progress. Give saves a version.
- Finished stories are kept as a record that later chapters can read.
- For adult themes: a plain warning first, a way to tone pictures down, nobody under age, invented places and groups, and consequences that the rules themselves show.
- Names: search them before publishing. Titles, creatures and brands are taken more often than one expects.

## Files from other players

- Treat a pack, a team code or a shared level as hostile: check every field, its length and its references, and refuse it with a sentence that says what is wrong. One bad entry must never stop the game from loading.
