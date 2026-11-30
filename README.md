# GTA Traffic Sim

A 2D top-down city that rebuilds, piece by piece, the kind of traffic system open-world games use to make a city feel alive. Built for a YouTube video.

**What this is based on.** The routing and spawning ideas come from a public Take-Two patent, US 11,071,916 ("System and method for virtual navigation in a gaming environment"), plus what modders have documented about GTA V's data files. Rockstar has never confirmed what ships in any particular game, so treat this as "the system they patented", not a look inside GTA VI. No Rockstar code, art, or assets are used.

## What's in it so far

| Chapter | Idea | What you can toggle |
|---|---|---|
| 1 | A city is a graph of nodes and links | Graph overlay, car count |
| 2 | A* routing gives cars a destination | Search replay, routing on or off |
| 3 | The coarse graph: keep only the forks | Fork overlay, full vs coarse search |
| 4 | Traffic only exists in a bubble around the player | Bubble overlay, radial vs along-the-road density check |
| 5 | Every car drives from a three-number curve, per weather | Weather, curve charts |
| 6 | Police: vision cones, last known position, dispatch by stars | Stars, escape strategy, police tactic, manual driving |

The police numbers (units per star, hide timers, damage) and tactics are this project's own. Only the overall shape follows what is documented about GTA V.

## Run it

```
npm install
npm run dev        # open the printed URL
```

Other commands:

```
npm test                 # sim, routing, and front-end smoke tests
npm run build            # one self-contained dist/index.html
npm run frames           # render a still of every stage to out/frames (no browser needed)
npm run bench:routing    # full vs coarse search cost as the city grows
npm run health           # quick traffic health numbers
npm run chases -- 40     # the escape experiment: 40 chases per configuration (75 configurations)
npm run chases -- --merge  # combine shard files into data/chase-results.csv and the in-app chart
```

`npm run chases -- 40 0/1 psychic` runs only one kind of police knowledge (`search` or `psychic`). `npm run sweep -- 40` reruns three escape strategies while police top speed goes from 1.3x to 1.9x the limit. `ASPECT=tall npm run frames` renders 1080x1920 portrait stills.

`npm run record` renders every shot in the storyboard to `recordings/<id>.mp4` (1920x1080, 30 fps, needs ffmpeg). `npm run record -- L3-04 L6-02` renders just those shots, and `--preview` makes quick half-size versions in `out/preview`. `npm run record -- --shorts` renders the five vertical 1080x1920 shorts in `storyboard/shorts.ts`, captions burned in, to `recordings/shorts`. `npm run storyboard` rewrites `storyboard/STORYBOARD.md`. The shot list, with the narration for each shot, is `storyboard/shots.ts`.

The experiment can be split across cores: `npm run chases -- 40 0/2` and `npm run chases -- 40 1/2` in two terminals, then merge.

## Controls

| Key | Action |
|---|---|
| Left / Right | Previous / next stage |
| 1 to 6 | Jump to a chapter |
| 0 | Replay the current stage from the start |
| Space | Pause |
| [ and ] | Slower / faster |
| G, C, B, S | Graph, forks, bubble, spawn marks |
| F | Follow the hero car |
| M | Routing: wander, full graph, coarse graph |
| P | Density check: radial or along the road |
| - and + | Fewer / more cars |
| R, T | New route, switch search view |
| W | Weather: dry or rain |
| X | Start or restart a police chase (any stage with the hero car) |
| Y and U | Wanted level down / up |
| K | Escape strategy (the last option is manual driving) |
| O | Police tactic |
| J | What the police know: they must search, or they always know where you are ("psychic") |
| Arrow keys | In manual driving: left / right pick the turn at the next junction, down brakes. Use , and . to change stage |
| V | Visual style: monochrome text look (default) or the original colour look |
| A | Frame the view as a centred 9:16 column for vertical clips |
| H | Hide panels for recording (Esc or double-click to bring them back) |

Drag to pan, scroll or pinch to zoom. The stage is kept in the URL (`#3b`, or `#3b-clean` with panels hidden, `#6c-clean-tall` for a clean vertical shot), so a shot can be reopened directly.

## Reproducibility

Every random choice goes through a seeded generator and the sim runs on a fixed timestep, so a stage replays identically every time. That is what lets footage be recorded last, straight from the stage presets.

## Layout

```
src/sim      the simulation: graph, map generator, A*, coarse graph, traffic, spawner
src/render   canvas drawing (shared by the browser and the headless frame renderer)
src/app      stage presets and the browser front end
scripts      headless tools: frames, benchmarks, health checks
tests        vitest suites
data         benchmark results used in the video
```

## Measured so far

Full vs coarse search over 400 random trips per city size (`data/routing-bench.csv`):

| Intersections | Nodes (full) | Nodes (coarse) | Searched per trip (full) | Searched per trip (coarse) | Less work | Identical routes |
|---|---|---|---|---|---|---|
| 36 | 291 | 31 | 101 | 11 | 8.8x | 400/400 |
| 1,026 | 8,503 | 983 | 2,042 | 237 | 8.6x | 400/400 |
| 4,104 | 34,028 | 3,931 | 7,577 | 877 | 8.6x | 400/400 |

The saving is flat at about 8.6x. It tracks how many low-level nodes sit between forks, not how big the city is.

Police who must search against police who always know where you are, 3,000 chases each from the same seeded starts (`data/chase-results.csv`). Escape rate by wanted level:

| Stars | 1 | 2 | 3 | 4 | 5 |
|---|---|---|---|---|---|
| Police must search, all strategies | 98% | 91% | 67% | 17% | 16% |
| Psychic police, all strategies | 95% | 75% | 58% | 4% | 2% |
| Hide, police must search | 96% | 61% | 23% | 0% | 0% |
| Hide, psychic police | 80% | 8% | 0% | 0% | 0% |
| Highway, police must search | 100% | 100% | 92% | 47% | 41% |
| Highway, psychic police | 99% | 98% | 88% | 8% | 4% |

In psychic mode every unit always drives at the hero's true position, but the hide timer still runs on real line of sight. The police rules, speeds and timers are this project's own design, so these are results about this sim, not about any shipped game.

Police speed sweep, 40 chases per point (`data/pace-sweep.csv`): with police top speed anywhere from 1.3x to 1.9x the limit (the hero drives at 1.6x), heading for the highway stays ahead of hiding at three and five stars. The ranking did not flip in that range.

A third police mode, `heat`, is this project's reading of two changes Rockstar has described for GTA VI: officers search a designated area, and they know which car the player is driving. Here the hide timer only ends a chase once the car is out of the search area (or the area has gone cold after three timers), and a driver who switches cars unseen is only recognised by an officer within 25 m. The sizes and timings are invented. 3,600 chases, 120 per point:

| Stars | 1 | 2 | 3 | 4 | 5 |
|---|---|---|---|---|---|
| Highway | 100% | 100% | 92% | 47% | 39% |
| Hide | 43% | 24% | 5% | 0% | 0% |
| Hide, timer only (the `search` mode above) | 96% | 61% | 23% | 0% | 0% |
| Break line of sight, then switch cars | 82% | 80% | 48% | 3% | 1% |

The plans that keep moving score the same as in `search` mode, because they leave the search area anyway.

## Paper

The full write-up, with methods, statistics and limitations, is in [`paper/paper.pdf`](paper/paper.pdf). See `paper/README.md` to rebuild it from the data.
