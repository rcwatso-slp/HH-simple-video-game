// shop.js keeps the tiny economy system data-driven and easy to tweak.
// It holds the fishing pole catalog plus a few helper functions for saves.

export const POLE_ORDER = ['oldStickRod', 'pondProRod', 'lakeMasterRod', 'monsterTamerRod'];

export const POLE_DEFS = {
  oldStickRod: {
    id: 'oldStickRod',
    name: 'Old Stick Rod',
    cost: 0,
    description: 'Joe starts here. It is mostly confidence and a stick.',
    flavor: 'Not fancy. Surprisingly committed.',
    modifiers: {
      successZoneBonus: 0,
      breakResistance: 0,
      energyEfficiency: 0,
      snagBonus: 0,
      rareCatchBonus: 0,
    },
  },
  pondProRod: {
    id: 'pondProRod',
    name: 'Pond Pro Rod',
    cost: 25,
    description: 'A modest upgrade for a fisherman with big dreams.',
    flavor: 'A little steadier, a little smarter.',
    modifiers: {
      successZoneBonus: 0.03,
      breakResistance: 0.02,
      energyEfficiency: 1,
      snagBonus: 0.02,
      rareCatchBonus: 0.01,
    },
  },
  lakeMasterRod: {
    id: 'lakeMasterRod',
    name: 'Lake Master Rod',
    cost: 60,
    description: 'A solid pole for serious weird fish business.',
    flavor: 'The fish start feeling a little less confident.',
    modifiers: {
      successZoneBonus: 0.05,
      breakResistance: 0.05,
      energyEfficiency: 2,
      snagBonus: 0.05,
      rareCatchBonus: 0.03,
    },
  },
  monsterTamerRod: {
    id: 'monsterTamerRod',
    name: 'Monster Tamer Rod',
    cost: 120,
    description: 'The premium rod for boss fights and bad decisions.',
    flavor: 'This one has seen some things.',
    modifiers: {
      successZoneBonus: 0.08,
      breakResistance: 0.08,
      energyEfficiency: 3,
      snagBonus: 0.08,
      rareCatchBonus: 0.05,
    },
  },
};

export function getPoleById(poleId) {
  return POLE_DEFS[poleId] ?? POLE_DEFS.oldStickRod;
}

export function getPoleList() {
  return POLE_ORDER.map((poleId) => POLE_DEFS[poleId]);
}

export function normalizePoleSave(save) {
  const ownedPoleIds = Array.isArray(save.ownedPoleIds) && save.ownedPoleIds.length > 0
    ? [...new Set(save.ownedPoleIds)]
    : ['oldStickRod'];

  if (!ownedPoleIds.includes('oldStickRod')) {
    ownedPoleIds.unshift('oldStickRod');
  }

  const equippedPoleId = ownedPoleIds.includes(save.equippedPoleId) ? save.equippedPoleId : 'oldStickRod';
  const coins = Number.isFinite(save.coins) ? Math.max(0, Math.floor(save.coins)) : 0;

  return {
    ...save,
    coins,
    ownedPoleIds,
    equippedPoleId,
  };
}

export function getEquippedPole(save) {
  return getPoleById(save.equippedPoleId);
}

export function isPoleOwned(save, poleId) {
  return Array.isArray(save.ownedPoleIds) && save.ownedPoleIds.includes(poleId);
}

export function canAffordPole(save, poleId) {
  return (save.coins ?? 0) >= getPoleById(poleId).cost;
}

export function buyPoleSave(save, poleId) {
  const pole = getPoleById(poleId);
  if (isPoleOwned(save, poleId)) {
    return { save, message: `${pole.name} is already owned.` };
  }

  if (!canAffordPole(save, poleId)) {
    return { save, message: 'Not enough Coins.' };
  }

  const nextSave = normalizePoleSave({
    ...save,
    coins: (save.coins ?? 0) - pole.cost,
    ownedPoleIds: [...(save.ownedPoleIds ?? ['oldStickRod']), poleId],
  });

  return {
    save: nextSave,
    message: `Joe bought the ${pole.name}!`,
  };
}

export function equipPoleSave(save, poleId) {
  if (!isPoleOwned(save, poleId)) {
    return { save, message: 'Joe needs to own that rod first.' };
  }

  const pole = getPoleById(poleId);
  const nextSave = normalizePoleSave({
    ...save,
    equippedPoleId: poleId,
  });

  return {
    save: nextSave,
    message: `${pole.name} equipped.`,
  };
}
