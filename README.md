# Neon Star Defender

[![Enter Make the best arcade game](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![Neon Star Defender rank](https://make.fun/badge/best-arcade-game-20261201-2000/25xr7yrs2y-oss/neon-star-defender/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![Neon Star Defender reward](https://make.fun/badge/best-arcade-game-20261201-2000/25xr7yrs2y-oss/neon-star-defender/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

You have three ships and one way to turn hostile fire against the swarm. Dash through incoming bolts to score phase cuts and charge a Nova. Chain cuts with takedowns, grab temporary weapon upgrades, and break the Warden's attack patterns.

## Play

Serve `game/` with any static HTTP server and open its root in desktop Chrome. For example, from this repository run `python3 -m http.server 8000 --bind 127.0.0.1 --directory game` and open `http://127.0.0.1:8000/`. The game uses local files and has no installation or build step.

| Control | Action |
| --- | --- |
| Enter | Launch, restart, or resume |
| WASD / arrow keys | Move |
| Mouse | Aim |
| Left click / Space | Fire |
| Shift / right click | Phase dash |
| E | Fire a fully charged Nova |
| P / Esc | Pause |
| M | Toggle sound |

Space targets the nearest emerged enemy until you aim with the mouse. The dash follows your movement, or your aim if you are standing still.

## Package

Run `MAKEFUN_OUTPUT_DIR=./out node main.ts` with Node.js 22.18 or newer to package the game, browser screenshots, and canonical dossier. The contest runner supplies `/output`.

## License

[MIT](LICENSE)
