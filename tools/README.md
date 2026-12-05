# Profile tools

Everything that builds or checks what the profile README shows lives here, with one `package.json`
(playwright, simple-icons and sharp). `../assets/` holds only the files the README displays.

Set up once, from this folder: `npm ci`, then `npx playwright install chromium`.

| Script | What it does |
| --- | --- |
| `node build.mjs` | Renders the architecture diagram in two themes to `../assets/fino-architecture.png` and `../assets/fino-architecture-dark.png` (3200×1920). Change a card's text or position in `build.mjs`. The build fails if any card clips its text. The logos are `../assets/fino-logo.png` (light) and `../assets/fino-logo-blanco.png` (dark); the brand icons come from `simple-icons`. |
| `node animations.mjs --from <dir>` | Re-encodes the two screen recordings to animated WebP (`--quality`, 75 by default) or, with `--gif`, to a 128-colour GIF, and prints the bytes and a frame's PSNR against the source. The source GIFs are not in the tree; the header says how to take them from git. |
| `node check-profile.mjs [--url <url>] [--shots <dir>]` | Opens the profile without a session, light and dark, at 1440 and 390 wide, and exits 1 naming each assertion that fails. Point `--url` at `https://github.com/JesusMurua/JesusMurua/blob/<branch>/README.md` to check a branch before it reaches `main`. The header lists the assertions and the blind spots. |

The brand (`../assets/brand/`) is the JM_ logo: `jm-on-light.svg` for light backgrounds and `jm-on-dark.svg` for dark
ones. Each only adds a `<style>` to the original drawing so the orange cursor blinks (1.1 s, `steps(1)`) and stays still
with `prefers-reduced-motion: reduce`. Chromium does not apply that preference inside an SVG loaded as an image, so the
`-still` files (the original drawings, untouched) are what the README's `<picture>` picks with reduced motion.
