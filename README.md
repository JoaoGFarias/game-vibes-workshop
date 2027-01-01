# Game Vibes workshop

A skill for Claude Code, or any agent that reads `SKILL.md` files, about building larger games for [Omarchy](https://omarchy.org) Game Vibes: tests, languages, accessibility, logging, computer opponents and publishing. It comes with a small starter game that has all of that in place.

It builds on Omarchy's own `omarchy-make-game` skill, and was written while making six games with it.

## Install

```bash
git clone https://github.com/JoaoGFarias/game-vibes-workshop ~/.claude/skills/game-vibes-workshop
```

Then ask for a game, or start one yourself:

```bash
~/.claude/skills/game-vibes-workshop/scripts/new-game.sh gem-rush "Gem Rush"
```

The starter needs Node 24 or newer for its tests, and `playwright-cli`, which comes with Omarchy, for its browser tests. The game itself needs nothing.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md).

## Licence

MIT (`LICENSE`). The starter's frame grew out of the template in Omarchy's `omarchy-make-game` skill, also MIT, so `starter/LICENSE-omarchy` goes along with every game made from it. The starter's translations were made by an AI and no native speaker has checked them.
