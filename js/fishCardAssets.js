// fishCardAssets.js maps catch-card images to fish ids.
// The generated sheet keeps the card art consistent and offline-friendly.

const GENERATED_CARD_SHEET = 'assets/fish-cards/generated/fish-card-sheet.png?v=20260427';

export const FISH_CARD_ASSETS = {
  minnow: { src: GENERATED_CARD_SHEET, col: 0, row: 0 },
  bigLarry: { src: GENERATED_CARD_SHEET, col: 1, row: 0 },
  bootfin: { src: GENERATED_CARD_SHEET, col: 2, row: 0 },
  chunker: { src: GENERATED_CARD_SHEET, col: 3, row: 0 },
  professorGills: { src: GENERATED_CARD_SHEET, col: 0, row: 1 },
  slimePike: { src: GENERATED_CARD_SHEET, col: 1, row: 1 },
  mudMustache: { src: GENERATED_CARD_SHEET, col: 2, row: 1 },
  chungus: { src: GENERATED_CARD_SHEET, col: 3, row: 1 },
  theRock: { src: GENERATED_CARD_SHEET, col: 0, row: 2 },
  seaMonster: { src: GENERATED_CARD_SHEET, col: 1, row: 2 },
  monsterTooth: { src: GENERATED_CARD_SHEET, col: 2, row: 2 },
};

export function getFishCardAsset(fishId) {
  return FISH_CARD_ASSETS[fishId] ?? null;
}

export function getFishCardAssetPath(fishId) {
  return getFishCardAsset(fishId)?.src ?? null;
}
