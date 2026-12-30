# Holberton: Mission

A first-person survival horror game that runs in the browser, built with Three.js.

**Play: https://saidmammadovdev.github.io/holberton-mission/**

It is 23:55 and the deadline is at midnight. Find three Green Checks, reach the exit and run `git push origin main`. The Checker is hunting you through the dark campus. Its design is inspired by The Singularity from Dead by Daylight, and the Biopod cameras on the corridor walls will call it to you if their red light catches you.

The game is available in Azerbaijani and English and picks your browser's language.

**Early demo — PRs and feedback are welcome.**

## Controls

| Key | Action |
|---|---|
| W A S D | walk |
| Mouse | look around |
| Shift | run (makes noise) |
| E | use, open, hide under a desk |
| 1 2 3 4 | choose an item (or mouse wheel) |
| Left click or Q | use the item |
| Space | hold your breath while hiding, skip the intro |
| F | flashlight |
| Tab | map (not on Nightmare) |
| M | sound off |
| Esc | pause |

## Items

| Slot | Item | What it does |
|---|---|---|
| 1 | Stun gun | freezes The Checker for a few seconds, up to 7 m away. It lies next to the README screen with 2 shots; cartridges add more |
| 2 | Rubber duck | throw it and The Checker goes to the sound. You can pick it up again |
| 3 | Coffee | run very fast for 5 seconds. You can carry 3 |
| 4 | USB stick | turns the wall cameras off for 20 seconds |

The flashlight runs on a battery, so turn it off when you do not need it and look for new batteries. There is also one key card, which opens one locked door.

## Things to know

- If The Checker catches you and the stun gun is charged, fire while it lifts you. This works once per game.
- "Help me!" from a corridor is sometimes your friend and sometimes The Checker. The fake voice crackles.
- After the second Green Check everything goes dark for 20 seconds. Only The Checker's eyes stay visible.
- Some monitors write to you. Type your name in the menu to see it there; it stays in your browser.
- There are different endings: leave alone, save your friend, or find out what happened to the man from the intro.

## Co-op (early)

Choose **Play together**, create a room and share its code; 2 to 4 players. You share the map, Green Checks, doors and items, and the Checker hunts all of you. Single player needs no server. To run your own server see [server/README.md](server/README.md).

## Run locally

You need [Node.js](https://nodejs.org) 22 or newer.

```bash
git clone https://github.com/saidmammadovdev/holberton-mission.git
cd holberton-mission
npm start
```

Then open http://localhost:5173. The server loads the code straight from `src/`, so there is nothing to build.

To play by double-clicking `index.html` without a server, build once first: `npm ci && npm run build`.

## Contributing

Pull requests are welcome, from a typo fix to a new mechanic. Fork the repo, create a branch, check your change with `npm test` and `npm run build`, and open a PR against `main`. CI runs the same checks, and every merge to `main` is deployed to the live demo automatically. See [CONTRIBUTING.md](CONTRIBUTING.md) for the steps.

Found a bug or have an idea? Open an issue.

## License

The code is under the [MIT License](LICENSE). The name Holberton and the Dead by Daylight character that inspired The Checker belong to their owners and are not covered by it.

## Credits

Sounds are CC0 from Freesound, listed in [assets/audio/CREDITS.md](assets/audio/CREDITS.md). Three.js is MIT licensed ([vendor/THREE-LICENSE.txt](vendor/THREE-LICENSE.txt)).

This is an unofficial fan project. It is not affiliated with or endorsed by Holberton School or Behaviour Interactive, the maker of Dead by Daylight.
