/* 화면 그리기와 동영상 만들기: 장면 이어 붙이기, 장면 바뀜, 슬로우, 색감(화질 스타일), 영화관 오프닝·엔딩, 문구, 덧효과 */
'use strict';
const FILTER_OK = (() => { try { const c = document.createElement('canvas').getContext('2d'); c.filter = 'saturate(2)'; return c.filter === 'saturate(2)'; } catch (e) { return false; } })();
const mkCanvas = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const easeOut = x => 1 - Math.pow(1 - clamp(x, 0, 1), 3);
const backOut = x => { x = clamp(x, 0, 1); const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); };
const bounceOut = x => { x = clamp(x, 0, 1); const n = 7.5625, d = 2.75; if (x < 1 / d) return n * x * x; if (x < 2 / d) return n * (x -= 1.5 / d) * x + .75; if (x < 2.5 / d) return n * (x -= 2.25 / d) * x + .9375; return n * (x -= 2.625 / d) * x + .984375; };
function hash(i) { let x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
function rrect(g, x, y, w, h, r) { r = Math.min(r, w / 2, h / 2); g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }

/* 사진·영상 한 장면을 화면 크기에 맞춰 그리기 (fit: blur 흐린 배경 / cover 꽉 채우기), zoom·pan은 천천히 움직이기 */
const _tiny = mkCanvas(32, 32);
/* Ver0.43 (지시 43): 맞추는 방법 10가지. 흰·검은·사진 색 여백, 액자, 둥근 카드, 영화 띠, 가운데 확대, 분할 화면 */
const _avgC = mkCanvas(4, 4), _avg = new WeakMap();
function avgColor(src) { const now = performance.now(), o = _avg.get(src); if (o && now - o.t < 600) return o.c;
  let c = 'rgb(60,50,45)'; try { const g = _avgC.getContext('2d', { willReadFrequently: true }); g.drawImage(src, 0, 0, 4, 4); const d = g.getImageData(0, 0, 4, 4).data; let r = 0, gg = 0, b = 0; for (let i = 0; i < 64; i += 4) { r += d[i]; gg += d[i + 1]; b += d[i + 2]; }
    const k = .7; c = 'rgb(' + Math.round(r / 16 * k) + ',' + Math.round(gg / 16 * k) + ',' + Math.round(b / 16 * k) + ')'; } catch (e) { } _avg.set(src, { t: now, c }); return c; }
function drawMedia(g, src, sw, sh, W, H, fit, zoom, px, py) {
  if (!sw || !sh) return;
  zoom = zoom || 1; px = px || 0; py = py || 0;
  const inner = (x, y, w, h, z) => { const s = Math.min(w / sw, h / sh) * (z || 1), iw = sw * s, ih = sh * s; return [x + (w - iw) / 2 + px * w * .03, y + (h - ih) / 2 + py * h * .03, iw, ih]; };
  if (fit === 'white' || fit === 'black' || fit === 'color') { g.fillStyle = fit === 'white' ? '#fbfaf7' : fit === 'black' ? '#0b0b0b' : avgColor(src); g.fillRect(0, 0, W, H);
    const m = Math.min(W, H) * (fit === 'white' ? .06 : .03), r = inner(m, m, W - m * 2, H - m * 2, zoom); try { g.drawImage(src, r[0], r[1], r[2], r[3]); } catch (e) { } return; }
  if (fit === 'frame' || fit === 'card') { drawMediaBase(g, src, sw, sh, W, H, 'blur', 1, 0, 0); g.fillStyle = 'rgba(0,0,0,' + (fit === 'card' ? .35 : .18) + ')'; g.fillRect(0, 0, W, H);
    const m = Math.min(W, H) * (fit === 'card' ? .13 : .1), r = inner(m, m, W - m * 2, H - m * 2, zoom), b = fit === 'frame' ? Math.min(W, H) * .035 : 0, rad = Math.min(W, H) * .05;
    g.save(); g.shadowColor = 'rgba(0,0,0,.5)'; g.shadowBlur = Math.min(W, H) * .05; g.shadowOffsetY = Math.min(W, H) * .015; g.fillStyle = '#fff';
    if (fit === 'frame') g.fillRect(r[0] - b, r[1] - b, r[2] + b * 2, r[3] + b * 2.6); else { rrect(g, r[0], r[1], r[2], r[3], rad); g.fill(); }
    g.restore(); g.save(); if (fit === 'card') { rrect(g, r[0], r[1], r[2], r[3], rad); g.clip(); } try { g.drawImage(src, r[0], r[1], r[2], r[3]); } catch (e) { } g.restore(); return; }
  if (fit === 'cinema') { g.fillStyle = '#000'; g.fillRect(0, 0, W, H); const bh = Math.min(H, W / 2.35 * (W < H ? 1.35 : 1)), y = (H - bh) / 2;
    g.save(); g.beginPath(); g.rect(0, y, W, bh); g.clip(); g.translate(0, y); drawMediaBase(g, src, sw, sh, W, bh, 'cover', zoom, px, py); g.restore(); return; }
  if (fit === 'zoom') { drawMediaBase(g, src, sw, sh, W, H, 'cover', zoom * 1.3, px, py); return; }
  if (fit === 'split') { const v = H >= W, a = v ? H / 2 : W / 2, gap = Math.max(2, Math.round(Math.min(W, H) * .01));
    g.fillStyle = '#fff'; g.fillRect(0, 0, W, H);
    g.save(); g.beginPath(); v ? g.rect(0, 0, W, a - gap / 2) : g.rect(0, 0, a - gap / 2, H); g.clip(); drawMediaBase(g, src, sw, sh, v ? W : a - gap / 2, v ? a - gap / 2 : H, 'cover', zoom, px, py); g.restore();
    g.save(); g.beginPath(); v ? g.rect(0, a + gap / 2, W, a - gap / 2) : g.rect(a + gap / 2, 0, a - gap / 2, H); g.clip(); v ? g.translate(0, a + gap / 2) : g.translate(a + gap / 2, 0); drawMediaBase(g, src, sw, sh, v ? W : a - gap / 2, v ? a - gap / 2 : H, 'cover', zoom * 1.9, -px, -py); g.restore(); return; }
  drawMediaBase(g, src, sw, sh, W, H, fit, zoom, px, py); }
function drawMediaBase(g, src, sw, sh, W, H, fit, zoom, px, py) {
  if (!sw || !sh) return;
  zoom = zoom || 1; px = px || 0; py = py || 0;
  if (fit === 'blur' && Math.abs(sw / sh - W / H) > 0.02) {
    const tw = 32, th = Math.max(1, Math.round(32 * H / W)); if (_tiny.width !== tw || _tiny.height !== th) { _tiny.width = tw; _tiny.height = th; }
    const tg = _tiny.getContext('2d'), s0 = Math.max(tw / sw, th / sh);
    try { tg.drawImage(src, (tw - sw * s0) / 2, (th - sh * s0) / 2, sw * s0, sh * s0); } catch (e) { }
    g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(_tiny, 0, 0, W, H);
    g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(0, 0, W, H);
    const s = Math.min(W / sw, H / sh) * zoom, w = sw * s, h = sh * s;
    try { g.drawImage(src, (W - w) / 2 + px * W * .04, (H - h) / 2 + py * H * .04, w, h); } catch (e) { }
  } else {
    const s = Math.max(W / sw, H / sh) * zoom, w = sw * s, h = sh * s;
    const mx = (w - W) / 2, my = (h - H) / 2;
    try { g.drawImage(src, (W - w) / 2 + px * mx, (H - h) / 2 + py * my, w, h); } catch (e) { }
  }
}

/* 화질 스타일(색감) 입히기 */
const _noise = (() => { const c = mkCanvas(192, 192), g = c.getContext('2d'), d = g.createImageData(192, 192); for (let i = 0; i < d.data.length; i += 4) { const v = Math.random() * 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; } g.putImageData(d, 0, 0); return c; })();
const _vigCache = {};
function lookFilter(L) { if (!FILTER_OK) return 'none'; const f = []; if (L.s != null && L.s !== 1) f.push('saturate(' + L.s + ')'); if (L.c != null && L.c !== 1) f.push('contrast(' + L.c + ')'); if (L.b != null && L.b !== 1) f.push('brightness(' + L.b + ')'); if (L.bw) f.push('grayscale(1)'); if (L.sp) f.push('sepia(' + L.sp + ')'); return f.length ? f.join(' ') : 'none'; }
function applyLook(g, W, H, L, t, still) {
  if (!L) return;
  if (!FILTER_OK) { // 사파리 등: 합성 방식으로 비슷하게
    if (L.bw || L.sp || (L.s != null && L.s < 1)) { g.save(); g.globalCompositeOperation = 'saturation'; g.globalAlpha = L.bw || L.sp ? 1 : clamp(1 - L.s, 0, 1); g.fillStyle = '#808080'; g.fillRect(0, 0, W, H); g.restore(); }
    if (L.sp) { g.save(); g.globalCompositeOperation = 'soft-light'; g.fillStyle = 'rgba(170,110,40,' + (L.sp * .55) + ')'; g.fillRect(0, 0, W, H); g.restore(); }
    if (L.b && L.b !== 1) { g.save(); g.globalCompositeOperation = L.b > 1 ? 'screen' : 'multiply'; g.fillStyle = L.b > 1 ? 'rgba(255,255,255,' + ((L.b - 1) * .9) + ')' : 'rgba(0,0,0,' + ((1 - L.b) * .9) + ')'; g.fillRect(0, 0, W, H); g.restore(); }
  }
  for (const tt of [L.t, L.t2]) if (tt) { g.save(); g.globalCompositeOperation = 'soft-light'; g.fillStyle = 'rgba(' + tt[0] + ',' + tt[1] + ',' + tt[2] + ',' + Math.min(1, tt[3] * 2.4) + ')'; g.fillRect(0, 0, W, H); g.restore(); }
  if (L.f) { g.save(); g.globalCompositeOperation = 'lighten'; const v = Math.round(L.f * 230); g.fillStyle = 'rgb(' + v + ',' + v + ',' + v + ')'; g.fillRect(0, 0, W, H); g.restore(); }
  if (L.gl) { const sw = Math.max(8, Math.round(W / 10)), sh = Math.max(8, Math.round(H / 10)); const c = applyLook._g || (applyLook._g = mkCanvas(sw, sh)); if (c.width !== sw || c.height !== sh) { c.width = sw; c.height = sh; }
    const cg = c.getContext('2d'); cg.drawImage(g.canvas, 0, 0, sw, sh); g.save(); g.globalCompositeOperation = 'screen'; g.globalAlpha = L.gl * .55; g.imageSmoothingEnabled = true; g.drawImage(c, 0, 0, W, H); g.restore(); }
  if (L.vg) { const k = W + 'x' + H; let v = _vigCache[k]; if (!v) { v = mkCanvas(W, H); const vg = v.getContext('2d'), r = Math.hypot(W, H) / 2, gr = vg.createRadialGradient(W / 2, H / 2, r * .45, W / 2, H / 2, r); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,1)'); vg.fillStyle = gr; vg.fillRect(0, 0, W, H); _vigCache[k] = v; }
    g.save(); g.globalAlpha = L.vg; g.drawImage(v, 0, 0); g.restore(); }
  if (L.scan) { g.save(); g.fillStyle = 'rgba(0,0,0,.14)'; const st = Math.max(3, Math.round(H / 360)); for (let y = 0; y < H; y += st) g.fillRect(0, y, W, Math.max(1, st / 3)); g.restore(); }
  if (L.gr && !still) { g.save(); g.globalCompositeOperation = 'overlay'; g.globalAlpha = Math.min(1, L.gr * 3); const p = g.createPattern(_noise, 'repeat'); const ox = Math.floor(Math.random() * 192), oy = Math.floor(Math.random() * 192); g.translate(-ox, -oy); g.fillStyle = p; g.fillRect(ox, oy, W + 192, H + 192); g.restore(); }
  if (L.du && !still) { g.save(); const n = Math.floor(Math.random() * 6); g.fillStyle = 'rgba(20,20,20,.55)'; for (let i = 0; i < n; i++) { const r = Math.random() * Math.min(W, H) * .004 + 1; g.beginPath(); g.arc(Math.random() * W, Math.random() * H, r, 0, 7); g.fill(); }
    if (Math.random() < .25) { g.fillStyle = 'rgba(240,240,240,.25)'; g.fillRect(Math.random() * W, 0, Math.max(1, W / 900), H); } g.restore(); }
}
function drawBars(g, W, H, frac) { if (!frac) return; const h = Math.round(frac * Math.min(W, H)); g.fillStyle = '#000'; g.fillRect(0, 0, W, h); g.fillRect(0, H - h, W, h); }

/* 문구 그리기. ti: 문구가 나온 뒤 지난 초, to: 사라지기까지 남은 초 */
function wrapLines(g, text, maxW) { const out = []; for (const para of String(text).split('\n')) { const words = para.split(' '); let line = '';
  for (const w of words) { const test = line ? line + ' ' + w : w; if (g.measureText(test).width <= maxW || !line) { if (g.measureText(test).width > maxW && !line) { let cur = ''; for (const ch of w) { if (g.measureText(cur + ch).width > maxW && cur) { out.push(cur); cur = ch; } else cur += ch; } line = cur; } else line = test; } else { out.push(line); line = w; } }
  out.push(line); } return out.filter((l, i) => l || i === 0); }
function capFont(st, px) { return (st.w || 400) + ' ' + Math.round(px) + 'px "' + st.f + '", "Noto Sans KR", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif'; }
function drawCaption(g, W, H, text, st, ti, to, scale, posOver) {
  if (!text) return; text = (st.pre || '') + text;
  const px = Math.min(W, H) * .08 * (st.sz || 1) * (scale || 1), lh = px * 1.28, pos = posOver || st.pos || 'bottom';
  ti = ti == null ? 99 : ti; to = to == null ? 99 : to;
  const e = easeOut(ti / .5), out = clamp(to / .35, 0, 1);
  let alpha = out, dx = 0, dy = 0, sc = 1;
  switch (st.an) { case 'fade': alpha *= clamp(ti / .5, 0, 1); break; case 'up': alpha *= clamp(ti / .4, 0, 1); dy = (1 - e) * px * 1.2; break; case 'pop': sc = .55 + .45 * backOut(ti / .45); alpha *= clamp(ti / .2, 0, 1); break;
    case 'zoom': sc = 1.35 - .35 * e; alpha *= clamp(ti / .4, 0, 1); break; case 'slide': dx = -(1 - e) * W * .22; alpha *= clamp(ti / .35, 0, 1); break; case 'bounce': dy = -(1 - bounceOut(ti / .7)) * px * 2.2; alpha *= clamp(ti / .15, 0, 1); break; }
  if (alpha <= 0.01) return;
  g.save(); g.font = capFont(st, px); g.textBaseline = 'middle';
  const maxW = (pos === 'upright' || pos === 'lowleft') ? W * .7 : W * .84;
  let lines = wrapLines(g, text, maxW);
  if (st.an === 'type') { const total = text.length, show = Math.floor(clamp(ti / Math.max(.6, total * .055), 0, 1) * total); let left = show; lines = lines.map(l => { const s = l.slice(0, Math.max(0, left)); left -= l.length + 1; return s; }); }
  const widths = lines.map(l => g.measureText(l).width), bw = Math.max(1, ...wrapLines(g, text, maxW).map(l => g.measureText(l).width)), bh = lines.length * lh;
  const pad = px * .32, padX = px * .55;
  let cx = W / 2, cy = pos === 'top' ? H * .15 : pos === 'center' ? H * .5 : pos === 'upright' ? H * .14 : pos === 'lowleft' ? H * .79 : H * .81;
  let align = 'center', x0 = cx - bw / 2;
  if (pos === 'lowleft') { align = 'left'; x0 = W * .06 + padX; }
  if (pos === 'upright') { align = 'right'; x0 = W * .94 - padX - bw; }
  const top = cy - bh / 2;
  g.globalAlpha = alpha; g.translate(dx, dy);
  const bcx = x0 + bw / 2; g.translate(bcx, cy); if (st.box === 'tag') g.rotate(-.06); g.scale(sc, sc); g.translate(-bcx, -cy);
  const bc = st.bc || 'rgba(0,0,0,.5)';
  if (st.box === 'band') { g.fillStyle = bc; g.fillRect(0, top - pad, W, bh + pad * 2); }
  else if (st.box === 'pill' || st.box === 'card' || st.box === 'tag') { if (st.box === 'card') { g.shadowColor = 'rgba(0,0,0,.35)'; g.shadowBlur = px * .4; g.shadowOffsetY = px * .1; }
    g.fillStyle = bc; rrect(g, x0 - padX, top - pad, bw + padX * 2, bh + pad * 2, st.box === 'pill' ? Math.min(lh * .7, (bh + pad * 2) / 2) : st.box === 'tag' ? lh * .12 : lh * .25); g.fill(); g.shadowColor = 'transparent'; g.shadowBlur = 0; g.shadowOffsetY = 0; }
  else if (st.box === 'news') { g.fillStyle = bc; g.fillRect(0, top - pad, x0 + bw + padX * 1.6, bh + pad * 2); g.fillStyle = '#e63946'; g.fillRect(0, top - pad, px * .35, bh + pad * 2); }
  else if (st.box === 'frame') { g.strokeStyle = bc; g.lineWidth = Math.max(2, px * .07); g.strokeRect(x0 - padX * 1.3, top - pad * 1.6, bw + padX * 2.6, bh + pad * 3.2); }
  lines.forEach((l, i) => { const y = top + lh * (i + .5), w = widths[i];
    const lx = align === 'center' ? cx : align === 'left' ? x0 : x0 + bw;
    const left = align === 'center' ? cx - w / 2 : align === 'left' ? x0 : x0 + bw - w;
    if (st.box === 'under') { g.fillStyle = bc; g.fillRect(left - px * .1, y + px * .3, w + px * .2, px * .2); }
    if (st.box === 'mark') { g.fillStyle = bc; g.fillRect(left - px * .15, y - px * .05, w + px * .3, px * .55); }
    g.textAlign = align;
    if (st.box === 'shadow') { g.lineJoin = 'round'; g.strokeStyle = 'rgba(0,0,0,.55)'; g.lineWidth = px * .12; g.strokeText(l, lx, y); g.shadowColor = 'rgba(0,0,0,.85)'; g.shadowBlur = px * .35; g.shadowOffsetY = px * .06; }
    if (st.box === 'neon') { g.shadowColor = bc; g.shadowBlur = px * .7; g.fillStyle = st.col || '#fff'; g.fillText(l, lx, y); g.fillText(l, lx, y); g.shadowBlur = px * .2; g.strokeStyle = bc; g.lineWidth = Math.max(1, px * .04); g.strokeText(l, lx, y); }
    if (st.box === 'outline' || (st.st && st.box !== 'neon')) { g.lineJoin = 'round'; g.strokeStyle = st.st || '#000'; g.lineWidth = px * (st.box === 'outline' ? .22 : .1); g.strokeText(l, lx, y); }
    g.fillStyle = st.col || '#fff'; g.fillText(l, lx, y); g.shadowColor = 'transparent'; g.shadowBlur = 0; });
  g.restore();
}

/* 덧효과: 꽃가루, 하트, 눈, 반짝이, 꽃잎, 물방울, 빛샘, 녹화 표시, 필름 날짜, 폴라로이드 */
function drawFx(g, W, H, fx, t, total) {
  if (!fx) return; const m = Math.min(W, H);
  const parts = (n, fn) => { for (let i = 0; i < n; i++) fn(i, hash(i), hash(i + 99), hash(i + 517)); };
  g.save();
  if (fx === 'confetti') { const show = t < 3.5 || t > total - 3; if (show) { const tt = t < 3.5 ? t : t - (total - 3); const cols = ['#ff4d6d', '#ffd166', '#06d6a0', '#118ab2', '#c77dff', '#fff'];
      parts(70, (i, a, b, c) => { const y = (-.1 + tt * (.25 + b * .35) + a * .3) * H, x = (a * W + Math.sin(tt * 3 + i) * m * .03); if (y > H) return; g.save(); g.translate(x, y); g.rotate(tt * (2 + c * 4) + i); g.fillStyle = cols[i % 6]; g.fillRect(-m * .008, -m * .004, m * .016, m * .008); g.restore(); }); } }
  else if (fx === 'hearts' || fx === 'petals' || fx === 'snow' || fx === 'bubbles' || fx === 'sparkle') {
    const n = fx === 'snow' ? 60 : fx === 'sparkle' ? 26 : 22;
    parts(n, (i, a, b, c) => { const sp = .04 + b * .08; let x = a * W + Math.sin(t * (1 + c) + i) * m * .03, y;
      if (fx === 'bubbles' || fx === 'hearts') y = H * (1.1 - ((t * sp + c) % 1.2)); else y = H * (((t * sp + c) % 1.2) - .1);
      const r = m * (fx === 'snow' ? .004 + b * .006 : .012 + b * .014);
      if (fx === 'snow') { g.fillStyle = 'rgba(255,255,255,.85)'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
      else if (fx === 'bubbles') { g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = Math.max(1, r * .15); g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke(); }
      else if (fx === 'hearts') { g.fillStyle = 'rgba(255,77,109,.75)'; g.font = Math.round(r * 2.2) + 'px sans-serif'; g.textAlign = 'center'; g.fillText('❤', x, y); }
      else if (fx === 'petals') { g.fillStyle = 'rgba(255,183,197,.85)'; g.save(); g.translate(x, y); g.rotate(t * 2 + i); g.beginPath(); g.ellipse(0, 0, r, r * .55, 0, 0, 7); g.fill(); g.restore(); }
      else if (fx === 'sparkle') { const tw = .5 + .5 * Math.sin(t * 5 + i * 2); if (tw < .3) return; g.fillStyle = 'rgba(255,240,180,' + tw + ')'; g.save(); g.translate(a * W, ((c * H) + i * 37) % H); g.beginPath(); for (let k = 0; k < 4; k++) { g.rotate(Math.PI / 2); g.moveTo(0, 0); g.lineTo(r * .3, r * .3); g.lineTo(0, r * 1.4 * tw); } g.fill(); g.restore(); } }); }
  else if (fx === 'leak') { const x = W * (.5 + .45 * Math.sin(t * .35)), y = H * (.3 + .25 * Math.cos(t * .27)), r = Math.max(W, H) * .7, gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, 'rgba(255,140,60,.35)'); gr.addColorStop(.5, 'rgba(255,80,120,.12)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.globalCompositeOperation = 'screen'; g.fillStyle = gr; g.fillRect(0, 0, W, H); }
  else if (fx === 'rec') { const px = m * .045; g.font = '700 ' + Math.round(px) + 'px "Noto Sans KR", sans-serif'; g.textBaseline = 'middle'; g.textAlign = 'left';
    if (Math.floor(t * 1.4) % 2 === 0) { g.fillStyle = '#ff2d2d'; g.beginPath(); g.arc(W * .06 + px * .4, H * .06 + px * .5, px * .35, 0, 7); g.fill(); }
    g.fillStyle = '#fff'; g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = 4; g.fillText('REC', W * .06 + px, H * .06 + px * .5);
    const s = Math.floor(t), tc = '00:' + String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0'); g.textAlign = 'right'; g.fillText(tc, W * .94, H * .06 + px * .5); }
  else if (fx === 'date') { const d = new Date(), px = m * .05, s = "'" + String(d.getFullYear()).slice(2) + ' ' + String(d.getMonth() + 1).padStart(2, '0') + ' ' + String(d.getDate()).padStart(2, '0');
    g.font = '700 ' + Math.round(px) + 'px "Nanum Gothic Coding", monospace'; g.textAlign = 'right'; g.textBaseline = 'alphabetic'; g.fillStyle = '#ff9a3c'; g.shadowColor = '#ff6a00'; g.shadowBlur = px * .4; g.fillText(s, W * .93, H * .93); }
  else if (fx === 'polaroid') { const b = m * .045; g.fillStyle = '#fbfaf6'; g.fillRect(0, 0, W, b); g.fillRect(0, 0, b, H); g.fillRect(W - b, 0, b, H); g.fillRect(0, H - b * 3, W, b * 3); }
  g.restore();
}

/* 영화관 오프닝·엔딩 크레딧 */
function spacedText(g, s, x, y, sp) { const ch = [...s], ws = ch.map(c => g.measureText(c).width), tot = ws.reduce((a, b) => a + b, 0) + sp * (ch.length - 1); let cx = x - tot / 2; g.textAlign = 'left'; ch.forEach((c, i) => { g.fillText(c, cx, y); cx += ws[i] + sp; }); }
function drawCinemaIntro(g, W, H, t, dur, title, sub) {
  g.fillStyle = '#000'; g.fillRect(0, 0, W, H); const m = Math.min(W, H);
  const a = clamp((t - .3) / .9, 0, 1) * clamp((dur - t) / .5, 0, 1); if (a <= 0) return;
  g.save(); g.globalAlpha = a; g.fillStyle = '#f4efe6'; g.textBaseline = 'middle';
  g.font = '800 ' + Math.round(m * .085) + 'px "Nanum Myeongjo", "Noto Serif KR", serif';
  spacedText(g, title || '오늘의 기록', W / 2, H * .48, m * .025);
  const lw = W * .5 * easeOut((t - .3) / 1.4); g.fillStyle = 'rgba(244,239,230,.7)'; g.fillRect(W / 2 - lw / 2, H * .48 - m * .1, lw, Math.max(1, m * .003)); g.fillRect(W / 2 - lw / 2, H * .48 + m * .09, lw, Math.max(1, m * .003));
  if (sub) { g.globalAlpha = a * clamp((t - 1) / .8, 0, 1); g.font = '500 ' + Math.round(m * .034) + 'px "Noto Sans KR", sans-serif'; g.fillStyle = '#d9cfbf'; spacedText(g, sub, W / 2, H * .48 + m * .16, m * .008); }
  g.restore();
}
function drawCredits(g, W, H, t, dur, lines) {
  g.fillStyle = '#000'; g.fillRect(0, 0, W, H); const m = Math.min(W, H);
  const hs = lines.map(l => l[0] === '#' ? m * .14 : m * .15), totalH = hs.reduce((a, b) => a + b, 0);
  const a = clamp(t / .5, 0, 1) * clamp((dur - t) / .6, 0, 1);
  const roll = clamp(t / (dur - .9), 0, 1), y0 = H * .95 - roll * (totalH - hs[hs.length - 1] / 2 + H * .45);
  g.save(); g.globalAlpha = a; g.textAlign = 'center'; g.textBaseline = 'middle';
  let y = y0;
  lines.forEach((l, i) => { const yy = y + hs[i] / 2; y += hs[i]; if (yy < -m * .2 || yy > H + m * .2) return;
    if (l[0] === '#') { g.font = '800 ' + Math.round(m * .062) + 'px "Nanum Myeongjo", serif'; g.fillStyle = '#f4efe6'; g.fillText(l.slice(1), W / 2, yy); }
    else { const k = l.split('|')[0], v = l.split('|').slice(1).join('|'); g.font = '500 ' + Math.round(m * .03) + 'px "Noto Sans KR", sans-serif'; g.fillStyle = '#a99f90'; g.fillText(k, W / 2, yy - m * .03);
      g.fillStyle = '#f4efe6'; let fs = m * .04; g.font = '700 ' + Math.round(fs) + 'px "Noto Sans KR", sans-serif'; while (g.measureText(v).width > W * .9 && fs > 10) { fs *= .9; g.font = '700 ' + Math.round(fs) + 'px "Noto Sans KR", sans-serif'; } g.fillText(v, W / 2, yy + m * .02); } });
  g.restore();
}
/* 녹화 형식 고르기: MP4가 되면 MP4, 아니면 WebM */
function pickMime() { if (typeof MediaRecorder === 'undefined') return ''; const L = ['video/mp4;codecs="avc1.640028,mp4a.40.2"', 'video/mp4;codecs=avc1,mp4a.40.2', 'video/mp4;codecs="avc1.42E01E,mp4a.40.2"', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'];
  for (const m of L) try { if (MediaRecorder.isTypeSupported(m)) return m; } catch (e) { } return ''; }

/* 한 프레임 그리기 (녹화와 미리보기가 같이 씀) */
function gradeFilter(G) { const f = []; if (G.s && G.s !== 1) f.push('saturate(' + G.s + ')'); if (G.c && G.c !== 1) f.push('contrast(' + G.c + ')'); if (G.b && G.b !== 1) f.push('brightness(' + G.b + ')'); return f.join(' '); }
function makePro(W, H, PRO) {
  let sm = null, smg = null, ec = null, ecg = null, mk = null;
  if (PRO && (PRO.edge || PRO.glow)) { sm = mkCanvas(Math.max(8, Math.round(W / 10)), Math.max(8, Math.round(H / 10))); smg = sm.getContext('2d'); smg.imageSmoothingQuality = 'high';
    ec = mkCanvas(W, H); ecg = ec.getContext('2d'); mk = mkCanvas(W, H); const mg = mk.getContext('2d'), R = Math.hypot(W, H) / 2, gr = mg.createRadialGradient(W / 2, H * .48, R * .28, W / 2, H * .48, R * .95);
    gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(.55, 'rgba(0,0,0,.75)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); mg.fillStyle = gr; mg.fillRect(0, 0, W, H); }
  /* 프로 마감 (Ver0.11): 맛있는 색·빛 번짐·가장자리 흐림(얕은 심도 느낌) */
  return function proFinish(g) {
    if (!PRO) return; g.save();
    const tint = (c, a, op) => { if (!a) return; g.globalCompositeOperation = op || 'soft-light'; g.globalAlpha = Math.min(1, Math.abs(a) * 2.2); g.fillStyle = c; g.fillRect(0, 0, W, H); };
    tint(PRO.warm > 0 ? 'rgb(255,150,60)' : 'rgb(80,140,255)', PRO.warm); tint('rgb(255,120,170)', PRO.pink); tint('rgb(0,150,160)', PRO.teal);
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
    if (sm) { smg.clearRect(0, 0, sm.width, sm.height); smg.drawImage(g.canvas, 0, 0, sm.width, sm.height);
      if (PRO.glow) { g.globalCompositeOperation = 'screen'; g.globalAlpha = PRO.glow; g.drawImage(sm, 0, 0, W, H); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; }
      if (PRO.edge) { ecg.globalCompositeOperation = 'source-over'; ecg.clearRect(0, 0, W, H); ecg.drawImage(sm, 0, 0, W, H); ecg.globalCompositeOperation = 'destination-out'; ecg.drawImage(mk, 0, 0); g.globalAlpha = Math.min(1, PRO.edge * 1.4); g.drawImage(ec, 0, 0); g.globalAlpha = 1; } }
    g.restore();
  }
}
/* Ver0.39 (지시 39): 5~10배처럼 아주 느리게 하면 원본 한 장면이 여러 번 반복돼 뚝뚝 끊겨 보인다.
   앞 장면과 새 장면을 시간에 맞춰 서서히 겹쳐(프레임 블렌딩) 사이를 메워 부드럽게 흐르게 한다. */
const _fb = new WeakMap();
function blendSrc(s) { if (s._fast) return s._fast; /* Ver 0.79: 빠르게 만들기에서 미리 풀어 둔 화면 */ const v = s.el; if (!v || !(s.rate < .3) || v.readyState < 2 || !s.sw) return v;
  const k = Math.min(1, 960 / Math.max(s.sw, s.sh)), w = Math.max(2, Math.round(s.sw * k)), h = Math.max(2, Math.round(s.sh * k)); let o = _fb.get(v);
  if (!o || o.w !== w || o.h !== h) { o = { w, h, a: mkCanvas(w, h), b: mkCanvas(w, h), out: mkCanvas(w, h), t: -1, at: 0, iv: 0 }; _fb.set(v, o); }
  if (!v._fbcb && v.requestVideoFrameCallback) { v._fbn = 0; const tick = () => { v._fbn++; v._fbAt = performance.now(); try { v.requestVideoFrameCallback(tick); } catch (e) { } }; try { v.requestVideoFrameCallback(tick); v._fbcb = 1; } catch (e) { } }
  /* Ver 0.72: 화면이 꺼지면 새 장면 알림(requestVideoFrameCallback)이 멈추므로, 0.2초 넘게 소식이 없으면 재생 시각으로 새 장면을 알아챈다 */
  const now = performance.now(), ct = v._fbcb && now - (v._fbAt || 0) < 200 ? v._fbn : 'c' + v.currentTime, ag = o.a.getContext('2d'), bg = o.b.getContext('2d');
  if (ct !== o.t) { const jump = o.t < 0 || Math.abs(v.currentTime - (o.ct || 0)) > .4; o.ct = v.currentTime; try { if (jump) { bg.drawImage(v, 0, 0, w, h); ag.drawImage(o.b, 0, 0); o.iv = 0; } else { ag.drawImage(o.b, 0, 0); bg.drawImage(v, 0, 0, w, h); const d = now - o.at; o.iv = o.iv ? o.iv * .6 + d * .4 : d; } } catch (e) { return v; } o.t = ct; o.at = now; }
  const f = o.iv ? Math.min(1, (now - o.at) / Math.max(16, o.iv)) : 1, g = o.out.getContext('2d'); g.globalAlpha = 1; g.drawImage(o.a, 0, 0); g.globalAlpha = f; g.drawImage(o.b, 0, 0); g.globalAlpha = 1; return o.out; }
/* Ver 0.75 (대표님 지시): 사진을 화면 가득(풀샷) 채우고 움직이거나 줄어들지 않는다. 남는 부분은 얼굴·사람·또렷한 곳(focus)을 가운데에 두고 자른다.
   사진의 70% 넘게 잘려야 하면(파노라마처럼 아주 긴 사진) 사진 전체를 같은 사진의 흐린 배경 위에 그대로 보여 준다(얼굴이 잘리지 않게). */
function drawFull(g, src, sw, sh, W, H, f) { if (!sw || !sh) return; const s = Math.max(W / sw, H / sh), w = sw * s, h = sh * s, keep = (W * H) / (w * h);
  if (keep < .3) { drawMediaBase(g, src, sw, sh, W, H, 'blur', 1, 0, 0); return; }
  const fx = f ? f.x : .5, fy = f ? f.y : .5, x = clamp(W / 2 - fx * w, W - w, 0), y = clamp(H / 2 - fy * h, H - h, 0);
  g.fillStyle = '#000'; g.fillRect(0, 0, W, H); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; try { g.drawImage(src, x, y, w, h); } catch (e) { } }
function makeFrameDrawer(plan, opt) {
  const { W, H } = plan, cur = mkCanvas(W, H), base = mkCanvas(W, H), snap = mkCanvas(W, H);
  const cg = cur.getContext('2d'), bg = base.getContext('2d'), sg = snap.getContext('2d');
  const L = opt.look || {}, VS = opt.vs || {}, filt = lookFilter(L), bars = Math.max(L.bars || 0, VS.ti === 'cinema' ? .07 : 0);
  let lastSeg = -1, trStart = 0;
  const PRO = opt.grade || null, pf = PRO && FILTER_OK ? gradeFilter(PRO) : '', allF = [filt, pf].filter(x => x && x !== 'none').join(' ') || 'none';
  const proFinish = makePro(W, H, PRO), CB = opt.capBig || 1, fullCache = new Map(); // 연령대가 높으면 글자를 크게 (지시 33)
  function mediaFrame(s, local, si) {
    cg.fillStyle = '#000'; cg.fillRect(0, 0, W, H);
    if (s.kind === 'video' && PRO) { // 프로 카메라: 장면마다 천천히 밀고 들어가거나 옆으로 흐르기 (손떨림 가장자리도 가려짐)
      const p = clamp(local / Math.max(.1, s.dur), 0, 1), e = p * p * (3 - 2 * p), slow = s.rate < 1 ? 1.4 : 1, k = si % 4;
      const z = k === 1 ? 1.11 - .05 * e * slow : 1.05 + .06 * e * slow, dx = k === 2 ? (e - .5) * .9 : k === 3 ? (.5 - e) * .9 : 0;
      const fill = opt.fit === 'blur' ? Math.min(Math.max(W / s.sw, H / s.sh) / Math.min(W / s.sw, H / s.sh), 1.75) : 1; // 모양이 다르면 크게 채워서 흐린 띠를 줄임
      drawMedia(cg, blendSrc(s), s.sw, s.sh, W, H, opt.fit, z * fill, dx, 0); }
    else if (s.kind === 'video') drawMedia(cg, blendSrc(s), s.sw, s.sh, W, H, opt.fit);
    else if (s.full) { /* Ver 0.76: 움직이지 않는 사진은 색감(필터)·프로 마감을 장면마다 한 번만 계산해 두고 다시 쓴다 → 그리기가 훨씬 빠름, 모습은 같음 */
      let c = fullCache.get(si); if (!c) { drawFull(cg, s.el, s.sw, s.sh, W, H, s.focus); c = mkCanvas(W, H); const x = c.getContext('2d'); x.filter = allF; x.drawImage(cur, 0, 0); x.filter = 'none'; proFinish(x);
        fullCache.set(si, c); for (const k of [...fullCache.keys()]) if (k < si - 1 || k > si + 1) fullCache.delete(k); }
      bg.drawImage(c, 0, 0); return; }
    else { const p = clamp(local / Math.max(.1, s.dur), 0, 1), fill = PRO && opt.fit === 'blur' ? Math.min(Math.max(W / s.sw, H / s.sh) / Math.min(W / s.sw, H / s.sh), 1.75) : 1, z = (s.kb.z0 + (s.kb.z1 - s.kb.z0) * p) * fill; drawMedia(cg, s.el, s.sw, s.sh, W, H, opt.fit, z, s.kb.px * (p - .5) * 2, s.kb.py * (p - .5) * 2); }
    if (s.rate < 1 && s.kind === 'video') { bg.globalAlpha = .6; bg.drawImage(cur, 0, 0); bg.globalAlpha = 1; } else bg.drawImage(cur, 0, 0);
  }
  return function draw(g, t) {
    const total = plan.total, intro = plan.intro || 0, outroAt = total - (plan.outro || 0);
    g.filter = 'none'; g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    const op = plan.open || 0;
    if (op && t < op) { const cl = OPEN_LEN / 3, cs = plan.openCuts, tp = Math.max(0, t), k = Math.max(0, Math.min(cs.length - 1, Math.floor(tp / cl))); // 색감 맞춤 오프닝 컷 (지시 19·20)
      drawOpening(g, W, H, cs[k] * cl + Math.min(cl - .001, tp - k * cl), plan.theme, OPEN_LEN, openMedia(plan), opt.title); applyLook(g, W, H, L, t, false); drawBars(g, W, H, bars); sg.drawImage(g.canvas, 0, 0); lastSeg = -2; return -1; }
    if (t < intro) { drawCinemaIntro(g, W, H, t - op, intro - op, opt.title, opt.sub); sg.drawImage(g.canvas, 0, 0); lastSeg = -2; return -1; }
    if (plan.outro && t >= outroAt) { drawCredits(g, W, H, t - outroAt, plan.outro, opt.credits || []); return plan.segs.length; }
    let si = plan.segs.findIndex(s => t >= s.t0 && t < s.t0 + s.dur); if (si < 0) si = t < intro ? 0 : plan.segs.length - 1;
    const s = plan.segs[si], local = t - s.t0;
    if (si !== lastSeg) { if (lastSeg !== -1) sg.drawImage(base, 0, 0); else { sg.fillStyle = '#000'; sg.fillRect(0, 0, W, H); } trStart = t; lastSeg = si; }
    mediaFrame(s, local, si); const pre = s.full && s.kind === 'image'; /* 이미 색감·마감을 입힌 장면 */
    g.filter = pre ? 'none' : allF; g.drawImage(base, 0, 0);
    // 장면 바뀜
    const tr0 = VS.tr || 'fade', tr = tr0 === 'zoom' && s.full ? 'fade' : tr0, /* 0.75: 화면 가득일 때는 줄어드는 넘어가기(zoom) 대신 겹쳐 넘어가기 */ TD = tr === 'black' ? .7 : tr === 'cut' ? 0 : tr === 'whip' ? .3 : .45, p = TD ? clamp((t - trStart) / TD, 0, 1) : 1;
    if (p < 1 && (si > 0 || intro)) {
      if (tr === 'fade' || tr === 'zoom') { if (tr === 'zoom') { const z = 1.18 - .18 * easeOut(p); g.save(); g.translate(W / 2, H / 2); g.scale(z, z); g.translate(-W / 2, -H / 2); g.drawImage(base, 0, 0); g.restore(); } g.globalAlpha = 1 - p; g.drawImage(snap, 0, 0); g.globalAlpha = 1; }
      else if (tr === 'black') { if (p < .5) { g.drawImage(snap, 0, 0); g.fillStyle = 'rgba(0,0,0,' + (p * 2) + ')'; } else g.fillStyle = 'rgba(0,0,0,' + ((1 - p) * 2) + ')'; g.fillRect(0, 0, W, H); }
      else if (tr === 'flash') { g.fillStyle = 'rgba(255,255,255,' + Math.pow(1 - p, 2) + ')'; g.fillRect(0, 0, W, H); }
      else if (tr === 'slide' || tr === 'whip') { const e = easeOut(p); g.fillStyle = '#000'; g.fillRect(0, 0, W, H); g.drawImage(snap, -e * W, 0); g.drawImage(base, W * (1 - e), 0); if (tr === 'whip') { g.globalAlpha = .35 * (1 - p); g.drawImage(base, W * (1 - e) - W * .06, 0); g.globalAlpha = 1; } }
    }
    g.filter = 'none';
    if (!pre) proFinish(g);
    applyLook(g, W, H, L, t, false);
    drawFx(g, W, H, VS.fx, t, total);
    drawBars(g, W, H, bars);
    if (VS.ti === 'blog') { const d = new Date(), px = Math.min(W, H) * .05; g.save(); g.font = Math.round(px) + 'px "Nanum Pen Script", cursive'; g.fillStyle = '#fff'; g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = px * .3; g.textAlign = 'left'; g.textBaseline = 'top';
      g.fillText(d.getFullYear() + '. ' + (d.getMonth() + 1) + '. ' + d.getDate() + ' 기록', W * .06, H * .05 + bars * Math.min(W, H)); g.restore(); }
    if (VS.ti === 'news' && opt.title) { const px = Math.min(W, H) * .032; g.save(); g.font = '800 ' + Math.round(px) + 'px "Noto Sans KR", sans-serif'; g.textBaseline = 'middle'; const tw = g.measureText(opt.title).width;
      g.fillStyle = '#e63946'; g.fillRect(W * .05, H * .06, px * 2.6, px * 1.6); g.fillStyle = '#fff'; g.textAlign = 'center'; g.fillText('현장', W * .05 + px * 1.3, H * .06 + px * .8);
      g.fillStyle = 'rgba(0,0,0,.55)'; g.fillRect(W * .05 + px * 2.6, H * .06, tw + px, px * 1.6); g.fillStyle = '#fff'; g.textAlign = 'left'; g.fillText(opt.title, W * .05 + px * 3.1, H * .06 + px * .8); g.restore(); }
    // 문구
    for (const c of plan.caps) if (t >= c.t0 && t < c.t1) {
      if (c.kind === 'outro') { const a = clamp((t - c.t0) / .6, 0, 1); g.fillStyle = 'rgba(0,0,0,' + (.5 * a) + ')'; g.fillRect(0, 0, W, H); drawCaption(g, W, H, c.text, opt.cap, t - c.t0, c.t1 - t, 1.15 * CB, 'center');
        if (c.sub) drawCaption(g, W, H, c.sub, { f: 'Noto Sans KR', w: 700, col: '#fff', box: 'shadow', an: 'fade' }, t - c.t0 - .4, c.t1 - t, .7 * CB, 'bottom'); }
      else { drawCaption(g, W, H, c.text, opt.cap, t - c.t0, c.t1 - t, (c.kind === 'title' ? 1.3 : 1) * CB);
        if (c.sub) drawCaption(g, W, H, c.sub, { f: 'Noto Sans KR', w: 700, col: '#fff', box: 'shadow', an: 'fade' }, t - c.t0 - .4, c.t1 - t, .78 * CB, 'bottom'); } }
    return si;
  };
}

/* 녹화: 실제 시간만큼 걸립니다. ctl: {paused, stop, onProg(frac, segIdx)} */
async function recordPlan(plan, opt, ctl, AC, liveCanvas) {
  const { W, H } = plan, cv = liveCanvas || mkCanvas(W, H); cv.width = W; cv.height = H; const g = cv.getContext('2d');
  const draw = makeFrameDrawer(plan, opt);
  const mime = opt.mime || pickMime(); if (!mime) throw new Error('이 브라우저는 동영상 저장(녹화)을 지원하지 않습니다. 크롬·엣지·삼성 인터넷이나 모바일 폰 앱판으로 열어 주세요.');
  const vstream = cv.captureStream(30);
  let dest = null, music = null, origBus = null;
  if (AC) { dest = AC.createMediaStreamDestination(); origBus = AC.createGain(); origBus.gain.value = opt.origVol; origBus.connect(dest);
    for (const s of plan.segs) if (s.kind === 'video' && s.el) { const v = s.el; if (!v._src) { try { v._src = AC.createMediaElementSource(v); v._g = AC.createGain(); v._g.gain.value = 0; v._src.connect(v._g); } catch (e) { v._src = null; } } if (v._g) { try { v._g.disconnect(); } catch (e) { } v._g.connect(origBus); v._g.gain.value = 0; } }
    if (opt.musicBuf) { music = AC.createBufferSource(); music.buffer = opt.musicBuf; const mg = AC.createGain(); mg.gain.value = opt.musicVol; music.connect(mg); mg.connect(dest); music._mg = mg; if (opt.musicBuf.duration < plan.total) music.loop = true; } }
  const tracks = [...vstream.getVideoTracks()]; if (dest) tracks.push(...dest.stream.getAudioTracks());
  const rec = new MediaRecorder(new MediaStream(tracks), { mimeType: mime, videoBitsPerSecond: opt.br, audioBitsPerSecond: 160000 });
  const chunks = []; rec.ondataavailable = e => { if (e.data && e.data.size) chunks.push(e.data); };
  const stopped = new Promise(r => rec.onstop = r);
  // 첫 장면 준비
  const segs = plan.segs; const seekTo = (v, tt) => new Promise(r => { if (Math.abs(v.currentTime - tt) < .05 && v.readyState >= 2) return r(); const done = () => { v.removeEventListener('seeked', done); r(); }; v.addEventListener('seeked', done); try { v.currentTime = tt; } catch (e) { r(); } setTimeout(done, 1500); });
  if (segs[0] && segs[0].kind === 'video') await seekTo(segs[0].el, segs[0].start);
  const vg = (v, x) => { if (v && v._g) { try { v._g.gain.setTargetAtTime(x, AC.currentTime, .05); } catch (e) { v._g.gain.value = x; } } };
  let active = -99;
  const enter = (i) => { const s = segs[i]; if (!s) return; if (s.kind === 'video') { const v = s.el; v.playbackRate = s.rate; if (Math.abs(v.currentTime - s.start) > .12) try { v.currentTime = s.start; } catch (e) { }
      v.play().catch(() => { }); vg(v, s.rate < 1 ? 0 : 1); }
    const n = segs[i + 1]; if (n && n.kind === 'video' && n.el !== s.el) try { n.el.currentTime = n.start; } catch (e) { } };
  const leave = (i) => { const s = segs[i]; if (!s || s.kind !== 'video') return; const n = segs[i + 1]; if (!n || n.el !== s.el) { s.el.pause(); vg(s.el, 0); } };
  // 시계
  const useAC = AC && AC.state === 'running'; let t0 = 0, pausedAcc = 0, pauseAt = 0;
  const now = () => useAC ? AC.currentTime - t0 : (performance.now() / 1000 - t0 - pausedAcc);
  draw(g, 0);
  rec.start(500);
  if (useAC) { t0 = AC.currentTime + .05; if (music) music.start(t0); } else { t0 = performance.now() / 1000; if (music) music.start(); }
  if (music && opt.musicFade) { /* Ver 0.73: 되풀이 음악은 녹화할 때 처음 0.3초 커지고 마지막 2초 작아지게 */ const a = useAC ? t0 : AC.currentTime, v = opt.musicVol, g = music._mg.gain, T = plan.total;
    try { g.setValueAtTime(0.0001, a); g.linearRampToValueAtTime(v, a + .3); g.setValueAtTime(v, a + Math.max(.4, T - 2)); g.linearRampToValueAtTime(0.0001, a + T + .1); } catch (e) { } }
  let lastSample = -1, best = -1, thumb = mkCanvas(W, H), thumbG = thumb.getContext('2d'), probe = mkCanvas(24, 24), pg = probe.getContext('2d', { willReadFrequently: true });
  let wasPaused = false, firstShot = false;
  /* Ver 0.72 (화면이 꺼져도 계속 만들기): 화면이 꺼지면 화면 그리기 신호(requestAnimationFrame)가 멈춥니다.
     그 신호가 0.034초 안에 오지 않으면 시계(setTimeout)로 다음 장면을 그려, 화면이 꺼져 있어도 초당 약 30장씩 계속 만듭니다. */
  let schCur = null, schRaf = false, schTid = 0;
  const schRun = () => { const f = schCur; schCur = null; clearTimeout(schTid); if (f) f(); };
  const sched = (fn) => { schCur = fn; if (!schRaf) { schRaf = true; requestAnimationFrame(() => { schRaf = false; schRun(); }); } clearTimeout(schTid); schTid = setTimeout(schRun, 34); };
  /* 모바일 폰이 앱을 아주 멈춰 1.5초 넘게 장면을 못 그렸으면(영상이 그만큼 멈춰 보임) 적어 두었다가, 다 만든 뒤 저절로 다시 만듭니다 */
  let lastWall = performance.now(); ctl.stallSec = 0;
  await new Promise((resolve) => {
    const tick = () => {
      if (ctl.stop) { resolve(); return; }
      { const w = performance.now(), gap = w - lastWall; lastWall = w; if (!ctl.paused && !wasPaused && gap > 1500) ctl.stallSec += gap / 1000; }
      if (ctl.paused) { if (!wasPaused) { wasPaused = true; pauseAt = performance.now() / 1000; try { rec.pause(); } catch (e) { } if (useAC) AC.suspend(); const s = segs[active]; if (s && s.kind === 'video') s.el.pause(); }
        sched(tick); return; }
      if (wasPaused) { wasPaused = false; if (!useAC) pausedAcc += performance.now() / 1000 - pauseAt; else AC.resume(); try { rec.resume(); } catch (e) { } const s = segs[active]; if (s && s.kind === 'video') s.el.play().catch(() => { }); }
      const t = Math.min(now(), plan.total);
      const si = segs.findIndex(s => t >= s.t0 && t < s.t0 + s.dur);
      if (si !== active && si >= 0) { if (active >= 0) leave(active); active = si; enter(si); }
      if (si < 0 && active >= 0 && t >= segs[active].t0 + segs[active].dur) { leave(active); active = -1; }
      draw(g, t);
      // 썸네일 장면 고르기: 밝고 또렷한 장면
      if (si >= 0 && t - lastSample > .4) { lastSample = t; pg.drawImage(cv, 0, 0, 24, 24); const d = pg.getImageData(0, 0, 24, 24).data; let s = 0, s2 = 0; for (let i = 0; i < d.length; i += 4) { const y = (d[i] * .3 + d[i + 1] * .59 + d[i + 2] * .11) / 255; s += y; s2 += y * y; }
        const n = d.length / 4, mean = s / n, sd = Math.sqrt(Math.max(0, s2 / n - mean * mean)), score = sd * 1.5 - Math.abs(mean - .55);
        const wantT = opt.thumbAt === 'first' ? 1 : opt.thumbAt === 'mid' ? plan.total / 2 : opt.thumbAt === 'last' ? plan.total - (plan.outro || 0) - 1.5 : -1;
        if (wantT >= 0) { if (!firstShot && t >= wantT) { firstShot = true; thumbG.drawImage(cv, 0, 0); } } else if (score > best) { best = score; thumbG.drawImage(cv, 0, 0); } }
      ctl.onProg && ctl.onProg(t / plan.total, si);
      if (t >= plan.total) { resolve(); return; }
      sched(tick);
    };
    sched(tick);
  });
  for (let i = 0; i < segs.length; i++) if (segs[i].kind === 'video') { segs[i].el.pause(); vg(segs[i].el, 0); }
  try { if (music) music.stop(); } catch (e) { }
  if (useAC && AC.state !== 'running') try { await AC.resume(); } catch (e) { }
  rec.stop(); await stopped;
  try { if (origBus) origBus.disconnect(); } catch (e) { }
  vstream.getTracks().forEach(t => t.stop());
  if (ctl.stop) return null;
  const type = mime.split(';')[0];
  if (best < 0 && !firstShot) thumbG.drawImage(cv, 0, 0);
  return { blob: new Blob(chunks, { type }), mime: type, ext: type.indexOf('mp4') >= 0 ? 'mp4' : 'webm', thumb };
}

/* 썸네일: 고른 장면 + 큰 제목 */
function makeThumb(src, W, H, title, sub, cap) {
  const s = Math.min(1, 1280 / Math.max(W, H)), w = Math.round(W * s), h = Math.round(H * s), c = mkCanvas(w, h), g = c.getContext('2d');
  g.drawImage(src, 0, 0, w, h);
  const gr = g.createLinearGradient(0, h * .35, 0, h); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,.65)'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  if (title) drawCaption(g, w, h, title, Object.assign({}, cap, { an: 'none' }), 9, 9, 1.55, 'center');
  if (sub) drawCaption(g, w, h, sub, { f: 'Noto Sans KR', w: 800, col: '#fff', box: 'shadow', an: 'none' }, 9, 9, .75, 'bottom');
  return c;
}

/* 꾸민 사진 한 장 */
function decoratePhoto(img, sw, sh, W, H, fit, look, text, cap, wm, grade) {
  const c = mkCanvas(W, H), g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
  const lf = lookFilter(look || {}), gf = grade && FILTER_OK ? gradeFilter(grade) : ''; g.filter = [lf, gf].filter(x => x && x !== 'none').join(' ') || 'none'; const fill = grade && fit === 'blur' ? Math.min(Math.max(W / sw, H / sh) / Math.min(W / sw, H / sh), 1.5) : 1; drawMedia(g, img, sw, sh, W, H, fit, fill); g.filter = 'none';
  if (grade) makePro(W, H, grade)(g);
  applyLook(g, W, H, look || {}, 0, true); drawBars(g, W, H, (look || {}).bars || 0);
  if (text) drawCaption(g, W, H, text, Object.assign({}, cap, { an: 'none' }), 9, 9, 1);
  if (wm) { const px = Math.min(W, H) * .03; g.save(); g.font = '700 ' + Math.round(px) + 'px "Noto Sans KR", sans-serif'; g.textAlign = 'right'; g.textBaseline = 'bottom'; g.fillStyle = 'rgba(255,255,255,.85)'; g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = px * .3; g.fillText(wm, W * .965, H * .975); g.restore(); }
  return c;
}

/* ===== Ver 0.76 (2026-12-26 대표님 지시: 편집 속도): 빠르게 만들기 =====
   예전에는 영상을 실제 길이만큼 틀어 놓고 녹화해서(MediaRecorder) 60초 영상이면 60초가 꼭 걸렸다.
   이제 사진만 들어간 영상은 장면을 한 장씩 그려 모바일 폰(PC)의 하드웨어 동영상 인코더(WebCodecs VideoEncoder)에 바로 넣고,
   음악은 미리 섞어(OfflineAudioContext) 함께 MP4로 묶는다(mp4-muxer, MIT). 실제 시간을 기다리지 않으므로 기기가 빠를수록 빨리 끝난다.
   화질(해상도·비트레이트)은 그대로다. 이 방법을 못 쓰는 기기·브라우저는 예전 방식(실제 시간 녹화)으로 저절로 돌아간다. */
const FAST_FPS = 30;
function avcCodecFor(W, H) { const mbs = Math.ceil(W / 16) * Math.ceil(H / 16); return mbs > 8704 ? ['avc1.640033', 'avc1.4d0033', 'avc1.420033'] : mbs > 3600 ? ['avc1.640028', 'avc1.4d0028', 'avc1.420028', 'avc1.640033'] : ['avc1.64001f', 'avc1.4d001f', 'avc1.42001f', 'avc1.640028']; }
async function fastSupport(plan, opt) {
  if (typeof VideoEncoder === 'undefined' || typeof VideoFrame === 'undefined' || typeof Mp4Muxer === 'undefined' || typeof OfflineAudioContext === 'undefined') return null;
  /* Ver 0.79: 동영상도 원본 목차를 읽어 이 기기가 풀 수 있는 형식(H.264·HEVC·VP9·AV1)이면 빠르게 만든다 */
  let vid = null; if (plan.segs.some(s => s.kind === 'video')) { if (!opt.fileOf || typeof PVEMP4 === 'undefined' || typeof VideoDecoder === 'undefined' || typeof EncodedVideoChunk === 'undefined') return null; vid = new Map();
    for (const s of plan.segs) if (s.kind === 'video' && !vid.has(s.el)) { const f = opt.fileOf(s.el); if (!f) return null; const t = await PVEMP4.info(f); if (!t || !(await PVEMP4.videoOk(t))) return null; vid.set(s.el, { f, t }); } }
  const { W, H } = plan; let vc = null;
  for (const codec of avcCodecFor(W, H)) { for (const hw of ['prefer-hardware', 'no-preference']) { const c = { codec, width: W, height: H, bitrate: opt.br || 8e6, framerate: FAST_FPS, hardwareAcceleration: hw, avc: { format: 'avc' } };
      try { const r = await VideoEncoder.isConfigSupported(c); if (r && r.supported) { vc = c; break; } } catch (e) { } } if (vc) break; }
  if (!vc) return null;
  let ac = null; if (typeof AudioEncoder !== 'undefined') for (const [codec, mux] of [['mp4a.40.2', 'aac'], ['opus', 'opus']]) { const c = { codec, sampleRate: 48000, numberOfChannels: 2, bitrate: 160000 };
    try { const r = await AudioEncoder.isConfigSupported(c); if (r && r.supported) { ac = Object.assign(c, { mux }); break; } } catch (e) { } }
  if (!ac && opt.musicBuf) return null; // 음악을 넣어야 하는데 소리 묶기가 안 되면 예전 방식
  if (!ac && vid && opt.origVol > 0 && [...vid.values()].some(x => x.t.a)) return null; // 원본 소리를 넣어야 하는데 소리 묶기가 안 되면 예전 방식
  return { vc, ac, vid };
}
async function mixAudioOffline(plan, opt) { const sr = 48000, n = Math.ceil((plan.total + .2) * sr), oac = new OfflineAudioContext(2, n, sr);
  if (opt.musicBuf && opt.musicVol > 0) { const s = oac.createBufferSource(); s.buffer = opt.musicBuf; if (opt.musicBuf.duration < plan.total) s.loop = true; const g = oac.createGain(); s.connect(g); g.connect(oac.destination);
    const v = opt.musicVol, T = plan.total; if (opt.musicFade) { g.gain.setValueAtTime(0.0001, 0); g.gain.linearRampToValueAtTime(v, .3); g.gain.setValueAtTime(v, Math.max(.4, T - 2)); g.gain.linearRampToValueAtTime(0.0001, T + .1); } else g.gain.value = v; s.start(0); }
  /* Ver 0.79: 원본 동영상 소리 (느린 화면은 예전처럼 소리 없음) — 필요한 부분만 풀어 제자리에 놓는다 */
  if (opt._vid && opt.origVol > 0) for (const s of plan.segs) { if (s.kind !== 'video' || s.rate < 1) continue; const x = opt._vid.get(s.el); if (!x) continue;
    const buf = await PVEMP4.audioPart(x.f, x.t, s.start, s.start + s.src, oac); if (buf === 'none') continue; if (!buf) throw new Error('원본 소리를 이 기기에서 풀 수 없음');
    const src = oac.createBufferSource(); src.buffer = buf; const g = oac.createGain(), v = opt.origVol, e = Math.min(.05, s.dur / 4); src.connect(g); g.connect(oac.destination);
    g.gain.setValueAtTime(0, s.t0); g.gain.linearRampToValueAtTime(v, s.t0 + e); g.gain.setValueAtTime(v, s.t0 + s.dur - e); g.gain.linearRampToValueAtTime(0, s.t0 + s.dur); src.start(s.t0, 0, s.dur); }
  return oac.startRendering(); }
async function renderFast(plan, opt, ctl, sup) {
  const { W, H } = plan, cv = mkCanvas(W, H), g = cv.getContext('2d'); const draw = makeFrameDrawer(plan, opt);
  const mux = new Mp4Muxer.Muxer({ target: new Mp4Muxer.ArrayBufferTarget(), video: { codec: 'avc', width: W, height: H, frameRate: FAST_FPS }, audio: sup.ac ? { codec: sup.ac.mux, numberOfChannels: 2, sampleRate: 48000 } : undefined, fastStart: 'in-memory', firstTimestampBehavior: 'offset' });
  let err = null; const venc = new VideoEncoder({ output: (c, m) => mux.addVideoChunk(c, m), error: e => { err = e; } }); venc.configure(sup.vc);
  let aenc = null; if (sup.ac) { aenc = new AudioEncoder({ output: (c, m) => mux.addAudioChunk(c, m), error: e => { err = e; } }); const c = Object.assign({}, sup.ac); delete c.mux; aenc.configure(c); }
  // 소리 먼저 (몇 초): 음악을 처음부터 끝까지 섞어 1024 샘플씩 넣는다
  if (aenc) { const buf = await mixAudioOffline(plan, Object.assign({}, opt, { _vid: sup.vid })), sr = 48000, L = buf.length, ch0 = buf.getChannelData(0), ch1 = buf.getChannelData(1), F = 1024;
    for (let o = 0; o < L; o += F) { const n = Math.min(F, L - o), d = new Float32Array(n * 2); d.set(ch0.subarray(o, o + n), 0); d.set(ch1.subarray(o, o + n), n);
      const ad = new AudioData({ format: 'f32-planar', sampleRate: sr, numberOfFrames: n, numberOfChannels: 2, timestamp: Math.round(o / sr * 1e6), data: d }); aenc.encode(ad); ad.close();
      if (aenc.encodeQueueSize > 32) await new Promise(r => setTimeout(r, 0)); } }
  const N = Math.max(1, Math.round(plan.total * FAST_FPS)), dt = 1e6 / FAST_FPS;
  let lastSample = -1, best = -1, firstShot = false; const thumb = mkCanvas(W, H), thumbG = thumb.getContext('2d'), probe = mkCanvas(24, 24), pg = probe.getContext('2d', { willReadFrequently: true });
  /* Ver 0.80 인물 돋보이게: 동영상은 장면마다 사람을 찾아 효과 (도구를 못 불러오면 그대로) */
  let pfx = null; if (sup.vid && opt.pp && typeof PVEPERSON !== 'undefined' && await PVEPERSON.load().catch(() => null)) pfx = PVEPERSON.frameFx();
  let lastYield = performance.now(), vr = { k: -1, r: null, s: null }; const vwatch = { t0: performance.now(), next: 6, wnext: 4 };
  const vclose = () => { try { vr.r && vr.r.close(); } catch (e) { } if (vr.s) vr.s._fast = null; vr = { k: -1, r: null, s: null }; };
  try {
  for (let i = 0; i < N; i++) {
    if (ctl.stop || err) break;
    while (ctl.paused && !ctl.stop) await new Promise(r => setTimeout(r, 200));
    const t = i / FAST_FPS;
    if (sup.vid) { /* Ver 0.79: 지금 장면이 동영상이면 그 시각의 원본 화면을 미리 풀어 둔다 */ const k = plan.segs.findIndex(x => t >= x.t0 && t < x.t0 + x.dur), s = plan.segs[k];
      if (s && s.kind === 'video') { if (vr.k !== k) { vr.r && vr.r.close(); if (vr.s) vr.s._fast = null; const x = sup.vid.get(s.el); vr = { k, s, r: PVEMP4.segReader(x.f, x.t, s.start, s.start + s.src, s.sw, s.sh) }; if (pfx) pfx.snap = true; }
        s._fast = await vr.r.src(Math.min(s.start + s.src - .001, s.start + (t - s.t0) * s.rate), s.rate < .3); if (!s._fast) throw new Error('원본 화면을 풀지 못함'); if (pfx) s._fast = pfx.run(s._fast, opt.pp); }
      /* 지켜보기: 이 기기에서 빠르게 만들기가 오히려 실제 시간보다 오래 걸릴 것 같으면 (남은 시간 > 처음부터 실제 시간으로 다시 만드는 시간) 예전 방식으로 바꾼다 */
      const wall = (performance.now() - vwatch.t0) / 1000; if (t >= vwatch.next || wall >= vwatch.wnext) { vwatch.next = t + 10; vwatch.wnext = wall + 4; const el = wall, sp = t / Math.max(.001, el); if ((plan.total - t) / sp > plan.total * 1.05 && !window.__pveNoWatch) throw new Error('slow'); } }
    const si = draw(g, t);
    if (si >= 0 && si < plan.segs.length && t - lastSample > .4) { lastSample = t; pg.drawImage(cv, 0, 0, 24, 24); const d = pg.getImageData(0, 0, 24, 24).data; let s = 0, s2 = 0; for (let k = 0; k < d.length; k += 4) { const y = (d[k] * .3 + d[k + 1] * .59 + d[k + 2] * .11) / 255; s += y; s2 += y * y; }
      const n = d.length / 4, mean = s / n, sd = Math.sqrt(Math.max(0, s2 / n - mean * mean)), score = sd * 1.5 - Math.abs(mean - .55);
      const wantT = opt.thumbAt === 'first' ? 1 : opt.thumbAt === 'mid' ? plan.total / 2 : opt.thumbAt === 'last' ? plan.total - (plan.outro || 0) - 1.5 : -1;
      if (wantT >= 0) { if (!firstShot && t >= wantT) { firstShot = true; thumbG.drawImage(cv, 0, 0); } } else if (score > best) { best = score; thumbG.drawImage(cv, 0, 0); } }
    const vf = new VideoFrame(cv, { timestamp: Math.round(i * dt), duration: Math.round(dt) }); venc.encode(vf, { keyFrame: i % (FAST_FPS * 2) === 0 }); vf.close();
    ctl.onProg && ctl.onProg(t / plan.total, si);
    if (venc.encodeQueueSize > 6) { while (venc.encodeQueueSize > 2 && !err) await new Promise(r => setTimeout(r, 1)); }
    if (performance.now() - lastYield > 40) { lastYield = performance.now(); await new Promise(r => setTimeout(r, 0)); } // 화면(단추·드롭다운)이 막히지 않게 잠깐씩 양보
  }
  } catch (e) { err = err || e; } finally { vclose(); }
  if (err) { try { venc.close(); aenc && aenc.close(); } catch (e) { } throw err; }
  if (ctl.stop) { try { venc.close(); aenc && aenc.close(); } catch (e) { } return null; }
  await venc.flush(); if (aenc) await aenc.flush(); venc.close(); if (aenc) aenc.close(); mux.finalize();
  if (best < 0 && !firstShot) thumbG.drawImage(cv, 0, 0);
  return { blob: new Blob([mux.target.buffer], { type: 'video/mp4' }), mime: 'video/mp4', ext: 'mp4', thumb, fast: true };
}
