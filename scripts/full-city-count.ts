// How many cars would the whole city need at the density the bubble uses?
//   npx tsx scripts/full-city-count.ts
// Backs the "about seven thousand cars" line in shot L1-02.
import { generateCity } from '../src/sim/mapgen';
import { World } from '../src/sim/world';
const map = generateCity('city', 1);
const b = map.bounds;
for (const seed of [1, 2, 3, 4, 5]) {
  // Normal bubble, for reference.
  const w0 = new World(map, seed, { spawn: 'path', routing: 'coarse', tripShare: 0.3, density: 1.5 });
  w0.pinFocus((b.minX + b.maxX) / 2, (b.minY + b.maxY) / 2);
  w0.fillBubble();
  // Same spawner and density target, with the bubble stretched over the whole map.
  const w = new World(map, seed, { spawn: 'path', routing: 'coarse', tripShare: 0.3, density: 1.5, spawnInner: 0, spawnOuter: 6000, despawn: 7000 });
  w.pinFocus((b.minX + b.maxX) / 2, (b.minY + b.maxY) / 2);
  w.fillBubble();
  
  console.log(`seed ${seed}: bubble ${w0.vehicles.length} cars, whole city ${w.vehicles.length}`);
}
