/* 색감 맞춤 오프닝 컷 (Ver0.19, 지시 19)
   화질 스타일(색감)을 고르면 그 분위기에 맞는 짧은 컷 3개를 영상 맨 앞에 자동으로 넣는다.
   단풍이면 떨어지는 단풍잎, 세피아·흑백이면 옛날 필름 카운트다운, 홈비디오면 비디오테이프 재생 화면처럼.
   모두 이 프로그램이 그 자리에서 그리는 그림이라 저작권 걱정이 없다. */
'use strict';
const OPEN_LEN = 2.7;
const OPEN_THEME = { 2: 'projector', 15: 'projector', 28: 'projector', 3: 'leader', 4: 'leader', 5: 'leader', 6: 'leader', 7: 'leader', 8: 'leader', 17: 'leader', 43: 'leader',
  19: 'polaroid', 26: 'vhs', 18: 'vhs', 44: 'tv', 29: 'leaves', 30: 'sakura', 32: 'snow', 31: 'sea', 34: 'sea', 35: 'forest', 36: 'desert', 14: 'sunset', 49: 'sunset',
  13: 'night', 20: 'night', 40: 'night', 33: 'candle', 37: 'candle', 39: 'candle', 38: 'cafe', 9: 'steam', 41: 'romance', 23: 'romance', 16: 'romance', 11: 'romance', 42: 'horror' };
const OPEN_NAME = { projector: '영사기 불빛', leader: '옛날 필름 카운트다운', polaroid: '즉석 사진 나오기', vhs: '비디오테이프 재생', tv: '옛날 TV 켜기', leaves: '떨어지는 단풍잎', sakura: '흩날리는 벚꽃',
  snow: '내리는 눈', sea: '반짝이는 바다', forest: '숲 사이 햇살', desert: '모래 언덕', sunset: '지는 해', night: '밤 불빛', candle: '촛불', cafe: '김 나는 커피', steam: '따뜻한 김', romance: '분홍 빛망울', horror: '어두운 안개', light: '햇빛 번짐' };
function openTheme(lo) { return OPEN_THEME[+lo] || 'light'; }
function oRnd(n) { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
function oGrad(g, W, H, a, b) { const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, a); gr.addColorStop(1, b); g.fillStyle = gr; g.fillRect(0, 0, W, H); }
function oBokeh(g, W, H, t, n, cols, sz, seed) { g.save(); g.globalCompositeOperation = 'lighter';
  for (let i = 0; i < n; i++) { const r = Math.min(W, H) * sz * (.4 + oRnd(i + seed) * .9), x = (oRnd(i * 3 + seed) * W + t * 20 * (oRnd(i + 7) - .5)) % W, y = (oRnd(i * 5 + seed) * H - t * 12 * oRnd(i + 2) + H) % H;
    const c = cols[i % cols.length], gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, c.replace('A', '.55')); gr.addColorStop(.7, c.replace('A', '.25')); gr.addColorStop(1, c.replace('A', '0'));
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 6.29); g.fill(); } g.restore(); }
function oFall(g, W, H, t, n, draw, speed, seed) { for (let i = 0; i < n; i++) { const sx = oRnd(i + seed) * W, sp = (.25 + oRnd(i * 2 + seed) * .5) * speed, y = ((oRnd(i * 9 + seed) * 1.2 + t * sp) % 1.25 - .15) * H,
  x = sx + Math.sin(t * 1.7 + i) * W * .05, s = Math.min(W, H) * (.02 + oRnd(i * 4 + seed) * .035); draw(x, y, s, t * (1 + oRnd(i)) * 2 + i, i); } }
function oLeaf(g, x, y, s, rot, col) { g.save(); g.translate(x, y); g.rotate(rot); g.fillStyle = col; g.beginPath();
  for (let k = 0; k < 10; k++) { const a = k / 10 * 6.283 - 1.57, r = k % 2 ? s * .45 : s; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); g.fill(); g.strokeStyle = 'rgba(80,30,0,.5)'; g.lineWidth = s * .08; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, s * 1.3); g.stroke(); g.restore(); }
