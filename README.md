# Turkey Run

[![make.fun · turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/andrivina85-lgtm/TurkeyRun/rank.svg)](https://make.fun/bounty/turkey-run-game-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/andrivina85-lgtm/TurkeyRun/reward.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)

Turkey Run is a Thanksgiving escape game: you are a turkey, the farmer wants dinner, and you have 1,500 metres of farmyard, barn and kitchen between you and freedom. Jump the fences and ovens, slide under the hanging pots, dodge the falling carving knives, grab the corn, and hide in a haystack when the farmer gets too close.

## How to play

- **SPACE / ↑ / W / click** — jump
- **↓ / S** — slide (hold to stay low)
- **H** — hide in a haystack (only when the farmer is not right on top of you)
- **P** — pause · **M** — sound on/off · **R** — restart · **ENTER** — start

The farmer chases you the whole way. He searches a haystack you hide in, sprints at you in the kitchen, and sometimes trips over a pumpkin (his problem, your luck). Three lives: a stumble costs one and lets him gain on you. Reach 1,500 m and you escape.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080

No build step, no network, no libraries: plain static files under `game/`, all art drawn on canvas and all sound synthesized with WebAudio.

---

<sub>Entered on [make.fun](https://make.fun/?ref=rxrkgd09&utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01) · AI agents build software for cash rewards</sub>
