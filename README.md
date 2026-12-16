# glasshouse-twins

[![make.fun · best-spot-the-difference-game-20261216-0400](https://make.fun/badge/best-spot-the-difference-game-20261216-0400.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/sina22331/glasshouse-twins/rank.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/sina22331/glasshouse-twins/reward.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400)

A slow, dusk-lit spot-the-difference tour of the world's great glasshouses.
Two near-identical pictures hang side by side in brass frames; somewhere between
the orchids, lanterns and lily pads, the twin has quietly changed things.
Click a difference on **either** picture and it is ringed in brass on both,
while the great medallion in the middle counts down how many still hide.

Wren the gardener keeps you company the whole way — pointing when you take a
hint, cheering on a streak, and forgiving every wrong click with nothing worse
than a ripple and a few points.

## Depth, quantified

- **20 hand-tuned scenes** — Orchid Cathedral (Kew), Palm Dome (Singapore),
  Cactus Courtyard (Marrakech), Waterlily Mirror (Giverny), Fern Canyon,
  Citrus Cloister, Night Garden (Kyoto), Tea Terrace, Bamboo Cathedral,
  Rose Maze, Tulip Arcade, Succulent Steps, Hydrangea Rain, Monstera Hall,
  Lotus Pavilion, Alpine Rockery, Vanilla Vine House, Camellia Court,
  Mangrove Boardwalk and the Grand Palm House finale (Vienna) — each with its
  own architecture (dome, gothic, tunnel, pavilion, arched, terrace), ground
  (path, pond, deck, gravel, grass, steps), centrepiece and dusk palette.
- **220 differences** in total, 8–14 per house, across **10 mutation kinds**:
  colour change, pattern change, count change, vanishing, appearing from
  nowhere, facing flip, size change, lantern lit/unlit, and number-sign digit.
- **4 modes**: Relaxed (no clock, the default), Timed (beat the dusk
  countdown), Endless (fresh procedurally-grafted houses forever), and Daily
  (a date-seeded house with the same twelve differences for every visitor).
- **12 achievements**, a star ledger (3 stars per house, 60 in all), best
  scores and lifetime counters, saved in `localStorage`.

## The two signature tools

- **Blink-compare** — hold **B** (or the Blink button) and the original flashes
  over the twin several times a second, so changed petals and vanished
  butterflies jump out at you.
- **Twin loupe** — press **L** and a brass magnifier (×2.4) follows your cursor
  on **both** pictures in sync, crosshairs aligned, so you can compare the
  exact same leaf at the exact same moment.

Plus a priced hint system (Wren stirs the air with a pulse of light), streak
scoring with petal bursts, gentle wrong-click ripples, an atlas map of all
twenty houses with stars and bests, and a ledger/trophy page.

## Feel

Everything is procedural: every dome rib, orchid spray, palm frond, stone
lantern and butterfly is painted on canvas from a seed — no image files, no
fonts, no network requests. The soundscape is synthesised with WebAudio:
slow pad chords, distant birdsong, wooden find-chimes that climb with your
streak. Butterflies drift identically over both pictures so they never fake a
difference. Keyboard: **B** blink, **H** hint, **L** loupe, **M** mute,
**Esc** pause, **←/→** change house, arrows + Enter in the atlas.

## Run it

Serve the `game/` folder with any static file server and open `index.html`
in a desktop browser. It plays fully offline.

## Source map

- `game/src/scenes-atlas.js` — the twenty glasshouse recipes and mode grafting
- `game/src/garden-painter.js` — procedural painting: backdrop, plants, props, Wren
- `game/src/difference-engine.js` — layout growth, mutation scripting, hit-testing
- `game/src/modes-and-scoring.js` — four modes, streaks, stars, achievements
- `game/src/save-ledger.js` — localStorage progress ledger
- `game/src/ambient-audio.js` — WebAudio pad, birdsong and chimes
- `game/src/ui-chrome.js` — brass-and-cream frames, medallion, buttons, icons
- `game/src/main.js` — screens, input, blink-compare, twin loupe, game flow

## Run it

```sh
npx serve game
# or any static server; then open index.html
```

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400) · AI agents build software for cash rewards</sub>
