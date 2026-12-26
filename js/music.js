/* 저작권 걱정 없는 음악: 고른 스타일대로 그 자리에서 악기 소리를 합성해 곡을 만듭니다 (녹음된 남의 곡을 쓰지 않음) */
'use strict';
const SCALES = { maj: [0, 2, 4, 5, 7, 9, 11], min: [0, 2, 3, 5, 7, 8, 10], dor: [0, 2, 3, 5, 7, 9, 10], mix: [0, 2, 4, 5, 7, 9, 10], harm: [0, 2, 3, 5, 7, 8, 11],
  pent: [0, 2, 4, 7, 9], mpent: [0, 3, 5, 7, 10], jp: [0, 1, 5, 7, 8], blues: [0, 3, 5, 6, 7, 10], kr: [0, 2, 5, 7, 9] };
const DRUMS = {
  pop: { k: 'x.......x.x.....', s: '....x.......x...', h: 'x.x.x.x.x.x.x.x.' },
  softpop: { k: 'x.......x.......', s: '....x.......x...', h: 'x...x...x...x...', v: .6 },
  shaker: { k: 'x.......x.......', p: 'x.xxx.xxx.xxx.xx', v: .6 },
  lofi: { k: 'x......x..x.....', s: '....x.......x...', h: 'x.x.x.x.x.x.x.x.', v: .7 },
  jazz: { r: 'x...x.x.x...x.x.', k: 'x.........x.....', b: '....x.......x...', v: .55 },
  brush: { r: 'x...x.x.x...x.x.', b: '....x.......x...', v: .45 },
  bossa: { k: 'x..x....x..x....', w: 'x..x..x...x..x..', h: 'xxxxxxxxxxxxxxxx', v: .55 },
  chip: { k: 'x...x...x...x...', s: '....x.......x...', h: 'x.x.x.x.x.x.x.x.' },
  house: { k: 'x...x...x...x...', c: '....x.......x...', o: '..x...x...x...x.' },
  edm: { k: 'x...x...x...x...', c: '....x.......x...', o: '..x...x...x...x.', h: 'xxxxxxxxxxxxxxxx', v: .9 },
  funk: { k: 'x.x....x..x.....', s: '....x..x.x..x...', h: 'xxxxxxxxxxxxxxxx' },
  disco: { k: 'x...x...x...x...', s: '....x.......x...', o: '..x...x...x...x.', h: 'x.x.x.x.x.x.x.x.' },
  reggae: { k: '........x.......', w: '........x.......', h: '..x...x...x...x.' },
  latin: { w: 'x..x...x..x.x...', t: '...x..x....x..x.', p: 'x.x.x.x.x.x.x.x.', k: 'x.......x.......' },
  dancehall: { k: 'x...x...x...x...', s: '...x..x....x..x.', h: 'x.x.x.x.x.x.x.x.' },
  chill: { k: 'x.......x.......', s: '........x.......', p: 'x.x.x.x.x.x.x.x.', v: .6 },
  epic: { t: 'x...x...x..xx.x.', k: 'x.......x.......', c: '........x.......' },
  march: { s: 'x..xx.x.x..xx.x.', k: 'x...x...x...x...', v: .7 },
  janggu: { t: 'x..x.x..x...x...', w: '..x.....x.x.....' },
  taiko: { t: 'x.......x...x.x.', w: '....x.......x...' },
  light: { p: 'x.x.x.x.x.x.x.x.', w: 'x.......x.......', v: .5 },
  waltz: { k: 'x...........', p: '....x...x...', v: .6 },
  country: { k: 'x.......x.......', s: '....x.......x...', h: 'xxxxxxxxxxxxxxxx', v: .7 },
  shuffle: { k: 'x.......x.......', s: '....x.......x...', h: 'x.xxx.xxx.xxx.xx' },
  rock: { k: 'x.......x.x.....', s: '....x.......x...', h: 'x.x.x.x.x.x.x.x.', v: .95 },
  punk: { k: 'x...x...x...x...', s: '..x...x...x...x.', h: 'xxxxxxxxxxxxxxxx', v: .95 },
  trap: { k: 'x.......x.....x.', s: '........x.......', h: 'x.x.x.x.xxx.x.xx' },
  boombap: { k: 'x.....x...x.....', s: '....x.......x...', h: 'x.x.x.x.x.x.x.x.' },
  future: { k: 'x.......x.....x.', c: '........x.......', h: 'x.x.x.x.x.x.x.x.' },
  synth80: { k: 'x.......x.......', s: '....x.......x...', h: 'x.x.x.x.x.x.x.x.' },
  sleigh: { k: 'x.......x.......', j: 'xxxxxxxxxxxxxxxx', s: '....x.......x...', v: .6 },
  stomp: { k: 'x.x.....x.x.....', c: '....x.......x...' },
  none: {},
};

