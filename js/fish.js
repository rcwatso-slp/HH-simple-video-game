// fish.js keeps all fish data, encounter rules, and inventory helpers in one place.
// That makes the game easier to expand without changing the main gameplay loop.

export const FISH_ORDER = [
  'minnow',
  'bigLarry',
  'bootfin',
  'chunker',
  'professorGills',
  'slimePike',
  'mudMustache',
  'babyShark',
  'hammerheadHank',
  'grinfin',
  'drowsyWhaleShark',
  'chungus',
  'theRock',
  'seaMonster',
];

export const SPECIAL_INVENTORY_ITEMS = [
  {
    id: 'monsterTooth',
    name: 'Monster Tooth',
    rarity: 'Trophy',
    value: 0,
    sellable: false,
    trophy: true,
  },
];

export const FISH_DEFS = {
  minnow: {
    id: 'minnow',
    name: 'Minnow',
    rarity: 'Common',
    difficulty: 'Easy',
    energyCost: 6,
    energyOnSuccess: 6,
    energyOnFail: 3,
    value: 3,
    sellable: true,
    trophy: false,
    description: 'A tiny fish with huge confidence.',
    catchLine: 'Looks like a snack with opinions.',
    cardAccent: '#7bc7ff',
    cardFill: '#dff5ff',
    visual: {
      body: '#6cd2ff',
      tail: '#3b9dd9',
      accent: '#ffffff',
      spot: '#1d4f7a',
      eye: '#17303a',
      accessory: 'bubble',
    },
    minigame: {
      hitsRequired: 1,
      greenZoneSize: 0.42,
      yellowZoneSize: 0.18,
      dangerZoneSize: 0.08,
      speed: 0.42,
      wobble: 0.02,
      label: 'Easy catch',
    },
  },
  bigLarry: {
    id: 'bigLarry',
    name: 'Big Larry',
    rarity: 'Uncommon',
    difficulty: 'Tough',
    energyCost: 12,
    energyOnSuccess: 12,
    energyOnFail: 7,
    value: 8,
    sellable: true,
    trophy: false,
    description: 'A stubborn fish with a very serious mustache.',
    catchLine: 'Larry brought a lawsuit and a bite mark.',
    cardAccent: '#f0b25c',
    cardFill: '#fff0d7',
    visual: {
      body: '#f39b4b',
      tail: '#cd6a2d',
      accent: '#fff7e6',
      spot: '#7a3e16',
      eye: '#17303a',
      accessory: 'mustache',
    },
    minigame: {
      hitsRequired: 2,
      greenZoneSize: 0.24,
      yellowZoneSize: 0.14,
      dangerZoneSize: 0.1,
      speed: 0.64,
      wobble: 0.03,
      label: 'Tough catch',
    },
  },
  bootfin: {
    id: 'bootfin',
    name: 'Bootfin',
    rarity: 'Uncommon',
    difficulty: 'Tough',
    energyCost: 10,
    energyOnSuccess: 10,
    energyOnFail: 6,
    value: 6,
    sellable: true,
    trophy: false,
    description: 'A fish with one boot and zero shame.',
    catchLine: 'Joe pulled up a fish that already had shoes.',
    cardAccent: '#7e5c45',
    cardFill: '#efe0cf',
    visual: {
      body: '#8e7158',
      tail: '#6a4c38',
      accent: '#f6eadf',
      spot: '#3e2c20',
      eye: '#17303a',
      accessory: 'boot',
    },
    minigame: {
      hitsRequired: 2,
      greenZoneSize: 0.26,
      yellowZoneSize: 0.16,
      dangerZoneSize: 0.1,
      speed: 0.6,
      wobble: 0.03,
      label: 'Boot wobble',
    },
  },
  chunker: {
    id: 'chunker',
    name: 'Chunker',
    rarity: 'Rare',
    difficulty: 'Tough',
    energyCost: 14,
    energyOnSuccess: 14,
    energyOnFail: 8,
    value: 10,
    sellable: true,
    trophy: false,
    description: 'A round fish built like a beanbag.',
    catchLine: 'That fish paid extra for the buffet.',
    cardAccent: '#f06d89',
    cardFill: '#ffe0ea',
    visual: {
      body: '#ff7d98',
      tail: '#d64d6b',
      accent: '#fff0f4',
      spot: '#8a3048',
      eye: '#17303a',
      accessory: 'round',
    },
    minigame: {
      hitsRequired: 2,
      greenZoneSize: 0.22,
      yellowZoneSize: 0.12,
      dangerZoneSize: 0.12,
      speed: 0.7,
      wobble: 0.04,
      label: 'Chunky timing',
    },
  },
  professorGills: {
    id: 'professorGills',
    name: 'Professor Gills',
    rarity: 'Rare',
    difficulty: 'Tough',
    energyCost: 13,
    energyOnSuccess: 13,
    energyOnFail: 7,
    value: 12,
    sellable: true,
    trophy: false,
    description: 'An academic fish who judges your technique silently.',
    catchLine: 'He looks disappointed, and that is somehow worse.',
    cardAccent: '#74b57c',
    cardFill: '#e5f5df',
    visual: {
      body: '#84c58b',
      tail: '#4f8f58',
      accent: '#f6fff2',
      spot: '#224f2d',
      eye: '#17303a',
      accessory: 'glasses',
    },
    minigame: {
      hitsRequired: 2,
      greenZoneSize: 0.2,
      yellowZoneSize: 0.12,
      dangerZoneSize: 0.12,
      speed: 0.78,
      wobble: 0.05,
      label: 'Lecture mode',
    },
  },
  slimePike: {
    id: 'slimePike',
    name: 'Slime Pike',
    rarity: 'Rare',
    difficulty: 'Tough',
    energyCost: 15,
    energyOnSuccess: 15,
    energyOnFail: 9,
    value: 15,
    sellable: true,
    trophy: false,
    description: 'Wiggly, shiny, and suspiciously wet.',
    catchLine: 'That thing is one bad idea away from a puddle.',
    cardAccent: '#58cda6',
    cardFill: '#defaf0',
    visual: {
      body: '#63d7b5',
      tail: '#239b77',
      accent: '#f2fff8',
      spot: '#115241',
      eye: '#17303a',
      accessory: 'slime',
    },
    minigame: {
      hitsRequired: 3,
      greenZoneSize: 0.18,
      yellowZoneSize: 0.1,
      dangerZoneSize: 0.14,
      speed: 0.9,
      wobble: 0.06,
      label: 'Slippery catch',
    },
  },
  mudMustache: {
    id: 'mudMustache',
    name: 'Mud Mustache',
    rarity: 'Uncommon',
    difficulty: 'Easy',
    energyCost: 8,
    energyOnSuccess: 8,
    energyOnFail: 4,
    value: 9,
    sellable: true,
    trophy: false,
    description: 'A polite little fish with a muddy face.',
    catchLine: 'He looks like he lost a contest in a ditch.',
    cardAccent: '#a07b5c',
    cardFill: '#efe0d4',
    visual: {
      body: '#b8926f',
      tail: '#8b6848',
      accent: '#fff8f2',
      spot: '#5b4028',
      eye: '#17303a',
      accessory: 'mustache',
    },
    minigame: {
      hitsRequired: 1,
      greenZoneSize: 0.38,
      yellowZoneSize: 0.2,
      dangerZoneSize: 0.08,
      speed: 0.45,
      wobble: 0.02,
      label: 'Muddy timing',
    },
  },
  babyShark: {
    id: 'babyShark',
    name: 'Baby Shark',
    rarity: 'Uncommon',
    difficulty: 'Easy',
    energyCost: 9,
    energyOnSuccess: 9,
    energyOnFail: 5,
    value: 11,
    sellable: true,
    trophy: false,
    description: 'A tiny shark with a grin bigger than the boat.',
    catchLine: 'Joe caught a shark that still needs a bedtime.',
    cardAccent: '#5f9fbd',
    cardFill: '#dff2f7',
    visual: {
      body: '#6fa9c2',
      tail: '#3d7792',
      accent: '#f2fbff',
      spot: '#244b60',
      eye: '#17303a',
      accessory: 'shark',
    },
    minigame: {
      hitsRequired: 1,
      greenZoneSize: 0.3,
      yellowZoneSize: 0.16,
      dangerZoneSize: 0.1,
      speed: 0.58,
      wobble: 0.03,
      label: 'Tiny shark',
    },
  },
  hammerheadHank: {
    id: 'hammerheadHank',
    name: 'Hammerhead Hank',
    rarity: 'Rare',
    difficulty: 'Tough',
    energyCost: 17,
    energyOnSuccess: 17,
    energyOnFail: 10,
    value: 20,
    sellable: true,
    trophy: false,
    description: 'A hammerhead shark with a face built for suspicion.',
    catchLine: 'Hank saw both sides of the argument and hated them.',
    cardAccent: '#8f8a7d',
    cardFill: '#efe8dc',
    visual: {
      body: '#9a9285',
      tail: '#5f5c55',
      accent: '#f6f0e8',
      spot: '#3f3b35',
      eye: '#17303a',
      accessory: 'hammer',
    },
    minigame: {
      hitsRequired: 2,
      greenZoneSize: 0.18,
      yellowZoneSize: 0.1,
      dangerZoneSize: 0.15,
      speed: 0.86,
      wobble: 0.06,
      label: 'Hammer timing',
    },
  },
  grinfin: {
    id: 'grinfin',
    name: 'Grinfin',
    rarity: 'Rare',
    difficulty: 'Tough',
    energyCost: 20,
    energyOnSuccess: 20,
    energyOnFail: 12,
    value: 28,
    sellable: true,
    trophy: false,
    description: 'A big shark with a grin that has its own weather system.',
    catchLine: 'That shark smiled like it had already sold the movie rights.',
    cardAccent: '#587e94',
    cardFill: '#dfeef4',
    visual: {
      body: '#668aa1',
      tail: '#355f78',
      accent: '#f3f9fb',
      spot: '#17384b',
      eye: '#17303a',
      accessory: 'teeth',
    },
    minigame: {
      hitsRequired: 3,
      greenZoneSize: 0.15,
      yellowZoneSize: 0.08,
      dangerZoneSize: 0.16,
      speed: 0.98,
      wobble: 0.07,
      label: 'Shark grin',
    },
  },
  drowsyWhaleShark: {
    id: 'drowsyWhaleShark',
    name: 'Drowsy Whale Shark',
    rarity: 'Rare',
    difficulty: 'Heavy',
    energyCost: 22,
    energyOnSuccess: 22,
    energyOnFail: 13,
    value: 34,
    sellable: true,
    trophy: false,
    description: 'A gentle spotted shark that looks late for a nap.',
    catchLine: 'Joe apologized for waking up a sofa with fins.',
    cardAccent: '#6d9daf',
    cardFill: '#e2f2f4',
    visual: {
      body: '#6f9cac',
      tail: '#3e7688',
      accent: '#f1fbfb',
      spot: '#d7eef0',
      eye: '#17303a',
      accessory: 'spots',
    },
    minigame: {
      hitsRequired: 3,
      greenZoneSize: 0.17,
      yellowZoneSize: 0.09,
      dangerZoneSize: 0.13,
      speed: 0.78,
      wobble: 0.05,
      label: 'Gentle giant',
    },
  },
  chungus: {
    id: 'chungus',
    name: 'Chungus',
    rarity: 'Legendary',
    difficulty: 'Boss',
    energyCost: 28,
    energyOnSuccess: 28,
    energyOnFail: 18,
    value: 0,
    sellable: false,
    trophy: true,
    description: 'The giant boss fish and local wall decoration.',
    catchLine: 'The lake made a noise like a tractor sneezing.',
    cardAccent: '#c75fa8',
    cardFill: '#fae2f5',
    visual: {
      body: '#d37fd4',
      tail: '#9e4b9f',
      accent: '#fff3fc',
      spot: '#5f2b61',
      eye: '#17303a',
      accessory: 'crown',
    },
    minigame: {
      hitsRequired: 3,
      greenZoneSize: 0.14,
      yellowZoneSize: 0.08,
      dangerZoneSize: 0.14,
      speed: 1.02,
      wobble: 0.07,
      label: 'Boss catch',
    },
  },
  theRock: {
    id: 'theRock',
    name: 'The Rock',
    type: 'boss',
    rarity: 'Ultra Rare',
    difficulty: 'Impossible',
    energyCost: 42,
    energyOnSuccess: 42,
    energyOnFail: 30,
    value: 0,
    sellable: false,
    trophy: true,
    description: 'Not a fish. More like a lawsuit from the earth.',
    catchLine: 'Joe hooked a boulder with star power and bad intentions.',
    cardAccent: '#7e7b76',
    cardFill: '#ece9e4',
    visual: {
      body: '#908b82',
      tail: '#67625b',
      accent: '#f8f7f4',
      spot: '#44403b',
      eye: '#17303a',
      accessory: 'stone',
    },
    minigame: {
      hitsRequired: 5,
      greenZoneSize: 0.06,
      yellowZoneSize: 0.035,
      dangerZoneSize: 0.22,
      speed: 1.48,
      wobble: 0.12,
      label: 'Boss rock',
    },
  },
  seaMonster: {
    id: 'seaMonster',
    name: 'Sea Monster',
    type: 'boss',
    rarity: 'Abyssal',
    difficulty: 'Catastrophic',
    energyCost: 0,
    energyOnSuccess: 0,
    energyOnFail: 0,
    value: 0,
    sellable: false,
    trophy: true,
    description: 'A deep-water nightmare with too many teeth and no respect.',
    catchLine: 'YOU PULLED A TOOTH FROM A SEA MONSTER?!',
    cardAccent: '#5d8f9f',
    cardFill: '#dff5f8',
    visual: {
      body: '#6cc0ce',
      tail: '#317f92',
      accent: '#effcff',
      spot: '#164a58',
      eye: '#17303a',
      accessory: 'monster',
    },
    minigame: {
      hitsRequired: 4,
      greenZoneSize: 0.045,
      yellowZoneSize: 0.025,
      dangerZoneSize: 0.16,
      speed: 1.34,
      wobble: 0.12,
      label: 'Monster panic',
    },
  },
};

