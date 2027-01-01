# Physics: how to review it, and what was found

From reviewing 15 games in January 2027. Read it before writing anything that moves, and before "improving" something that already does.

## Measure first

- **Time of one rules step**, middle and slowest 1%, in Node where the rules have no drawing. Ours took 0.01 to 0.2 ms of the 16.7 ms a picture has. None needed speeding up, and no trick with square roots would have shown.
- **Fingerprint of many whole rounds** (a hash over every position): the proof that a clean-up changed nothing. Small in code: `test-browser/measure/rounds.js` in Pinball, `test/whole.test.js` in the games with cars.
- **How a round goes** (length, score, wins) with a bot, before and after each change that is meant to change something.
- **The bot must not be a clock.** One that flips at fixed times found ways that repeat for ever once friction was missing, and its rounds got 40% shorter with the smallest change. The same bot with varying timing showed a difference of 3%. Vary the timing, from seeded dice, before believing any number about difficulty.
- **How deep bodies end up in walls and in each other** after each step. Zero with the bot doesn't mean zero: build the awkward case by hand, such as somebody pressed between a player and a wall.

## Two kinds of commit, never in one

1. Same result: moving code, sharing it, speed. The fingerprint must not change by one digit.
2. Changed behaviour: new recordings, with the reason and the numbers before and after in the message.

Do 1 first. Physics buried in a 3,000-line file can't be tested; in a file of its own it can be held to 100%.

## What was wrong, most common first

- **Drawn without smoothing.** Rules run 60 or 120 times a second and pictures come when they like, so a fast thing moves two steps in one picture and three in the next. On a 60 Hz screen a pinball jumped by nearly its own radius. Keep the place before each step and draw between the two (`shared/smooth.js`). Something that was put elsewhere is there at once.
- **Drawn ahead instead of between.** Guessing on with the speed pushes cars into walls for a moment in every crash. Draw between.
- **Movement tied to the picture rate:** `x += (to - x) * 0.2` in drawing code. Use `damp(x, to, 12, dt)`. Look for constant factors without `dt`.
- **Grip without a limit.** `side *= exp(-grip * dt)` looks fine in a corner, and stops a car that was hit sideways as if its tyres could pull 20 g. Cap what tyres can take off in a second, above what ordinary driving needs.
- **Spin without memory.** Steering that sets the turning speed also ends a spin from a crash in a tenth of a second. Let what is faster than steering can be die away more slowly.
- **Contact without friction.** A ball that never spins bounces like light off a mirror. Friction at the contact, as much as stops the surface sliding and no more than the grip times the push, gives spin for five lines of code.
- **Making room without looking.** When two bodies part, the one that is pushed has to be checked against walls again.

## What was right, and worth keeping

- Small steps for small fast things: no step longer than a fifth of the thinnest wall or the ball's radius.
- Energy never grows in a collision. Test exactly that: energy before and after, and the common push kept.
- Turn-based games, cards and boards need no physics. Movement by time, with an arc or a damped glide, is enough. Skip them and write down why.

## Sharing it between games

- One master, the same file in each game that needs it, a script that reports differences, and the same test file beside it. No library at run time, since each game stays one file.
- **A factory with overrides:** `motor({ spec, tyres: 60, collide: own })`. Every number and every step sits in one object, and steps call each other through that object, so whatever a game hands in is used everywhere. Nobody edits a copy.
- Test the overrides: that each number means what it says, and that the other steps use a replaced one.
- The shared tests need a recorded scene of their own. Without it the mutation test found 71 unnoticed changes that only one game's recorded races had caught before.
- Share what is the same, not what sounds the same. Two games with rooms shared 80 lines (walking in pieces, sliding along boxes, spreading out to find the way). Sight stayed apart, since one has heights and the other doesn't.

## Aiming at parts of a body

- The head and the middle of the chest as balls that move with the way a figure faces, the rest by height and by how far from the middle the line passes. Measure them on the drawn figures, over a whole step.
- Aim help may bend a near miss onto the body, never onto the head.
- Players without a mouse need the height to settle by itself on whoever is ahead, and it must stay where they put it.
