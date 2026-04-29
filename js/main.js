// main.js is just the bootstrap file.
// It wires together the DOM UI and the game state machine.

import { createGame } from './game.js?v=20260429b';
import { createUI } from './ui.js';
import { loadSave } from './storage.js';

const ui = createUI();
const save = loadSave();
const game = createGame({
  canvas: ui.canvas,
  ui,
  save,
});

const startButtons = [
  document.querySelector('#start-button'),
  document.querySelector('#start-button-2'),
  document.querySelector('#win-restart-button'),
  document.querySelector('#lose-restart-button'),
  document.querySelector('#restart-button'),
];

for (const button of startButtons) {
  button.addEventListener('click', () => {
    game.startFishing();
  });
}

const shopButton = document.querySelector('#shop-button');
if (shopButton) {
  shopButton.addEventListener('click', () => {
    game.toggleShop();
  });
}

window.addEventListener('keydown', (event) => {
  game.handleKeyDown(event);
});

let previous = performance.now();

function frame(now) {
  const dt = Math.min(0.033, (now - previous) / 1000);
  previous = now;
  game.update(dt);
  game.render();
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
