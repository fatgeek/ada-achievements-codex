// Every colour on the site. build.mjs writes theme.css from this object, and the Remotion stage reads it as a prop,
// so a re-skin edits this file only. Tier metals follow the badge art (tools/make_badges.py AURA/RING).
export const THEME = {
  panelInk: '#05070C',   // comic borders and ink offsets
  ground: '#14171E',      // ink behind the paper artwork
  surface: '#1B202A',
  ink: '#F2EADB',
  muted: '#B7C0D1',
  accent: '#4F6BFF',      // approved Codex cobalt, independent of tier metals
  accentInk: '#090C12',
  line: '#394253',
  card: '#090C12',         // cobalt text keeps 4.5:1 contrast on the companion card
  cardLine: '#526078',
  cardMuted: '#B7C0D1',
  metals: { Bronze: '#E0904F', Silver: '#C9D0DC', Gold: '#F0BE3C', Legendary: '#E8D24A' },
  legendary: ['#E0483E', '#F0A23A', '#E8D24A', '#4FB36B', '#3D8FD6', '#8A5BD6'],  // rainbow stops for the Legendary ring
};

// CSS custom properties, including the taste kit's --p-* tokens, all derived from THEME.
export const themeCss = (t = THEME) => `:root {
  --c-panel-ink: ${t.panelInk}; --c-ground: ${t.ground}; --c-surface: ${t.surface}; --c-ink: ${t.ink}; --c-muted: ${t.muted};
  --c-accent: ${t.accent}; --c-accent-ink: ${t.accentInk}; --c-line: ${t.line};
  --c-card: ${t.card}; --c-card-line: ${t.cardLine}; --c-card-muted: ${t.cardMuted};
  --c-bronze: ${t.metals.Bronze}; --c-silver: ${t.metals.Silver}; --c-gold: ${t.metals.Gold}; --c-legendary: ${t.metals.Legendary};
  --c-legendary-ring: linear-gradient(90deg, ${t.legendary.join(', ')});
  --p-bg: ${t.ground}; --p-surface: ${t.surface}; --p-ink: ${t.ink}; --p-muted: ${t.muted};
  --p-accent: ${t.accent}; --p-accent-ink: ${t.accentInk}; --p-action: ${t.accent}; --p-action-ink: ${t.accentInk};
  --p-inv-bg: ${t.ink}; --p-inv-surface: ${t.ink}; --p-inv-ink: ${t.ground}; --p-inv-muted: ${t.surface};
  --p-inv-accent: ${t.ground}; --p-inv-accent-ink: ${t.ink}; --p-inv-action: ${t.ground}; --p-inv-action-ink: ${t.ink};
}
`;
