import React, {useEffect, useRef, useState} from 'react';
import {createRoot} from 'react-dom/client';
import {Player} from '@remotion/player';
import {CATALOG, CONFIG, POINTS} from './config';
import {THEME} from './theme';
import {HERO, HERO_NARROW, HeroUnlock} from './HeroUnlock';
import {initBadgeDetails} from './badge-details.js';

const VOLUME = 0.15;  // owner rule: every player starts at 15%
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const byId = Object.fromEntries(CATALOG.map(r => [r.id, r]));
const ach = id => ({id, tier: byId[id].tier, title: byId[id].title, blurb: byId[id].blurb, points: POINTS[byId[id].tier]});
const badge = (id, style = CONFIG.badgeStyles[0]) => `badges/${style}/${id}.png`;

// The hero stage: one unlock plays muted on load (once; a still under reduced motion) and rests on the banner.
// The hero's sound button plays the next achievement with the chime.
const Hero = ({box}) => {
  const ref = useRef(null);
  const [n, setN] = useState(0);
  const a = ach(CONFIG.heroIds[n % CONFIG.heroIds.length]);
  // The composition takes the stage's own shape: wide on a desktop, the narrow layout on a tall phone stage.
  const narrow = box.width < 640 || box.width / box.height < 1;
  const w = narrow ? HERO_NARROW.w : HERO.w, h = Math.max(Math.round(w * box.height / box.width), narrow ? 900 : 700);
  useEffect(() => {
    const p = ref.current;
    window.heroPlayer = p;   // for QA scripts
    p.setVolume(VOLUME);
    if (reduced) p.seekTo(HERO.frames - 1);
    const btn = document.querySelector('[data-hero-sound]');
    const go = () => { if (!reduced) setN(x => x + 1); p.unmute(); p.setVolume(VOLUME); p.seekTo(0); p.play(); };
    btn?.addEventListener('click', go);
    return () => btn?.removeEventListener('click', go);
  }, []);
  return <Player ref={ref} component={HeroUnlock} inputProps={{a, t: THEME, ada: CONFIG.heroImage, sfx: CONFIG.dingImage, badge: badge(a.id), chime: 'chime.wav', layout: narrow ? 'narrow' : 'wide', reducedMotion: reduced}}
    durationInFrames={HERO.frames} fps={HERO.fps} compositionWidth={w} compositionHeight={h}
    initiallyMuted autoPlay={!reduced} moveToBeginningWhenEnded={false} style={{width: '100%', height: '100%'}} acknowledgeRemotionLicense numberOfSharedAudioTags={2}/>;
};

// The badge case, grouped by tier, straight from the catalog; the style switch swaps every image.
const Badges = ({tiers}) => {
  const [style, setStyle] = useState(CONFIG.badgeStyles[0]);
  useEffect(() => {
    const btns = [...document.querySelectorAll('[data-badge-style]')];
    const on = e => setStyle(e.currentTarget.dataset.badgeStyle);
    btns.forEach(b => b.addEventListener('click', on));
    return () => btns.forEach(b => b.removeEventListener('click', on));
  }, []);
  useEffect(() => document.querySelectorAll('[data-badge-style]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.badgeStyle === style))), [style]);
  return <>{tiers.map(tier => {
    const rows = CATALOG.filter(r => r.tier === tier);
    return <div className={`tier tier--${tier.toLowerCase()} comic-panel`} key={tier}>
      <div className="tier__head"><h3 className="tier__name">{tier} achievements</h3><p className="tier__note">{rows.length} badges, {POINTS[tier]} points each</p></div>
      <ul className="tier__list">{rows.map(r =>
        <li key={r.id}><button className="award" type="button" data-award-id={r.id} data-award-style={style} aria-haspopup="dialog" aria-label={`View ${r.title}`}>
          <img src={badge(r.id, style)} alt="" width="256" height="256" loading="lazy"/>
          <span className="award__title">{r.title}</span>
        </button></li>)}
      </ul>
    </div>;
  })}</>;
};

// The hero mounts once its stage has a size, and re-mounts if that shape changes a lot (a rotated phone).
const stage = document.querySelector('#hero-stage');
if (stage) {
  const root = createRoot(stage);
  let last = '';
  new ResizeObserver(([e]) => {
    const {width, height} = e.contentRect, key = `${Math.round(width / 40)}x${Math.round(height / 40)}`;
    if (width && height && key !== last) { last = key; root.render(<Hero key={key} box={{width, height}}/>); }
  }).observe(stage);
}
document.querySelectorAll('[data-badge-group]').forEach(n => createRoot(n).render(<Badges tiers={CONFIG.badgeGroups[n.dataset.badgeGroup]}/>));

initBadgeDetails({catalog: CATALOG, points: POINTS, imageSrc: (id, style) => `img/badge-details/${style}/${id}.png`});

// The shipped video is the verified Windows export; sound starts only after interaction.
const video = document.querySelector('#demo-video');
const demoButton = document.querySelector('[data-demo-play]');
video.volume = VOLUME;
const demoLabel = demoButton.textContent;
video.addEventListener('play', () => { demoButton.textContent = 'Pause the demo'; });
for (const event of ['pause', 'ended']) video.addEventListener(event, () => { demoButton.textContent = demoLabel; });
demoButton.addEventListener('click', async () => {
  if (!video.paused) { video.pause(); return; }
  try { await video.play(); } catch { demoButton.textContent = 'Use the video controls to play'; }
});

// Clipboard API needs HTTPS; the LAN preview also supports selection-based copying.
document.querySelectorAll('[data-copy]').forEach(b => b.addEventListener('click', async () => {
  const was = b.textContent;
  try {
    if (navigator.clipboard?.writeText) await navigator.clipboard.writeText(b.dataset.copy);
    else {
      const range = document.createRange(); range.selectNodeContents(b.previousElementSibling);
      const selection = window.getSelection(); selection.removeAllRanges(); selection.addRange(range);
      if (!document.execCommand('copy')) throw new Error('Clipboard unavailable');
      selection.removeAllRanges();
    }
    b.textContent = 'Copied';
  } catch { b.textContent = 'Select and copy'; }
  setTimeout(() => { b.textContent = was; }, 1600);
}));
