// player.js keeps Joe's position and the small lake map in one place.
// The map is still tiny and linear, so moving around stays simple.

export const LOCATIONS = [
  {
    id: 'camp',
    name: 'Camp',
    x: 110,
    anchorY: 404,
    canFish: true,
    scene: 'camp',
    fishBias: { minnow: 8, mudMustache: 4, babyShark: 1, bigLarry: -3, chungus: -1, theRock: -2 },
    snagChance: 0,
  },
  {
    id: 'leftDock',
    name: 'Left Dock',
    x: 250,
    anchorY: 392,
    canFish: true,
    scene: 'dock',
    fishBias: { minnow: 12, bootfin: 6, mudMustache: 2, babyShark: 2, hammerheadHank: -1, theRock: 0 },
    snagChance: 0.02,
  },
  {
    id: 'centerShore',
    name: 'Center Shore',
    x: 410,
    anchorY: 398,
    canFish: true,
    scene: 'shore',
    fishBias: { minnow: 6, bigLarry: 2, chunker: 4, professorGills: 4, babyShark: 2, hammerheadHank: 1, chungus: 1 },
    snagChance: 0.03,
  },
  {
    id: 'reeds',
    name: 'Reeds',
    x: 560,
    anchorY: 401,
    canFish: true,
    scene: 'reeds',
    fishBias: { minnow: 4, slimePike: 7, professorGills: 2, mudMustache: 5, babyShark: 1, hammerheadHank: 1 },
    snagChance: 0.05,
  },
  {
    id: 'fallenLog',
    name: 'Fallen Log',
    x: 705,
    anchorY: 389,
    canFish: true,
    scene: 'log',
    fishBias: { bigLarry: 6, bootfin: 4, chunker: 2, babyShark: 2, hammerheadHank: 3, grinfin: 2, drowsyWhaleShark: 1, theRock: 2 },
    snagChance: 0.08,
  },
  {
    id: 'rightRocks',
    name: 'Right Rocks',
    x: 860,
    anchorY: 382,
    canFish: true,
    scene: 'rocks',
    fishBias: { slimePike: 6, babyShark: 1, hammerheadHank: 4, grinfin: 3, drowsyWhaleShark: 2, theRock: 10, chungus: 2, bootfin: 1 },
    snagChance: 0.18,
  },
];

export function createPlayer() {
  return {
    locationIndex: 0,
    x: LOCATIONS[0].x,
    y: LOCATIONS[0].anchorY,
    jumpTimer: 0,
    jumpAmount: 0,
    facing: 1,
  };
}

export function movePlayer(player, direction) {
  const nextIndex = player.locationIndex + direction;
  if (nextIndex < 0 || nextIndex >= LOCATIONS.length) {
    return false;
  }

  player.locationIndex = nextIndex;
  player.facing = direction >= 0 ? 1 : -1;
  return true;
}

export function startJump(player) {
  if (player.jumpTimer > 0) {
    return false;
  }

  player.jumpTimer = 0.45;
  return true;
}

export function updatePlayer(player, dt) {
  const target = LOCATIONS[player.locationIndex];
  player.x += (target.x - player.x) * Math.min(1, dt * 8);
  player.y += (target.anchorY - player.y) * Math.min(1, dt * 8);

  if (player.jumpTimer > 0) {
    player.jumpTimer -= dt;
    const phase = Math.max(0, player.jumpTimer / 0.45);
    player.jumpAmount = Math.sin((1 - phase) * Math.PI) * 24;
  } else {
    player.jumpAmount = 0;
  }
}

export function getCurrentLocation(player) {
  return LOCATIONS[player.locationIndex] ?? LOCATIONS[0];
}

export function getCurrentSpotLabel(player) {
  return getCurrentLocation(player).name;
}
