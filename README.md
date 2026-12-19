# Lantern Arcade

Five original slot games in one responsive browser arcade. Each starts from the same local balance of 10,000 virtual credits. No deposits, purchases, cash value, accounts or backend services.

![Lucky Neko with its five reels and controls](docs/neko.webp)

## Play

Double-click `index.html` in the downloaded repository to start all five games. To play with just one file, open `Lantern-Arcade.html` directly. Both work offline.

For development, run `npm ci` and `npm run dev` with Node.js 18.18+ and npm. Open the local URL printed by Vite. Run `npm run build` to refresh the standalone game after changing the source.

Choose **Games** to switch cabinets. Use **−** or **+** to change the bet and **Spin** or Space to play. The info button opens the current rules. Free rounds use the original bet and must be completed before switching games. **Auto** plays a limited number of rounds and **Stop** cancels pending spins. **Turbo** shortens the animations.

- **Lucky Neko** pays on three rows and two V-shaped lines. Three cats anywhere trigger three free spins.
- **Pirate Cove** locks two or more chests for a single free respin and pays on the final chest count.
- **Sun Temple** counts matching symbols across adjacent reels from the left, with up to 243 ways.
- **Cherry Drive** lets you tap one of three reels to hold it. Bell lines pay a premium.
- **Star Drift** finds connected groups on a 5 × 4 board. Horizontal and vertical neighbours count.

![Pirate Cove, Sun Temple, Cherry Drive and Star Drift](docs/cabinets.webp)

## Implementation

This is a web project built directly on the Cocos Creator 3.8.6 engine. It runs through Vite without the Creator desktop editor. There is no editor scene file or native mobile package.

- [Engine startup](src/engine.ts) launches the Cocos game loop and scene using the empty graphics backend. [The cabinet component](src/reels.ts) creates a Cocos node per reel and uses Cocos tweens, component updates and scheduled callbacks to drive spins. A custom Canvas 2D renderer draws the strips from those node positions.
- [Vue 3](src/App.vue) renders the accessible controls and game picker. [Pinia](src/store.ts) manages credits, bonuses and session state. The result is saved to browser storage before the animation starts. Browser policies may limit persistence when opening a local file.
- [TypeScript rules](src/rules.ts) keep scoring independent from presentation. The browser uses Math.random for demo outcomes. Payouts are illustrative and have not been audited for real-money use.
- [Art notes](ART.md) document the original generated assets. The engine and font licences are included in the public directory.

## Verification

- `npm test` runs scoring and state tests, including 5,000 seeded boards.
- `npm run build` type-checks and builds the browser app in `dist`.
- `npm run offline` also packs the engine, artwork, fonts and notices into a self-contained HTML file.
- `npm run smoke` after the offline build tests both HTTP and local file play. It uses Playwright Core with installed Microsoft Edge. Set `BROWSER_CHANNEL=chrome` to use installed Chrome instead. The checks exercise four viewport sizes, five games, saved outcomes, hold, autoplay cancellation and touch-sized controls.

## Engine provenance

The checked-in [engine module](public/engine/cc.js) was compiled from [cocos-engine 3.8.6](https://github.com/cocos/cocos-engine/tree/d84d668450b628db22a6e96c089bea5151ace657) with @cocos/ccbuild 2.3.16. To regenerate it in a separate checkout of that revision, install its locked packages with `npm ci --ignore-scripts --legacy-peer-deps`, run `node scripts/build-debug-infos.js`, then run the following from the engine root.

```js
require('@cocos/ccbuild').buildEngine({
  engine: process.cwd(),
  moduleFormat: 'esm',
  mode: 'BUILD',
  platform: 'HTML5',
  out: process.cwd() + '/bin/slots',
  features: ['base', 'gfx-empty', 'custom-pipeline', 'tween'],
  compress: false,
  sourceMap: false,
})
```

Use esbuild with `--minify --keep-names` on the generated `bin/slots/cc.js` to produce `public/engine/cc.js`. Keep the upstream MIT licence alongside the bundle.