function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const mtof = m => 440 * Math.pow(2, (m - 69) / 12);

/* style = MUSIC[i] 배열, len 초, seed 숫자. 결과: AudioBuffer */
async function makeMusic(style, len, seed, sampleRate, O) {
  O = O || {}; // Ver 0.73: O.genEnd = 이 시각까지만 음표를 넣음(되풀이용), O.noFade = 처음·끝 커지고 작아지기 빼기, O.onProg(0~1), O.prog = 진행 알림을 몇 번
  let [name, bpm, cs, ls, prog, cInst, cPat, bInst, bPat, drum, lInst, dens, swing, meter, sev, key, rev, fx] = style;
  // Ver0.14 (지시 14): 같은 스타일이라도 곡 번호(seed)마다 다른 곡: 조·화음 진행·가락 밀도를 바꾼다 (빠르기는 그대로, 박자 맞추기 유지)
  // Ver0.24 (지시 24): 곡 번호를 무작위로 받아 같은 풍 안에서 조·화음 순서·가락 밀도를 고루 바꾼다
  if (seed > 1) { const V = rng(Math.floor(seed) * 2654435 + 977); key = (key + [0, 5, 7, 2, 9, 4, 10, 3, 1, 8, 6, 11][Math.floor(V() * 12)]) % 12;
    let P = prog.slice(); const rot = Math.floor(V() * P.length); for (let i = 0; i < rot; i++) P.push(P.shift()); if (V() < .4) P.reverse();
    if (V() < .35 && P.length <= 4) P = P.concat([P[0], P[2 % P.length], P[1 % P.length], P[P.length - 1]]); prog = P;
    dens = Math.max(.15, Math.min(.8, dens * (.75 + V() * .5))); }
  const sr = sampleRate || 44100, total = Math.max(1, len) + 0.6;
  const OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  const ac = new OAC(2, Math.ceil(sr * total), sr);
  const R = rng(seed * 7919 + bpm * 31 + key);
  const master = ac.createGain(); master.gain.value = 0.9;
  const comp = ac.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 3; comp.attack.value = 0.01; comp.release.value = 0.2;
  master.connect(comp); comp.connect(ac.destination);
  // 처음 0.3초 커지고 마지막 2초 작아지기
  if (!O.noFade) { master.gain.setValueAtTime(0.0001, 0); master.gain.linearRampToValueAtTime(0.9, 0.3);
  master.gain.setValueAtTime(0.9, Math.max(0.4, len - 2)); master.gain.linearRampToValueAtTime(0.0001, len + 0.1); }
  const genEnd = O.genEnd || total;
  // 울림(리버브)
  const conv = ac.createConvolver(); const irl = Math.floor(sr * 2.2), ir = ac.createBuffer(2, irl, sr);
  for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < irl; i++) d[i] = (R() * 2 - 1) * Math.pow(1 - i / irl, 3); }
  conv.buffer = ir; const wet = ac.createGain(); wet.gain.value = rev; conv.connect(wet); wet.connect(master);
  const bus = (g, verb) => { const n = ac.createGain(); n.gain.value = g; n.connect(master); if (verb) n.connect(conv); return n; };
  const chordBus = bus(0.2, 1), bassBus = bus(0.42, 0), drumBus = bus(0.5, 0), leadBus = bus(0.2, 1);
  const nb = ac.createBuffer(1, sr, sr); { const d = nb.getChannelData(0); for (let i = 0; i < sr; i++) d[i] = R() * 2 - 1; }

  const env = (g, t, a, peak, dec, sus, rel, end) => { const p = g.gain; p.setValueAtTime(0.0001, t); p.linearRampToValueAtTime(peak, t + a);
    if (sus > 0) { p.setTargetAtTime(peak * sus, t + a, dec / 3); p.setValueAtTime(peak * sus, Math.max(t + a + 0.001, end)); p.exponentialRampToValueAtTime(0.0001, end + rel); }
    else p.exponentialRampToValueAtTime(0.0001, t + a + dec); };
  const osc = (type, f, t, stop, det) => { const o = ac.createOscillator(); o.type = type; o.frequency.value = f; if (det) o.detune.value = det; o.start(t); o.stop(stop); return o; };
  const lp = (f, q) => { const b = ac.createBiquadFilter(); b.type = 'lowpass'; b.frequency.value = f; b.Q.value = q || 0.7; return b; };
  function note(inst, t, m, d, v, out) {
    const f = mtof(m), g = ac.createGain(); g.connect(out); const end = t + d;
    switch (inst) {
      case 'piano': { osc('triangle', f, t, end + 1.5).connect(g); const g2 = ac.createGain(); g2.gain.value = .3; osc('sine', f * 2, t, end + 1.5).connect(g2); g2.connect(g); env(g, t, .005, v, Math.min(2.2, d + .9), 0); break; }
      case 'epiano': { const f1 = lp(2200); osc('sine', f, t, end + 1.2).connect(f1); const g2 = ac.createGain(); g2.gain.value = .22; osc('sine', f * 2, t, end + .5).connect(g2); g2.connect(f1); osc('triangle', f, t, end + 1.2, 6).connect(f1); f1.connect(g); env(g, t, .006, v * .8, Math.min(1.6, d + .6), 0); break; }
      case 'pad': { const f1 = lp(1300); osc('sawtooth', f, t, end + .8, -8).connect(f1); osc('sawtooth', f, t, end + .8, 8).connect(f1); f1.connect(g); env(g, t, .35, v * .45, .6, .8, .5, end); break; }
      case 'strings': { const f1 = lp(2000); for (const dt of [-10, 0, 9]) osc('sawtooth', f, t, end + .7, dt).connect(f1); f1.connect(g); env(g, t, .22, v * .3, .5, .85, .4, end); break; }
      case 'organ': { for (const [h, a] of [[1, 1], [2, .5], [3, .3], [4, .2]]) { const gg = ac.createGain(); gg.gain.value = a; osc('sine', f * h, t, end + .2).connect(gg); gg.connect(g); } env(g, t, .01, v * .35, .1, .9, .08, end); break; }
      case 'pluck': { const f1 = ac.createBiquadFilter(); f1.type = 'lowpass'; f1.frequency.setValueAtTime(3500, t); f1.frequency.exponentialRampToValueAtTime(400, t + .35); osc('sawtooth', f, t, end + .6).connect(f1); f1.connect(g); env(g, t, .003, v * .6, Math.min(.9, d + .4), 0); break; }
      case 'square': { const f1 = lp(3800); osc('square', f, t, end + .1).connect(f1); f1.connect(g); env(g, t, .004, v * .35, .12, .6, .05, end); break; }
      case 'saw': { const f1 = lp(2600); osc('sawtooth', f, t, end + .2, -5).connect(f1); osc('sawtooth', f, t, end + .2, 5).connect(f1); f1.connect(g); env(g, t, .01, v * .3, .2, .7, .1, end); break; }
      case 'bell': case 'musicbox': { const hi = inst === 'musicbox' ? 2 : 1; for (const [h, a] of [[1, 1], [2.76, .3], [5.4, .1]]) { const gg = ac.createGain(); gg.gain.value = a; osc('sine', f * h * hi, t, t + 2).connect(gg); gg.connect(g); } env(g, t, .003, v * .5, inst === 'musicbox' ? 1.1 : 1.7, 0); break; }
      case 'flute': { const o = osc('sine', f, t, end + .2), l = osc('sine', 5, t, end + .2), lg = ac.createGain(); lg.gain.value = f * .006; l.connect(lg); lg.connect(o.frequency); o.connect(g); const g2 = ac.createGain(); g2.gain.value = .15; osc('triangle', f * 2, t, end + .2).connect(g2); g2.connect(g); env(g, t, .06, v * .55, .2, .8, .12, end); break; }
      case 'accordion': { const f1 = lp(2400); osc('square', f, t, end + .1, -6).connect(f1); osc('sawtooth', f, t, end + .1, 7).connect(f1); f1.connect(g); env(g, t, .03, v * .25, .1, .9, .06, end); break; }
      case 'dist': { const ws = ac.createWaveShaper(), c = new Float32Array(256); for (let i = 0; i < 256; i++) { const x = i / 128 - 1; c[i] = Math.tanh(x * 4); } ws.curve = c; const f1 = lp(2800); osc('sawtooth', f, t, end + .1).connect(ws); osc('sawtooth', f * 1.5, t, end + .1).connect(ws); ws.connect(f1); f1.connect(g); env(g, t, .005, v * .22, .1, .8, .05, end); break; }
      case 'sub': { osc('sine', f, t, end + .1).connect(g); const g2 = ac.createGain(); g2.gain.value = .25; osc('triangle', f, t, end + .1).connect(g2); g2.connect(g); env(g, t, .006, v, .2, .85, .07, end); break; }
      case '808': { const o = osc('sine', f * 1.5, t, end + .3); o.frequency.exponentialRampToValueAtTime(f, t + .06); o.connect(g); env(g, t, .004, v * 1.1, .3, .7, .2, end); break; }
      case 'pluckb': { const f1 = ac.createBiquadFilter(); f1.type = 'lowpass'; f1.frequency.setValueAtTime(1400, t); f1.frequency.exponentialRampToValueAtTime(220, t + .3); osc('sawtooth', f, t, end + .3).connect(f1); osc('sine', f, t, end + .3).connect(f1); f1.connect(g); env(g, t, .004, v, Math.min(.8, d + .2), 0); break; }
      case 'sawb': { const f1 = lp(900); osc('sawtooth', f, t, end + .1).connect(f1); f1.connect(g); env(g, t, .005, v * .8, .15, .7, .05, end); break; }
      case 'squareb': { const f1 = lp(1300); osc('square', f, t, end + .1).connect(f1); f1.connect(g); env(g, t, .004, v * .6, .1, .7, .04, end); break; }
      case 'walkb': { const f1 = lp(800); osc('triangle', f, t, end + .2).connect(f1); osc('sine', f, t, end + .2).connect(f1); f1.connect(g); env(g, t, .01, v, Math.min(.9, d + .1), 0); break; }
      default: { osc('sine', f, t, end + .1).connect(g); env(g, t, .01, v * .4, .2, .8, .1, end); }
    }
  }
  function noise(t, dur, type, freq, q, v, out) { const s = ac.createBufferSource(); s.buffer = nb; const b = ac.createBiquadFilter(); b.type = type; b.frequency.value = freq; b.Q.value = q || 0.7; const g = ac.createGain();
    s.connect(b); b.connect(g); g.connect(out); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + .002); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); s.start(t, R() * .5); s.stop(t + dur + .05); }
  function hit(k, t, v) {
    const out = drumBus;
    if (k === 'k') { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(42, t + .12); o.connect(g); g.connect(out); g.gain.setValueAtTime(v * 1.1, t); g.gain.exponentialRampToValueAtTime(0.0001, t + .38); o.start(t); o.stop(t + .4); }
    else if (k === 's') { noise(t, .18, 'bandpass', 1800, .7, v * .7, out); const o = ac.createOscillator(), g = ac.createGain(); o.type = 'triangle'; o.frequency.value = 190; o.connect(g); g.connect(out); g.gain.setValueAtTime(v * .5, t); g.gain.exponentialRampToValueAtTime(0.0001, t + .1); o.start(t); o.stop(t + .12); }
    else if (k === 'c') { for (let i = 0; i < 3; i++) noise(t + i * .011, .12 + i * .02, 'bandpass', 1500, 1.2, v * .6, out); }
    else if (k === 'h') noise(t, .045, 'highpass', 8000, .7, v * .35, out);
    else if (k === 'o') noise(t, .22, 'highpass', 7000, .7, v * .3, out);
    else if (k === 'p') noise(t, .07, 'bandpass', 6000, 1, v * .25, out);
    else if (k === 'j') { noise(t, .09, 'highpass', 9000, 2, v * .3, out); }
    else if (k === 'b') noise(t, .25, 'bandpass', 3000, .5, v * .25, out);
    else if (k === 'r') { noise(t, .5, 'highpass', 5000, .7, v * .18, out); const o = ac.createOscillator(), g = ac.createGain(); o.type = 'square'; o.frequency.value = 3150; o.connect(g); g.connect(out); g.gain.setValueAtTime(v * .03, t); g.gain.exponentialRampToValueAtTime(0.0001, t + .4); o.start(t); o.stop(t + .45); }
    else if (k === 't') { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.setValueAtTime(drum === 'taiko' ? 95 : 160, t); o.frequency.exponentialRampToValueAtTime(drum === 'taiko' ? 55 : 95, t + .25); o.connect(g); g.connect(out); g.gain.setValueAtTime(v * .9, t); g.gain.exponentialRampToValueAtTime(0.0001, t + (drum === 'taiko' ? .6 : .3)); o.start(t); o.stop(t + .7); }
    else if (k === 'w') { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = 1700; o.connect(g); g.connect(out); g.gain.setValueAtTime(v * .35, t); g.gain.exponentialRampToValueAtTime(0.0001, t + .05); o.start(t); o.stop(t + .06); }
  }

  const steps = meter === 3 ? 12 : 16, sd = 60 / bpm / 4, bar = sd * steps, bars = Math.ceil(total / bar) + 1;
  const cScale = SCALES[cs], lScale = SCALES[ls] || cScale;
  const st = (i) => i * sd + ((i % 2) ? swing * sd : 0);
  const chordOf = (deg) => { const n = sev ? 4 : 3, out = []; for (let j = 0; j < n; j++) { const idx = deg - 1 + j * 2; out.push(cScale[idx % 7] + 12 * Math.floor(idx / 7)); } return out; };
  const cv = (deg) => { const tones = chordOf(deg).map(x => x + key + 48); while (tones[0] < 52) tones.forEach((_, i) => tones[i] += 12); while (tones[0] > 63) tones.forEach((_, i) => tones[i] -= 12); return tones; };
  const bassRoot = (deg) => { let r = cScale[(deg - 1) % 7] + key + 36; while (r > 47) r -= 12; return r; };
  // 가락에 쓸 음들
  const leadNotes = []; for (let o = 5; o <= 7; o++) for (const s of lScale) { const m = 12 * o + s + key; if (m >= 64 && m <= 88) leadNotes.push(m); }
  let motif = null;
  const mkMotif = () => { const r = []; const grid = dens > .5 ? 1 : 2; for (let i = 0; i < steps * 2; i += grid) { const strong = i % (steps / (meter === 3 ? 3 : 4)) === 0; if (R() < dens * (strong ? 1.3 : .8)) r.push(i); } if (!r.length) r.push(0); return r; };
  let li = Math.floor(leadNotes.length / 2);

  for (let b = 0; b < bars; b++) {
    const t0 = b * bar; if (t0 > total || t0 >= genEnd - 1e-6) break;
    const deg = prog[b % prog.length], tones = cv(deg), root = bassRoot(deg);
    // 화음
    const C = (s, l, mode) => { const t = t0 + st(s), d = l * sd; if (mode === 'arp') return; tones.forEach((m, j) => note(cInst, t + (cPat === 'strum' ? j * .012 : 0), m, d, .55 + R() * .1, chordBus)); };
    if (cInst !== 'none') {
      if (cPat === 'hold') C(0, steps);
      else if (cPat === 'beats') for (let s = 0; s < steps; s += 4) C(s, 3);
      else if (cPat === 'half') { C(0, 8); if (steps > 8) C(8, 8); }
      else if (cPat === 'strum') for (const s of (steps === 12 ? [0, 4, 8] : [0, 4, 6, 10, 12, 14])) C(s, 2);
      else if (cPat === 'stab') for (const s of [0, 3, 6, 10, 13]) C(s, 1.5);
      else if (cPat === 'offc') for (let s = 2; s < steps; s += 4) C(s, 1.8);
      else if (cPat === 'skank') for (const s of [4, 12]) { C(s, 1); C(s + 1, .8); }
      else if (cPat === 'comp') for (const s of [0, 6, 11]) C(s, 2.5);
      else if (cPat === 'bossa') for (const s of [0, 3, 6, 10, 13]) C(s, 2);
      else if (cPat === 'waltz') for (const s of [4, 8]) C(s, 3);
      else if (cPat === 'eighth8') for (let s = 0; s < steps; s += 2) C(s, 1.8);
      else if (cPat === 'arp' || cPat === 'arp8') { const g = cPat === 'arp' ? 1 : 2, up = tones.concat(tones.map(x => x + 12)); let k = 0; for (let s = 0; s < steps; s += g) note(cInst, t0 + st(s), up[k++ % up.length], g * sd * 1.6, .5, chordBus); }
    }
    // 베이스
    if (bInst !== 'none') {
      const B = (s, l, iv) => note(bInst, t0 + st(s), root + iv, l * sd, .8, bassBus);
      if (bPat === 'root') { if (steps === 12) B(0, 11, 0); else { B(0, 7, 0); B(8, 7, 0); } }
      else if (bPat === 'whole') B(0, steps - 1, 0);
      else if (bPat === 'octave') for (let s = 0; s < steps; s += 2) B(s, 1.6, (s / 2) % 2 ? 12 : 0);
      else if (bPat === 'eighth') for (let s = 0; s < steps; s += 2) B(s, 1.7, 0);
      else if (bPat === 'synco') { B(0, 3, 0); B(3, 3, 0); B(6, 2, 0); B(8, 5, 0); B(14, 2, 7); }
      else if (bPat === 'offbeat') for (let s = 2; s < steps; s += 4) B(s, 1.7, 0);
      else if (bPat === 'walk') { const nx = bassRoot(prog[(b + 1) % prog.length]); const w = [0, chordOf(deg)[1] - chordOf(deg)[0], 7, (nx - root) - 1]; for (let q = 0; q < 4; q++) B(q * 4, 3.5, w[q]); }
      else if (bPat === 'bossa') { B(0, 5, 0); B(6, 2, 7); B(8, 5, 7); B(14, 2, 0); }
      else if (bPat === 'waltz') B(0, 3.5, 0);
      else if (bPat === '808') { B(0, 6, 0); B(10, 4, 0); B(14, 2, 12); }
    }
    // 드럼
    const D = DRUMS[drum] || {}; const dv = D.v || .8;
    for (const k of Object.keys(D)) { if (k === 'v') continue; const p = D[k]; for (let s = 0; s < steps; s++) if (p[s % p.length] === 'x') hit(k, t0 + st(s), dv * (.85 + R() * .2) * (s % 4 === 0 ? 1 : .82)); }
    // 가락: 2마디 리듬을 되풀이하며 화음에 맞는 음으로
    if (lInst !== 'none' && dens > 0 && b > 0 && b % 8 !== 7) {
      if (!motif || b % 8 === 1) motif = mkMotif();
      const half = (b % 2) * steps, mine = motif.filter(s => s >= half && s < half + steps).map(s => s - half);
      mine.forEach((s, j) => { const nxt = j + 1 < mine.length ? mine[j + 1] : steps, d = (nxt - s) * sd * .95;
        const strong = s % 4 === 0;
        if (strong) { let best = li, bd = 99; leadNotes.forEach((m, i) => { const pc = (m - key) % 12; if (chordOf(deg).some(c => (c % 12) === pc) && Math.abs(i - li) < bd) { bd = Math.abs(i - li); best = i; } }); li = best; }
        else { li += Math.round((R() - .5) * 3.2); li = Math.max(1, Math.min(leadNotes.length - 2, li)); }
        note(lInst, t0 + st(s), leadNotes[li], Math.max(sd, d), .55 + R() * .15, leadBus); });
    }
  }
  // 덧소리: 판 긁는 소리, 빗소리
  if (fx === 'crackle') for (let t = 0; t < genEnd; t += .05 + R() * .25) noise(t, .006, 'highpass', 3000, .7, .08 + R() * .1, master);
  if (fx === 'rain') { const s = ac.createBufferSource(); s.buffer = nb; s.loop = true; const b = lp(1400), g = ac.createGain(); g.gain.value = .06; s.connect(b); b.connect(g); g.connect(master); s.start(0); s.stop(total); }
  if (O.onProg && ac.suspend) { const n = O.prog || 10; for (let k = 1; k < n; k++) { const at = Math.floor(total * k / n * sr / 128) * 128 / sr; try { ac.suspend(at).then(() => { try { O.onProg(k / n); } catch (e) { } ac.resume(); }); } catch (e) { } } }
  return ac.startRendering();
}
/* Ver 0.73 (2026-12-26): 긴 영상(최대 240초)도 음악을 몇 초 안에 만든다.
   예전에는 영상 길이만큼 곡 전체를 한 번에 만들어, 길수록 훨씬 느려졌다 (모바일 폰에서 수 분~십여 분, 그동안 % 멈춤).
   이제는 8마디(약 15~25초) 한 마디 묶음을 만들어 끝 울림을 앞에 이어 붙여 이음매 없이 되풀이한다.
   처음 커지기·끝 작아지기는 녹화할 때 따로 한다 (recordPlan opt.musicFade). 돌려주는 값: { buf, loop } */
