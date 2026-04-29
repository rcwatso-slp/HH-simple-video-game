// game.js is the state machine.
// It owns the run loop, Joe's movement, the fishing flow, and the win/lose screens.

import { LOCATIONS, createPlayer, getCurrentLocation, getCurrentSpotLabel, movePlayer, startJump, updatePlayer } from './player.js';
import { getCatchCardQuote, getEncounter, getFishById, getSellableFishRows } from './fish.js';
import { createCatchMinigame } from './minigame.js';
import { createTugMinigame } from './tugminigame.js';
import { createArtAssets, drawImageContain, drawSpriteStrip, drawTiledImage, isImageReady } from './artAssets.js?v=20260427e';
import { saveProgress, updateSaveForCatch } from './storage.js';
import { buyPoleSave, equipPoleSave, getPoleById, normalizePoleSave } from './shop.js';

// Energy tuning lives here so the whole system is easy to tweak in one place.
const ENERGY_MAX = 200;
const ENERGY_START = ENERGY_MAX;
const ENERGY_CAST_COST = 2;
const ENERGY_LOW_WARNING = 60;
const ENERGY_CRITICAL_WARNING = 25;
const REST_DURATION = 3.0;
const SPRITE_FRAME_SIZE = 48;
const SPRITE_FRAME_HEIGHT = 48;
const REALISTIC_JOE_COLS = 4;
const REALISTIC_JOE_ROWS = 6;
const REALISTIC_JOE_POSES = {
  cast: { row: 2, frame: 0 },
  reel: { row: 3, frame: 0 },
  tugReady: { row: 4, frame: 0 },
  tugPull: { row: 4, frame: 1 },
  tugStuck: { row: 4, frame: 3 },
};

