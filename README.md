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
| Space | hold your breath while hiding, skip the intro |
| F | flashlight |
| M | sound off |
| Esc | pause |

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
