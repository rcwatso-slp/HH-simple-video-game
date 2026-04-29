// DOM-only UI updates live here so the game loop can stay focused on gameplay.

import { formatFishCount, getSellableFishRows, getTrophyInventoryRows } from './fish.js';
import { getFishCardAsset } from './fishCardAssets.js';
import { canAffordPole, getPoleList } from './shop.js';

export function createUI() {
  const canvas = document.querySelector('#game-canvas');
  const startScreen = document.querySelector('#start-screen');
  const winScreen = document.querySelector('#win-screen');
  const loseScreen = document.querySelector('#lose-screen');
  const catchScreen = document.querySelector('#catch-screen');
  const catchCard = document.querySelector('#catch-card');
  const catchCardArt = document.querySelector('#catch-card-art');
  const catchCardRarity = document.querySelector('#catch-card-rarity');
  const catchCardName = document.querySelector('#catch-card-name');
  const catchCardDesc = document.querySelector('#catch-card-desc');
  const catchCardDifficulty = document.querySelector('#catch-card-difficulty');
  const catchCardEnergy = document.querySelector('#catch-card-energy');
  const catchCardQuote = document.querySelector('#catch-card-quote');
  const catchCardClose = document.querySelector('#catch-card-close');
  const shopButton = document.querySelector('#shop-button');
  const shopCard = document.querySelector('#shop-card');
  const shopCoins = document.querySelector('#shop-coins');
  const shopAvailablePoles = document.querySelector('#shop-available-poles');
  const shopOwnedPoles = document.querySelector('#shop-owned-poles');
  const shopSellFish = document.querySelector('#shop-sell-fish');
  const shopTrophies = document.querySelector('#shop-trophies');
  const leaveShopButton = document.querySelector('#leave-shop-button');
  const inventoryCard = document.querySelector('.inventory-card');
  const controlsCard = document.querySelector('.controls-card');
  const locationStatus = document.querySelector('#location-status');
  const saveStatus = document.querySelector('#save-status');
  const energyFill = document.querySelector('#energy-fill');
  const energyText = document.querySelector('#energy-text');
  const spotLabel = document.querySelector('#spot-label');
  const fishCount = document.querySelector('#fish-count');
  const wallStatus = document.querySelector('#wall-status');
  const rockStatus = document.querySelector('#rock-status');
  const messageText = document.querySelector('#message-text');
  const inventoryList = document.querySelector('#inventory-list');
  const bestRunPill = document.querySelector('#best-run-pill');
  const winCopy = document.querySelector('#win-copy');
  let catchCardCloseHandler = null;
  let shopActionHandler = null;

  function setOverlay(mode) {
    startScreen.classList.toggle('hidden', mode !== 'start');
    winScreen.classList.toggle('hidden', mode !== 'win');
    loseScreen.classList.toggle('hidden', mode !== 'lose');
  }

  function setCatchCardVisible(visible) {
    catchScreen.classList.toggle('hidden', !visible);
  }

  function setCatchCardCloseHandler(handler) {
    catchCardCloseHandler = handler;
  }

  function setShopActionHandler(handler) {
    shopActionHandler = handler;
  }

  function setMessage(text) {
    messageText.textContent = text;
  }

  function setEnergy(value, maxEnergy = 200) {
    const safeMax = Math.max(1, maxEnergy);
    const safeValue = Math.max(0, Math.min(safeMax, value));
    const percentage = (safeValue / safeMax) * 100;
    energyFill.style.width = `${percentage}%`;
    energyFill.style.background =
      safeValue > safeMax * 0.3
        ? 'linear-gradient(90deg, #49d17d, #89e788)'
        : safeValue > safeMax * 0.12
          ? 'linear-gradient(90deg, #f3bc43, #ffd86b)'
          : 'linear-gradient(90deg, #c94c43, #ff8b72)';
    energyText.textContent = `${Math.round(safeValue)} / ${safeMax}`;
  }

  function setSpot(label) {
    spotLabel.textContent = label;
    locationStatus.textContent = label;
  }

  function setFishCount(count) {
    fishCount.textContent = String(count);
  }

  function setInventory(counts) {
    const rows = formatFishCount(counts);
    inventoryList.innerHTML = rows
      .map(
        (row) => `
          <div class="inventory-item">
            <div>
              <strong>${row.name}</strong>
              <span>${row.rarity}</span>
            </div>
            <div class="inventory-meta">
              <span class="pill">${row.rarity}</span>
              ${row.id === 'theRock' ? '<span class="pill">Boss trophy</span>' : ''}
              ${row.id === 'monsterTooth' ? '<span class="pill">Relic</span>' : ''}
              <span class="inventory-count">x${row.count}</span>
            </div>
          </div>
        `,
      )
      .join('');
  }

  function setWallStatus(hasCaughtChungus) {
    wallStatus.textContent = hasCaughtChungus ? 'Yes' : 'Nope';
  }

  function setRockStatus(hasCaughtRock) {
    rockStatus.textContent = hasCaughtRock ? 'Yes, unfortunately' : 'Not yet';
  }

  function setBestRun(value) {
    bestRunPill.textContent = `Best run: ${value}`;
  }

  function setSaveStatus(text) {
    saveStatus.textContent = text;
  }

  function setWinText(text) {
    winCopy.textContent = text;
  }

  function renderShop(state) {
    const isShopMode = !!state.shopMode;
    setShopModeVisible(isShopMode);

    if (shopCoins) {
      shopCoins.textContent = `${Math.max(0, state.coins ?? 0)} Coins`;
    }

    if (shopButton) {
      shopButton.textContent = isShopMode ? 'Leave Shop' : 'Shop';
    }

    if (!shopCard) {
      return;
    }

    const ownedPoleIds = Array.isArray(state.ownedPoleIds) && state.ownedPoleIds.length > 0
      ? state.ownedPoleIds
      : ['oldStickRod'];
    const equippedPoleId = state.equippedPoleId || 'oldStickRod';
    const coins = Math.max(0, state.coins ?? 0);

    const poleCatalog = getPoleList();
    const availablePoles = poleCatalog.filter((pole) => !ownedPoleIds.includes(pole.id));
    const ownedPoles = poleCatalog.filter((pole) => ownedPoleIds.includes(pole.id));
    const sellRows = getSellableFishRows(state.inventoryCounts ?? {});
    const trophyRows = getTrophyInventoryRows(state.inventoryCounts ?? {});

    if (shopAvailablePoles) {
      shopAvailablePoles.innerHTML = availablePoles.length
        ? availablePoles
            .map((pole) => {
              const affordable = canAffordPole({ coins }, pole.id);
              return `
                <div class="shop-row">
                  <div>
                    <strong>${pole.name}</strong>
                    <span>${pole.description}</span>
                    <span class="shop-flavor">${pole.flavor}</span>
                  </div>
                  <div class="shop-row-actions">
                    <span class="pill">${pole.cost} Coins</span>
                    <button
                      class="ghost-btn"
                      type="button"
                      data-action="buy-pole"
                      data-pole-id="${pole.id}"
                      ${affordable ? '' : 'disabled'}
                    >
                      ${affordable ? 'Buy' : 'Need Coins'}
                    </button>
                  </div>
                </div>
              `;
            })
            .join('')
        : '<div class="shop-empty">Joe already owns every rod in the shop.</div>';
    }

    if (shopOwnedPoles) {
      shopOwnedPoles.innerHTML = ownedPoles
        .map((pole) => {
          const equipped = pole.id === equippedPoleId;
          return `
            <div class="shop-row">
              <div>
                <strong>${pole.name}</strong>
                <span>${pole.description}</span>
              </div>
              <div class="shop-row-actions">
                <span class="pill">${equipped ? 'Equipped' : 'Owned'}</span>
                ${
                  equipped
                    ? '<button class="ghost-btn" type="button" disabled>Equipped</button>'
                    : `<button class="ghost-btn" type="button" data-action="equip-pole" data-pole-id="${pole.id}">Equip</button>`
                }
              </div>
            </div>
          `;
        })
        .join('');
    }

    if (shopSellFish) {
      shopSellFish.innerHTML = sellRows.length
        ? `
          <div class="shop-sell-header">
            <button class="primary-btn" type="button" data-action="sell-all" id="shop-sell-all">Sell All Sellable Fish</button>
            <span class="pill">${sellRows.length} fish types</span>
          </div>
          ${sellRows
            .map(
              (row) => `
                <div class="shop-row">
                  <div>
                    <strong>${row.name}</strong>
                    <span>${row.count} on hand</span>
                  </div>
                  <div class="shop-row-actions">
                    <span class="pill">${row.value} Coins each</span>
                    <span class="pill">Worth ${row.totalValue} Coins</span>
                    <button class="ghost-btn" type="button" data-action="sell-fish" data-fish-id="${row.id}" data-count="1">Sell One</button>
                  </div>
                </div>
              `,
            )
            .join('')}
        `
        : '<div class="shop-empty">No sellable fish yet. Go catch something first.</div>';
    }

    if (shopTrophies) {
      shopTrophies.innerHTML = trophyRows.length
        ? trophyRows
            .map(
              (row) => `
                <div class="shop-row trophy-row">
                  <div>
                    <strong>${row.name}</strong>
                    <span>Trophy item</span>
                  </div>
                  <div class="shop-row-actions">
                    <span class="pill">${row.count}</span>
                  </div>
                </div>
              `,
            )
            .join('')
        : '<div class="shop-empty">Trophies stay on the wall. Joe likes it that way.</div>';
    }

    if (leaveShopButton) {
      leaveShopButton.disabled = !isShopMode;
    }
  }

  function setCatchCard(data) {
    const fish = data.fish;
    const quote = data.quote ?? fish.catchLine;
    const isRock = fish.id === 'theRock';
    const isSeaMonster = fish.id === 'seaMonster';
    catchCard.style.setProperty('--card-fill', fish.cardFill);
    catchCard.style.setProperty('--fish-body', fish.visual.body);
    catchCard.style.setProperty('--fish-tail', fish.visual.tail);
    catchCard.style.setProperty('--fish-accent', fish.visual.accent);
    catchCard.style.setProperty('--fish-eye', fish.visual.eye);
    catchCard.className = `catch-card ${fish.id}`;
    catchCardArt.innerHTML = buildFishArt(fish);
    const catchCardImage = catchCardArt.querySelector('[data-fish-card-image]');
    if (catchCardImage) {
      catchCardImage.addEventListener('error', () => {
        catchCardImage.remove();
      });
    }
    catchCardRarity.textContent = isSeaMonster ? 'Abyssal Trophy' : isRock ? 'Ultra Boss Trophy' : fish.rarity;
    catchCardName.textContent = fish.name;
    catchCardDesc.textContent = fish.description;
    catchCardDifficulty.textContent = isSeaMonster ? 'Catastrophic' : isRock ? 'Impossible' : fish.difficulty;
    catchCardEnergy.textContent = isSeaMonster ? 'Reward Monster Tooth' : `Energy ${fish.energyCost}`;
    catchCardQuote.textContent = isSeaMonster
      ? 'YOU PULLED A TOOTH FROM A SEA MONSTER?!'
      : isRock
      ? 'Joe did not catch a fish. Joe caught a slab of chaos.'
      : quote;
    setCatchCardVisible(true);
  }

  function hideCatchCard() {
    setCatchCardVisible(false);
  }

  function setShopModeVisible(visible) {
    if (shopCard) {
      shopCard.classList.toggle('hidden', !visible);
    }
    if (inventoryCard) {
      inventoryCard.classList.toggle('hidden', visible);
    }
    if (controlsCard) {
      controlsCard.classList.toggle('hidden', visible);
    }
    if (shopButton) {
      shopButton.textContent = visible ? 'Leave Shop' : 'Shop';
    }
  }

  if (catchCardClose) {
    catchCardClose.addEventListener('click', () => {
      if (catchCardCloseHandler) {
        catchCardCloseHandler();
      }
    });
  }

  if (shopCard) {
    shopCard.addEventListener('click', (event) => {
      const button = event.target.closest('button[data-action]');
      if (!button || !shopActionHandler) {
        return;
      }

      shopActionHandler(button.dataset.action, button.dataset);
    });
  }

  function buildFishArt(fish) {
    const asset = getFishCardAsset(fish.id);
    const accessory = {
      bubble: '◌',
      mustache: '🥸',
      boot: '🥾',
      round: '◕',
      glasses: '👓',
      slime: '〰',
      crown: '👑',
      stone: '🪨',
      monster: '🦷',
      shark: '🦈',
      hammer: '⌒',
      teeth: '▵',
      spots: '◌',
    }[fish.visual.accessory] ?? '•';

    const fallbackMarkup = `
      <div class="catch-fish">
        <div class="catch-fish-body"></div>
        <div class="catch-fish-tail"></div>
        <div class="catch-fish-eye"></div>
        <div class="catch-fish-mouth"></div>
        <div class="catch-fish-accent"></div>
        <div class="catch-fish-accessory" aria-hidden="true">${accessory}</div>
        <div class="catch-fish-bubble"></div>
      </div>
    `;

    if (asset) {
      const cols = asset.cols ?? 4;
      const rows = asset.rows ?? 3;
      const xOffset = -asset.col * (100 / cols);
      const yOffset = -asset.row * (100 / rows);
      return `
        <div class="catch-card-art-stack">
          <img
            class="catch-card-sheet-image"
            data-fish-card-image
            src="${asset.src}"
            alt="${fish.name}"
            style="--card-cols: ${cols}; --card-rows: ${rows}; --card-x-offset: ${xOffset}%; --card-y-offset: ${yOffset}%;"
          />
        </div>
      `;
    }

    return `
      <div class="catch-card-art-stack">
        <div class="catch-card-art-fallback">
          ${fallbackMarkup}
        </div>
      </div>
    `;
  }

  function renderHud(state) {
    setEnergy(state.energy, state.maxEnergy ?? 200);
    setSpot(state.locationName ?? state.spotLabel);
    setFishCount(state.totalCaughtThisRun);
    setInventory(state.inventoryCounts);
    setWallStatus(state.chungusCaughtEver);
    setRockStatus(state.theRockCaughtEver);
    setBestRun(state.bestRunFishCount);
    setMessage(state.message);
    setSaveStatus(state.saveMessage);
    renderShop(state);
  }

  return {
    canvas,
    setOverlay,
    setCatchCard,
    hideCatchCard,
    setCatchCardCloseHandler,
    setShopActionHandler,
    setMessage,
    setEnergy,
    setSpot,
    setFishCount,
    setInventory,
    setWallStatus,
    setRockStatus,
    setBestRun,
    setSaveStatus,
    setWinText,
    renderHud,
  };
}
