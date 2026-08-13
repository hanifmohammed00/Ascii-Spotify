# Ascii-Spotify

A [Spicetify](https://spicetify.app) extension that replaces your first look at Spotify with a full-screen, spinning particle disco ball — a green Spotify-logo silhouette punched out in ASCII glyphs on a sphere of randomizing symbol characters. Click it to explode into your home page.

## Features

- Full-screen 3D sphere built from ~10,000 particles, each rendering a random, cycling symbol glyph (`!@#$%^&*()`)
- Spotify logo silhouette rendered as white glyphs against the green sphere
- Click-to-enter: the sphere bursts outward and reveals your home page
- A small reopen button (bottom-right corner) lets you replay the intro any time without restarting Spotify
- Only auto-plays once per app session (uses `sessionStorage`), so it won't nag you on every navigation

## Requirements

- [Spicetify CLI](https://spicetify.app/docs/getting-started) installed and working
- Spotify desktop app (tested on macOS)

## Installation

### Option A — via Spicetify Marketplace

Search "Ascii-Spotify" in the Marketplace's Extensions tab and install it. This installs the single bundled file (`ascii-spotify.js`, which contains Three.js + GSAP + the extension all in one) automatically.

### Option B — manual install

1. Copy **all three files** into your Spicetify Extensions folder, flattened (no subfolders):

   ```bash
   cp spin-intro.js vendor/three.min.js vendor/gsap.min.js ~/.config/spicetify/Extensions/
   ```

   > Spicetify flattens subfolder paths when it copies extensions into the Spotify app bundle, but the generated `<script>` tag still uses whatever path you register in the config. Keeping all three files flat in the `Extensions/` root (not in a `vendor/` subfolder) avoids a path mismatch.

2. Register all three with Spicetify (order doesn't matter — each script waits for its dependencies to be ready):

   ```bash
   spicetify config extensions three.min.js
   spicetify config extensions gsap.min.js
   spicetify config extensions spin-intro.js
   ```

3. Apply and restart Spotify:

   ```bash
   spicetify apply
   ```

   Fully quit Spotify (not just close the window) and reopen it.

## Usage

- The intro plays automatically the first time Spotify opens in a session.
- Click anywhere on the sphere to explode it and land on your home page.
- Click the small circular button in the bottom-right corner any time to replay the intro.

## Customization

All tunables are plain constants near the top of `spin-intro.js` (or the equivalent section inside the bundled `ascii-spotify.js` if you installed via Marketplace):

| What | Where |
|---|---|
| Particle count / density | `CANDIDATE_N` |
| Sphere size | the `1.7` radius multiplier in the particle-generation loop |
| Logo size | the `d` divisor inside `isLogo()` — larger `d` = bigger logo |
| Character set | the `chars` string in `buildAsciiAtlasTexture` |
| Glyph size | `gl_PointSize = 90.0 / -mvPosition.z;` in the vertex shader |
| Explosion strength/timing | the `gsap.timeline(...)` calls in `enter()` |

## Uninstalling

Via Marketplace: click "Remove" on the extension.

Manual install:

```bash
spicetify config extensions spin-intro.js-
spicetify config extensions gsap.min.js-
spicetify config extensions three.min.js-
spicetify apply
```

Then delete the three files from `~/.config/spicetify/Extensions/` if you don't plan to reinstall.

## Notes

- This is a personal/unofficial extension, not affiliated with or endorsed by Spotify.
- Built with [Three.js](https://threejs.org) (bundled, r128 UMD build) and [GSAP](https://gsap.com) (bundled).

## License

[MIT](LICENSE)
