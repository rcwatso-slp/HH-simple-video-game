# Fisher Stick Joe

Fisher Stick Joe is a tiny browser fishing game built with plain HTML, CSS, and vanilla JavaScript. Joe moves between three fishing spots on one lake, casts a line, and tries to catch the legendary boss fish, Chungus.

The first version is intentionally small and stable:

- One playable lake scene
- Three fishing spots
- Energy system
- Simple inventory and trophy wall
- Coins and a small shop/economy
- Expanded fish roster with funny catch cards
- One normal fish, several weird fish, and two boss-style special catches
- Win screen for catching Chungus
- Lose/reset screen when Joe runs out of energy
- Downloaded art pack assets for water, docks, grass, hut, boat, and Joe sprites

## File Structure

```text
fisher-stick-joe/
  index.html
  style.css
  js/
    main.js
    game.js
    player.js
    fish.js
    minigame.js
    tugminigame.js
    shop.js
    storage.js
    ui.js
    artAssets.js
    fishCardAssets.js
  README.md
  assets/
    environment/
    characters/joe/
    fish-cards/
```

## How to Run Locally

This project has no build step.

### Option 1: Open directly

Open `index.html` in your browser.

### Option 2: Use a local server

From the `fisher-stick-joe` folder, run:

```bash
python3 -m http.server 8000
```

Then open:

```text
http://localhost:8000
```

If you are using VS Code, the Live Server extension also works well.

## Controls

- Left / Right Arrow Keys: move Joe between fishing spots
- Space: jump for visual flair
- E: cast or interact
- C: stop the catch meter during the minigame
- Shop button: open or close the Bait & Tackle Shop
- In the shop: use the buttons to buy poles, equip poles, and sell fish
- R: rest at camp and restore energy
- Enter: restart from the win or lose screen

## Gameplay Loop

1. Joe starts at the left dock with full energy.
2. Move to a fishing spot.
3. Press `E` to cast.
4. Wait for a bite.
5. A fish appears.
6. Press `C` on the catch meter.
7. If you succeed, the fish goes into your inventory.
8. Catch enough fish and Chungus can appear.
9. Catch Chungus to win.
10. Run out of energy to lose and restart the day.

## Shop And Economy

Joe can open the **Bait & Tackle Shop** from the main game screen.

- Fish in inventory can be sold for Coins.
- Trophy catches like Chungus, The Rock, and Monster Tooth stay special and are not meant to be sold.
- Coins are saved in `localStorage`.
- Joe starts with the Old Stick Rod.
- Better poles can be bought and equipped from the shop.
- Better poles make fishing a little easier by improving the catch meter, reducing energy costs, and helping with tough encounters.

Pole tiers:

- Old Stick Rod
- Pond Pro Rod
- Lake Master Rod
- Monster Tamer Rod

## Artwork

The game now uses local downloaded art where possible so the lake feels more like a real place.

- Water texture: `assets/environment/light_water.jpg`
- Dock art: `assets/environment/dock.png`
- Fishing hut: `assets/environment/fishing-hut.png`
- Shore grass: `assets/environment/grass-1.png` through `assets/environment/grass-4.png`
- Joe sprites: `assets/characters/joe/fisherman-idle.png`, `fisherman-walk.png`, `fisherman-attack.png`, `fisherman-fish.png`, `fisherman-hook.png`, and `fisherman-row.png`
- Catch-card images: `assets/fish-cards/minnow.svg`, `big-larry.svg`, `sea-monster.svg`, and `the-rock.svg`

## Save Data

The game uses `localStorage` only. It remembers:

- Whether Chungus has ever been caught
- Best run fish count
- Total fish caught across sessions
- Coins
- Owned poles
- Equipped pole
- Inventory counts for fish and trophy items

## GitHub Pages Deployment

This is a static site, so it can be deployed directly from GitHub Pages.

1. Create a GitHub repository.
2. Upload the files from `fisher-stick-joe`.
3. Push to the `main` branch.
4. Open the repository settings.
5. Go to `Pages`.
6. Set the source to deploy from the `main` branch.
7. Use the repository root as the publish folder.
8. Save and wait for GitHub Pages to finish building.

If your repository name is `fisher-stick-joe`, the URL will usually look like:

```text
https://YOUR-USERNAME.github.io/fisher-stick-joe/
```

## Future Expansion Ideas

- Add more lakes
- Add a shop and upgrades
- Add more fish species
- Add simple sound effects
- Add a title jingle
- Add a tiny quest log
- Add more trophy wall unlocks
- Add better Joe animations
