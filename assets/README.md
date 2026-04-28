# Asset Drop-In Guide

The catch cards now look for local image files here:

- `assets/fish-cards/minnow.svg`
- `assets/fish-cards/big-larry.svg`
- `assets/fish-cards/the-rock.svg`
- `assets/fish-cards/sea-monster.svg`

The game keeps working if those files are missing, because it falls back to the built-in illustrated card art.
The minnow image is shown as the catch-card info image when Joe catches a Minnow.

## Local Art Pack

I also dropped a realistic fishing asset pack into the project so the lake scene can use real textures instead of placeholder shapes:

- Water texture: `assets/environment/light_water.jpg`
- Deeper water texture: `assets/environment/dark_water.jpg`
- Dock art: `assets/environment/dock.png`
- Fishing hut: `assets/environment/fishing-hut.png`
- Boat prop: `assets/environment/boat.png`
- Shore grass: `assets/environment/grass-1.png` through `assets/environment/grass-4.png`
- Extra vegetation: `assets/environment/dry-grass.png`, `assets/environment/herbs.png`, and `assets/environment/thin-bush.png`
- Joe sprites: `assets/characters/joe/fisherman-idle.png`, `fisherman-walk.png`, `fisherman-attack.png`, `fisherman-fish.png`, `fisherman-hook.png`, `fisherman-row.png`

Those assets came from a downloadable OpenGameArt fishing pack and are wired into the canvas renderer as fallbacks to the old drawing code.

## Suggested External Art Sources

These are license-friendly places to look for more realistic replacements. I picked sources that are easy to reuse in a static browser game:

- Water textures: [Seamless Water Tiles](https://opengameart.org/content/seamless-water-tiles) and [Animated Water Texture 128px](https://opengameart.org/content/animated-water-texture-128px)
- Character base: [Spritesheet of a man CC0](https://opengameart.org/content/spritesheet-of-a-man-cc0)
- Fishing rod: [24x32 Fishing Rod Assets](https://opengameart.org/content/24x32-fishing-rod-assets-works-with-peppercarrot-cabbit-sprites)
- Dock tiles: [Dock Tileset](https://opengameart.org/content/dock-tileset)
- Reeds / vegetation: [Various vegetation sprites](https://opengameart.org/content/vaious-vegetation-sprites)
- Extra lake feel: [Seamless Water Tiles - light water](https://opengameart.org/content/seamless-water-tiles-lightwater0jpg)

## Notes

- If you download or replace art, keep the filenames above so the game picks them up automatically.
- If you want the shop or lake scenes to become fully realistic later, start with the water texture and the character sprite, then swap in dock and vegetation assets after that.
