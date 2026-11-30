// The two traffic measurements reported in the paper that are not chases:
//
//   npm run paper-data -- <seeds>
//
// 1. Spawn counting: straight-line (radial) against along-the-road (path) counting, with the
//    spawn bubble pinned over the elevated highway. Counts wrongly refused spawn spots, how
//    far each was from the highway (and, for comparison, how far every successful spawn was), and how many ground-level cars sit beside the highway.
// 2. Weather: mean traffic speed in a fixed city population, dry against rain.
//
// Writes data/spawn-counting.csv, data/spawn-events.csv and data/weather.csv.
import { mkdirSync, writeFileSync } from 'node:fs';
import { generateCity } from '../src/sim/mapgen';
import { World, type SpawnMode } from '../src/sim/world';

const DT = 1 / 30;
const seeds = Number(process.argv[2] ?? 10);
const map = generateCity('city', 1);
const hy = map.highwayY!;
const started = Date.now();

const spawnRows = ['mode,seed,wrong_refusals,spawned,ground_cars_within_60m,ground_cars_elsewhere,highway_cars,mean_cars'];
// Spawn events binned by distance from the highway, 10 m bins.
const BIN = 10;
const bins = new Map<string, number>();
for (let seed = 1; seed <= seeds; seed++) {
  for (const mode of ['radial', 'path'] as SpawnMode[]) {
    const w = new World(map, seed, { spawn: mode, routing: 'coarse', density: 1.5, tripShare: 0.3 });
    w.pinFocus(1700, hy);
    w.fillBubble();
    let wrong = 0;
    let lastTime = -1;
    let near = 0;
    let far = 0;
    let hw = 0;
    let cars = 0;
    let samples = 0;
    for (let i = 1; i <= 300 / DT; i++) {
      w.step(DT);
      // The log is a capped ring, so count each new entry as it arrives.
      for (const e of w.spawnLog) {
        if (e.time <= lastTime) continue;
        if (e.kind === 'wronglyFull') wrong++;
        // Refusals show where the bug bites; successful spawns show where spawn spots are at all.
        const key = `${mode},${e.kind},${seed},${Math.floor(Math.abs(e.y - hy) / BIN) * BIN}`;
        bins.set(key, (bins.get(key) ?? 0) + 1);
      }
      lastTime = w.time - DT / 2;
      if (i % 30 === 0 && i > 60 / DT) {
        samples++;
        cars += w.vehicles.length;
        for (const v of w.vehicles) {
          const cls = w.graph.links[v.link]!.cls;
          if (cls === 'highway') hw++;
          else if (cls === 'street' || cls === 'arterial') {
            if (Math.abs(v.y - hy) < 60) near++;
            else far++;
          }
        }
      }
    }
    spawnRows.push([mode, seed, wrong, w.stats.spawned, (near / samples).toFixed(2), (far / samples).toFixed(2), (hw / samples).toFixed(2), (cars / samples).toFixed(1)].join(','));
    console.log(`spawn ${mode} seed ${seed}: ${wrong} wrong refusals, near ${(near / samples).toFixed(1)}  (${((Date.now() - started) / 1000).toFixed(0)}s)`);
  }
}

const weatherRows = ['weather,seed,mean_speed_kmh,stopped_share'];
for (let seed = 1; seed <= seeds; seed++) {
  for (const weather of ['dry', 'rain'] as const) {
    const w = new World(map, seed, { routing: 'coarse', tripShare: 0.3, weather });
    w.populate(1500);
    let speed = 0;
    let stopped = 0;
    let n = 0;
    for (let i = 1; i <= 180 / DT; i++) {
      w.step(DT);
      if (i % 30 === 0 && i > 60 / DT) {
        for (const v of w.vehicles) {
          speed += v.v;
          if (v.v < 0.3) stopped++;
          n++;
        }
      }
    }
    weatherRows.push([weather, seed, ((speed / n) * 3.6).toFixed(2), (stopped / n).toFixed(3)].join(','));
    console.log(`weather ${weather} seed ${seed}: ${((speed / n) * 3.6).toFixed(1)} km/h  (${((Date.now() - started) / 1000).toFixed(0)}s)`);
  }
}
mkdirSync('data', { recursive: true });
writeFileSync('data/spawn-counting.csv', spawnRows.join('\n') + '\n');
writeFileSync('data/spawn-events.csv', ['mode,kind,seed,distance_bin_m,count', ...[...bins].map(([k, n]) => `${k},${n}`)].join('\n') + '\n');
writeFileSync('data/weather.csv', weatherRows.join('\n') + '\n');