export function createGame({ canvas, ui, save }) {
  const ctx = canvas.getContext('2d');
  const player = createPlayer();
  const minigame = createCatchMinigame();
  const tugMinigame = createTugMinigame();
  const art = createArtAssets();
  const initialSave = normalizePoleSave(save);
  let transparentJoeSheet = null;

  const state = {
    mode: 'start',
    energy: ENERGY_START,
    message: 'Press Start Fishing to begin.',
    saveMessage: initialSave.coins > 0
      ? `Save loaded. Joe has ${initialSave.coins} Coins to spend.`
      : initialSave.chungusCaughtEver && initialSave.theRockCaughtEver
        ? 'Save loaded. Chungus and The Rock are already trophies.'
        : initialSave.monsterToothFoundEver
          ? 'Save loaded. A Monster Tooth is already in the trophy pile.'
          : initialSave.theRockCaughtEver
            ? 'Save loaded. The Rock is already on the shelf.'
            : initialSave.chungusCaughtEver
              ? 'Save loaded. Chungus is already on the wall.'
              : 'Save loaded.',
    totalCaughtThisRun: 0,
    inventoryCounts: { ...initialSave.inventoryCounts },
    bestRunFishCount: initialSave.bestRunFishCount,
    chungusCaughtEver: initialSave.chungusCaughtEver,
    monsterToothFoundEver: initialSave.monsterToothFoundEver,
    coins: initialSave.coins,
    ownedPoleIds: initialSave.ownedPoleIds,
    equippedPoleId: initialSave.equippedPoleId,
    currentFish: null,
    waitingTimer: 0,
    catchCardTimer: 0,
    pendingModeAfterCard: 'playing',
    lineBreakTimer: 0,
    restTimer: 0,
    restSource: 'manual',
    fishingSpotLabel: getCurrentSpotLabel(player),
    visitedLocations: { [getCurrentLocation(player).id]: true },
    lastCatchText: '',
    shopReturnLocationIndex: player.locationIndex,
    time: 0,
    save: initialSave,
  };

  function syncUI() {
    ui.renderHud({
      energy: state.energy,
      maxEnergy: ENERGY_MAX,
      spotLabel: state.mode === 'shop' ? 'Bait & Tackle Shop' : state.fishingSpotLabel,
      locationName: state.mode === 'shop' ? 'Bait & Tackle Shop' : state.fishingSpotLabel,
      totalCaughtThisRun: state.totalCaughtThisRun,
      inventoryCounts: state.inventoryCounts,
      chungusCaughtEver: state.chungusCaughtEver,
      theRockCaughtEver: state.save.theRockCaughtEver,
      monsterToothFoundEver: state.save.monsterToothFoundEver,
      bestRunFishCount: state.bestRunFishCount,
      message: state.message,
      saveMessage: state.saveMessage,
      coins: state.coins,
      ownedPoleIds: state.ownedPoleIds,
      equippedPoleId: state.equippedPoleId,
      shopMode: state.mode === 'shop',
    });
  }

  function persistSave() {
    saveProgress(state.save);
    syncUI();
  }

  function getEquippedPoleData() {
    return getPoleById(state.equippedPoleId);
  }

  function getPoleModifiers() {
    return getEquippedPoleData().modifiers;
  }

  function getAdjustedFishingCost(amount) {
    return Math.max(0, amount - getPoleModifiers().energyEfficiency);
  }


  function finishCatchCard() {
    ui.hideCatchCard();
    if (state.pendingModeAfterCard === 'win') {
      state.message = 'Joe finally hung Chungus on the wall.';
      state.saveMessage = 'Save updated. Chungus trophy unlocked!';
      ui.setWinText('Joe hangs Chungus on the wall and wins the day.');
      setMode('win');
    } else if (state.pendingModeAfterCard === 'lose') {
      state.energy = 0;
      state.message = 'Joe is exhausted and wakes up back at camp.';
      setMode('lose');
    } else {
      state.mode = 'playing';
    }
    syncUI();
  }

  function markVisitedLocation(location) {
    if (!location?.id) {
      return;
    }

    state.visitedLocations[location.id] = true;
  }

  function setMode(mode) {
    state.mode = mode;
    ui.setOverlay(mode === 'start' ? 'start' : mode === 'win' ? 'win' : mode === 'lose' ? 'lose' : null);
  }

  function setMessage(text) {
    state.message = text;
    ui.setMessage(text);
  }

  function resetRun() {
    state.mode = 'playing';
    state.energy = ENERGY_START;
    state.message = 'Joe is ready. Move between spots, then press E to cast.';
    state.totalCaughtThisRun = 0;
    state.currentFish = null;
    state.waitingTimer = 0;
    state.catchCardTimer = 0;
    state.pendingModeAfterCard = 'playing';
    state.lineBreakTimer = 0;
    state.restTimer = 0;
    state.restSource = 'manual';
    state.lastCatchText = '';
    state.time = 0;
    state.visitedLocations = { [getCurrentLocation(player).id]: true };
    state.shopReturnLocationIndex = player.locationIndex;
    ui.hideCatchCard();

    player.locationIndex = 0;
    player.x = getCurrentLocation(player).x;
    player.y = getCurrentLocation(player).anchorY;
    player.jumpTimer = 0;
    player.jumpAmount = 0;
    player.facing = 1;

    setMode('playing');
    syncUI();
  }

  ui.setCatchCardCloseHandler(() => {
    if (state.mode === 'catch-card') {
      state.catchCardTimer = 0;
      finishCatchCard();
    }
  });

  ui.setShopActionHandler(handleShopAction);

  function showStartScreen() {
    setMode('start');
    setMessage('Press Start Fishing to begin.');
    syncUI();
  }

  function startFishing() {
    resetRun();
  }

  function openShop() {
    if (state.mode !== 'playing') {
      return;
    }

    state.shopReturnLocationIndex = player.locationIndex;
    state.mode = 'shop';
    state.message = 'Welcome to the Bait & Tackle Shop. Fresh tackle, fair-ish prices.';
    syncUI();
  }

  function leaveShop() {
    if (state.mode !== 'shop') {
      return;
    }

    state.mode = 'playing';
    player.locationIndex = state.shopReturnLocationIndex ?? player.locationIndex;
    const location = getCurrentLocation(player);
    state.fishingSpotLabel = location.name;
    state.message = `Joe heads back to ${location.name}.`;
    syncUI();
  }

  function toggleShop() {
    if (state.mode === 'shop') {
      leaveShop();
    } else if (state.mode === 'playing') {
      openShop();
    }
  }

  function handleShopAction(action, payload = {}) {
    if (action === 'buy-pole') {
      buyPole(payload.poleId);
      return;
    }

    if (action === 'equip-pole') {
      equipPole(payload.poleId);
      return;
    }

    if (action === 'sell-fish') {
      sellFish(payload.fishId, Number(payload.count) || 1);
      return;
    }

    if (action === 'sell-all') {
      sellAllFish();
      return;
    }

    if (action === 'leave-shop') {
      leaveShop();
    }
  }

  function addFishToInventory(fishDef) {
    state.inventoryCounts[fishDef.id] += 1;
    state.save.inventoryCounts[fishDef.id] = (state.save.inventoryCounts[fishDef.id] ?? 0) + 1;
    state.totalCaughtThisRun += 1;
    state.bestRunFishCount = Math.max(state.bestRunFishCount, state.totalCaughtThisRun);
    state.chungusCaughtEver = state.chungusCaughtEver || fishDef.id === 'chungus';
    state.save = updateSaveForCatch(state.save, fishDef.name, state.totalCaughtThisRun);
    state.save.inventoryCounts = { ...state.save.inventoryCounts };
    state.bestRunFishCount = state.save.bestRunFishCount;
    state.chungusCaughtEver = state.save.chungusCaughtEver;
    state.saveMessage = 'Save updated.';
    if (state.save.chungusCaughtEver && state.save.theRockCaughtEver) {
      state.saveMessage = 'Save updated. Chungus and The Rock both haunt the wall.';
    } else if (state.save.theRockCaughtEver) {
      state.saveMessage = 'Save updated. The Rock is now a trophy with unresolved anger.';
    } else if (state.save.chungusCaughtEver) {
      state.saveMessage = 'Save updated. The wall knows Chungus.';
    }
  }

  function addMonsterToothReward() {
    state.inventoryCounts.monsterTooth += 1;
    state.save.monsterToothFoundEver = true;
    state.monsterToothFoundEver = true;
    state.save.inventoryCounts.monsterTooth = (state.save.inventoryCounts.monsterTooth ?? 0) + 1;
    saveProgress(state.save);
    state.saveMessage = 'Save updated. Joe has a Monster Tooth now.';
  }

  function buyPole(poleId) {
    const result = buyPoleSave(state.save, poleId);
    state.save = result.save;
    state.coins = state.save.coins;
    state.ownedPoleIds = state.save.ownedPoleIds;
    state.equippedPoleId = state.save.equippedPoleId;
    state.message = result.message;
    state.saveMessage = result.message;
    persistSave();
  }

  function equipPole(poleId) {
    const result = equipPoleSave(state.save, poleId);
    state.save = result.save;
    state.coins = state.save.coins;
    state.ownedPoleIds = state.save.ownedPoleIds;
    state.equippedPoleId = state.save.equippedPoleId;
    state.message = result.message;
    state.saveMessage = result.message;
    persistSave();
  }

  function sellFish(fishId, count = 1) {
    const fishDef = getFishById(fishId);
    if (!fishDef || fishDef.sellable === false || (fishDef.value ?? 0) <= 0) {
      state.saveMessage = 'That one cannot be sold.';
      syncUI();
      return;
    }

    const available = state.inventoryCounts[fishId] ?? 0;
    const sellCount = Math.min(Math.max(1, count), available);
    if (sellCount <= 0) {
      state.saveMessage = 'No fish to sell.';
      syncUI();
      return;
    }

    const totalValue = sellCount * (fishDef.value ?? 0);
    state.inventoryCounts[fishId] = available - sellCount;
    state.save.inventoryCounts[fishId] = state.inventoryCounts[fishId];
    state.coins += totalValue;
    state.save.coins = state.coins;
    state.message = `Sold ${sellCount} ${fishDef.name}${sellCount === 1 ? '' : 's'} for ${totalValue} Coins.`;
    state.saveMessage = `Sold ${sellCount} ${fishDef.name}${sellCount === 1 ? '' : 's'} for ${totalValue} Coins.`;
    saveProgress(state.save);
    syncUI();
  }

  function sellAllFish() {
    const sellRows = getSellableFishRows(state.inventoryCounts);
    if (sellRows.length === 0) {
      state.saveMessage = 'No sellable fish right now.';
      syncUI();
      return;
    }

    let totalCoins = 0;
    let totalFish = 0;
    for (const row of sellRows) {
      state.inventoryCounts[row.id] = 0;
      state.save.inventoryCounts[row.id] = 0;
      totalCoins += row.totalValue;
      totalFish += row.count;
    }

    state.coins += totalCoins;
    state.save.coins = state.coins;
    state.message = `Sold ${totalFish} fish for ${totalCoins} Coins.`;
    state.saveMessage = `Sold ${totalFish} fish for ${totalCoins} Coins.`;
    saveProgress(state.save);
    syncUI();
  }

  function setLocationMessage(location) {
    if (!location) {
      return;
    }

    if (location.id === 'rightRocks') {
      state.message = 'This area feels... rocky. Something big might be stuck down there.';
    } else {
      state.message = `Joe moves to ${location.name}.`;
    }
  }

  function spendEnergy(amount) {
    state.energy = Math.max(0, state.energy - amount);
  }

  function loseIfEmpty() {
    if (state.energy <= 0) {
      state.energy = 0;
      enterRestScene('exhausted');
      return true;
    }
    return false;
  }

  function beginCast() {
    if (state.mode !== 'playing') {
      return;
    }

    spendEnergy(getAdjustedFishingCost(ENERGY_CAST_COST));
    if (loseIfEmpty()) {
      return;
    }

    state.mode = 'waiting';
    state.waitingTimer = 1.05 + Math.random() * 0.65;
    setMessage('Joe casts the line and waits for a bite...');
    syncUI();
  }

  function beginMinigame(fishDef) {
    state.mode = 'minigame';
    state.currentFish = fishDef;
    minigame.start(fishDef, { pole: getEquippedPoleData() });
    if (fishDef.id === 'seaMonster') {
      setMessage('The water starts to churn... something massive is below!');
    } else if (fishDef.id === 'theRock') {
      setMessage(
        'The line jerks like it caught a building. Joe may be fighting geology.',
      );
    } else {
      setMessage(
        `A ${fishDef.name} is hooked! Land ${fishDef.minigame.hitsRequired} solid hits.`,
      );
    }
    syncUI();
  }

  function beginTug(encounter) {
    state.mode = 'tug';
    state.currentFish = encounter;
    const location = getCurrentLocation(player);
    tugMinigame.start(encounter, { locationId: location.id, pole: getEquippedPoleData() });
    state.lastCatchText =
      encounter.id === 'theRock' ? 'The Rock is wedged on the line!' : 'Snagged!';
    if (encounter.id === 'theRock' && location.id === 'rightRocks') {
      state.message = 'You hooked something heavy... this might be THE ROCK!';
    } else if (encounter.id === 'theRock') {
      state.message = 'The Rock is fighting back. Alternate pulls to haul it in.';
    } else {
      state.message = 'Joe snagged the hook. Alternate pulls to free it.';
    }
    spendEnergy(getAdjustedFishingCost(encounter.energyCost));
    if (loseIfEmpty()) {
      return;
    }
    syncUI();
  }

  function beginLineBreak(message, fishDef) {
    state.mode = 'line-break';
    state.lineBreakTimer = 0.85;
    state.currentFish = fishDef ?? state.currentFish;
    state.message = message || 'The line snapped!';
    state.lastCatchText = 'Line snapped!';
    syncUI();
  }

  function enterRestScene(source = 'manual') {
    state.mode = 'resting';
    state.restTimer = REST_DURATION;
    state.restSource = source;
    state.currentFish = null;
    state.waitingTimer = 0;
    state.catchCardTimer = 0;
    state.pendingModeAfterCard = 'playing';
    ui.hideCatchCard();

    const camp = LOCATIONS[0];
    player.locationIndex = 0;
    player.x = camp.x;
    player.y = camp.anchorY;
    player.facing = 1;
    player.jumpTimer = 0;
    player.jumpAmount = 0;

    state.message = 'Joe is taking a breather...';
    if (source === 'exhausted') {
      state.message = 'Joe is wiped out. Time for a breather at camp...';
    }

    syncUI();
  }

  function resolveCatch(result) {
    const fishDef = result.fishDef ?? state.currentFish;
    if (!fishDef) {
      return;
    }

    if (result.status === 'break') {
    spendEnergy(getAdjustedFishingCost(fishDef.energyOnFail));
      if (loseIfEmpty()) {
        return;
      }

      beginLineBreak(result.message || `${fishDef.name} snapped the line!`, fishDef);
      return;
    }

    if (result.status !== 'complete' && !result.success) {
      return;
    }

    if (fishDef.id === 'seaMonster') {
      addMonsterToothReward();
    } else {
      addFishToInventory(fishDef);
    }

    spendEnergy(getAdjustedFishingCost(fishDef.energyOnSuccess));
    state.currentFish = null;
    state.lastCatchText =
      fishDef.id === 'seaMonster'
        ? 'YOU PULLED A TOOTH FROM A SEA MONSTER?!'
        : fishDef.id === 'theRock'
        ? 'The Rock has been hauled in. Joe should probably rest after this.'
        : result.hitStrength === 'yellow'
          ? `${fishDef.name} caught, but barely!`
          : `${fishDef.name} caught!`;
    state.catchCardTimer = 12;
    state.pendingModeAfterCard = fishDef.id === 'chungus' ? 'win' : state.energy <= 0 ? 'lose' : 'playing';
    state.mode = 'catch-card';
    state.message = state.lastCatchText;
    ui.setCatchCard({
      fish: fishDef,
      quote:
        fishDef.id === 'seaMonster'
          ? 'YOU PULLED A TOOTH FROM A SEA MONSTER?!'
          : fishDef.id === 'theRock'
          ? 'Joe caught a boulder and the boulder somehow feels like the winner.'
          : getCatchCardQuote(fishDef),
    });
    syncUI();
  }

  function stopMinigame() {
    if (state.mode !== 'minigame') {
      return;
    }

    const result = minigame.confirm();
    if (!result) {
      return;
    }

    if (state.currentFish?.id === 'seaMonster' && (result.status === 'miss' || result.status === 'break')) {
      handleSeaMonsterFailure('The monster dragged you under... you barely made it back.');
      return;
    }

    if (result.status === 'miss' || result.status === 'continue') {
      state.message = result.message;
      syncUI();
      return;
    }

    if (result.status === 'break') {
      const fishDef = result.fishDef ?? state.currentFish;
      if (fishDef) {
      spendEnergy(getAdjustedFishingCost(fishDef.energyOnFail));
      }

      if (loseIfEmpty()) {
        return;
      }

      state.currentFish = null;
      state.mode = 'playing';
      state.message = result.message || 'The line snapped and Joe has to reset the rig.';
      syncUI();
      return;
    }

    resolveCatch(result);
  }

  function handleTugResult(result) {
    if (!result) {
      return;
    }

    if (result.energyCost) {
      spendEnergy(result.energyCost);
    }

    if (result.status === 'progress') {
      if (loseIfEmpty()) {
        return;
      }
      state.message = result.message;
      syncUI();
      return;
    }

    if (result.status === 'free') {
      state.currentFish = null;
      state.mode = 'playing';
      state.lastCatchText = result.message || 'Hook freed!';
      state.message = result.message || 'Joe frees the hook from the snag.';
      if (loseIfEmpty()) {
        return;
      }
      syncUI();
      return;
    }

    if (result.status === 'caught') {
      resolveCatch({
        status: 'complete',
        fishDef: result.fishDef ?? state.currentFish,
        hitStrength: 'green',
      });
      return;
    }

    if (result.status === 'snap') {
      const fishDef = result.fishDef ?? state.currentFish;
      if (fishDef) {
        spendEnergy(getAdjustedFishingCost(fishDef.energyOnFail));
        if (loseIfEmpty()) {
          return;
        }
      }

      state.currentFish = null;
      state.mode = 'playing';
      beginLineBreak(result.message || 'The line snaps under the strain!', fishDef);
    }
  }

  function handleSeaMonsterFailure(message) {
    state.energy = 0;
    state.currentFish = null;
    state.lastCatchText = 'The sea monster got away.';
    enterRestScene('exhausted');
    state.message = message || 'The monster dragged you under... you barely made it back.';
    syncUI();
  }

  function restAtCamp() {
    if (state.mode !== 'playing') {
      return;
    }
    enterRestScene('manual');
  }

  function handleKeyDown(event) {
    const key = event.key.toLowerCase();

    if (state.mode === 'start') {
      if (key === 'enter' || key === ' ') {
        event.preventDefault();
        startFishing();
      }
      return;
    }

    if (state.mode === 'win' || state.mode === 'lose') {
      if (key === 'enter' || key === ' ') {
        event.preventDefault();
        startFishing();
      }
      return;
    }

    if (state.mode === 'shop') {
      if (key === 'escape' || key === 'b') {
        event.preventDefault();
        leaveShop();
      }
      return;
    }

    if (state.mode === 'minigame') {
      if (key === 'c') {
        event.preventDefault();
        stopMinigame();
      }
      return;
    }

    if (state.mode === 'tug') {
      if (key === 'arrowleft' || key === 'arrowright' || key === 'e' || key === 'c') {
        event.preventDefault();
        handleTugResult(tugMinigame.press(key));
      }
      return;
    }

    if (state.mode === 'resting') {
      return;
    }

    if (state.mode === 'line-break') {
      return;
    }

    if (state.mode === 'catch-card') {
      return;
    }

    if (key === 'arrowleft') {
      event.preventDefault();
      if (movePlayer(player, -1)) {
        const location = getCurrentLocation(player);
        markVisitedLocation(location);
        state.fishingSpotLabel = location.name;
        setLocationMessage(location);
        syncUI();
      }
      return;
    }

    if (key === 'arrowright') {
      event.preventDefault();
      if (movePlayer(player, 1)) {
        const location = getCurrentLocation(player);
        markVisitedLocation(location);
        state.fishingSpotLabel = location.name;
        setLocationMessage(location);
        syncUI();
      }
      return;
    }

    if (key === ' ') {
      event.preventDefault();
      if (startJump(player)) {
        state.message = 'Joe jumps for absolutely no mechanical reason.';
        syncUI();
      }
      return;
    }

    if (key === 'e') {
      event.preventDefault();
      beginCast();
      return;
    }

    if (key === 'r') {
      event.preventDefault();
      restAtCamp();
      return;
    }

    if (key === 'c' && state.mode === 'playing') {
      event.preventDefault();
    }
  }

  function update(dt) {
    state.time += dt;
    updatePlayer(player, dt);

    if (state.mode === 'catch-card') {
      state.catchCardTimer -= dt;
      if (state.catchCardTimer <= 0) {
        finishCatchCard();
        return;
      }
      return;
    }

    if (state.mode === 'resting') {
      state.restTimer -= dt;
      if (state.restTimer <= 0) {
        state.energy = ENERGY_MAX;
        state.saveMessage =
          state.restSource === 'exhausted'
            ? 'Joe recovered at camp after crashing.'
            : 'Joe rested at camp and recovered his energy.';
        state.message = 'Joe is back on his feet and ready to fish.';
        state.mode = 'playing';
        state.pendingModeAfterCard = 'playing';
        syncUI();
      }
      return;
    }

    if (state.mode === 'line-break') {
      state.lineBreakTimer -= dt;
      if (state.lineBreakTimer <= 0) {
        state.currentFish = null;
        state.mode = 'playing';
        state.message = 'Joe resets the rig after the snap.';
        syncUI();
      }
      return;
    }

    if (state.mode === 'waiting') {
      state.waitingTimer -= dt;
      if (state.waitingTimer <= 0) {
        const location = getCurrentLocation(player);
        markVisitedLocation(location);
        const fishDef = getEncounter(
          {
            totalCaughtThisRun: state.totalCaughtThisRun,
            totalFishCaughtEver: state.save.totalFishCaughtEver,
            visitedLocations: state.visitedLocations,
          },
          location,
          getEquippedPoleData(),
        );
        if (fishDef.type === 'snag' || fishDef.id === 'theRock') {
          beginTug(fishDef);
        } else {
          beginMinigame(fishDef);
        }
      }
    }

    if (state.mode === 'minigame') {
      const autoResult = minigame.update(dt);
      if (autoResult) {
        if (autoResult.status === 'break') {
          const fishDef = autoResult.fishDef ?? state.currentFish;
          if (fishDef?.id === 'seaMonster') {
            handleSeaMonsterFailure('The monster dragged you under... you barely made it back.');
            return;
          }
          if (fishDef) {
            spendEnergy(getAdjustedFishingCost(fishDef.energyOnFail));
          }

          if (loseIfEmpty()) {
            return;
          }

          beginLineBreak(autoResult.message || 'The line snapped and Joe has to reset the rig.', fishDef);
          return;
        }

        if (autoResult.status === 'miss') {
          state.message = autoResult.message;
          syncUI();
        }

        if (autoResult.status === 'continue') {
          state.message = autoResult.message;
          syncUI();
        }
      }
    }

    if (state.mode === 'tug') {
      const tugResult = tugMinigame.update(dt);
      if (tugResult) {
        handleTugResult(tugResult);
        return;
      }
    }

    markVisitedLocation(getCurrentLocation(player));
    state.fishingSpotLabel = getCurrentSpotLabel(player);
  }

  function drawScene(location) {
    if (state.mode === 'shop') {
      drawShopScene();
      return;
    }

    const sky = ctx.createLinearGradient(0, 0, 0, 540);
    sky.addColorStop(0, '#d7eef5');
    sky.addColorStop(0.48, '#8fc5d7');
    sky.addColorStop(1, '#477f8e');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, 960, 540);

    drawDistantShore(location);

    const waterTop = 250;
    const waterHeight = 290;

    ctx.save();
    ctx.beginPath();
    ctx.rect(0, waterTop, 960, waterHeight);
    ctx.clip();

    // Real water texture from the downloaded asset pack.
    if (!drawTiledImage(ctx, art.waterLight, 0, waterTop, 960, waterHeight, {
      tileWidth: art.waterLight.naturalWidth,
      tileHeight: art.waterLight.naturalHeight,
      offsetX: state.time * 18,
      offsetY: state.time * 8,
    })) {
      const water = ctx.createLinearGradient(0, waterTop, 0, waterTop + waterHeight);
      water.addColorStop(0, '#4cb0ea');
      water.addColorStop(1, '#2a7db6');
      ctx.fillStyle = water;
      ctx.fillRect(0, waterTop, 960, waterHeight);
    }

    const depth = ctx.createLinearGradient(0, waterTop, 0, waterTop + waterHeight);
    depth.addColorStop(0, 'rgba(206, 239, 230, 0.24)');
    depth.addColorStop(0.38, 'rgba(33, 116, 140, 0.18)');
    depth.addColorStop(1, 'rgba(9, 51, 74, 0.38)');
    ctx.fillStyle = depth;
    ctx.fillRect(0, waterTop, 960, waterHeight);

    if (location.id === 'rightRocks' || location.scene === 'rocks') {
      drawTiledImage(ctx, art.waterDark, 520, waterTop, 440, waterHeight, {
        tileWidth: art.waterDark.naturalWidth,
        tileHeight: art.waterDark.naturalHeight,
        offsetX: state.time * 14,
        offsetY: state.time * 10,
        alpha: 0.42,
      });
    }

    drawWaterDetail(waterTop, waterHeight, location);
    ctx.restore();

    drawNaturalShoreline(waterTop);

    if (location.scene === 'camp') {
      ctx.fillStyle = 'rgba(214, 177, 101, 0.1)';
      ctx.fillRect(0, 0, 960, 540);
      drawImageContain(ctx, art.fishingHut, 32, 188, 300, 190, { alpha: 0.98 });
    } else if (location.scene === 'reeds') {
      ctx.fillStyle = 'rgba(108, 175, 90, 0.12)';
      ctx.fillRect(0, 0, 960, 540);
    } else if (location.scene === 'rocks') {
      ctx.fillStyle = 'rgba(130, 124, 136, 0.12)';
      ctx.fillRect(0, 0, 960, 540);
    }

    drawLocationForeground(location);

    if (location.scene === 'dock') {
      drawImageContain(ctx, art.boat, 112, 318, 98, 48, { alpha: 0.9 });
    }

    // A few clouds.
    drawCloud(150, 90, 1);
    drawCloud(430, 70, 1.15);
    drawCloud(730, 100, 0.95);
  }

  function drawDistantShore(location) {
    const hill = ctx.createLinearGradient(0, 120, 0, 260);
    hill.addColorStop(0, '#4c7c5c');
    hill.addColorStop(1, '#244f3e');
    ctx.fillStyle = hill;
    ctx.beginPath();
    ctx.moveTo(0, 230);
    ctx.bezierCurveTo(120, 178, 210, 214, 330, 170);
    ctx.bezierCurveTo(470, 120, 560, 210, 700, 166);
    ctx.bezierCurveTo(820, 128, 900, 178, 960, 150);
    ctx.lineTo(960, 260);
    ctx.lineTo(0, 260);
    ctx.closePath();
    ctx.fill();

    const haze = ctx.createLinearGradient(0, 170, 0, 252);
    haze.addColorStop(0, 'rgba(221, 242, 231, 0.28)');
    haze.addColorStop(1, 'rgba(221, 242, 231, 0)');
    ctx.fillStyle = haze;
    ctx.fillRect(0, 150, 960, 112);

    for (let i = 0; i < 26; i += 1) {
      const x = -30 + i * 42;
      const y = 214 + Math.sin(i * 1.7) * 14;
      const height = 58 + (i % 5) * 11;
      const width = 28 + (i % 3) * 7;
      drawPineTree(x, y, width, height, i % 2 ? '#2f6848' : '#285a42', 0.9);
    }

    if (location.scene === 'reeds' || location.scene === 'log') {
      drawReedCluster(34, 244, 1.25, 16, 0.28);
      drawReedCluster(848, 246, 1.1, 15, 0.26);
    }
  }

  function drawPineTree(x, baseY, width, height, color, alpha = 1) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = 'rgba(70, 48, 32, 0.78)';
    ctx.fillRect(x + width * 0.43, baseY - height * 0.25, width * 0.16, height * 0.25);
    ctx.fillStyle = color;
    for (let layer = 0; layer < 3; layer += 1) {
      const layerY = baseY - height + layer * height * 0.25;
      const layerW = width * (1 - layer * 0.12);
      ctx.beginPath();
      ctx.moveTo(x + width / 2, layerY);
      ctx.lineTo(x + width / 2 - layerW / 2, baseY - height * 0.1 + layer * 8);
      ctx.lineTo(x + width / 2 + layerW / 2, baseY - height * 0.1 + layer * 8);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  function drawWaterDetail(waterTop, waterHeight, location) {
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.24)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 14; i += 1) {
      const x = ((i * 88 + state.time * 26) % 1060) - 60;
      const y = waterTop + 34 + (i % 7) * 32 + Math.sin(state.time * 1.7 + i) * 4;
      ctx.beginPath();
      ctx.ellipse(x, y, 34 + (i % 3) * 10, 5 + (i % 2) * 2, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    const reflection = ctx.createLinearGradient(0, waterTop, 0, waterTop + waterHeight);
    reflection.addColorStop(0, 'rgba(36, 65, 50, 0.24)');
    reflection.addColorStop(0.24, 'rgba(36, 65, 50, 0.08)');
    reflection.addColorStop(0.58, 'rgba(36, 65, 50, 0)');
    ctx.fillStyle = reflection;
    ctx.fillRect(0, waterTop, 960, waterHeight);

    if (location.scene === 'rocks') {
      ctx.fillStyle = 'rgba(5, 24, 38, 0.16)';
      ctx.beginPath();
      ctx.ellipse(765, waterTop + 132, 190, 54, -0.18, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawNaturalShoreline(waterTop) {
    ctx.save();
    const sand = ctx.createLinearGradient(0, waterTop - 36, 0, waterTop + 24);
    sand.addColorStop(0, 'rgba(114, 102, 70, 0.28)');
    sand.addColorStop(0.48, 'rgba(210, 184, 127, 0.78)');
    sand.addColorStop(1, 'rgba(230, 217, 176, 0)');
    ctx.fillStyle = sand;
    ctx.beginPath();
    ctx.moveTo(0, waterTop - 16);
    for (let x = 0; x <= 960; x += 80) {
      const y = waterTop - 18 + Math.sin(x * 0.019) * 8 + Math.cos(x * 0.011) * 5;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(960, waterTop + 28);
    ctx.lineTo(0, waterTop + 28);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = 'rgba(255, 248, 222, 0.55)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, waterTop + 5);
    for (let x = 0; x <= 960; x += 52) {
      ctx.lineTo(x, waterTop + 4 + Math.sin(x * 0.031 + state.time) * 3);
    }
    ctx.stroke();

    for (let x = 18; x < 960; x += 74) {
      drawGrassTuft(x, waterTop - 18 + Math.sin(x) * 6, 0.68 + (x % 3) * 0.08, 'rgba(52, 105, 53, 0.65)');
    }
    ctx.restore();
  }

  function drawShopScene() {
    ctx.save();
    const sky = ctx.createLinearGradient(0, 0, 0, 540);
    sky.addColorStop(0, '#f6e7c8');
    sky.addColorStop(0.5, '#e6c78a');
    sky.addColorStop(1, '#b67d48');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, 960, 540);

    ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
    ctx.fillRect(0, 300, 960, 240);

    ctx.fillStyle = '#6a4428';
    ctx.fillRect(230, 200, 500, 190);
    ctx.fillStyle = '#8b5a36';
    ctx.fillRect(210, 170, 540, 50);
    ctx.fillStyle = '#f6d48b';
    ctx.fillRect(350, 120, 260, 54);
    ctx.fillStyle = '#17303a';
    ctx.font = 'bold 30px Trebuchet MS, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('BAIT & TACKLE SHOP', 480, 156);
    ctx.font = 'bold 18px Trebuchet MS, sans-serif';
    ctx.fillText('Fresh tackle, fair-ish prices.', 480, 184);

    ctx.fillStyle = '#f4f1e8';
    ctx.fillRect(300, 250, 110, 120);
    ctx.fillRect(550, 250, 110, 120);
    ctx.fillStyle = '#c5e7ff';
    ctx.fillRect(318, 268, 74, 84);
    ctx.fillRect(568, 268, 74, 84);

    ctx.fillStyle = '#9b7348';
    ctx.fillRect(440, 262, 80, 108);
    ctx.fillStyle = '#d7b36d';
    ctx.fillRect(468, 295, 24, 75);
    ctx.fillStyle = '#f6e7b8';
    ctx.beginPath();
    ctx.arc(487, 330, 4, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(23, 48, 58, 0.25)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(180, 408);
    ctx.lineTo(780, 408);
    ctx.stroke();
    ctx.restore();
  }

  function drawLocationForeground(location) {
    switch (location.scene) {
      case 'camp':
        drawCampForeground(location);
        break;
      case 'dock':
        drawDockForeground(location);
        break;
      case 'shore':
        drawShoreForeground(location);
        break;
      case 'reeds':
        drawReedsForeground(location);
        break;
      case 'log':
        drawLogForeground(location);
        break;
      case 'rocks':
        drawRockForeground(location);
        break;
      default:
        drawShoreForeground(location);
        break;
    }
  }

  function drawCampForeground(location) {
    ctx.save();
    ctx.fillStyle = '#9b7348';
    ctx.fillRect(58, 376, 110, 42);
    ctx.fillStyle = '#d88a51';
    ctx.beginPath();
    ctx.moveTo(58, 376);
    ctx.lineTo(113, 328);
    ctx.lineTo(168, 376);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#c96a59';
    ctx.beginPath();
    ctx.arc(180, 386, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e5c16b';
    ctx.fillRect(187, 379, 6, 18);

    // Tiny tent so the camp reads as a real resting spot.
    ctx.fillStyle = '#b47d57';
    ctx.beginPath();
    ctx.moveTo(215, 402);
    ctx.lineTo(250, 355);
    ctx.lineTo(286, 402);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#f7f2e4';
    ctx.beginPath();
    ctx.moveTo(250, 355);
    ctx.lineTo(250, 402);
    ctx.lineTo(286, 402);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#2b7a78';
    ctx.beginPath();
    ctx.arc(220, 390, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(239, 392, 8, 0, Math.PI * 2);
    ctx.fill();
    drawGrassTuft(58, 404, 1.2, '#315f35');
    drawGrassTuft(310, 404, 1, '#4d7c42');
    ctx.restore();
  }

  function drawDockForeground(location) {
    drawSpotBase(location.x, location.anchorY, 'dock');
    ctx.save();
    drawImageContain(ctx, art.dockSheet, location.x - 145, location.anchorY - 112, 250, 165, { alpha: 0.78 });
    drawWeatheredPlank(location.x - 62, location.anchorY + 4, 124, 16);
    drawWeatheredPlank(location.x - 70, location.anchorY + 21, 140, 13);
    ctx.fillStyle = '#65452d';
    ctx.fillRect(location.x - 54, location.anchorY + 22, 13, 34);
    ctx.fillRect(location.x + 42, location.anchorY + 22, 13, 34);
    ctx.restore();
  }

  function drawShoreForeground(location) {
    drawSpotBase(location.x, location.anchorY, 'shore');
    ctx.save();
    ctx.fillStyle = '#ceb07d';
    ctx.beginPath();
    ctx.ellipse(location.x, location.anchorY + 14, 100, 24, 0, 0, Math.PI * 2);
    ctx.fill();
    drawImageContain(ctx, art.grass1, location.x - 110, location.anchorY - 18, 40, 40, { alpha: 0.95 });
    drawImageContain(ctx, art.grass2, location.x + 54, location.anchorY - 22, 36, 36, { alpha: 0.9 });
    drawImageContain(ctx, art.dryGrass, location.x - 18, location.anchorY - 72, 54, 54, { alpha: 0.55 });
    drawGrassTuft(location.x - 78, location.anchorY + 6, 1.1, '#4c783a');
    drawGrassTuft(location.x + 82, location.anchorY + 2, 0.9, '#345f35');
    ctx.restore();
  }

  function drawReedsForeground(location) {
    drawSpotBase(location.x, location.anchorY, 'shore');
    ctx.save();
    drawImageContain(ctx, art.grass1, location.x - 112, location.anchorY - 4, 42, 42, { alpha: 1 });
    drawImageContain(ctx, art.grass2, location.x - 70, location.anchorY - 2, 42, 42, { alpha: 0.98 });
    drawImageContain(ctx, art.grass3, location.x - 28, location.anchorY + 2, 42, 42, { alpha: 0.96 });
    drawImageContain(ctx, art.grass4, location.x + 8, location.anchorY - 1, 42, 42, { alpha: 0.95 });
    drawImageContain(ctx, art.grass1, location.x + 48, location.anchorY - 2, 42, 42, { alpha: 0.95 });
    drawImageContain(ctx, art.herbs, location.x - 16, location.anchorY - 102, 110, 110, { alpha: 0.42 });
    drawImageContain(ctx, art.thinBush, location.x + 62, location.anchorY - 84, 82, 82, { alpha: 0.38 });
    ctx.strokeStyle = 'rgba(30, 58, 37, 0.18)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(location.x - 70, location.anchorY + 14);
    ctx.lineTo(location.x + 70, location.anchorY + 10);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.07)';
    ctx.fillRect(location.x - 118, location.anchorY + 18, 238, 8);
    drawReedCluster(location.x - 84, location.anchorY + 14, 1.35, 12, 0.95);
    drawReedCluster(location.x + 44, location.anchorY + 12, 1.5, 15, 0.95);
    ctx.restore();
  }

  function drawLogForeground(location) {
    ctx.save();
    ctx.fillStyle = '#7e5a3f';
    ctx.beginPath();
    ctx.ellipse(location.x, location.anchorY + 18, 92, 18, -0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#9b7650';
    ctx.fillRect(location.x - 78, location.anchorY + 8, 156, 18);
    ctx.strokeStyle = 'rgba(51, 35, 21, 0.34)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 5; i += 1) {
      ctx.beginPath();
      ctx.moveTo(location.x - 64 + i * 28, location.anchorY + 9);
      ctx.lineTo(location.x - 52 + i * 28, location.anchorY + 25);
      ctx.stroke();
    }
    drawGrassTuft(location.x - 102, location.anchorY + 24, 1.2, '#3e6b35');
    drawGrassTuft(location.x + 96, location.anchorY + 22, 1.05, '#4d7c42');
    ctx.restore();
  }

  function drawRockForeground(location) {
    drawSpotBase(location.x, location.anchorY, 'rock');
    ctx.save();
    ctx.fillStyle = '#6f6760';
    for (const [dx, dy, rx, ry] of [
      [-58, 12, 34, 16],
      [0, -6, 46, 22],
      [54, 14, 28, 14],
    ]) {
      ctx.beginPath();
      ctx.ellipse(location.x + dx, location.anchorY + dy, rx, ry, -0.1, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
    ctx.beginPath();
    ctx.ellipse(location.x - 10, location.anchorY - 13, 30, 8, -0.1, 0, Math.PI * 2);
    ctx.fill();
    drawGrassTuft(location.x - 86, location.anchorY + 18, 0.8, '#385b35');
    ctx.restore();
  }

  function drawWeatheredPlank(x, y, width, height) {
    const plank = ctx.createLinearGradient(x, y, x, y + height);
    plank.addColorStop(0, '#9a724f');
    plank.addColorStop(0.5, '#6f4e34');
    plank.addColorStop(1, '#4d3322');
    ctx.fillStyle = plank;
    ctx.fillRect(x, y, width, height);
    ctx.strokeStyle = 'rgba(31, 21, 13, 0.38)';
    ctx.lineWidth = 2;
    ctx.strokeRect(x, y, width, height);
    ctx.strokeStyle = 'rgba(255, 240, 207, 0.14)';
    ctx.beginPath();
    ctx.moveTo(x + 8, y + height * 0.35);
    ctx.lineTo(x + width - 12, y + height * 0.28);
    ctx.stroke();
  }

  function drawGrassTuft(x, y, scale = 1, color = '#3f713d') {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.2;
    ctx.lineCap = 'round';
    for (let i = -3; i <= 3; i += 1) {
      ctx.beginPath();
      ctx.moveTo(i * 3, 0);
      ctx.quadraticCurveTo(i * 4, -12 - Math.abs(i) * 2, i * 8, -24 + Math.abs(i) * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawReedCluster(x, y, scale = 1, count = 10, alpha = 1) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    ctx.globalAlpha = alpha;
    ctx.lineCap = 'round';
    for (let i = 0; i < count; i += 1) {
      const dx = (i - count / 2) * 5;
      const height = 38 + (i % 4) * 9;
      ctx.strokeStyle = i % 2 ? '#5f7f39' : '#395f32';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(dx, 0);
      ctx.quadraticCurveTo(dx + Math.sin(i) * 8, -height * 0.54, dx + Math.cos(i * 1.3) * 4, -height);
      ctx.stroke();
      ctx.fillStyle = '#6f5530';
      ctx.fillRect(dx - 2, -height - 8, 4, 12);
    }
    ctx.restore();
  }

  function drawCloud(x, y, scale) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
    for (const offset of [
      [0, 0, 52],
      [32, -18, 42],
      [68, 0, 50],
      [34, 16, 38],
    ]) {
      ctx.beginPath();
      ctx.arc(offset[0], offset[1], offset[2], 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawSpotBase(x, y, type) {
    ctx.save();
    ctx.fillStyle =
      type === 'rock' ? '#7d6f67' : type === 'shore' ? '#c8ad7f' : '#8f663d';

    if (type === 'dock') {
      ctx.fillRect(x - 70, y + 8, 140, 18);
      ctx.fillRect(x - 8, y - 30, 16, 48);
    } else if (type === 'shore') {
      ctx.beginPath();
      ctx.ellipse(x, y + 8, 95, 26, 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.moveTo(x - 38, y + 8);
      ctx.lineTo(x, y - 30);
      ctx.lineTo(x + 42, y + 8);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  function getCastDirection() {
    return player.x > 520 ? -1 : 1;
  }

  function getLineTarget() {
    const direction = getCastDirection();
    const distance =
      state.mode === 'minigame' || state.mode === 'tug'
        ? 178
        : state.mode === 'waiting'
          ? 150
          : 128;
    return {
      x: Math.max(72, Math.min(888, player.x + direction * distance)),
      y: 332 + Math.sin(state.time * 2.4) * 5,
    };
  }

  function getRodTip(baseY) {
    const direction = getCastDirection();
    const tipDistance =
      state.mode === 'waiting'
        ? 116
        : state.mode === 'minigame' || state.mode === 'catch-card'
          ? 106
          : state.mode === 'tug'
            ? 98
            : 88;
    const tipLift =
      state.mode === 'waiting'
        ? 116
        : state.mode === 'minigame' || state.mode === 'catch-card'
          ? 132
          : state.mode === 'tug'
            ? 108
            : 96;

    return {
      x: player.x + direction * tipDistance,
      y: baseY - tipLift,
    };
  }

  function drawFishingLine(baseY) {
    ctx.save();
    const target = getLineTarget();
    const rodTip = getRodTip(baseY);
    const controlX = (rodTip.x + target.x) / 2;
    const controlY = Math.min(rodTip.y, target.y) - 32;

    ctx.strokeStyle = 'rgba(48, 34, 23, 0.72)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(rodTip.x, rodTip.y);
    ctx.quadraticCurveTo(controlX, controlY, target.x, target.y);
    ctx.stroke();

    ctx.fillStyle = '#ff735e';
    ctx.beginPath();
    ctx.arc(target.x, target.y, state.mode === 'waiting' ? 7.5 : 6.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
    ctx.beginPath();
    ctx.arc(target.x - 2, target.y - 4, 1.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(target.x, target.y + 5, 28, 8, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  function getTransparentJoeSheet() {
    if (transparentJoeSheet || !isImageReady(art.joeRealisticSheet)) {
      return transparentJoeSheet;
    }

    const sheetCanvas = document.createElement('canvas');
    sheetCanvas.width = art.joeRealisticSheet.naturalWidth;
    sheetCanvas.height = art.joeRealisticSheet.naturalHeight;
    const sheetCtx = sheetCanvas.getContext('2d');
    sheetCtx.drawImage(art.joeRealisticSheet, 0, 0);
    const pixels = sheetCtx.getImageData(0, 0, sheetCanvas.width, sheetCanvas.height);

    for (let i = 0; i < pixels.data.length; i += 4) {
      const red = pixels.data[i];
      const green = pixels.data[i + 1];
      const blue = pixels.data[i + 2];
      const greenDominance = green - Math.max(red, blue);
      if (
        green > 96 &&
        greenDominance > 12 &&
        green > red * 1.04 &&
        green > blue * 1.04
      ) {
        pixels.data[i + 3] = 0;
      } else if (green > 72 && greenDominance > 8 && green > red * 1.02 && green > blue * 1.02) {
        pixels.data[i + 1] = Math.min(green, Math.max(red, blue) + 18);
      }
    }

    sheetCtx.putImageData(pixels, 0, 0);
    transparentJoeSheet = sheetCanvas;
    return transparentJoeSheet;
  }

  function getRealisticJoeFrame() {
    const moving =
      state.mode === 'playing' && (Math.abs(player.x - getCurrentLocation(player).x) > 3 || Math.abs(player.y - getCurrentLocation(player).anchorY) > 3);

    if (state.mode === 'tug') {
      const tugState = tugMinigame.getState();
      const pose =
        tugState.lastOutcome === 'overpull'
          ? REALISTIC_JOE_POSES.tugStuck
          : tugState.lastOutcome === 'steady' || tugState.lastOutcome === 'rhythmic'
            ? REALISTIC_JOE_POSES.tugPull
            : REALISTIC_JOE_POSES.tugReady;
      return { ...pose, flipX: getCastDirection() < 0 };
    }
    if (state.mode === 'waiting') {
      return { ...REALISTIC_JOE_POSES.cast, flipX: getCastDirection() < 0 };
    }
    if (state.mode === 'minigame' || state.mode === 'catch-card') {
      return { ...REALISTIC_JOE_POSES.reel, flipX: getCastDirection() < 0 };
    }
    if (state.mode === 'resting') {
      return { row: 5, frame: Math.floor(state.time * 3) % REALISTIC_JOE_COLS, flipX: false };
    }
    if (state.mode === 'playing' && moving) {
      return { row: 1, frame: Math.floor(state.time * 8) % REALISTIC_JOE_COLS, flipX: player.facing < 0 };
    }
    return { row: 0, frame: Math.floor(state.time * 4) % REALISTIC_JOE_COLS, flipX: player.facing < 0 };
  }

  function drawRealisticJoeSprite(baseY) {
    const sheet = getTransparentJoeSheet();
    if (!sheet) {
      return false;
    }

    const frame = getRealisticJoeFrame();
    const cellW = sheet.width / REALISTIC_JOE_COLS;
    const cellH = sheet.height / REALISTIC_JOE_ROWS;
    const crop = getRealisticJoeCrop(frame.row);
    const sx = frame.frame * cellW + crop.left;
    const sy = frame.row * cellH + crop.top;
    const sw = cellW - crop.left - crop.right;
    const sh = cellH - crop.top - crop.bottom;
    const dw = state.mode === 'resting' ? 236 : 262;
    const dh = state.mode === 'resting' ? 188 : 188;
    const dx = player.x - dw / 2;
    const dy = state.mode === 'resting' ? baseY - 136 : baseY - 176;

    ctx.save();
    if (frame.flipX) {
      ctx.translate(dx + dw, dy);
      ctx.scale(-1, 1);
      ctx.drawImage(sheet, sx, sy, sw, sh, 0, 0, dw, dh);
    } else {
      ctx.drawImage(sheet, sx, sy, sw, sh, dx, dy, dw, dh);
    }
    ctx.restore();

    if (state.mode === 'waiting' || state.mode === 'minigame' || state.mode === 'tug' || state.mode === 'catch-card') {
      drawFishingLine(baseY);
    }

    return true;
  }

  function getRealisticJoeCrop(row) {
    if (row === 2 || row === 3 || row === 4) {
      return { left: 8, right: 8, top: 8, bottom: 6 };
    }
    if (row === 5) {
      return { left: 38, right: 28, top: 8, bottom: 6 };
    }
    return { left: 42, right: 42, top: 8, bottom: 6 };
  }

  function drawJoeSprite() {
    const baseY = player.y - player.jumpAmount;
    const x = player.x;
    if (drawRealisticJoeSprite(baseY)) {
      return true;
    }

    const moving =
      state.mode === 'playing' && (Math.abs(player.x - getCurrentLocation(player).x) > 3 || Math.abs(player.y - getCurrentLocation(player).anchorY) > 3);
    const scale = state.mode === 'resting' ? 1.8 : 2.05;
    let sheet = art.joeIdle;
    let frameCount = getSpriteFrameCount(sheet);
    let frameIndex = Math.floor(state.time * 5);

    if (state.mode === 'tug') {
      sheet = art.joeHook;
      frameCount = getSpriteFrameCount(sheet);
      frameIndex = Math.floor(state.time * 7);
    } else if (state.mode === 'waiting') {
      sheet = art.joeAttack;
      frameCount = getSpriteFrameCount(sheet);
      frameIndex = Math.floor(state.time * 7);
    } else if (state.mode === 'minigame') {
      sheet = art.joeFish;
      frameCount = getSpriteFrameCount(sheet);
      frameIndex = Math.floor(state.time * 6);
    } else if (state.mode === 'playing' && moving) {
      sheet = art.joeWalk;
      frameCount = getSpriteFrameCount(sheet);
      frameIndex = Math.floor(state.time * 8);
    } else if (state.mode === 'playing' || state.mode === 'catch-card' || state.mode === 'win' || state.mode === 'lose') {
      sheet = art.joeIdle;
      frameCount = getSpriteFrameCount(sheet);
      frameIndex = Math.floor(state.time * 4);
    } else if (state.mode === 'resting') {
      sheet = art.joeRow;
      frameCount = getSpriteFrameCount(sheet);
      frameIndex = Math.floor(state.time * 4);
    }

    if (!frameCount || !isImageReady(sheet)) {
      return false;
    }

    drawSpriteStrip(
      ctx,
      sheet,
      SPRITE_FRAME_SIZE,
      SPRITE_FRAME_HEIGHT,
      frameIndex % frameCount,
      x - 49,
      baseY - 104,
      98,
      104,
      { flipX: player.facing < 0 },
    );

    if (state.mode === 'waiting' || state.mode === 'minigame' || state.mode === 'tug' || state.mode === 'catch-card') {
      drawFishingLine(baseY);
    }

    return true;
  }

  function drawJoe() {
    if (drawJoeSprite()) {
      return;
    }

    const target = getCurrentLocation(player);
    const baseY = player.y - player.jumpAmount;
    const x = player.x;
    const isWalking =
      state.mode === 'playing' && (Math.abs(player.x - target.x) > 3 || Math.abs(player.y - target.anchorY) > 3);
    const isCastPose = state.mode === 'waiting' || state.mode === 'minigame' || state.mode === 'tug' || state.mode === 'catch-card';
    const isRestPose = state.mode === 'playing' && player.locationIndex === 0 && state.energy === ENERGY_MAX;
    const bob = Math.sin(state.time * 3) * (isWalking ? 2.2 : 4.2);
    const sway = Math.sin(state.time * 4.2) * (isWalking ? 1.6 : 0.8);
    const phase = state.time * (isWalking ? 9 : 2);
    const legSwing = Math.sin(phase) * (isWalking ? 11 : 3);
    const armSwing = Math.cos(phase) * (isWalking ? 8 : 2);
    const tilt = isCastPose ? -0.22 : isRestPose ? 0.06 : 0;
    const bodyLean = isCastPose ? -8 : isRestPose ? 5 : isWalking ? sway : 0;

    ctx.save();
    ctx.translate(x, baseY + bob);
    ctx.scale(player.facing, 1);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // A soft shadow helps Joe feel grounded in the scene.
    ctx.fillStyle = 'rgba(18, 29, 34, 0.12)';
    ctx.beginPath();
    ctx.ellipse(0, 31, 34, 8, 0, 0, Math.PI * 2);
    ctx.fill();

    // Body pose anchors. These are intentionally simple so the character stays readable.
    const headY = -69;
    const neckY = -48;
    const torsoTop = -46;
    const torsoBottom = -8;
    const hipY = -6;
    const shoulderX = 0;
    const shoulderY = torsoTop + 4;

    // Fishing rod is drawn first so Joe's hands can overlap it naturally.
    drawFishingRod({ cast: isCastPose, rest: isRestPose, armSwing, bodyLean });

    // Legs.
    drawLeg(-9, hipY, -17 + legSwing * 0.35, 28 + Math.abs(legSwing) * 0.1);
    drawLeg(10, hipY, 13 - legSwing * 0.4, 28 - Math.abs(legSwing) * 0.08);

    // Torso and arms.
    ctx.strokeStyle = '#17303a';
    ctx.lineWidth = 5;

    // Shirt body.
    ctx.save();
    ctx.translate(0, 0);
    ctx.rotate(tilt * 0.15);
    ctx.fillStyle = '#f3ddc1';
    ctx.beginPath();
    ctx.ellipse(0, -28 + bodyLean * 0.1, 23, 28, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#d8b08a';
    ctx.beginPath();
    ctx.arc(0, -26, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Jacket / vest outline.
    ctx.strokeStyle = '#17303a';
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(-14, torsoTop);
    ctx.quadraticCurveTo(0, torsoTop - 2 + bodyLean * 0.08, 14, torsoTop);
    ctx.lineTo(17, torsoBottom);
    ctx.quadraticCurveTo(0, torsoBottom + 6, -17, torsoBottom);
    ctx.closePath();
    ctx.stroke();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.17)';
    ctx.fill();

    // Suspenders make Joe feel a little more like a proper fisherman.
    ctx.strokeStyle = '#8d5638';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(-7, -40);
    ctx.lineTo(-3, -6);
    ctx.moveTo(7, -40);
    ctx.lineTo(3, -6);
    ctx.stroke();

    // Arms.
    if (isCastPose) {
      drawArm(-18, shoulderY, -36, -36, '#17303a');
      drawArm(16, shoulderY + 2, 48, -82, '#17303a');
    } else if (isRestPose) {
      drawArm(-16, shoulderY + 2, -30, -12, '#17303a');
      drawArm(16, shoulderY + 2, 28, -10, '#17303a');
    } else if (isWalking) {
      drawArm(-18, shoulderY, -28, -12 + armSwing * 0.2, '#17303a');
      drawArm(18, shoulderY, 30, -8 - armSwing * 0.25, '#17303a');
    } else {
      drawArm(-18, shoulderY, -24, -22 + armSwing * 0.08, '#17303a');
      drawArm(18, shoulderY, 26, -18 - armSwing * 0.08, '#17303a');
    }

    // Head and fishing hat.
    drawHead({ x: 0, y: headY, resting: isRestPose, cast: isCastPose, walking: isWalking });

    // Low energy slouch is a subtle little defeated shoulder drop.
    if (state.energy <= ENERGY_LOW_WARNING && !isCastPose) {
      ctx.strokeStyle = '#7d503f';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(-6, -35);
      ctx.quadraticCurveTo(0, -27, 6, -35);
      ctx.stroke();
    }

    ctx.restore();
  }

  function drawRestingJoe(location) {
    if (drawRealisticJoeSprite(player.y)) {
      return;
    }

    ctx.save();
    ctx.translate(location.x + 12, location.anchorY - 12);
    ctx.rotate(-0.55);
    ctx.scale(0.95, 0.95);

    // Sleeping bag / blanket.
    ctx.fillStyle = '#8d6a4f';
    ctx.beginPath();
    ctx.ellipse(8, 14, 30, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f1d9b4';
    ctx.beginPath();
    ctx.ellipse(2, 9, 20, 8, 0.2, 0, Math.PI * 2);
    ctx.fill();

    if (isImageReady(art.joeIdle)) {
      drawSpriteStrip(ctx, art.joeIdle, SPRITE_FRAME_SIZE, SPRITE_FRAME_HEIGHT, 0, -28, -34, 68, 68, {
        alpha: 0.9,
      });
    } else {
      // Resting Joe is just a softened pose, lying down by the campfire.
      ctx.strokeStyle = '#17303a';
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      ctx.beginPath();
      ctx.arc(-12, -8, 13, 0, Math.PI * 2);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(-1, -1);
      ctx.lineTo(24, 12);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(22, 12);
      ctx.lineTo(44, 18);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(3, 5);
      ctx.lineTo(15, 28);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(11, 6);
      ctx.lineTo(31, 25);
      ctx.stroke();

      // Little hat so he still feels like Joe.
      ctx.fillStyle = '#dcb56a';
      ctx.strokeStyle = '#17303a';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-24, -11);
      ctx.quadraticCurveTo(-16, -26, -2, -25);
      ctx.quadraticCurveTo(10, -25, 16, -11);
      ctx.quadraticCurveTo(0, -3, -24, -11);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    ctx.fillStyle = '#17303a';
    ctx.fillText('Zzz', 50, -18);
    ctx.restore();
  }

  function drawHead({ x, y, resting, cast, walking }) {
    ctx.save();
    ctx.translate(x, y + (resting ? 2 : 0));
    ctx.rotate(cast ? -0.08 : walking ? Math.sin(state.time * 2.8) * 0.03 : 0);

    // Hair scribble and face outline.
    ctx.fillStyle = '#e1b07c';
    ctx.strokeStyle = '#17303a';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(0, 0, 16, 18, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Little doodle hair line.
    ctx.strokeStyle = '#5d4636';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(-8, -6);
    ctx.quadraticCurveTo(-1, -10, 8, -6);
    ctx.stroke();

    // Eyes and smile.
    ctx.fillStyle = '#17303a';
    ctx.beginPath();
    ctx.arc(-5, -2, 1.5, 0, Math.PI * 2);
    ctx.arc(5, -2, 1.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#17303a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    if (resting) {
      ctx.moveTo(-5, 7);
      ctx.quadraticCurveTo(0, 10, 5, 7);
    } else if (cast) {
      ctx.moveTo(-4, 7);
      ctx.quadraticCurveTo(0, 4, 4, 7);
    } else {
      ctx.moveTo(-5, 6);
      ctx.quadraticCurveTo(0, 10, 5, 6);
    }
    ctx.stroke();

    // Fishing hat.
    ctx.fillStyle = '#dcb56a';
    ctx.strokeStyle = '#17303a';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(-13, -6);
    ctx.quadraticCurveTo(-10, -20, 0, -22);
    ctx.quadraticCurveTo(10, -20, 13, -6);
    ctx.quadraticCurveTo(10, -9, 0, -8);
    ctx.quadraticCurveTo(-10, -9, -13, -6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(-16, -6);
    ctx.quadraticCurveTo(0, 0, 16, -6);
    ctx.lineWidth = 4;
    ctx.stroke();

    // Hat band.
    ctx.strokeStyle = '#2d6b49';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-10, -11);
    ctx.lineTo(10, -11);
    ctx.stroke();

    // Tiny fishing lure on the hat for extra doodle charm.
    ctx.fillStyle = '#ff735e';
    ctx.beginPath();
    ctx.arc(14, -9, 2.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  function drawArm(x1, y1, x2, y2, color) {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.quadraticCurveTo((x1 + x2) / 2, (y1 + y2) / 2 - 8, x2, y2);
    ctx.stroke();
    // Hand.
    ctx.fillStyle = '#e1b07c';
    ctx.beginPath();
    ctx.arc(x2, y2, 3.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function getSpriteFrameCount(sheet) {
    return isImageReady(sheet) ? Math.max(1, Math.floor(sheet.naturalWidth / SPRITE_FRAME_SIZE)) : 0;
  }

  function drawLeg(x1, y1, x2, y2) {
    ctx.save();
    ctx.strokeStyle = '#17303a';
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.quadraticCurveTo((x1 + x2) / 2, (y1 + y2) / 2 + 4, x2, y2);
    ctx.stroke();

    // Boot.
    ctx.fillStyle = '#57473d';
    ctx.beginPath();
    ctx.moveTo(x2 - 4, y2);
    ctx.lineTo(x2 + 12, y2 - 2);
    ctx.lineTo(x2 + 10, y2 + 6);
    ctx.lineTo(x2 - 3, y2 + 7);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawFishingRod({ cast, rest, armSwing, bodyLean }) {
    ctx.save();
    ctx.strokeStyle = '#5a3d2b';
    ctx.lineWidth = 4;

    // Rod handle and reel.
    ctx.beginPath();
    ctx.moveTo(3, -41);
    ctx.lineTo(10, -23);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(6, -30, 4.8, 0, Math.PI * 2);
    ctx.fillStyle = '#c7c1b6';
    ctx.fill();
    ctx.stroke();

    const rodStartX = cast ? 12 : rest ? 4 : 10;
    const rodStartY = cast ? -24 : rest ? -28 : -26;
    const rodEndX = cast ? 62 : rest ? 42 : 50;
    const rodEndY = cast ? -104 : rest ? -72 : -92;
    const rodCurve = cast ? -18 : rest ? -4 : -10;

    ctx.beginPath();
    ctx.moveTo(rodStartX, rodStartY);
    ctx.quadraticCurveTo(32 + bodyLean * 0.3, rodCurve, rodEndX, rodEndY);
    ctx.stroke();

    // Reel seat and grip.
    ctx.strokeStyle = '#3b2b20';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(8, -25);
    ctx.lineTo(18, -13);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(10, -24);
    ctx.lineTo(24, -31 + armSwing * 0.08);
    ctx.stroke();

    if (state.mode === 'waiting' || state.mode === 'playing' || state.mode === 'minigame' || state.mode === 'tug' || state.mode === 'catch-card') {
      // Let the catch-card mode keep the rod visible so the pause feels connected to the hook.
      // Line and bobber.
      ctx.strokeStyle = 'rgba(66, 43, 30, 0.65)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(rodEndX - 2, rodEndY);
      ctx.quadraticCurveTo(100, -34, 125, 20);
      ctx.stroke();
      ctx.fillStyle = '#ff735e';
      ctx.beginPath();
      ctx.arc(125, 20, cast ? 7.5 : 6.5, 0, Math.PI * 2);
      ctx.fill();

      // Tiny hook sparkle.
      ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
      ctx.beginPath();
      ctx.arc(123, 16, 1.5, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  function drawFishSilhouette() {
    if (state.mode !== 'waiting' && state.mode !== 'minigame' && state.mode !== 'tug') {
      return;
    }

    const target = getLineTarget();
    const x = target.x;
    const y = target.y + 16;
    const scale =
      state.currentFish?.id === 'chungus'
        ? 2.25
        : state.currentFish?.id === 'bigLarry'
          ? 1.35
          : 1;

    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    ctx.fillStyle =
      state.currentFish?.id === 'chungus'
        ? 'rgba(18, 18, 26, 0.55)'
        : state.currentFish?.id === 'bigLarry'
          ? 'rgba(24, 32, 42, 0.42)'
          : 'rgba(24, 32, 42, 0.28)';
    ctx.beginPath();
    ctx.ellipse(0, 0, 18, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-18, 0);
    ctx.lineTo(-32, -10);
    ctx.lineTo(-32, 10);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawStateText() {
    ctx.save();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
    ctx.font = 'bold 26px Trebuchet MS, sans-serif';
    ctx.textAlign = 'center';
    if (state.mode === 'waiting') {
      ctx.fillText('Bite incoming...', 480, 260);
    } else if (state.mode === 'minigame') {
      ctx.fillText(`${state.currentFish?.name ?? 'Fish'} hooked!`, 480, 228);
    } else if (state.mode === 'tug') {
      ctx.fillText(
        state.currentFish?.id === 'theRock' ? 'The Rock is stuck!' : 'Hook snagged!',
        480,
        228,
      );
      ctx.font = 'bold 18px Trebuchet MS, sans-serif';
      ctx.fillText('Alternate Left / Right or E / C to tug.', 480, 256);
    } else if (state.mode === 'catch-card') {
      ctx.fillText(state.lastCatchText || 'Nice catch!', 480, 250);
    } else if (state.mode === 'shop') {
      ctx.fillText('Welcome to the Bait & Tackle Shop', 480, 230);
      ctx.font = 'bold 18px Trebuchet MS, sans-serif';
      ctx.fillText('Buy poles, sell fish, and leave when Joe is ready.', 480, 258);
    } else if (state.mode === 'line-break') {
      ctx.fillText('Line snapped!', 480, 250);
    } else if (state.mode === 'win') {
      ctx.fillText('Chungus trophy secured!', 480, 250);
    } else if (state.mode === 'lose') {
      ctx.fillText('Joe needs a nap.', 480, 250);
    }
    ctx.restore();
  }

  function drawMinigame() {
    if (state.mode !== 'minigame' && state.mode !== 'tug') {
      return;
    }

    const isTug = state.mode === 'tug';
    const boxX = isTug ? 170 : 210;
    const boxY = isTug ? 46 : 54;
    const boxW = isTug ? 620 : 540;
    const boxH = isTug ? 144 : 70;
    ctx.save();
    ctx.fillStyle = 'rgba(255, 253, 245, 0.94)';
    ctx.strokeStyle = 'rgba(23, 48, 58, 0.92)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    roundRect(ctx, boxX, boxY, boxW, boxH, 18, true, true);
    ctx.restore();

    if (isTug) {
      tugMinigame.draw(ctx, boxX + 18, boxY + 12, boxW - 36, boxH - 24);
    } else {
      minigame.draw(ctx, boxX + 18, boxY + 22, boxW - 36, 24);
    }
  }

  function roundRect(ctxArg, x, y, width, height, radius, fill, stroke) {
    const r = Math.min(radius, width / 2, height / 2);
    ctxArg.beginPath();
    ctxArg.moveTo(x + r, y);
    ctxArg.arcTo(x + width, y, x + width, y + height, r);
    ctxArg.arcTo(x + width, y + height, x, y + height, r);
    ctxArg.arcTo(x, y + height, x, y, r);
    ctxArg.arcTo(x, y, x + width, y, r);
    ctxArg.closePath();
    if (fill) {
      ctxArg.fill();
    }
    if (stroke) {
      ctxArg.stroke();
    }
  }

  function render() {
    const location = getCurrentLocation(player);
    drawScene(location);
    drawFishSilhouette();

    if (state.mode === 'resting') {
      drawRestingJoe(location);
    } else {
      drawJoe();
    }
    drawStateText();
    drawMinigame();

    if (state.energy <= ENERGY_CRITICAL_WARNING && state.mode === 'playing') {
      ctx.save();
      ctx.fillStyle = 'rgba(192, 77, 69, 0.18)';
      ctx.fillRect(0, 0, 960, 540);
      ctx.fillStyle = '#c04d45';
      ctx.font = 'bold 22px Trebuchet MS, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Critical energy! Rest at camp with R.', 480, 498);
      ctx.restore();
    }

    if (state.mode === 'tug') {
      ctx.save();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
      ctx.fillRect(0, 0, 960, 540);
      ctx.restore();
    }

    if (state.mode === 'line-break') {
      ctx.save();
      ctx.fillStyle = 'rgba(202, 70, 60, 0.12)';
      ctx.fillRect(0, 0, 960, 540);
      ctx.fillStyle = '#17303a';
      ctx.font = 'bold 26px Trebuchet MS, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('The line snapped!', 480, 250);
      ctx.fillText('Joe has to reset the rig.', 480, 286);
      ctx.restore();
    }

    if (state.mode === 'resting') {
      ctx.save();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
      ctx.fillRect(0, 0, 960, 540);
      ctx.fillStyle = '#17303a';
      ctx.font = 'bold 26px Trebuchet MS, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Joe is taking a breather...', 480, 248);
      ctx.fillText('Zzz', 220, 210);
      ctx.fillText('Zzz', 590, 180);
      ctx.fillText('Zzz', 740, 220);
      ctx.restore();
    }
  }

  syncUI();
  showStartScreen();

  return {
    update,
    render,
    handleKeyDown,
    startFishing,
    showStartScreen,
    toggleShop,
  };
}
