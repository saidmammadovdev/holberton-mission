# Contributing

## Steps

1. Fork the repository on GitHub, then clone your fork:
   ```bash
   git clone https://github.com/YOUR-USERNAME/holberton-mission.git
   cd holberton-mission
   npm ci
   ```
2. Create a branch:
   ```bash
   git switch -c fix/short-description
   ```
3. Make your change and play it: `npm start`, then open http://localhost:5173 (add `?debug` to get a `game` object in the console).
4. Check it:
   ```bash
   npm test
   npm run build
   ```
5. Commit, push and open a pull request against `main`:
   ```bash
   git commit -am "fix: short description"
   git push -u origin fix/short-description
   ```

Keep a PR to one change and say how you tried it. Do not commit `dist/`; the deploy workflow builds it.

## Where things are

| File | What it does |
|---|---|
| `src/config.js`, `settings.js` | balance numbers and difficulty levels |
| `src/layout.js`, `world.js` | rooms, walls, furniture, the 3D scene |
| `src/checker.js` | how The Checker behaves |
| `src/checker-model.js`, `biotech.js` | how it looks and moves |
| `src/biopods.js` | corridor cameras |
| `src/player.js`, `main.js` | the player and the game loop |
| `src/i18n.js` | all on-screen text; add every key in both `az` and `en` |

Code comments are mostly in Azerbaijani. Comments in English are fine too.

Only add assets you are allowed to share, and credit them. No photos of real people.

By opening a pull request you agree to release your contribution under the [MIT License](LICENSE).
