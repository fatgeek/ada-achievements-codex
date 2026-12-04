import React from 'react';
import {AbsoluteFill, Easing, Img, interpolate, Sequence, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {Audio} from '@remotion/media';

// An illustrative Codex session with the separate Windows companion, trophy case and chime.
export const FPS = 30;
export const DURATION = 16 * FPS;
export const W = 1280, H = 720;

// Review pages set window.ADA_ASSETS; a CLI render reads promo/public/ via staticFile.
const asset = (p) => (typeof window !== 'undefined' && window.ADA_ASSETS !== undefined ? window.ADA_ASSETS + p : staticFile(p));

const C = {bg: '#1f1e1c', side: '#191816', line: '#2e2c29', text: '#e8e4dc', dim: '#9b958b', faint: '#6f6a62',
  card: '#2a2825', bronze: '#CD7F32', accent: '#4F6BFF', ok: '#8fbf7a'};
const SANS = '-apple-system, "Segoe UI", system-ui, "Helvetica Neue", Arial, sans-serif';
const MONO = '"SF Mono", Menlo, Consolas, "Liberation Mono", monospace';

const T = {  // beats, in frames
  type1: 6, send1: 52, reply: 64, edit: 106, unlock: 152,
  toastOut: 290, type2: 300, send2: 330, list: 338, card: 400,
};
const ASK = 'Use apply_patch to change sample.txt from before to after.';
const CMD = '.\\bin\\ada.cmd trophies';

const fade = (f, at, len = 8) => interpolate(f, [at, at + len], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
const typed = (f, at, s, cps = 1.6) => s.slice(0, Math.max(0, Math.min(s.length, Math.floor((f - at) * cps))));

const Star = ({color, size = 13}) => <svg width={size} height={size} viewBox="0 0 24 24" style={{verticalAlign: -1}}>
  <path fill={color} d="M12 2l2.9 6.6 7.1.6-5.4 4.7 1.6 7.1L12 17.3 5.8 21l1.6-7.1L2 9.2l7.1-.6z"/></svg>;

const Rise = ({f, at, children, style}) => <div style={{opacity: fade(f, at), transform: `translateY(${(1 - fade(f, at)) * 8}px)`, ...style}}>{children}</div>;

const Tool = ({name, arg, result, f, at}) => <Rise f={f} at={at} style={{font: `14px/1.5 ${MONO}`, color: '#a7a196',
  border: '1px solid #34312d', borderRadius: 9, padding: '8px 12px', margin: '8px 0'}}>
  <b style={{color: C.text}}>{name}</b> {arg}{'  '}
  <span style={{color: C.ok}}>{result}</span>
</Rise>;

const Toast = ({f}) => {
  const {fps} = useVideoConfig();
  const inn = spring({frame: f - T.unlock, fps, config: {damping: 16}});
  const out = interpolate(f, [T.toastOut, T.toastOut + 10], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  if (f < T.unlock) return null;
  return <div style={{position: 'absolute', top: 22, right: 22, width: 420, boxSizing: 'border-box',
    display: 'flex', alignItems: 'center', gap: 14, padding: 14, background: '#2c2a27',
    border: `2px solid ${C.accent}`, borderRadius: 12, transform: `translateX(${(1 - inn) * 480 + out * 480}px)`}}>
    <Img src={asset('badges/first-draft.png')} style={{width: 68, height: 68}}/>
    <div style={{flex: 1}}>
      <div style={{fontSize: 11, fontWeight: 700, color: C.accent}}>
        <span style={{color: C.bronze, marginRight: 6}}>BRONZE</span>ACHIEVEMENT UNLOCKED
      </div>
      <div style={{fontSize: 21, fontWeight: 700}}>First Draft</div>
      <div style={{fontSize: 13, color: '#C6BFB4'}}>Edited your first file.</div>
    </div>
    <div style={{textAlign: 'right'}}>
      <div style={{color: C.accent, fontSize: 18, fontWeight: 700}}>+10</div>
      <div style={{fontSize: 13, color: '#C6BFB4'}}>2/50</div>
    </div>
  </div>;
};

const LIST = [
  ['Bronze', [['Hello, World', 'Started your first session.'], ['First Draft', 'Edited your first file.'], null, null]],
  ['Silver', [null, null, null]],
  ['Gold', [null, null]],
];
const TIER = {Bronze: C.bronze, Silver: '#B9BBC0', Gold: '#E0B23A'};

const Trophies = ({f}) => <Rise f={f} at={T.list} style={{font: `14px/1.55 ${MONO}`, color: C.dim, border: '1px solid #34312d',
  borderRadius: 9, padding: '10px 14px', margin: '8px 0', height: 300, overflow: 'hidden',
  maskImage: 'linear-gradient(#000 70%, transparent)', WebkitMaskImage: 'linear-gradient(#000 70%, transparent)'}}>
  <div style={{color: C.text, fontWeight: 700}}>Ada’s Achievements · 2/50 · 20 pts</div>
  {LIST.map(([tier, rows], ti) => <div key={tier} style={{marginTop: 8}}>
    <div style={{color: TIER[tier], fontWeight: 700}}>{tier}</div>
    {rows.map((r, i) => <div key={i} style={{opacity: fade(f, T.list + 4 + ti * 6 + i * 2, 6)}}>
      {r ? <>  <Star color={TIER[tier]} size={12}/> {r[0]} <span style={{color: C.faint}}>— {r[1]}</span></> : <span style={{color: C.faint}}>  · ???</span>}
    </div>)}
  </div>)}
</Rise>;

const Prompt = ({f}) => {
  const text = f < T.send1 ? typed(f, T.type1, ASK) : f >= T.type2 && f < T.send2 ? typed(f, T.type2, CMD, 0.6) : '';
  const caret = Math.floor(f / 15) % 2 === 0;
  return <div style={{border: '1px solid #3a3733', borderRadius: 14, padding: '16px 18px', background: '#262421', height: 64,
    color: text ? C.text : C.faint}}>
    {text || 'Reply…'}{text && caret ? <span style={{borderLeft: `2px solid ${C.text}`, marginLeft: 1}}/> : null}
  </div>;
};

const Chat = ({f}) => {
  const second = f >= T.send2;
  // The first exchange scrolls up and away as the trophy case opens.
  const lift = interpolate(f, [T.send2, T.send2 + 12], [0, -330], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic)});
  return <AbsoluteFill style={{background: C.bg, color: C.text, fontFamily: SANS, fontSize: 16, lineHeight: 1.55}}>
    <div style={{position: 'absolute', left: 0, top: 0, bottom: 0, width: 250, background: C.side, borderRight: `1px solid ${C.line}`,
      padding: '20px 14px', color: C.dim, fontSize: 14}}>
      <div style={{margin: '4px 10px 12px', fontSize: 11.5, letterSpacing: '.08em', textTransform: 'uppercase', color: C.faint, fontWeight: 600}}>Codex · Sessions</div>
      {['Edit the smoke-test file'].map((s, i) =>
        <div key={s} style={{padding: '7px 10px', borderRadius: 7, marginBottom: 2, background: i === 0 ? C.card : 'none', color: i === 0 ? C.text : C.dim}}>{s}</div>)}
    </div>
    <div style={{position: 'absolute', left: 300, top: 0, width: 680, bottom: 110, overflow: 'hidden', display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', paddingBottom: 4}}>
      <div style={{transform: `translateY(${lift}px)`, opacity: second ? interpolate(f, [T.send2, T.send2 + 10], [1, 0], {extrapolateRight: 'clamp'}) : 1, position: second ? 'absolute' : 'relative', bottom: second ? 4 : undefined, width: '100%'}}>
        {f >= T.send1 && <Rise f={f} at={T.send1} style={{background: C.card, borderRadius: 12, padding: '10px 14px', margin: '0 0 14px auto', width: 'fit-content', maxWidth: 520}}>{ASK}</Rise>}
        {f >= T.reply && <Rise f={f} at={T.reply}><p style={{margin: '8px 0'}}>I’ll update sample.txt.</p></Rise>}
        {f >= T.edit && <Tool f={f} at={T.edit} name="apply_patch" arg="sample.txt" result="+1 −1"/>}

      </div>
      {second && <div>
        <Rise f={f} at={T.send2} style={{background: C.card, borderRadius: 12, padding: '10px 14px', margin: '0 0 6px auto', width: 'fit-content', fontFamily: MONO, fontSize: 15}}>{CMD}</Rise>
        {f >= T.list && <Trophies f={f}/>}
      </div>}
    </div>
    <div style={{position: 'absolute', left: 300, width: 680, bottom: 30}}><Prompt f={f}/></div>
    <Toast f={f}/>
  </AbsoluteFill>;
};

const EndCard = ({f}) => {
  const {fps} = useVideoConfig();
  const s = spring({frame: f - T.card - 6, fps, config: {damping: 13}});
  return <AbsoluteFill style={{background: `#141311`, alignItems: 'center', justifyContent: 'center',
    fontFamily: SANS, color: C.text, opacity: fade(f, T.card, 10)}}>
    <div style={{display: 'flex', alignItems: 'center', gap: 36}}>
      <Img src={asset('badges/completionist.png')} style={{width: 260, height: 260, transform: `scale(${0.5 + 0.5 * s})`}}/>
      <div style={{transform: `translateX(${(1 - s) * 30}px)`}}>
        <div style={{fontSize: 56, fontWeight: 800, letterSpacing: '-.01em'}}>Ada's Achievements</div>
        <div style={{fontSize: 23, color: C.dim, margin: '4px 0 26px'}}>Codex edition · Paper Automata badges.</div>
        <div style={{font: `15px ${MONO}`, background: '#262421', border: '1px solid #3a3733', borderRadius: 10, padding: '12px 16px', width: 'fit-content'}}>
          Windows companion<br/>Popup, trophy case and unlock chime
        </div>
        <div style={{fontSize: 13, color: C.faint, marginTop: 18}}>Illustrated session with the separate Windows companion.</div>
      </div>
    </div>
  </AbsoluteFill>;
};

export const UnlockDemo = () => {
  const f = useCurrentFrame();
  return <AbsoluteFill>
    <Chat f={f}/>
    {f >= T.card && <EndCard f={f}/>}
    <Sequence from={T.unlock} durationInFrames={2 * FPS}><Audio src={asset('unlock.wav')} volume={1}/></Sequence>
  </AbsoluteFill>;
};