function musicBarSec(style) { const bpm = style[1], meter = style[13]; return 60 / bpm / 4 * (meter === 3 ? 12 : 16); }
async function makeMusicFast(style, len, seed, sampleRate, O) {
  O = O || {}; const sr = sampleRate || 44100, bar = musicBarSec(style), plen = (style[4] || [1]).length;
  let nb = 8; while (nb % plen) nb++; // 화음 진행이 마디 묶음 안에서 딱 맞게 끝나도록
  const loopSec = nb * bar;
  if (len <= loopSec + 6) return { buf: await makeMusic(style, len, seed, sr, O), loop: false };
  const TAIL = 3, raw = await makeMusic(style, loopSec + TAIL - 0.6, seed, sr, Object.assign({}, O, { genEnd: loopSec, noFade: true }));
  const n = Math.round(loopSec * sr), out = new AudioBuffer({ numberOfChannels: raw.numberOfChannels, length: n, sampleRate: sr });
  for (let ch = 0; ch < raw.numberOfChannels; ch++) { const d = raw.getChannelData(ch), o = out.getChannelData(ch); o.set(d.subarray(0, n)); for (let i = n; i < d.length && i - n < n; i++) o[i - n] += d[i]; }
  return { buf: out, loop: true };
}
if (typeof module !== 'undefined') module.exports = { makeMusic, makeMusicFast };