export const FISH_RULES = {
  bossUnlockAt: 3,
  rockUnlockAt: 6,
  rockEverUnlockAt: 12,
  rockRequiredLocations: ['fallenLog', 'rightRocks'],
  rockRightRocksBonus: 7,
  seaMonsterUnlockAt: 6,
  seaMonsterEverUnlockAt: 18,
  seaMonsterBaseWeight: 0.08,
  seaMonsterDeepWeight: 0.42,
  deepWaterLocations: ['fallenLog', 'rightRocks'],
  baseWeights: {
    minnow: 46,
    bigLarry: 15,
    bootfin: 10,
    chunker: 8,
    professorGills: 6,
    slimePike: 7,
    mudMustache: 5,
    babyShark: 4,
    hammerheadHank: 2,
    grinfin: 1,
    drowsyWhaleShark: 0.8,
    chungus: 0,
    theRock: 0,
    seaMonster: 0,
  },
  spotModifiers: [
    { minnow: 9, bootfin: 3, mudMustache: 1, babyShark: 1, hammerheadHank: -1, grinfin: -1, theRock: -1, seaMonster: -1 },
    { bigLarry: 2, chunker: 2, professorGills: 2, slimePike: 1, babyShark: 2, hammerheadHank: 1 },
    { bootfin: 1, chunker: 1, slimePike: 4, mudMustache: 5, babyShark: 2, hammerheadHank: 3, grinfin: 2, drowsyWhaleShark: 1.5, theRock: 5, seaMonster: 2 },
  ],
};

