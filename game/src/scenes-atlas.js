// scenes-atlas.js — the twenty glasshouses of the world tour.
// Each entry is a recipe: architecture, ground, a centrepiece feature, a flora mix and a
// dusk palette. The painter grows a dense, seeded scene from the recipe; the difference
// engine then scripts 8–14 fair mutations into its twin. Counts sum to 220 differences.

export const TOTAL_SCENES = 20;
export const TOTAL_DIFFERENCES = 220;

function glasshouse(id, name, place, diffs, arch, ground, feature, flora, palette, wrenLine, extras = {}) {
  return { id, name, place, diffs, arch, ground, feature, flora, palette, wrenLine, seed: 1000 + id * 7919, ...extras };
}

export const SCENE_ATLAS = [
  glasshouse(0, 'Orchid Cathedral', 'Kew at dusk', 12, 'dome', 'path', 'fountain',
    { orchid: 6, palm: 3, fern: 3, hydrangea: 2, tulip: 1 },
    { skyTop: '#2b4a5e', skyMid: '#7d8f6a', skyLow: '#f2c98a', glass: '#cfe3d8', leafDark: '#173d2a', leafMid: '#2e6b45', leafLight: '#7fb069', accent: '#e5638c', accent2: '#f4b942', ground: '#3d5a3a', path: '#e8d8b0' },
    'Twelve orchids have been up to something. Mind the fountain twins.'),
  glasshouse(1, 'Palm Dome', 'Singapore, golden hour', 11, 'dome', 'deck', 'trellis',
    { palm: 7, fern: 3, orchid: 2, hydrangea: 1 },
    { skyTop: '#274b63', skyMid: '#5f9279', skyLow: '#f7d08a', glass: '#d8ecdf', leafDark: '#123c2c', leafMid: '#1f6f4a', leafLight: '#8fce6e', accent: '#ff8c5a', accent2: '#ffd166', ground: '#2f5d43', path: '#c9a876' },
    'Palms everywhere, and eleven of them are fibbing.', { featureShift: -72 }),
  glasshouse(2, 'Cactus Courtyard', 'Marrakech noon', 10, 'arched', 'gravel', 'statue',
    { cactus: 7, succulent: 4, palm: 1 },
    { skyTop: '#2f6fb4', skyMid: '#b5c48a', skyLow: '#f9c86b', glass: '#e6ecd2', leafDark: '#2c5f46', leafMid: '#4c956c', leafLight: '#a7c957', accent: '#e4572e', accent2: '#f2cc8f', ground: '#d9b878', path: '#f2e3ba' },
    'Prickly customers. Ten differences, no touching.', { featureShift: 66 }),
  glasshouse(3, 'Waterlily Mirror', 'Giverny, still water', 11, 'arched', 'pond', 'bridge',
    { lily: 7, fern: 2, hydrangea: 3, tulip: 1 },
    { skyTop: '#274b5e', skyMid: '#4f8f7d', skyLow: '#f3cf9b', glass: '#d3e8dd', leafDark: '#1d4a38', leafMid: '#35705a', leafLight: '#90c9a3', accent: '#ef7aa5', accent2: '#f9dc5c', ground: '#2e6f6a', path: '#b08968' },
    'The pond doubles everything — including the cheating.'),
  glasshouse(4, 'Fern Canyon', 'Wellington shade', 9, 'tunnel', 'path', 'steps',
    { fern: 8, hydrangea: 2, orchid: 1 },
    { skyTop: '#1f3d3a', skyMid: '#3f6f5f', skyLow: '#cfe0a8', glass: '#b9d8c9', leafDark: '#102e22', leafMid: '#245c3e', leafLight: '#6db784', accent: '#e9c46a', accent2: '#a7c957', ground: '#2b4a35', path: '#d9c9a3' },
    'Nine quiet swaps hiding in the green. Take your time.'),
  glasshouse(5, 'Citrus Cloister', 'Seville courtyard', 12, 'pavilion', 'gravel', 'fountain',
    { tulip: 3, hydrangea: 3, palm: 2, rose: 3 },
    { skyTop: '#3d5a80', skyMid: '#98b8a4', skyLow: '#f6c177', glass: '#e8ecd8', leafDark: '#274e2e', leafMid: '#3e7d44', leafLight: '#9cc184', accent: '#f2994a', accent2: '#eb5757', ground: '#b7a06b', path: '#efe0bd' },
    'Oranges, tiles, and twelve little lies.'),
  glasshouse(6, 'Night Garden', 'Kyoto after dark', 10, 'gothic', 'grass', 'statue',
    { hydrangea: 4, fern: 3, orchid: 3, bamboo: 2 },
    { skyTop: '#0b1226', skyMid: '#1d3350', skyLow: '#4a5d7a', glass: '#8fa8c4', leafDark: '#0f2c26', leafMid: '#1e4d3f', leafLight: '#5f9279', accent: '#f4d35e', accent2: '#ee964b', ground: '#12291f', path: '#6d7f6b' },
    'Lanterns lit, moon up. Ten differences glow in the dark.', { night: true }),
  glasshouse(7, 'Tea Terrace', 'Hangzhou hills', 13, 'terrace', 'steps', 'trellis',
    { bamboo: 4, hydrangea: 3, fern: 3, tulip: 2 },
    { skyTop: '#2f5d62', skyMid: '#7fb069', skyLow: '#f2e3a1', glass: '#dcebd2', leafDark: '#1b4332', leafMid: '#2d6a4f', leafLight: '#95d5b2', accent: '#e76f51', accent2: '#f4a261', ground: '#40916c', path: '#e9d8a6' },
    'Thirteen swaps on the terraces. The kettle can wait.', { featureShift: 58 }),
  glasshouse(8, 'Bamboo Cathedral', 'Arashiyama grove', 9, 'tunnel', 'path', 'statue',
    { bamboo: 8, fern: 3, hydrangea: 1 },
    { skyTop: '#173d2a', skyMid: '#2e7d4f', skyLow: '#d8f0a0', glass: '#c8e6c9', leafDark: '#14342a', leafMid: '#2e7d5b', leafLight: '#a7c957', accent: '#f2cc8f', accent2: '#e07a5f', ground: '#2f5d43', path: '#e6d7b2' },
    'Bamboo hides things beautifully. Nine of them.'),
  glasshouse(9, 'Rose Maze', 'Bagatelle in June', 11, 'pavilion', 'grass', 'trellis',
    { rose: 7, hydrangea: 2, tulip: 3 },
    { skyTop: '#5e4a6e', skyMid: '#c48aa0', skyLow: '#f9b8c4', glass: '#e3ecd9', leafDark: '#2a4d2e', leafMid: '#40734a', leafLight: '#8fbc7a', accent: '#e83e6b', accent2: '#f6bd60', ground: '#5d8a5a', path: '#f2d8d0' },
    'Every rose has its thorn; eleven have a twin problem.', { featureShift: -60 }),
  glasshouse(10, 'Tulip Arcade', 'Keukenhof spring', 10, 'arched', 'path', 'fountain',
    { tulip: 8, hydrangea: 2, fern: 1 },
    { skyTop: '#4a7ca5', skyMid: '#a3c9a8', skyLow: '#fbe3ae', glass: '#e6f0dc', leafDark: '#2c5f3e', leafMid: '#4c956c', leafLight: '#b7e4a8', accent: '#ef476f', accent2: '#ffd166', ground: '#5a9367', path: '#f0e2c0' },
    'Tulips in rows, differences in hiding. Ten to find.'),
  glasshouse(11, 'Succulent Steps', 'Tenerife sun', 12, 'terrace', 'steps', 'statue',
    { succulent: 6, cactus: 5, palm: 1 },
    { skyTop: '#3a7ca5', skyMid: '#9fc5a8', skyLow: '#f9dc9b', glass: '#e9efd8', leafDark: '#2c5f46', leafMid: '#5a9367', leafLight: '#b5c99a', accent: '#e4572e', accent2: '#f4d35e', ground: '#d9a05b', path: '#f2e0bc' },
    'Twelve small desert dramas on the steps.'),
  glasshouse(12, 'Hydrangea Rain', 'Azores mist', 11, 'dome', 'grass', 'bridge',
    { hydrangea: 7, fern: 3, lily: 2 },
    { skyTop: '#2e4470', skyMid: '#6f8fc4', skyLow: '#d8c8e8', glass: '#d7e8e4', leafDark: '#1f4636', leafMid: '#35705a', leafLight: '#90c9a3', accent: '#7d7fc4', accent2: '#ef7aa5', ground: '#3a6b54', path: '#d8c9a3' },
    'Blue, pink, purple — and eleven quiet changes.'),
  glasshouse(13, 'Monstera Hall', 'Madeira warmth', 10, 'gothic', 'deck', 'trellis',
    { palm: 5, fern: 4, orchid: 3 },
    { skyTop: '#26555e', skyMid: '#5f9279', skyLow: '#f2c98a', glass: '#d8ecdf', leafDark: '#123c2c', leafMid: '#1f6f4a', leafLight: '#8fce6e', accent: '#ff9770', accent2: '#ffd670', ground: '#2f5d43', path: '#c9a876' },
    'Big leaves, small lies. Ten of them.'),
  glasshouse(14, 'Lotus Pavilion', 'Suzhou evening', 13, 'pavilion', 'pond', 'bridge',
    { lily: 6, bamboo: 3, hydrangea: 2, orchid: 1 },
    { skyTop: '#35255e', skyMid: '#6a5a8d', skyLow: '#f49e6b', glass: '#d3e8dd', leafDark: '#1d4a38', leafMid: '#35705a', leafLight: '#90c9a3', accent: '#ef7aa5', accent2: '#f4d35e', ground: '#2e6f6a', path: '#a98467' },
    'Thirteen lotus lanterns have shifted. Or have they?', { featureShift: 72 }),
  glasshouse(15, 'Alpine Rockery', 'Innsbruck glass', 9, 'gothic', 'gravel', 'steps',
    { succulent: 3, fern: 4, tulip: 3, hydrangea: 2 },
    { skyTop: '#5b84b8', skyMid: '#a8c4cc', skyLow: '#eef2e4', glass: '#e2ecea', leafDark: '#274e42', leafMid: '#40735f', leafLight: '#9cc5a5', accent: '#e76f51', accent2: '#f4d35e', ground: '#9a9a8c', path: '#e9dcbc' },
    'Mountain air, nine differences. Breathe in, look closely.'),
  glasshouse(16, 'Vanilla Vine House', 'Réunion shade', 11, 'tunnel', 'deck', 'trellis',
    { orchid: 5, fern: 4, palm: 2 },
    { skyTop: '#1f4538', skyMid: '#4c7a5f', skyLow: '#e9d8a6', glass: '#cfe3d0', leafDark: '#102e22', leafMid: '#245c3e', leafLight: '#74a57f', accent: '#f9dc5c', accent2: '#e5638c', ground: '#2b4a35', path: '#c9a876' },
    'Vanilla vines tangle; eleven swaps tangle with them.'),
  glasshouse(17, 'Camellia Court', 'Cornwall winter sun', 12, 'arched', 'grass', 'fountain',
    { rose: 4, hydrangea: 4, tulip: 2, fern: 2 },
    { skyTop: '#3d5a80', skyMid: '#98b8a4', skyLow: '#f6d9a0', glass: '#e8ecd8', leafDark: '#274e2e', leafMid: '#3e7d44', leafLight: '#9cc184', accent: '#d94f70', accent2: '#f6bd60', ground: '#4a7c59', path: '#ecdcb9' },
    'Camellias keep secrets. Twelve, to be exact.'),
  glasshouse(18, 'Mangrove Boardwalk', 'Everglades light', 10, 'arched', 'deck', 'bridge',
    { palm: 4, fern: 4, lily: 3 },
    { skyTop: '#1f4d4a', skyMid: '#3d9970', skyLow: '#e8f0a0', glass: '#dcebd2', leafDark: '#123c2c', leafMid: '#1f6f4a', leafLight: '#8fce6e', accent: '#e76f51', accent2: '#ffd166', ground: '#27614e', path: '#b08968' },
    'Boardwalk boards, heron shadows, ten differences.', { featureShift: -64 }),
  glasshouse(19, 'The Grand Palm House', 'Vienna, finale', 14, 'dome', 'path', 'fountain',
    { palm: 4, orchid: 4, rose: 2, hydrangea: 2, fern: 2 },
    { skyTop: '#2b3a5e', skyMid: '#9a8f5a', skyLow: '#ffbe55', glass: '#f2e2ae', leafDark: '#173d2a', leafMid: '#2e6b45', leafLight: '#a7c957', accent: '#e5638c', accent2: '#f4b942', ground: '#3d5a3a', path: '#f0e2c0' },
    'The finale: fourteen differences under the great dome.'),
];

