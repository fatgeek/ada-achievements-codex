# Adapting the Codex site

The site inherits the Claude edition's page structure, badge case and Remotion hero. Its Codex presentation uses the approved Paper Automata artwork and cobalt highlights.

| Change | Source |
| --- | --- |
| Palette, panel ink, tier metals and animation colors | `theme.js` |
| Shared comic panels, captions and headline lettering | `comic.css`; Bangers400 for display, Work Sans for reading |
| Host names, local install commands, hero badges and asset paths | `config.js` |
| Achievement rules, IDs and display text | `../../hooks/catalog.ts`, used directly by the CLI and site |
| Badge art | `CONFIG.badgeSrc`, with `aura/<id>.png` and `ring/<id>.png` |
| Hero character | `CONFIG.heroImage`; the current image is a native-2K full-figure Paper Automata Ada, exported without upscaling through `tools/make_badges.py`'s cutout helper |
| Illustrated DING wordmark and animation | `CONFIG.dingImage` and `HeroUnlock.jsx`; replace the image to match another palette |
| Companion, settings, limits and install prose | `index.html` |
| Verified video | `CONFIG.demoSrc`; the build copies the existing Windows export unchanged |

From `promo/`:

```sh
npm ci
npm run site
node --experimental-strip-types --disable-warning=ExperimentalWarning --test site/site.test.mjs
```

Output is `promo/out/site/`, with relative links for a local static preview. The build checks every badge in both styles. No deployment workflow is included; publication is an explicit later step.

Fonts are self-hosted in `fonts/`. `kit/` contains the original MIT-licensed taste-skill dependencies; keep its license and source files intact. The hero animation starts muted, holds after one play and respects reduced motion. The sound button plays another example at 15% player volume. The demo uses the verified MP4 rather than rendering a new movie in the browser.

The full-figure composition uses the hero image’s width/height ratio in `HeroUnlock.jsx` (`FIG`). Match it when replacing the hero art so the figure stays undistorted; keep its complete silhouette inside the splash at rest and during the unlock.

Badge detail popups use `badge-details.js` and `badge-details.css`. Initialize once with the local catalog, points and detail-image URL factory; gallery buttons supply `data-award-id` and `data-award-style`. Build the512pxdetail images from the original local poses using the existing builder with `SIZE=512`, under `img/badge-details/{aura,ring}/`. The site build verifies both thumbnail and detail paths for every catalog item.