export function createEmptyCatchCounts() {
  const counts = FISH_ORDER.reduce((nextCounts, fishId) => {
    nextCounts[fishId] = 0;
    return nextCounts;
  }, {});

  for (const item of SPECIAL_INVENTORY_ITEMS) {
    counts[item.id] = 0;
  }

  return counts;
}

export function getCatchCardQuote(fishDef) {
  return fishDef.catchLine;
}

export function getFishList() {
  return FISH_ORDER.map((fishId) => FISH_DEFS[fishId]);
}

export function getFishById(fishId) {
  return FISH_DEFS[fishId] ?? null;
}

export function getFishValue(fishId) {
  return getFishById(fishId)?.value ?? 0;
}

export function getSellableFishRows(counts) {
  return FISH_ORDER.map((fishId) => {
    const fish = FISH_DEFS[fishId];
    const count = counts[fishId] ?? 0;
    return {
      id: fishId,
      name: fish.name,
      count,
      rarity: fish.rarity,
      value: fish.value ?? 0,
      sellable: fish.sellable !== false && (fish.value ?? 0) > 0,
      totalValue: (fish.value ?? 0) * count,
    };
  }).filter((row) => row.sellable && row.count > 0);
}

export function getTrophyInventoryRows(counts) {
  const fishRows = FISH_ORDER.map((fishId) => {
    const fish = FISH_DEFS[fishId];
    const count = counts[fishId] ?? 0;
    return {
      id: fishId,
      name: fish.name,
      count,
      rarity: fish.rarity,
      trophy: fish.trophy === true || fish.sellable === false,
    };
  }).filter((row) => row.trophy && row.count > 0);

  const specialRows = SPECIAL_INVENTORY_ITEMS.map((item) => ({
    id: item.id,
    name: item.name,
    count: counts[item.id] ?? 0,
    rarity: item.rarity,
    trophy: item.trophy === true || item.sellable === false,
  })).filter((row) => row.count > 0);

  return [...fishRows, ...specialRows];
}

