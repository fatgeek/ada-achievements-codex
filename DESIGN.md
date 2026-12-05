# Ada's comic page

The comic design uses a sharp full-figure hero, illustrated sound effects and panels shared with the Claude edition.

## Direction contract

**Thesis:** Ada's achievement story reads as a comic page, with illustrated sound effects, ink panels and a real trophy case.

**Own world:** dark cobalt ink ground, cream paper lettering, Bangers400 headlines, Work Sans body and controls. Cobalt identifies Codex; existing metals identify achievement tiers. The shared comic kit also supports Claude's orange palette.

**Story:** meet Ada, see a rendered companion unlock, explore all 50 earnable badges, choose a badge style or character, then install with the existing two commands. Existing product claims and Codex limitations remain accurate.

**First viewport:** headline and installation controls beside one splash panel on desktop; stacked on phones. Full-figure Paper Automata Ada stands inside an organic ink/halftone splash, with the drawn DING above and a cobalt companion banner beside or above her.

**Signature:** the splash floods with tier color at the unlock; Ada dips and lifts, the illustrated DING pops and the banner enters once. The composition then holds. Sound requires the explicit play button at 15% player volume. Reduced motion paints the completed still, including during sound replay.

**Continuity:** later sections use the same ink borders, caption panels, lettering and angled gutter. Badge imagery, aura/ring switches, custom-character examples, local progress and the approved README movie are retained.

## Implementation rules

- Every page remains dark under a light device preference.
- Use native-resolution hero art with the entire head-to-boots silhouette visible. Never scale beyond its source resolution or cover the figure with an artificial crop.
- The organic splash must contain opaque figure pixels during anticipation, unlock and hold; it must clear the panel edges.
- Popup highlight, achievement-unlocked label and points stay cobalt. Tier labels/metals retain their own colors.
- Drawn DING art has no enclosing bubble or burst. Use its actual image asset, not a font approximation or an attached blob.
- Headline weights must exist in the self-hosted font; disable synthetic bold. Keep body and controls readable and keyboard accessible.
- Keep the focal motion in the hero. Reduced motion is a stable still; it must not cycle badges when sound is replayed.
- Final movie rendering stays on the existing Windows broker. Borg browser checks are memory capped.

## Badge detail interaction

Catalog badges are native buttons that open one browser dialog with large512pxart, a Bangers title and an18–20pxfull description. The chosen badge grows into the detail card over420ms and returns over180ms; Escape, backdrop and the close control dismiss it and restore focus. Reduced motion opens/closes without spatial movement. Keep the background inert and scroll-locked; use a stable scroll gutter. Show the cached thumbnail immediately and upgrade to the detail image when loaded, guarded by the current selection so stale requests cannot change the artwork. No new badge rules or unlock-state claims.

## Private trophy case

The offline trophy case reuses the comic panels, edition colours, Bangers/Work Sans and the shared detail popup. Earned badges show their art and local unlock date; hidden badges reveal no original IDs, titles, descriptions or art. Tier panels show earned and available points. Embed all fonts/art/scripts as data or inline content and enforce no external requests. Keep the page dark under a light OS preference and reserve the scrollbar gutter so dialog opening cannot shift the gallery. This is a generated private snapshot; regeneration updates it, browser refresh alone does not. Do not publish owner progress to the public catalog or repository.