function oText(g, W, H, txt, y, sz, col, font) { g.save(); g.font = (font || '800 ') + Math.round(Math.min(W, H) * sz) + 'px "Noto Sans KR", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = col; g.shadowColor = 'rgba(0,0,0,.5)'; g.shadowBlur = Math.min(W, H) * .02; g.fillText(txt, W / 2, y); g.restore(); }
function oNoise(g, W, H, a, seed) { g.save(); g.globalAlpha = a; const n = 900; for (let i = 0; i < n; i++) { const v = oRnd(i + seed) * 255 | 0; g.fillStyle = 'rgb(' + v + ',' + v + ',' + v + ')'; g.fillRect(oRnd(i * 3 + seed) * W, oRnd(i * 7 + seed) * H, W / 90, H / 160); } g.restore(); }
function drawOpeningArt(g, W, H, t, theme, len) {
  t = isFinite(t) ? Math.max(0, t) : 0; const L = len || OPEN_LEN, cl = L / 3, c = Math.min(2, Math.floor(t / cl)), p = (t - c * cl) / cl, m = Math.min(W, H), seed = Math.floor(t * 12);
  g.save(); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.filter = 'none';
  switch (theme) {
    case 'leader': { // 옛날 필름 카운트다운 3·2·1
      oGrad(g, W, H, '#9a9a92', '#6d6d66'); g.strokeStyle = 'rgba(20,20,20,.8)'; g.lineWidth = m * .012;
      g.beginPath(); g.moveTo(0, H / 2); g.lineTo(W, H / 2); g.moveTo(W / 2, 0); g.lineTo(W / 2, H); g.stroke();
      g.beginPath(); g.arc(W / 2, H / 2, m * .36, 0, 6.29); g.stroke(); g.beginPath(); g.arc(W / 2, H / 2, m * .3, 0, 6.29); g.stroke();
      g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.moveTo(W / 2, H / 2); g.arc(W / 2, H / 2, m * .36, -1.57, -1.57 + p * 6.283); g.closePath(); g.fill();
      oText(g, W, H, String(3 - c), H / 2, .42, 'rgba(15,15,15,.92)', '900 ');
      g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 1.5; for (let i = 0; i < 4; i++) { const x = oRnd(seed + i) * W; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 6, H); g.stroke(); }
      oNoise(g, W, H, .25, seed); if (oRnd(seed) > .7) { g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(0, 0, W, H); } break; }
    case 'projector': { // 어두운 극장, 영사기 불빛과 먼지
      g.fillStyle = '#07070a'; g.fillRect(0, 0, W, H); const ox = W * (c === 1 ? .15 : .85), oy = H * .12;
      const gr = g.createRadialGradient(ox, oy, 0, ox, oy, Math.hypot(W, H)); gr.addColorStop(0, 'rgba(255,240,200,.75)'); gr.addColorStop(.5, 'rgba(255,220,160,.12)'); gr.addColorStop(1, 'rgba(255,220,160,0)');
      g.fillStyle = gr; g.beginPath(); g.moveTo(ox, oy); g.lineTo(W * (c === 1 ? 1.1 : -.1), H * (.55 - .1 * p)); g.lineTo(W * (c === 1 ? .9 : .1), H * 1.1); g.closePath(); g.fill();
      g.fillStyle = 'rgba(255,240,210,.7)'; for (let i = 0; i < 60; i++) { const x = (oRnd(i) * W + t * 15 * (oRnd(i + 3) - .5) + W) % W, y = (oRnd(i * 2) * H + t * 8 * oRnd(i + 5)) % H; g.fillRect(x, y, 2, 2); }
      if (c === 2) { const fy = H * .5, fh = m * .3; g.fillStyle = '#111'; g.fillRect(0, fy - fh / 2, W, fh); g.fillStyle = '#ddd'; for (let x = -((t * 400) % 60); x < W; x += 60) { g.fillRect(x, fy - fh / 2 + 6, 26, 14); g.fillRect(x, fy + fh / 2 - 20, 26, 14); }
        g.fillStyle = 'rgba(255,190,120,.35)'; for (let x = -((t * 400) % 180); x < W; x += 180) g.fillRect(x + 8, fy - fh / 2 + 28, 160, fh - 56); } break; }
    case 'polaroid': { // 즉석 사진이 천천히 나타남
      g.fillStyle = '#d9d2c5'; g.fillRect(0, 0, W, H); const fw = m * .62, fh = fw * 1.2, x = W / 2 - fw / 2 + (c - 1) * m * .08, y = H / 2 - fh / 2 - (c === 0 ? (1 - p) * H * .4 : 0);
      g.save(); g.translate(W / 2, H / 2); g.rotate((c - 1) * .07); g.translate(-W / 2, -H / 2); g.shadowColor = 'rgba(0,0,0,.35)'; g.shadowBlur = m * .04; g.fillStyle = '#fbfaf6'; g.fillRect(x, y, fw, fh); g.shadowBlur = 0;
      const dev = c === 0 ? 0 : c === 1 ? p * .6 : .6 + p * .4; const ig = g.createLinearGradient(x, y, x + fw, y + fw); ig.addColorStop(0, 'rgb(' + (40 + 200 * dev | 0) + ',' + (40 + 150 * dev | 0) + ',' + (50 + 80 * dev | 0) + ')'); ig.addColorStop(1, 'rgb(' + (30 + 120 * dev | 0) + ',' + (40 + 160 * dev | 0) + ',' + (60 + 170 * dev | 0) + ')');
      g.fillStyle = ig; g.fillRect(x + fw * .06, y + fw * .06, fw * .88, fw * .88); g.restore(); break; }
    case 'vhs': { // 비디오테이프 재생 화면
      if (c === 0) { g.fillStyle = '#0a2fd0'; g.fillRect(0, 0, W, H); } else if (c === 1) { const cols = ['#c0c0c0', '#c0c000', '#00c0c0', '#00c000', '#c000c0', '#c00000', '#0000c0']; cols.forEach((cc, i) => { g.fillStyle = cc; g.fillRect(i * W / 7, 0, W / 7 + 1, H * .75); }); g.fillStyle = '#111'; g.fillRect(0, H * .75, W, H * .25); }
      else { oGrad(g, W, H, '#3a2a20', '#120c08'); oBokeh(g, W, H, t, 12, ['rgba(255,200,120,A)'], .08, 5); }
      for (let i = 0; i < 3; i++) { const y = ((t * .35 + i * .33) % 1) * H; g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(0, y, W, H * .015); }
      oNoise(g, W, H, .12, seed); g.save(); g.font = '700 ' + Math.round(m * .07) + 'px monospace'; g.fillStyle = '#fff'; g.shadowColor = '#000'; g.shadowBlur = 4; g.textBaseline = 'top';
      if (Math.floor(t * 2) % 2 === 0 || c > 0) g.fillText('▶ PLAY', W * .06, H * .06); const d = new Date(); g.textAlign = 'right'; g.textBaseline = 'bottom';
      g.fillText((d.getMonth() + 1) + '. ' + d.getDate() + '. ' + d.getFullYear(), W * .94, H * .92); g.fillText('SP  0:00:0' + Math.floor(t), W * .94, H * .85); g.restore(); break; }
    case 'tv': { // 옛날 TV 켜기
      if (c === 0) { g.fillStyle = '#000'; g.fillRect(0, 0, W, H); oNoise(g, W, H, .9, seed); }
      else if (c === 1) { g.fillStyle = '#000'; g.fillRect(0, 0, W, H); const h = Math.max(2, H * Math.pow(p, 2)); g.fillStyle = '#e8f0ff'; g.fillRect(0, H / 2 - h / 2, W, h); g.fillStyle = 'rgba(255,255,255,.9)'; g.fillRect(W * (.5 - p / 2), H / 2 - 2, W * p, 4); }
      else { oGrad(g, W, H, '#cfd8e8', '#6a7790'); oNoise(g, W, H, .2, seed); }
      g.fillStyle = 'rgba(0,0,0,.25)'; for (let y = 0; y < H; y += 4) g.fillRect(0, y, W, 1.5); break; }
    case 'leaves': case 'sakura': { // 떨어지는 단풍잎 / 벚꽃잎
      const lv = theme === 'leaves'; if (c === 0) oGrad(g, W, H, lv ? '#f3b45a' : '#ffd9e6', lv ? '#8a3410' : '#f3a3c0'); else if (c === 1) oGrad(g, W, H, lv ? '#6fa1d8' : '#cfe8ff', lv ? '#e9a050' : '#ffe1ec'); else oGrad(g, W, H, lv ? '#2b1608' : '#fff0f5', lv ? '#7a2a0a' : '#f8c6d8');
      oBokeh(g, W, H, t, 10, lv ? ['rgba(255,180,80,A)'] : ['rgba(255,255,255,A)'], .07, 3);
      const cols = lv ? ['#d9480f', '#f08c00', '#c92a2a', '#e67700', '#a61e4d'] : ['#ffc9de', '#ffb3cf', '#fff', '#ffd6e5'];
      oFall(g, W, H, t, c === 2 ? 14 : 28, (x, y, s, r, i) => { if (lv) oLeaf(g, x, y, s * (c === 2 ? 2.2 : 1), r, cols[i % cols.length]); else { g.save(); g.translate(x, y); g.rotate(r); g.fillStyle = cols[i % cols.length]; g.beginPath(); g.ellipse(0, 0, s * .7, s * .4, 0, 0, 6.29); g.fill(); g.restore(); } }, .35, c * 11); break; }
    case 'snow': {
      if (c < 2) oGrad(g, W, H, c ? '#9fb7d6' : '#2d3f5c', c ? '#e9f1fb' : '#7d93b5'); else { oGrad(g, W, H, '#5a6e8e', '#c7d6ea'); }
      g.fillStyle = '#fff'; oFall(g, W, H, t, 70, (x, y, s) => { g.globalAlpha = .85; g.beginPath(); g.arc(x, y, s * .35, 0, 6.29); g.fill(); }, .25, c * 5); g.globalAlpha = 1;
      if (c === 2) { const gr = g.createRadialGradient(W / 2, H / 2, m * .1, W / 2, H / 2, m * .8); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(255,255,255,.75)'); g.fillStyle = gr; g.fillRect(0, 0, W, H); } break; }
    case 'sea': {
      oGrad(g, W, H, '#7fd3ff', '#e9f9ff'); const hy = H * (c === 2 ? .3 : .45); g.fillStyle = '#0b7fa8'; g.fillRect(0, hy, W, H - hy);
      for (let i = 0; i < 9; i++) { const y = hy + (H - hy) * (i / 9) + Math.sin(t * 2 + i) * 4; g.strokeStyle = 'rgba(255,255,255,' + (.15 + i * .03) + ')'; g.lineWidth = 2 + i * .5; g.beginPath(); for (let x = 0; x <= W; x += 12) g.lineTo(x, y + Math.sin(x / 40 + t * 3 + i) * (3 + i)); g.stroke(); }
      g.save(); g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 40; i++) { const x = oRnd(i + seed % 3) * W, y = hy + oRnd(i * 3) * (H - hy); if (oRnd(i + seed) > .6) { g.fillStyle = 'rgba(255,255,255,.9)'; g.fillRect(x, y, 6, 2); } } g.restore();
      if (c === 1) { g.fillStyle = 'rgba(255,250,220,.9)'; g.beginPath(); g.arc(W * .75, H * .2, m * .07, 0, 6.29); g.fill(); } break; }
    case 'forest': {
      oGrad(g, W, H, '#d7f0b0', '#1f4d1a'); for (let i = 0; i < 7; i++) { g.fillStyle = 'rgba(20,40,15,' + (.5 + oRnd(i) * .4) + ')'; const x = oRnd(i + c * 9) * W; g.fillRect(x, 0, m * (.03 + oRnd(i + 2) * .05), H); }
      g.save(); g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 5; i++) { const x = W * (.1 + i * .2) + Math.sin(t + i) * 10; g.fillStyle = 'rgba(255,250,200,.12)'; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + W * .12, 0); g.lineTo(x + W * .35, H); g.lineTo(x + W * .2, H); g.fill(); } g.restore();
      oBokeh(g, W, H, t, 12, ['rgba(220,255,160,A)'], .05, 4 + c); break; }
    case 'desert': {
      oGrad(g, W, H, '#ffd9a0', '#c98a4a'); for (let k = 0; k < 3; k++) { g.fillStyle = ['#e0a86a', '#c98d50', '#a86e3a'][k]; g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= W; x += 10) g.lineTo(x, H * (.55 + k * .12) + Math.sin(x / (90 + k * 30) + c + k + t * .3) * H * .05); g.lineTo(W, H); g.fill(); }
      g.fillStyle = 'rgba(255,255,230,.9)'; g.beginPath(); g.arc(W * (.3 + c * .2), H * .22, m * .06, 0, 6.29); g.fill(); break; }
    case 'sunset': {
      oGrad(g, W, H, c === 2 ? '#3b1d5c' : '#ff9a3c', c === 2 ? '#ff7a59' : '#ffd36b'); const sy = H * (.45 + p * .1 + c * .05);
      const gr = g.createRadialGradient(W / 2, sy, 0, W / 2, sy, m * .5); gr.addColorStop(0, 'rgba(255,240,180,1)'); gr.addColorStop(.15, 'rgba(255,200,100,.9)'); gr.addColorStop(1, 'rgba(255,140,60,0)'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
      g.fillStyle = 'rgba(40,15,30,.85)'; g.fillRect(0, H * .62, W, H * .38); g.strokeStyle = 'rgba(30,10,20,.8)'; g.lineWidth = 2;
      for (let i = 0; i < 4; i++) { const x = (W * (.2 + i * .15) + t * 40) % W, y = H * (.25 + oRnd(i) * .1); g.beginPath(); g.moveTo(x - 8, y - 4); g.quadraticCurveTo(x - 4, y - 7, x, y); g.quadraticCurveTo(x + 4, y - 7, x + 8, y - 4); g.stroke(); } break; }
    case 'night': {
      g.fillStyle = '#05060d'; g.fillRect(0, 0, W, H); oBokeh(g, W, H, t, 26, c === 1 ? ['rgba(255,0,150,A)', 'rgba(0,220,255,A)', 'rgba(150,0,255,A)'] : ['rgba(255,190,90,A)', 'rgba(255,90,60,A)', 'rgba(120,180,255,A)'], .09, 8 + c);
      if (c === 2) { const on = oRnd(seed) > .15; g.save(); g.font = '900 ' + Math.round(m * .16) + 'px "Noto Sans KR"'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.shadowColor = '#ff2d95'; g.shadowBlur = on ? m * .05 : 0; g.fillStyle = on ? '#ffd1ea' : '#553'; g.fillText('영업 중', W / 2, H / 2); g.restore(); } break; }
    case 'candle': {
      g.fillStyle = '#0d0603'; g.fillRect(0, 0, W, H); oBokeh(g, W, H, t, 14, ['rgba(255,150,60,A)'], .08, 6 + c);
      const cx = W * (c === 1 ? .35 : .5), cy = H * .55, s = m * (c === 2 ? .5 : .3), fl = 1 + Math.sin(t * 13) * .06 + Math.sin(t * 7) * .04;
      g.fillStyle = '#efe2c8'; g.fillRect(cx - s * .12, cy, s * .24, s * .7);
      const gr = g.createRadialGradient(cx, cy - s * .2, 0, cx, cy - s * .2, s * 1.2); gr.addColorStop(0, 'rgba(255,200,110,.55)'); gr.addColorStop(1, 'rgba(255,150,60,0)'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
      g.fillStyle = '#ffd27a'; g.beginPath(); g.ellipse(cx, cy - s * .15 * fl, s * .06, s * .16 * fl, 0, 0, 6.29); g.fill(); g.fillStyle = '#fff6d0'; g.beginPath(); g.ellipse(cx, cy - s * .1, s * .025, s * .07, 0, 0, 6.29); g.fill(); break; }
    case 'cafe': case 'steam': {
      const cafe = theme === 'cafe'; oGrad(g, W, H, cafe ? '#6b4329' : '#3a1d0e', cafe ? '#2a160a' : '#120804'); oBokeh(g, W, H, t, 12, ['rgba(255,190,120,A)'], .07, 9 + c);
      const cx = W / 2, cy = H * (c === 1 ? .7 : .62), s = m * (c === 2 ? .55 : .35);
      if (cafe) { g.fillStyle = '#f4efe6'; g.beginPath(); g.ellipse(cx, cy, s * .5, s * .14, 0, 0, 6.29); g.fill(); g.fillStyle = '#7a4a2a'; g.beginPath(); g.ellipse(cx, cy, s * .43, s * .11, 0, 0, 6.29); g.fill(); }
      g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = m * .012; g.lineCap = 'round';
      for (let k = 0; k < 4; k++) { g.beginPath(); for (let i = 0; i <= 30; i++) { const yy = cy - s * .1 - i / 30 * s * 1.1, xx = cx + (k - 1.5) * s * .15 + Math.sin(i / 5 + t * 3 + k) * s * .08 * (i / 30); g.lineTo(xx, yy); } g.globalAlpha = .6 - k * .1; g.stroke(); } g.globalAlpha = 1; break; }
    case 'romance': {
      oGrad(g, W, H, '#ffd1e3', '#f28cb1'); oBokeh(g, W, H, t, 22, ['rgba(255,255,255,A)', 'rgba(255,170,210,A)'], .1, 12 + c);
      g.fillStyle = 'rgba(255,80,140,.85)'; oFall(g, W, H, -t, 14, (x, y, s, r) => { g.save(); g.translate(x, H - y); g.scale(s / 10, s / 10); g.beginPath(); g.moveTo(0, 3); g.bezierCurveTo(-10, -5, -4, -12, 0, -6); g.bezierCurveTo(4, -12, 10, -5, 0, 3); g.fill(); g.restore(); }, .3, c * 3); break; }
    case 'horror': {
      g.fillStyle = '#0b120b'; g.fillRect(0, 0, W, H); for (let i = 0; i < 6; i++) { const gr = g.createRadialGradient(((oRnd(i) * W + t * 30) % W), H * (.5 + oRnd(i + 1) * .5), 0, ((oRnd(i) * W + t * 30) % W), H * (.5 + oRnd(i + 1) * .5), m * .5); gr.addColorStop(0, 'rgba(120,160,120,.25)'); gr.addColorStop(1, 'rgba(120,160,120,0)'); g.fillStyle = gr; g.fillRect(0, 0, W, H); }
      if (oRnd(seed) > .85) { g.fillStyle = 'rgba(220,255,220,.25)'; g.fillRect(0, 0, W, H); } oNoise(g, W, H, .2, seed); break; }
    default: { // light: 햇빛 번짐 (렌즈 플레어)
      oGrad(g, W, H, ['#fff3e0', '#fde2c8', '#ffe9f0'][c], ['#f6b26b', '#f78fb3', '#ffcf7a'][c]);
      g.save(); g.globalCompositeOperation = 'lighter'; const x = W * (-.2 + p * 1.4), y = H * (.3 + c * .2);
      for (let i = 0; i < 6; i++) { const r = m * (.08 + i * .07), gr = g.createRadialGradient(x - i * W * .08, y + i * H * .05, 0, x - i * W * .08, y + i * H * .05, r); gr.addColorStop(0, 'rgba(255,255,240,' + (.6 - i * .08) + ')'); gr.addColorStop(1, 'rgba(255,200,150,0)'); g.fillStyle = gr; g.fillRect(0, 0, W, H); }
      g.restore(); }
  }
  // 컷 사이 짧은 번쩍임 / 앞뒤 어둡게
  const e = Math.min(p, 1 - p); if (e < .08) { g.fillStyle = 'rgba(0,0,0,' + ((.08 - e) / .08 * .6) + ')'; g.fillRect(0, 0, W, H); }
  g.restore();
}

