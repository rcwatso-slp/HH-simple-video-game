// localStorage helpers stay tiny so the save file is robust and easy to inspect.

import { createEmptyCatchCounts } from './fish.js';

const STORAGE_KEY = 'fisher-stick-joe-save-v1';

const DEFAULT_SAVE = {
  bestRunFishCount: 0,
  totalFishCaughtEver: 0,
  chungusCaughtEver: false,
  theRockCaughtEver: false,
  monsterToothFoundEver: false,
  coins: 0,
  ownedPoleIds: ['oldStickRod'],
  equippedPoleId: 'oldStickRod',
  inventoryCounts: createEmptyCatchCounts(),
};

export function loadSave() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return { ...DEFAULT_SAVE };
    }

    const parsed = JSON.parse(raw);
    const parsedCoins = Number(parsed.coins);
    const mergedInventoryCounts = { ...DEFAULT_SAVE.inventoryCounts };
    for (const [itemId, value] of Object.entries(parsed.inventoryCounts ?? {})) {
      const numericValue = Number(value);
      mergedInventoryCounts[itemId] = Number.isFinite(numericValue) ? Math.max(0, Math.floor(numericValue)) : 0;
    }
    return {
      ...DEFAULT_SAVE,
      ...parsed,
      inventoryCounts: mergedInventoryCounts,
      coins: Number.isFinite(parsedCoins) ? Math.max(0, Math.floor(parsedCoins)) : 0,
      ownedPoleIds: Array.isArray(parsed.ownedPoleIds) && parsed.ownedPoleIds.length > 0
        ? parsed.ownedPoleIds
        : ['oldStickRod'],
      equippedPoleId: parsed.equippedPoleId || 'oldStickRod',
    };
  } catch {
    return { ...DEFAULT_SAVE };
  }
}

export function saveProgress(nextSave) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(nextSave));
  } catch {
    // Ignore storage failures so the game still runs in restricted browsers.
  }
}

export function updateSaveForCatch(save, fishName, runFishCount) {
  const nextSave = {
    ...save,
    bestRunFishCount: Math.max(save.bestRunFishCount, runFishCount),
    totalFishCaughtEver: save.totalFishCaughtEver + 1,
    chungusCaughtEver: save.chungusCaughtEver || fishName === 'Chungus',
    theRockCaughtEver: save.theRockCaughtEver || fishName === 'The Rock',
  };

  saveProgress(nextSave);
  return nextSave;
}

export { DEFAULT_SAVE };
