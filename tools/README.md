# Architecture diagram

`build.mjs` writes the diagram as HTML and renders it with Chromium to `../fino-architecture.png` (3200×1920).
To regenerate it: `npm ci`, then `npx playwright install chromium`, then `node build.mjs`, all from this folder.
Change a card's text or position in `build.mjs`. The build fails if any card clips its text.
The logo is `../fino-logo.png`. The brand icons come from `simple-icons`.
