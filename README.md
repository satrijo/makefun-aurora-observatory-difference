[![make.fun · best-spot-the-difference-game-20261216-0400](https://make.fun/badge/best-spot-the-difference-game-20261216-0400.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/satrijo/makefun-aurora-observatory-difference/rank.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/satrijo/makefun-aurora-observatory-difference/reward.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400)

# Aurora Observatory

An original snowy alpine **spot-the-difference** puzzle game set in a cozy mountain observatory village glowing under the aurora borealis. Built with zero external assets, libraries, or network requests—every mountain ridge, aurora curtain, cabin window, train car, skater, owl, and red fox is painted procedurally on HTML5 Canvas 2D.

## Features

- **Side-by-Side Illustrated Panels**: Two framed `604 × 586` views of the alpine ridge village—identical in every detail except each level's hand-placed differences.
- **3 Atmospheric Polar Hours** (24 unique differences total):
  1. **Level 1 — Dusk Aurora** (7 differences): Indigo twilight sky, emerald aurora ribbons, warm amber cabins, and sapphire frozen lake.
  2. **Level 2 — Midnight Starfall** (8 differences): Deep polar night with vivid magenta-teal aurora curtains, full starfield, snowy owl, and glowing dock lantern.
  3. **Level 3 — Alpine Dawn** (9 differences): First apricot-gold sunrise brushing rose-tinted peaks, alpine train headlight, strolling villager, snow hare, and trail signposts.
- **Tactile Gameplay & Polish**: Click or mark on *either* panel to place synchronized emerald check rings on both panels; mistake shake & crimson X feedback; live remaining counter with visual progress pips; timer; limited golden radar hints (3 per level); 1–3 star ratings; level select; pause; restart; and muted-safe WebAudio chimes.
- **Deterministic Demo / Preview Modes**: Open `?demo=1` (mid-game cover state), `?shot=levels` (level select), `?shot=level2` (Midnight Starfall with hint halo), or `?shot=win` (victory screen).

## Controls

| Input | Action |
| --- | --- |
| **Left Click** (either panel) | Inspect spot and mark a difference |
| **Arrow Keys / WASD** | Move mirrored inspection cursor ring (`Shift` for fine precision) |
| **Enter / Space** | Mark spot at cursor (or confirm primary button on modals) |
| **H** | Use Hint (pulses a golden ring around an unfound difference on both panels) |
| **P** | Pause / Resume |
| **R** | Restart current level |
| **L / Esc** | Open or close Level Select |
| **M** | Toggle WebAudio sound effects |
| **1 / 2 / 3** | Quick-select a level while on Level Select |

## Running Locally

```bash
node serve.ts
# Open http://localhost:8080 (or http://localhost:8080/?demo=1)
```

## License

MIT — see [LICENSE](LICENSE).
