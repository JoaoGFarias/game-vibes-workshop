# Computer players

Write the player in `rules.js` as a function of a position, a time limit and a seed, and run it in a worker (see "In a thread"). It may use only what a player could know.

## Choosing a method

| Game | Start with |
| --- | --- |
| Everything visible, few moves (checkers, chess) | Alpha-beta: deepen one move at a time, order moves, remember positions, follow captures to the end |
| Many moves, hard to judge (Go, Hex) | Monte Carlo tree search, then a small network to judge positions |
| Hidden cards or tiles | Deal the unknown out at random so that it fits what has been shown, play each deal out, keep the move that does best overall |
| Several units a turn (tactics) | Try whole turns on a copy with different aims, let the other side answer, keep the best |
| Roguelikes, action | Simple rules the player can read. Predictable enemies are the game; cleverness spoils it |

Language models are a poor fit for opponents: large, slow and weaker than search. They help more while building.

## Levels

- Where a weak level adds chance to its scores, never add it to a forced win or loss, or the player sees it wander past a mate in one.
- Make weaker levels think less or judge with a little noise, not blunder at random. Levels should differ clearly: about 75–85% wins against the one below.
- Keep the level people already beat, and add a stronger one above it.
- Let the hint and the review use the strongest player there is.

## Is it really stronger?

- Play the new against **the version players have**, at **equal time per move**, swapping sides, from varied openings, on a quiet computer. A cleaner rewrite can lose simply by running at half the speed.
- 11–13 or 27–29 says "about level". To show a small gain you need hundreds of games; a big one shows in twenty.
- Compare speed (positions a second) as well as results.

If the player tries whole turns and keeps the best, more tries are the cheapest strength there is. After the first dozen fixed ones, make each try a small random change to the best so far. In a hex battle game, 160 tries like that beat 16 fixed ones in 83 of 96 battles, for two seconds of thinking.

Keep today's levels as they are and put the stronger player on top as a new one, so nobody's level gets harder overnight. Changes that win by less than the matches' own spread are luck: of five new weightings in a dominoes player, none was kept.

## A network inside the page

A network of about a million numbers fits: one byte a number is about 1.1 MB, or 1.5 MB as text in `index.html`.

1. **Look for an existing one first**, and check the licence of the network itself, not only of the program. KataGo's older "g170" networks, for example, are in the public domain (CC0). Keep the notice beside the file.
2. Write a plain, slow version that reads the original file, and check that it gives sensible answers in positions anyone can judge.
3. **Compare with the original program** on whole games, output by output. Inputs are where mistakes hide: the order of features, whose view they take, averages before or after scaling, the rule settings.
4. Then write the fast version (Rust for `wasm32-unknown-unknown` with `simd128` works well, and needs no libraries) and compare it with the plain one: differences near 0.00001.
5. Store the filters as one byte a number with a scale for each output, and measure what it costs: same favourite move in 95% or more of positions.
6. Search with it: follow the moves it likes most, weighed by how often each was tried, and average its judgements. Even one or two looks make a strong level, and seconds of thinking a very strong one.
7. Record the original's answers for a few positions as a test, so the check stays with the game.
8. Where WebAssembly can't run, fall back to the simple player.

## Training your own judge

For a board game with search, a table of small shapes (every way to fill eight squares, say) is quicker to look up than a network, and needs only Node to train.

1. **Make the search fast first.** Flat typed arrays, moves made and taken back on one board, and a judgement updated piece by piece gave one game ten times as many positions a second.
2. **Prove it equals the slow rules** before training on it: count all positions some moves deep both ways, and compare its values with a plain search. Explain every difference (following forced moves further is one) by giving the plain search the same rule, until none is left.
3. Let it play itself from random openings, a few milliseconds a move. Keep quiet positions, with the final result and what the search thought.
4. Fit to a mix of both. Hold some games back, and watch the error on those only. Teach each position from both sides, so that it is worth the opposite to the other.
5. Match the new against the old, as above. Drop it if it doesn't win. In checkers, seven minutes of self-play on twelve threads were enough to beat the search it came from by 79 games to 1, with 16 draws, at equal time.

## In a thread

- Build the worker from the text of self-contained functions (`new Worker(URL.createObjectURL(new Blob([...])))`), since a page opened from a file can't load a second script as a worker.
- Give each question a number and drop answers to old ones. To cancel, end the thread and start another.
- If no worker can start, think in the page, briefly.
- Wait at least half a second before the computer moves, so the player sees what happened.
