# Golden Farm


Static build of the Golden Farm web game. GitHub Pages serves this repo from `main`, root, at https://adhamsayed55.github.io/golden-farm/.


## Files


- `index.html` loads the game bundle `96-main.js` (ES module) plus `main.css`.
- The bundle is named with a numeric prefix because uploads made through the GitHub web UI land with a numeric prefix (`main.js` became `13-main.js` on the first upload). If you deploy through git or the API, push the bundle as `main.js` and change the `src` in `index.html` back to `main.js`.
- `94-main.js` and `95-main.js` are kept as rollback builds; the older numbered bundles were pruned on 8 December 2026.
- `icons/` holds the home-screen icons; `manifest.webmanifest` is the web app manifest.
- The inline `<style>` block in `index.html` makes the farm fill the screen on landscape phones (scene first, cards below). Portrait is untouched by it.


## Save and accounts


- Player progress lives in `localStorage` under `golden-farm.v1`. Do not change its shape or key.
- The one-time 2,000-coin gift is guarded by the flag `gf_gift_2000_v1`.
- The leaderboard endpoint is `LB_URL` in the bundle (`https://golden-farm-leaderboard.onrender.com`).

