// fishCardAssets.js maps catch-card images to fish ids.
// The generated sheet keeps the card art consistent and offline-friendly.

const GENERATED_CARD_SHEET = 'assets/fish-cards/generated/fish-card-sheet.png?v=20260427';
const SHARK_CARD_SHEET = 'assets/fish-cards/generated/shark-card-sheet.png?v=20260429';

export const FISH_CARD_ASSETS = {
  minnow: { src: GENERATED_CARD_SHEET, col: 0, row: 0, cols: 4, rows: 3 },
  bigLarry: { src: GENERATED_CARD_SHEET, col: 1, row: 0, cols: 4, rows: 3 },
  bootfin: { src: GENERATED_CARD_SHEET, col: 2, row: 0, cols: 4, rows: 3 },
  chunker: { src: GENERATED_CARD_SHEET, col: 3, row: 0, cols: 4, rows: 3 },
  professorGills: { src: GENERATED_CARD_SHEET, col: 0, row: 1, cols: 4, rows: 3 },
  slimePike: { src: GENERATED_CARD_SHEET, col: 1, row: 1, cols: 4, rows: 3 },
  mudMustache: { src: GENERATED_CARD_SHEET, col: 2, row: 1, cols: 4, rows: 3 },
  chungus: { src: GENERATED_CARD_SHEET, col: 3, row: 1, cols: 4, rows: 3 },
  theRock: { src: GENERATED_CARD_SHEET, col: 0, row: 2, cols: 4, rows: 3 },
  seaMonster: { src: GENERATED_CARD_SHEET, col: 1, row: 2, cols: 4, rows: 3 },
  monsterTooth: { src: GENERATED_CARD_SHEET, col: 2, row: 2, cols: 4, rows: 3 },
  babyShark: { src: SHARK_CARD_SHEET, col: 0, row: 0, cols: 2, rows: 2 },
  hammerheadHank: { src: SHARK_CARD_SHEET, col: 1, row: 0, cols: 2, rows: 2 },
  grinfin: { src: SHARK_CARD_SHEET, col: 0, row: 1, cols: 2, rows: 2 },
  drowsyWhaleShark: { src: SHARK_CARD_SHEET, col: 1, row: 1, cols: 2, rows: 2 },
};

export function getFishCardAsset(fishId) {
  return FISH_CARD_ASSETS[fishId] ?? null;
}

export function getFishCardAssetPath(fishId) {
  return getFishCardAsset(fishId)?.src ?? null;
}