export function getTotalSellValue(counts) {
  return getSellableFishRows(counts).reduce((sum, row) => sum + row.totalValue, 0);
}

export function formatFishCount(counts) {
  const fishRows = FISH_ORDER.map((fishId) => {
    const fish = FISH_DEFS[fishId];
    return {
      id: fishId,
      name: fish.name,
      count: counts[fishId] ?? 0,
      rarity: fish.rarity,
      value: fish.value ?? 0,
    };
  });

  const specialRows = SPECIAL_INVENTORY_ITEMS.map((item) => ({
    id: item.id,
    name: item.name,
    count: counts[item.id] ?? 0,
    rarity: item.rarity,
    value: item.value ?? 0,
  }));

  return [...fishRows, ...specialRows];
}

function rollWeightedFish(weightTable) {
  const activeEntries = Object.entries(weightTable).filter(([, weight]) => weight > 0);
  const totalWeight = activeEntries.reduce((sum, [, weight]) => sum + weight, 0);
  let roll = Math.random() * totalWeight;

  for (const [fishId, weight] of activeEntries) {
    roll -= weight;
    if (roll <= 0) {
      return FISH_DEFS[fishId];
    }
  }

  return FISH_DEFS.minnow;
}

export function createSnagEncounter(location) {
  return {
    type: 'snag',
    id: 'snag',
    name: 'Snag',
    rarity: 'Hazard',
    difficulty: 'Bad Luck',
    energyCost: 22,
    energyOnSuccess: 0,
    energyOnFail: 0,
    description: `Joe's line snagged on the ${location.name.toLowerCase()}.`,
    catchLine: 'The lake won this round.',
    cardAccent: '#8e7c66',
    cardFill: '#efe8de',
    visual: {
      body: '#8b7c6e',
      tail: '#66584b',
      accent: '#f8f2ea',
      spot: '#43382f',
      eye: '#17303a',
      accessory: 'stone',
    },
  };
}

