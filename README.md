# Neon Star Defender

[![Enter Make the best arcade game](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![Neon Star Defender rank](https://make.fun/badge/best-arcade-game-20261201-2000/25xr7yrs2y-oss/neon-star-defender/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![Neon Star Defender reward](https://make.fun/badge/best-arcade-game-20261201-2000/25xr7yrs2y-oss/neon-star-defender/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

Choose a hull and clear eight waves. Dash through incoming bolts to score phase cuts and charge Nova, or graze them to trigger Overdrive. Chain cuts, grazes, and takedowns for up to an ×8 multiplier. Survive the enemy formations, then beat all three phases of Warden IX.

| Hull | Primary | Advantage | Secondary with Q |
| --- | --- | --- | --- |
| Aegis | Pulse | Starts with one shield cell | Recharge Guard |
| Comet | Spread | Recharges phase dash faster | Shock Fan |
| Vector | Lance | Moves faster | Rift Spear |

Collect weapon evolutions and shield cells during combat. Between waves, choose one of three tactical upgrades for the rest of the sortie.

## Screenshots

| Loadout selection | Wave 4 upgrade draft |
| --- | --- |
| ![Three hulls and their secondary systems](screenshots/01-loadout.jpg) | ![Upgrade draft with active Graze Overdrive and an ×8 combo](screenshots/02-upgrade-draft.jpg) |
| **Warden IX, phase III** | **Mission clear** |
| ![Nova cutting through Warden IX's Crown Spiral](screenshots/03-warden.jpg) | ![Wave 8 combat report with a final score of 257375](screenshots/04-combat-report.jpg) |

## Play

Serve `game/` with any static HTTP server and open its root in desktop Chrome. For example, from this repository run `python3 -m http.server 8000 --bind 127.0.0.1 --directory game` and open `http://127.0.0.1:8000/`. The game uses local files and has no installation or build step.

| Control | Action |
| --- | --- |
| 1–3 / ↑↓ / click | Select a loadout |
| Enter | Launch, restart, or resume |
| WASD / arrow keys | Move |
| Mouse | Aim |
| Left click / Space | Fire |
| Shift / right click | Phase dash |
| E | Fire a fully charged Nova |
| Q | Use your hull's secondary system |
| 1–3 / ←→ + Enter / click | Choose a card during the Upgrade Draft |
| P / Esc | Pause |
| M | Toggle sound |
| L | Return to loadouts from the combat report |

Space targets the nearest emerged enemy until you aim with the mouse. The dash follows your movement, or your aim if you are standing still.

## Package

Run `MAKEFUN_OUTPUT_DIR=./out node main.ts` with Node.js 22.18 or newer to package the game, browser screenshots, and canonical dossier. The contest runner supplies `/output`.

## License

[MIT](LICENSE)
