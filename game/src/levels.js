// levels.js — the five chambers of the Emberward, each harder for a
// stated reason: bigger, more turning doors, faster wardens, tighter par.

export const CHAMBERS = [
  {
    name: 'I · The Ashen Entry', seed: 12061201, cols: 21, rows: 13,
    keys: 2, wardens: 1, doors: 3, braid: 0.16, wardenSpeed: 2.5,
    doorPeriod: 14, parTime: 50, parSteps: 115,
    palette: { floorA: '#232946', floorB: '#1d2138', wall: '#4a4e7d', wallTop: '#6b70a8',
               accent: '#ffb454', moss: '#3f7d5a', name: 'ash' },
    lesson: 'Learn the doors: they turn on a clock you can read.',
  },
  {
    name: 'II · The Moss Galleries', seed: 12061202, cols: 25, rows: 15,
    keys: 3, wardens: 2, doors: 5, braid: 0.13, wardenSpeed: 2.8,
    doorPeriod: 12, parTime: 70, parSteps: 165,
    palette: { floorA: '#17301f', floorB: '#122619', wall: '#2e5d3a', wallTop: '#4c8a5c',
               accent: '#ffd166', moss: '#7fb069', name: 'moss' },
    lesson: 'Wardens hunt by lantern-light. Break their line, then run.',
  },
  {
    name: 'III · The Drowned Vault', seed: 12061203, cols: 27, rows: 15,
    keys: 3, wardens: 2, doors: 7, braid: 0.11, wardenSpeed: 3.1,
    doorPeriod: 11, parTime: 85, parSteps: 195,
    palette: { floorA: '#102a3a', floorB: '#0c2130', wall: '#1f4e5f', wallTop: '#35788c',
               accent: '#7ae0d3', moss: '#2a9d8f', name: 'drowned' },
    lesson: 'A wrong turn now costs a door-cycle. Chalk your dead ends.',
  },
  {
    name: 'IV · The Ember Deep', seed: 12061204, cols: 29, rows: 17,
    keys: 4, wardens: 3, doors: 9, braid: 0.10, wardenSpeed: 3.4,
    doorPeriod: 10, parTime: 110, parSteps: 255,
    palette: { floorA: '#33161a', floorB: '#2a1115', wall: '#6e2b2b', wallTop: '#9c4440',
               accent: '#ffcf5c', moss: '#8a5a2b', name: 'ember' },
    lesson: 'Dash is a budget. Spend it crossing a warden, not a corridor.',
  },
  {
    name: 'V · The Turning Heart', seed: 12061205, cols: 31, rows: 17,
    keys: 4, wardens: 4, doors: 12, braid: 0.09, wardenSpeed: 3.7,
    doorPeriod: 9, parTime: 135, parSteps: 315,
    palette: { floorA: '#241538', floorB: '#1b102c', wall: '#4b2a72', wallTop: '#7147a3',
               accent: '#ff9de2', moss: '#5a3d99', name: 'heart' },
    lesson: 'Every door turns. The compass thread is worth its 3 seconds.',
  },
];

export const RULES_TEXT = [
  'Carry the lantern out. The exit gate opens only for ember keys.',
  'Turning doors swing on their clock — read the ring, time the gap.',
  'A warden that touches you costs +10s and sends you to the last shrine.',
  'Q compass thread (+3s) · C chalk mark · SHIFT dash · click to route.',
];