function isDeepWaterLocation(location) {
  return FISH_RULES.deepWaterLocations.includes(location?.id);
}

export function getEncounter(playerStats, location, pole = null) {
  const fishCaught = playerStats.totalCaughtThisRun ?? 0;
  const fishCaughtEver = playerStats.totalFishCaughtEver ?? 0;
  const visitedLocations = playerStats.visitedLocations ?? {};
  const weights = { ...FISH_RULES.baseWeights };
  const spotModifier = location?.fishBias ?? {};
  const rareCatchBonus = pole?.modifiers?.rareCatchBonus ?? pole?.rareCatchBonus ?? 0;

  for (const [fishId, amount] of Object.entries(spotModifier)) {
    weights[fishId] = Math.max(0, (weights[fishId] ?? 0) + amount);
  }

  if (location?.snagChance && Math.random() < location.snagChance) {
    return createSnagEncounter(location);
  }

  if (fishCaught >= FISH_RULES.rockUnlockAt) {
    const visitedRockySpots = FISH_RULES.rockRequiredLocations.every((locationId) => visitedLocations[locationId]);
    const canRollTheRock = visitedRockySpots && fishCaughtEver >= FISH_RULES.rockEverUnlockAt;

    if (canRollTheRock) {
      if (location?.id === 'rightRocks') {
        weights.theRock += FISH_RULES.rockRightRocksBonus;
      } else if (location?.id === 'fallenLog') {
        weights.theRock += 1.1;
      }
    }
  }

  if (fishCaught >= FISH_RULES.seaMonsterUnlockAt && fishCaughtEver >= FISH_RULES.seaMonsterEverUnlockAt) {
    weights.seaMonster += isDeepWaterLocation(location)
      ? FISH_RULES.seaMonsterDeepWeight
      : FISH_RULES.seaMonsterBaseWeight;
  }

  if (fishCaught >= FISH_RULES.bossUnlockAt) {
    weights.chungus = 0.85;
  }

  if (rareCatchBonus > 0) {
    weights.chunker += rareCatchBonus * 1.5;
    weights.professorGills += rareCatchBonus * 1.5;
    weights.slimePike += rareCatchBonus * 1.5;
    weights.hammerheadHank += rareCatchBonus * 1.2;
    weights.grinfin += rareCatchBonus * 1.2;
    weights.drowsyWhaleShark += rareCatchBonus * 1.2;
    weights.chungus += rareCatchBonus * 0.8;
    weights.theRock += rareCatchBonus * 0.5;
    weights.seaMonster += rareCatchBonus * 0.5;
  }

  return rollWeightedFish(weights);
}