/* Ver0.34 (지시 34): 세 컷이 서로 확실히 다르게.
   컷 1 = 색감 분위기 그림, 컷 2 = 고른 사진·영상을 가까이 당겨 그 분위기(단풍잎·김·눈 등)를 입힌 장면, 컷 3 = 다른 사진·영상 전체 + 가게 이름.
   media가 없으면 예전처럼 그림만 그린다 */
const _oCan = {};
function drawOpening(g, W, H, t, theme, len, media, title) {
  t = isFinite(t) ? Math.max(0, t) : 0; const L = len || OPEN_LEN, cl = L / 3, c = Math.min(2, Math.floor(t / cl)), p = Math.min(1, (t - c * cl) / cl);
  const ms = (media || []).filter(m => m && m.el && m.sw), m = c > 0 && ms.length ? ms[(c - 1) % ms.length] : null;
  if (!m) { drawOpeningArt(g, W, H, t, theme, len); if (c === 2 && title) oText(g, W, H, title, H * .5, .085, '#fff'); return; }
  const k = W + 'x' + H; let oc = _oCan[k]; if (!oc) { oc = document.createElement('canvas'); oc.width = W; oc.height = H; _oCan[k] = oc; }
  drawOpeningArt(oc.getContext('2d'), W, H, t, theme, len);
  g.save(); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.filter = 'none'; g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
  const e = p * p * (3 - 2 * p), z = c === 1 ? 1.65 - .25 * e : 1.0 + .08 * e, px = c === 1 ? (e - .5) * 3 : (.5 - e) * 1.5;
  try { drawMedia(g, m.el, m.sw, m.sh, W, H, 'cover', z, px, 0); } catch (x) { }
  g.globalCompositeOperation = 'soft-light'; g.globalAlpha = .85; g.drawImage(oc, 0, 0);
  g.globalCompositeOperation = 'screen'; g.globalAlpha = .4; g.drawImage(oc, 0, 0); g.restore();
  if (c === 2 && title) { g.save(); g.fillStyle = 'rgba(0,0,0,' + (.35 * Math.min(1, p * 3)) + ')'; g.fillRect(0, H * .4, W, H * .2); g.restore(); g.save(); g.globalAlpha = Math.min(1, p * 3); oText(g, W, H, title, H * .5, .085, '#fff'); g.restore(); }
  const d = Math.min(p, 1 - p); if (d < .08) { g.fillStyle = 'rgba(0,0,0,' + ((.08 - d) / .08 * .6) + ')'; g.fillRect(0, 0, W, H); }
}
function openMedia(plan) { if (plan._om) return plan._om; const sg = plan.segs || [], a = sg[0], b = sg.find(s => a && s.clip !== a.clip) || sg[Math.floor(sg.length / 2)] || a;
  plan._om = [b, a].filter(Boolean).map(s => ({ el: s.el, sw: s.sw, sh: s.sh })); return plan._om; }
