# Veilspire

Veilspire is an original browser-based, open-world magical action RPG built
with Three.js. Its world, characters, effects, textures, and audio are
generated at runtime; the repository does not include third-party game assets.

Created by Visonixs.

This is an independent project and is not affiliated with or endorsed by any
existing game, film, book, publisher, or entertainment franchise.

## Gameplay trailer

<a href="./media/veilspire-pv-en.mp4">
  <img src="./media/veilspire-pv-poster.jpg" alt="Veilspire gameplay trailer title card" width="800">
</a>

## Features

- A procedural 3D world with a castle, village, ruins, cavern, weather, and a
  day/night cycle
- Frostpeak, a snowbound mountain with a marked trail, squalls and a cold that
  has to be kept off: light the cairns on the way up, shelter at the lodge, and
  slide across the tarn
- Catacombs under the old graveyard, with halls to explore, carvings to read,
  spikes in the floor and a founders' tomb that takes some working out to open
- Third-person exploration, swimming, flight, lock-on combat, spells, enemies,
  a boss encounter, quests, dialogue, equipment, crafting, and progression
- Touch controls with a movement stick, swipe camera, combat buttons, safe-area
  support, and portrait/landscape phone layouts
- North-up maps of the valley, the mountain and the catacombs, with color-coded
  markers for the player, main and side objectives, unopened treasure, and living enemies
- A quest journal, a three-part main story, and twenty side quests from people
  around the valley, with notes on every creature you have met
- Camps of the Hollow, whose archers, shieldbearers, menders and gnawling packs
  fight together, frost hounds and rimecallers on the mountain, guards and
  shades under the ground, and spirits and golems between them
- Harvestable Ember Caps and Frost Leaves for the brewing loop
- Procedurally synthesized ambience and effects
- Three save slots with autosave, a title screen, a pause menu, settings for
  volume, graphics and look sensitivity, and keys you can change
- Local-only save data with no account, analytics, advertising, or remote API

## Requirements

- Node.js 24 recommended; Node.js 20.19+ within 20.x or Node.js 22.12+ is
  supported
- npm
- A modern browser with WebGL 2 support

## Run locally

```sh
npm ci
npm run dev
```

Open the local address printed by Vite. The development server binds to
`127.0.0.1` so it is not exposed to the local network.

For a production build:

```sh
npm run build
npm run preview
```

The generated site is written to `dist/`. `vite preview` is intended only for
local verification, not as a production server.

## Controls

| Action | Input |
| --- | --- |
| Move / sprint / jump / dodge | WASD or arrows / Shift / Space / Q |
| Basic bolt / ward | Left mouse or Z / right mouse or X |
| Push / ember / frost / levitate | E / R / C / V |
| Lock on / interact / fly | Tab / F / G |
| Character panel / journal / potions | I / J / 1 or 2 |
| Light a cairn | R, or any other fire, close to it |
| Veilbreak | T |
| Pause | Esc or P |
| Controls panel / profiler | ? or `/` / F3 |
| Touch devices | Left stick to move, swipe the right side to look, and use the on-screen action/spell buttons |

Most keys can be changed under Settings, from the title screen or the pause menu.

## GitHub Pages

The included workflow builds and deploys `dist/` from the `main` branch. In the
repository's **Settings → Pages**, select **GitHub Actions** as the publishing
source. Do not select **Deploy from a branch**: that option serves the
unbundled source files and the game will not load correctly. Relative asset
paths are configured so project pages work under a repository subpath.

## License

Released under the [MIT License](LICENSE).
