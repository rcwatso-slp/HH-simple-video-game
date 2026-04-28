// artAssets.js keeps the downloaded art pack paths in one place.
// The helpers stay tiny so the renderer can use real images without losing fallback drawings.

export const ART_PATHS = {
  waterLight: 'assets/environment/light_water.jpg',
  waterDark: 'assets/environment/dark_water.jpg',
  waterTile: 'assets/environment/water-tile.png',
  dockSheet: 'assets/environment/dock.png',
  fishingHut: 'assets/environment/fishing-hut.png',
  boat: 'assets/environment/boat.png',
  grass1: 'assets/environment/grass-1.png',
  grass2: 'assets/environment/grass-2.png',
  grass3: 'assets/environment/grass-3.png',
  grass4: 'assets/environment/grass-4.png',
  dryGrass: 'assets/environment/dry-grass.png',
  herbs: 'assets/environment/herbs.png',
  thinBush: 'assets/environment/thin-bush.png',
  joeIdle: 'assets/characters/joe/fisherman-idle.png',
  joeWalk: 'assets/characters/joe/fisherman-walk.png',
  joeAttack: 'assets/characters/joe/fisherman-attack.png',
  joeFish: 'assets/characters/joe/fisherman-fish.png',
  joeHook: 'assets/characters/joe/fisherman-hook.png',
  joeRow: 'assets/characters/joe/fisherman-row.png',
  joeRealisticSheet: 'assets/characters/joe-generated/joe-realistic-sheet.png?v=20260427c',
  fishRod: 'assets/fishing-pack/unpacked/3 Objects/Fish-rod.png',
};

function loadImage(src) {
  if (typeof Image === 'undefined') {
    return { src, complete: false, naturalWidth: 0, naturalHeight: 0 };
  }

  const image = new Image();
  image.decoding = 'async';
  image.src = src;
  return image;
}

export function createArtAssets() {
  const assets = {};
  for (const [key, src] of Object.entries(ART_PATHS)) {
    assets[key] = loadImage(src);
  }
  return assets;
}

export function isImageReady(image) {
  return !!image && image.complete && image.naturalWidth > 0;
}

export function drawTiledImage(ctx, image, x, y, width, height, { tileWidth, tileHeight, alpha = 1, offsetX = 0, offsetY = 0 } = {}) {
  if (!isImageReady(image)) {
    return false;
  }

  const sourceWidth = tileWidth ?? image.naturalWidth;
  const sourceHeight = tileHeight ?? image.naturalHeight;
  ctx.save();
  ctx.globalAlpha = alpha;

  const startX = x - ((offsetX % sourceWidth) + sourceWidth) % sourceWidth;
  const startY = y - ((offsetY % sourceHeight) + sourceHeight) % sourceHeight;

  for (let tileY = startY; tileY < y + height + sourceHeight; tileY += sourceHeight) {
    for (let tileX = startX; tileX < x + width + sourceWidth; tileX += sourceWidth) {
      ctx.drawImage(image, tileX, tileY, sourceWidth, sourceHeight);
    }
  }

  ctx.restore();
  return true;
}

export function drawSpriteStrip(ctx, image, frameWidth, frameHeight, frameIndex, dx, dy, dw, dh, { flipX = false, alpha = 1 } = {}) {
  if (!isImageReady(image)) {
    return false;
  }

  const totalFrames = Math.max(1, Math.floor(image.naturalWidth / frameWidth));
  const safeFrame = ((frameIndex % totalFrames) + totalFrames) % totalFrames;
  const sx = safeFrame * frameWidth;
  const sy = 0;

  ctx.save();
  ctx.globalAlpha = alpha;

  if (flipX) {
    ctx.translate(dx + dw, dy);
    ctx.scale(-1, 1);
    ctx.drawImage(image, sx, sy, frameWidth, frameHeight, 0, 0, dw, dh);
  } else {
    ctx.drawImage(image, sx, sy, frameWidth, frameHeight, dx, dy, dw, dh);
  }

  ctx.restore();
  return true;
}

export function drawImageContain(ctx, image, dx, dy, dw, dh, { alpha = 1 } = {}) {
  if (!isImageReady(image)) {
    return false;
  }

  const imageAspect = image.naturalWidth / image.naturalHeight;
  const targetAspect = dw / dh;
  let drawWidth = dw;
  let drawHeight = dh;
  let offsetX = dx;
  let offsetY = dy;

  if (imageAspect > targetAspect) {
    drawHeight = dw / imageAspect;
    offsetY = dy + (dh - drawHeight) / 2;
  } else {
    drawWidth = dh * imageAspect;
    offsetX = dx + (dw - drawWidth) / 2;
  }

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.drawImage(image, offsetX, offsetY, drawWidth, drawHeight);
  ctx.restore();
  return true;
}