export function sceneByIndex(index) {
  return SCENE_ATLAS[((index % TOTAL_SCENES) + TOTAL_SCENES) % TOTAL_SCENES];
}

// Endless mode grafts a fresh recipe from two atlas parents, seeded by level, so the
// hunt never repeats: palette from one house, flora and architecture from another.
export function endlessSceneRecipe(level, seed) {
  const a = SCENE_ATLAS[Math.abs(seed + level * 7) % TOTAL_SCENES];
  const b = SCENE_ATLAS[Math.abs(seed * 3 + level * 11 + 5) % TOTAL_SCENES];
  return {
    ...b,
    id: 100 + level,
    name: `Endless House ${level}`,
    place: `${a.place} × ${b.place}`,
    diffs: 9 + (level % 6),
    palette: a.palette,
    seed: seed + level * 104729,
    wrenLine: 'A brand-new house, grown overnight. Nobody has seen this one.',
  };
}

// The daily house is the same for every gardener who visits on a given date.
export function dailySceneRecipe(dateKey) {
  let hash = 2166136261;
  for (const ch of dateKey) { hash ^= ch.codePointAt(0); hash = Math.imul(hash, 16777619); }
  const base = SCENE_ATLAS[Math.abs(hash) % TOTAL_SCENES];
  return {
    ...base,
    id: 200,
    name: `Daily House · ${dateKey}`,
    place: base.place,
    diffs: 12,
    seed: Math.abs(hash) % 100000,
    wrenLine: 'Today\u2019s house. Same twelve differences for every visitor.',
  };
}
