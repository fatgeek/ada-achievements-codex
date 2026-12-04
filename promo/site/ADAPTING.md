# Adapting the Codex site

The site inherits the Claude edition's page structure, badge case and Remotion hero. Its Codex presentation uses the approved Paper Automata artwork and cobalt highlights.

| Change | Source |
| --- | --- |
| Palette, tier metals and animation colors | `theme.js` |
| Host names, local install commands, hero badges and asset paths | `config.js` |
| Achievement rules and IDs | `../../hooks/catalog.ts`; `config.js` applies the same display names as `cli/main.mjs` |
| Badge art | `CONFIG.badgeSrc`, with `aura/<id>.png` and `ring/<id>.png` |
| Hero character | `CONFIG.heroImage`; the current image reuses the original Kie.ai Paper Automata wave through `tools/make_badges.py`'s cutout helper |
| Hero bubble alignment and animation | `HeroUnlock.jsx` |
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
