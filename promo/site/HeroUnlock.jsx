import React from 'react';
import {AbsoluteFill, Easing, Img, interpolate, Sequence, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {Audio} from '@remotion/media';

// The landing page's hero stage: one achievement unlocks beside Ada, then holds. Driven only by the frame.
export const HERO = {fps: 30, frames: 105, w: 1280, h: 566};
export const HERO_NARROW = {...HERO, w: 720, h: 830};   // phones: the banner on top, the character under it
// Positions from the composition's height, so the page can size the stage to whatever box it gets.
const LAYOUT = {
  // Ada and the small comic chime fit above the banner; the aura is centred on her.
  wide: h => { const s = Math.min(500, h - 90); return {ada: [60, h - s - 12, s], banner: [640, h / 2 - 69, 600]}; },
  narrow: h => { const s = Math.min(520, h - 230); return {ada: [(720 - s) / 2 - 30, h - s - 12, s], banner: [30, 34, 660]}; },
};
const U = 18;          // unlock frame: the chime starts here

// Colours come in as the `t` prop (site/theme.js THEME); no literals here, so a re-skin needs no edit.
const DISPLAY = '"Bowlby One", "Arial Black", sans-serif';
const SANS = '"Work Sans", system-ui, sans-serif';

const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'};
const ease = (f, a, b, from, to, e = Easing.out(Easing.exp)) => interpolate(f, [a, b], [from, to], {...clamp, easing: e});

// The badge aura, at stage scale: a soft glow and (Gold, Legendary) rays, as make_badges.py draws them.
const Aura = ({tier, f, t, ada}) => {
  const {width, height} = useVideoConfig();
  const cx = ada[0] + ada[2] / 2, cy = ada[1] + ada[2] * 0.42, R = Math.min(470, cx, cy, width - cx, height - cy + ada[2] * 0.4);
  const grow = ease(f, U - 2, U + 18, 0.6, 1);
  const op = ease(f, U - 2, U + 12, 0, 1);
  if (op === 0) return null;
  const rays = tier === 'Gold' || tier === 'Legendary';
  const c = t.metals[tier];
  return <svg viewBox="-500 -500 1000 1000" style={{position: 'absolute', left: cx - R, top: cy - R, width: 2 * R, height: 2 * R, overflow: 'hidden', borderRadius: '50%',
    opacity: op, scale: String(grow)}}>
    <defs><radialGradient id="fadeout"><stop offset=".35" stopColor="#fff"/><stop offset="1" stopColor="#000"/></radialGradient>
      <mask id="raymask"><circle r="480" fill="url(#fadeout)"/></mask><radialGradient id="glow"><stop offset="0" stopColor={c} stopOpacity=".55"/><stop offset=".55" stopColor={c} stopOpacity=".18"/>
      <stop offset="1" stopColor={c} stopOpacity="0"/></radialGradient></defs>
    <g mask="url(#raymask)">{rays && Array.from({length: 24}, (_, i) => {
      const a = (i / 24) * Math.PI * 2, w = Math.PI / 24 * 0.5;
      const p = (r, t) => `${Math.cos(t) * r},${Math.sin(t) * r}`;
      const col = tier === 'Legendary' ? t.legendary[i % t.legendary.length] : c;
      return <path key={i} d={`M0,0 L${p(480, a - w)} L${p(480, a + w)} Z`} fill={col} opacity={0.24}/>;
    })}</g>
    <circle r="470" fill="url(#glow)"/>
  </svg>;
};

// Ada: still, then a short anticipation dip, a lift and a settle on the unlock.
const Ada = ({f, ada, t, at}) => {
  const y = interpolate(f, [U - 5, U, U + 6, U + 18], [0, 6, -14, 0], {...clamp, easing: Easing.inOut(Easing.quad)});
  const r = interpolate(f, [U - 5, U, U + 6, U + 18], [0, 0.5, -2, 0], {...clamp, easing: Easing.inOut(Easing.quad)});
  return <div style={{position: 'absolute', left: at[0], top: at[1], width: at[2], height: at[2], translate: `0 ${y}px`, rotate: `${r}deg`,
    transformOrigin: '50% 100%'}}>
    <Img src={ada} style={{width: '100%', height: '100%'}}/>
  </div>;
};

// A single comic beat with the chime, then a still hold. No speech bubble or idle dots.
const Ding = ({f, t, at}) => {
  if (f < U) return null;
  const pop = interpolate(f, [U, U + 6, U + 14], [0.72, 1.04, 1], {...clamp, easing: Easing.out(Easing.quad)});
  const tilt = ease(f, U, U + 14, -12, -6);
  const ticks = interpolate(f, [U, U + 3, U + 14], [0, 0.75, 0], clamp);
  const size = at[2];
  return <svg data-ding-effect viewBox="0 0 240 160" aria-hidden="true" style={{position: 'absolute',
    left: at[0] + size * 0.78, top: at[1] + size * 0.04, width: size * 0.31, height: size * 0.21,
    overflow: 'visible', scale: String(pop), rotate: `${tilt}deg`, opacity: ease(f, U, U + 3, 0, 1)}}>
    <g fill="none" stroke={t.accent} strokeWidth="3" strokeLinecap="round" opacity={ticks}>
      <path d="M20 12 12 2M224 18 235 10M233 135 242 141"/>
    </g>
    <path d="M22 63 10 39 53 43 63 16 99 33 132 14 149 38 196 30 191 58 226 73 205 91 218 120 176 116 161 142 132 124 96 141 82 119 37 126 42 97 15 92Z"
      fill={t.ink} stroke={t.accent} strokeWidth="3" strokeLinejoin="round"/>
    <text x="120" y="81" textAnchor="middle" dominantBaseline="middle" fill={t.accentInk}
      fontFamily={DISPLAY} fontSize="45" fontWeight="400" letterSpacing="1">DING!</text>
  </svg>;
};

// The chime made visible: three rings leave the badge, staggered, and fade.
const Rings = ({f, color, cx, cy}) => f < U + 2 || f > U + 48 ? null : <svg style={{width: '100%', height: '100%', position: 'absolute', inset: 0, overflow: 'visible'}}>
  {[0, 5, 10].map(d => {
    const t = f - U - 2 - d;
    if (t < 0 || t > 36) return null;
    return <circle key={d} cx={cx} cy={cy} r={ease(t, 0, 36, 64, 250)} fill="none" stroke={color}
      strokeWidth={5 - d / 4} opacity={ease(t, 0, 36, 0.85, 0, Easing.in(Easing.quad))}/>;
  })}
</svg>;

const PAD = 12, BADGE = 132;
const Banner = ({f, a, badge, t, at}) => {
  const {fps} = useVideoConfig();
  const s = spring({frame: f - U, fps, config: {damping: 16, stiffness: 150}});
  const pop = spring({frame: f - U - 2, fps, config: {damping: 11, stiffness: 180}});
  if (f < U) return null;
  const color = t.accent;
  return <div style={{position: 'absolute', left: at[0], top: at[1], width: at[2], display: 'flex', alignItems: 'center', gap: 20,
    background: t.card, border: `3px solid ${color}`, borderRadius: 18,
    padding: `${PAD}px 24px ${PAD}px ${PAD}px`, fontFamily: SANS, color: t.ink,
    opacity: s, translate: `0 ${(1 - s) * 40}px`,
    boxShadow: `0 18px 40px #0009, 0 0 ${34 * ease(f, U, U + 14, 0, 1) * ease(f, U + 14, U + 60, 1, 0.45)}px ${color}88`}}>
    <Img src={badge} style={{width: BADGE, height: BADGE, flex: 'none', scale: String(0.4 + 0.6 * pop)}}/>
    <div style={{flex: 1, minWidth: 0}}>
      <div style={{fontSize: 14, letterSpacing: '.1em', fontWeight: 600, color}}><span style={{color: t.metals[a.tier]}}>{a.tier.toUpperCase()} · </span>ACHIEVEMENT UNLOCKED</div>
      <div style={{fontFamily: DISPLAY, fontSize: 32, lineHeight: 1.1, margin: '4px 0'}}>{a.title}</div>
      <div style={{fontSize: 18, color: t.muted}}>{a.blurb}</div>
    </div>
    <div style={{fontFamily: DISPLAY, fontSize: 26, color}}>+{a.points}</div>
  </div>;
};

// props: a = {id, tier, title, blurb, points}; t = THEME; ada, badge, chime are asset URLs.
export const HeroUnlock = ({a, t, ada, badge, chime, layout = 'wide', reducedMotion = false}) => {
  const frame = useCurrentFrame();
  const f = reducedMotion ? HERO.frames - 1 : frame;
  const {height} = useVideoConfig();
  const L = LAYOUT[layout](height), c = PAD + BADGE / 2;
  return <AbsoluteFill style={{background: t.ground, overflow: 'hidden'}}>
    <Aura tier={a.tier} f={f} t={t} ada={L.ada}/>
    <Ada f={f} ada={ada} t={t} at={L.ada}/>
    <Ding f={f} t={t} at={L.ada}/>
    <Rings f={f} color={t.metals[a.tier]} cx={L.banner[0] + 3 + c} cy={L.banner[1] + 3 + c}/>
    <Banner f={f} a={a} badge={badge} t={t} at={L.banner}/>
    <Sequence from={U} durationInFrames={60}><Audio src={chime} volume={0.8}/></Sequence>
  </AbsoluteFill>;
};
