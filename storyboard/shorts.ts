/**
 * The five vertical shorts. Each is one 1080x1920 clip with its captions burned in,
 * because a short has to work with the sound off. Each one stops on a question that
 * the long video answers. Render with `npm run record -- --shorts`.
 */
import { chase, hideFromPsychics, hideFromSearchers } from './shots';
import type { Shot } from './types';

export const SHORTS: Shot[] = [
  {
    id: 'SHORT-1-psychic-police',
    section: 'Shorts',
    kind: 'split',
    left: { stage: hideFromSearchers, label: 'POLICE ONLY KNOW WHAT THEY SEE' },
    right: { stage: hideFromPsychics, label: 'POLICE ALWAYS KNOW WHERE YOU ARE' },
    cam: { mode: 'follow', zoom: 1.9 },
    vo: 'Same chase, same hiding spot. On top, the police only know what they can see. On the bottom, they always know where you are. What does that do to your odds?',
    onScreen: 'Two copies of one chase, stacked. The car hides in both. Only one police force has to look for it.',
    tag: 'My sim',
    seconds: 27,
    captions: [
      { at: 0, until: 5, text: 'Same chase. Same hiding spot.' },
      { at: 5, until: 12, text: 'Top: the police have to search.' },
      { at: 12, until: 20, text: 'Bottom: they always know where you are.' },
      { at: 20, until: 27, text: 'What does that do to your odds?' },
    ],
  },
  {
    id: 'SHORT-2-zoom-out',
    section: 'Shorts',
    kind: 'sim',
    stage: '4a',
    vo: "How many cars is this city simulating? Just these. The rest of the map is empty, and here's why.",
    onScreen: 'Follow one car through busy streets, then pull back until the traffic is a small bubble in an empty city.',
    tag: 'My sim',
    seconds: 24,
    hud: 'cars',
    hudFrom: 15,
    cam: { from: { mode: 'follow', zoom: 2.6 }, to: { mode: 'follow', zoom: 0.36 }, start: 6, end: 14 },
    events: [{ at: 15, run: (s) => void (s.overlays.bubble = true) }],
    captions: [
      { at: 0, until: 6, text: 'How many cars is this city simulating?' },
      { at: 14.5, until: 19, text: 'Just these.' },
      { at: 19, until: 24, text: "Everything else is empty road. Here's why." },
    ],
  },
  {
    id: 'SHORT-3-overpass-bug',
    section: 'Shorts',
    kind: 'sim',
    stage: '4c',
    vo: "Every red mark is a car that should exist. The game thinks these roads are full, and they aren't. It's a real bug, and it's written up in a patent from GTA's publisher.",
    onScreen: 'Red marks piling up along the elevated highway, with a running count.',
    tag: ['Patent', 'My sim'],
    seconds: 24,
    hud: 'spawns',
    speed: 3,
    cam: { from: { mode: 'focus', zoom: 0.95 }, to: { mode: 'focus', zoom: 1.5 }, start: 2, end: 20 },
    captions: [
      { at: 0, until: 7, text: 'Every red mark is a car that should exist.' },
      { at: 7, until: 15, text: "The game thinks these roads are full. They aren't." },
      { at: 15, until: 24, text: "It's a real bug, written up in a patent from GTA's publisher." },
    ],
  },
  {
    id: 'SHORT-4-search-race',
    section: 'Shorts',
    kind: 'sim',
    stage: '3b',
    vo: 'Two ways to find the same route across a city. One checks every point. One checks only the forks. Same route, about eight and a half times less work. How?',
    onScreen: 'Two searches racing across the city, with both counters.',
    tag: 'My sim',
    seconds: 22,
    searchSpeed: 0.55,
    cam: { mode: 'fit', margin: 30 },
    captions: [
      { at: 0, until: 6, text: 'Two ways to find the same route.' },
      { at: 6, until: 14, text: 'Fine dots check every point. Squares check only the forks.' },
      { at: 14, until: 22, text: 'Same route. 8.6x less work. How?' },
    ],
  },
  {
    id: 'SHORT-5-helicopter',
    section: 'Shorts',
    kind: 'sim',
    stage: chase({ stars: 5, flee: 'highway', cops: 'roadblock' }, 1.5, 40),
    vo: 'Five stars. Nine units, roadblocks and a helicopter. So does hiding actually work?',
    onScreen: 'A five-star chase with units, a roadblock and the helicopter.',
    tag: 'My sim',
    seconds: 25,
    warmup: 10,
    captions: [
      { at: 0, until: 7, text: 'Five stars.' },
      { at: 7, until: 15, text: 'Nine units. Roadblocks. A helicopter.' },
      { at: 15, until: 25, text: 'So does hiding actually work?' },
    ],
  },
];
