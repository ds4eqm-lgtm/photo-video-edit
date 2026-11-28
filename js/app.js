/* 사진·동영상 자동 편집 - 화면 동작 */
'use strict';
const VER = APP_VER, ICON_V = '06', OFFICIAL = 'https://ds4eqm-lgtm.github.io/photo-video-edit/', APPNAME = '사진·동영상 자동 편집';
const APK_URL = OFFICIAL.replace('ds4eqm-lgtm.github.io/photo-video-edit/', 'github.com/ds4eqm-lgtm/photo-video-edit/raw/main/download/photo-video-edit.apk');
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const UA = navigator.userAgent, AND = /Android/i.test(UA), IOS = /iPhone|iPad|iPod/i.test(UA) || (/Macintosh/.test(UA) && navigator.maxTouchPoints > 1);
const WINPC = /Windows NT/.test(UA) && !AND, MAC = /Macintosh|Mac OS X/.test(UA) && !IOS, KAKAO = /KAKAOTALK/i.test(UA);
const INAPP = /KAKAOTALK|NAVER\(|NAVER\b|Line\/|BAND\/|FB_IAB|FBAN|Instagram|DaumApps|flow/i.test(UA);
const PLAIN_CHROME = /Chrome\//.test(UA) && !/Edg\/|OPR\/|Whale\/|SamsungBrowser|YaBrowser|Vivaldi/.test(UA);
const APP = window.PVEApp || null; // 안드로이드 앱판 안에서 열렸을 때
const LIVE = location.href.indexOf(OFFICIAL) === 0;
const STANDALONE = !!APP || matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
function lsG(k) { try { return localStorage.getItem('pve_' + k); } catch (e) { return null; } }
function lsS(k, v) { try { localStorage.setItem('pve_' + k, v); } catch (e) { } }
function ld(k, d) { try { const v = lsG(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }
function sv(k, v) { lsS(k, JSON.stringify(v)); }
const today = () => new Date().toISOString().slice(0, 10);

/* ---------- 안내 띠 (읽을 시간만큼, 닫기) ---------- */
function toast(t, ms) { const e = $('#toast'); e.innerHTML = '<span></span><button>닫기</button>'; e.firstChild.textContent = t; e.lastChild.onclick = () => e.style.display = 'none'; e.style.display = 'flex';
  clearTimeout(toast.t); toast.t = setTimeout(() => e.style.display = 'none', Math.max(ms || 0, 6000, t.length / 7 * 1000)); }

/* ---------- 단추 설명 (처음 누를 때 하루 한 번, 닫기 전까지, 끌어 옮기면 고정) ---------- */
let tipSeen = ld('tipSeen', {}), tipPos = ld('tipPos', null);
function showTip(title, text) {
  if (lsG('tipOff') === today()) return;
  $('#tipT').textContent = title; $('#tipD').textContent = text; const t = $('#tip'); t.style.display = 'block';
  if (tipPos) { t.style.left = tipPos.x + 'px'; t.style.top = tipPos.y + 'px'; t.style.right = 'auto'; t.style.bottom = 'auto'; }
}
$('#tipX').onclick = () => $('#tip').style.display = 'none';
$('#tipNo').onclick = () => { lsS('tipOff', today()); $('#tip').style.display = 'none'; toast('오늘은 단추 설명을 띄우지 않습니다'); };
$('#tipCp').onclick = () => copyText($('#tipT').textContent + '\n' + $('#tipD').textContent, '설명을 복사했습니다');
(function drag() { const t = $('#tip'); let sx, sy, ox, oy, on = false;
  t.addEventListener('pointerdown', e => { if (e.target.tagName === 'BUTTON') return; on = true; const r = t.getBoundingClientRect(); sx = e.clientX; sy = e.clientY; ox = r.left; oy = r.top; try { t.setPointerCapture(e.pointerId); } catch (x) { } });
  t.addEventListener('pointermove', e => { if (!on) return; const x = ox + e.clientX - sx, y = oy + e.clientY - sy; t.style.left = x + 'px'; t.style.top = y + 'px'; t.style.right = 'auto'; t.style.bottom = 'auto'; });
  t.addEventListener('pointerup', () => { if (!on) return; on = false; const r = t.getBoundingClientRect(); tipPos = { x: Math.max(0, r.left), y: Math.max(0, r.top) }; sv('tipPos', tipPos); }); })();
document.addEventListener('click', e => { const b = e.target.closest('[data-tip]'); if (!b) return; const k = b.id || b.dataset.tab || b.textContent.trim().slice(0, 20);
  if (tipSeen[k] === today()) return; tipSeen[k] = today(); sv('tipSeen', tipSeen); showTip(b.textContent.trim().replace(/\s+/g, ' ').slice(0, 30), b.dataset.tip); }, true);

/* ---------- 지금 하는 일 (이름 + 단계 + 막대 + %) ---------- */
const JOB = { name: '', stage: '', pct: 0, next: '', t0: 0 };
function job(name, stage, pct, next) { if (name != null) { if (name !== JOB.name) JOB.t0 = Date.now(); JOB.name = name; } if (stage != null) JOB.stage = stage; if (pct != null) JOB.pct = pct; if (next != null) JOB.next = next; drawJob(); }
function drawJob() {
  const n = JOB.name;
  $('#jobT').textContent = n ? '지금 하는 일: ' + n + (JOB.stage ? ' · 지금 단계: ' + JOB.stage : '') : '지금 하는 일: 없음 (기다리는 중)';
  const p = Math.max(0, Math.min(100, JOB.pct || 0)); $('#jobP').textContent = (n ? p.toFixed(p < 100 && p % 1 ? 1 : 0) : 0) + '%'; $('#jobB').style.width = (n ? p : 0) + '%';
  const q = queue.length ? ' · 끝나면 이어서: ' + queue.map(j => j.label).join(', ') : (JOB.next ? ' · 끝나면 이어서: ' + JOB.next : '');
  $('#jobS').textContent = n ? Math.round((Date.now() - JOB.t0) / 1000) + '초 지남' + (ctl && ctl.paused ? ' · 잠깐 멈춤' : ' · 동작 중') + q : '사진·동영상을 골라 [자동으로 만들기]를 누르세요';
  $('#jobBtns').style.display = ctl && !ctl.done ? 'flex' : 'none'; $('#jPause').textContent = ctl && ctl.paused ? '▶ 이어서 만들기' : '⏸ 잠깐 멈춤';
}
setInterval(() => { if (JOB.name) drawJob(); }, 1000);
function idle() { JOB.name = ''; JOB.stage = ''; JOB.pct = 0; JOB.next = ''; drawJob(); }

/* ---------- 상태 ---------- */
const DEF = {
  video: { tone: 0, q: 'np', ar: '9:16', fit: 'blur', vs: 0, lo: 2, mu: 18, cap: 8, mvol: '0.7', len: 'auto', osnd: '0.35', thumbAt: 'auto', slowMode: 'off', slowLen: '1', slowRate: '0.33', seed: 1 },
  photo: { tone: 0, q: 'np', ar: 'orig', fit: 'blur', vs: 2, lo: 9, mu: 0, cap: 4, mvol: '0.7', per: '3', kb: 'normal', pout: 'both', wm: '1', seed: 1 },
};
let S = ld('set', null) || {}; for (const k of ['video', 'photo']) S[k] = Object.assign({}, DEF[k], S[k] || {});
let SHARED = Object.assign({ shop: '', kw: '', place: '', name: '' }, ld('shared', {}));
let TAB = (location.hash || '').replace('#', '') === 'photo' || new URLSearchParams(location.search).get('app') === 'photo' ? 'photo' : 'video';
const ITEMS = { video: [], photo: [] };
const RESULT = { video: null, photo: null };
let ctl = null, AC = null, queue = [];
const saveSet = () => { sv('set', S); sv('shared', SHARED); };

/* ---------- 고르는 칸 채우기 ---------- */
function fillSel(id, list, valFn, txtFn) { const s = $('#' + id); s.innerHTML = list.map((x, i) => '<option value="' + esc(valFn(x, i)) + '">' + esc(txtFn(x, i)) + '</option>').join(''); }
fillSel('tone', TONES, (x, i) => i, x => x[0]);
fillSel('vs', VSTYLES, (x, i) => i, (x, i) => (i + 1) + '. ' + x[0]);
fillSel('lo', LOOKS, (x, i) => i, (x, i) => (i + 1) + '. ' + x[0]);
fillSel('mu', MUSIC, (x, i) => i, (x, i) => (i + 1) + '. ' + x[0]);
fillSel('cap', CAPS, (x, i) => i, (x, i) => (i + 1) + '. ' + x[0]);
fillSel('q', QUALITY, x => x.id, x => x.n);
fillSel('ar', ASPECT, x => x.id, x => x.n);
fillSel('fit', FIT, x => x.id, x => x.n);
fillSel('slowMode', SLOW_MODE, x => x[0], x => x[1]);
fillSel('slowLen', SLOW_LEN, x => x[0], x => x[1]);
fillSel('slowRate', SLOW_RATE, x => x[0], x => x[1]);
const TAB_FIELDS = ['tone', 'q', 'ar', 'fit', 'vs', 'lo', 'mu', 'cap', 'mvol', 'len', 'osnd', 'thumbAt', 'slowMode', 'slowLen', 'slowRate', 'per', 'kb', 'pout', 'wm'];
function showTab() {
  $$('nav.tabs button').forEach(b => b.classList.toggle('on', b.dataset.tab === TAB));
  $$('.v-only').forEach(e => e.classList.toggle('hide', TAB !== 'video')); $$('.p-only').forEach(e => e.classList.toggle('hide', TAB !== 'photo'));
  const T = S[TAB]; for (const f of TAB_FIELDS) { const e = $('#' + f); if (e && T[f] != null) e.value = String(T[f]); }
  $('#shop').value = SHARED.shop; $('#kw').value = SHARED.kw; $('#place').value = SHARED.place; $('#myName').value = SHARED.name;
  $('#pickT').textContent = TAB === 'video' ? '＋ 동영상 고르기 (여러 개)' : '＋ 사진 고르기 (여러 장)';
  $('#fileIn').accept = TAB === 'video' ? 'video/*' : 'image/*';
  drawItems(); showResult(); preview();
  try { history.replaceState(null, '', location.pathname + location.search + '#' + TAB); } catch (e) { }
}
for (const f of TAB_FIELDS) { const e = $('#' + f); if (!e) continue; e.addEventListener('change', () => { S[TAB][f] = e.value;
  if (f === 'vs') { const v = VSTYLES[+e.value][1]; S[TAB].mu = v.mu; S[TAB].lo = v.lo; S[TAB].cap = v.cap; $('#mu').value = v.mu; $('#lo').value = v.lo; $('#cap').value = v.cap; toast('어울리는 음악·화질 스타일·문구 스타일도 함께 골랐습니다. 따로 바꿔도 됩니다.'); }
  saveSet(); preview(); }); }
for (const f of ['shop', 'kw', 'place']) $('#' + f).addEventListener('input', e => { SHARED[f] = e.target.value; saveSet(); if (f !== 'place') preview(); });
$('#myName').addEventListener('change', e => { SHARED.name = e.target.value.trim(); saveSet(); beat(); });
$$('nav.tabs button').forEach(b => b.addEventListener('click', () => { TAB = b.dataset.tab; showTab(); }));

/* ---------- 갤러리에서 고르기 ---------- */
$('#fileIn').addEventListener('change', async e => { const files = [...e.target.files]; e.target.value = ''; if (!files.length) return; await addFiles(files, TAB); });
async function addFiles(files, tab) {
  const list = ITEMS[tab], name0 = '고른 ' + (tab === 'video' ? '동영상' : '사진') + ' 불러오기';
  const wasBusy = !!ctl; if (!wasBusy) job(name0, '0 / ' + files.length, 0);
  let n = 0, bad = 0;
  for (const f of files) {
    const it = { id: Math.random().toString(36).slice(2), kind: tab === 'video' ? 'video' : 'image', file: f, name: f.name, url: URL.createObjectURL(f), cap: '', slow: false, slowAt: 50 };
    try { if (it.kind === 'video') await loadVideo(it); else await loadImage(it); list.push(it); }
    catch (x) { bad++; URL.revokeObjectURL(it.url); }
    n++; if (!wasBusy) job(name0, n + ' / ' + files.length, n / files.length * 100);
    if (tab === TAB) drawItems();
  }
  if (!wasBusy) idle();
  if (bad) toast(bad + '개는 이 브라우저가 열 수 없는 형식이라 뺐습니다 (예: 아이폰 HEIC 사진을 안드로이드에서 열 때). 원본은 그대로입니다.', 9000);
  preview();
}
function loadVideo(it) { return new Promise((res, rej) => { const v = document.createElement('video'); v.muted = true; v.playsInline = true; v.setAttribute('playsinline', ''); v.preload = 'auto'; v.crossOrigin = 'anonymous'; v.src = it.url;
  const to = setTimeout(() => rej(new Error('timeout')), 20000);
  v.onloadedmetadata = () => { it.dur = isFinite(v.duration) ? v.duration : 0; it.sw = v.videoWidth; it.sh = v.videoHeight; const tt = Math.min(1, it.dur / 3); v.onseeked = () => { clearTimeout(to); v.onseeked = null; it.thumb = snapThumb(v, it.sw, it.sh); it.el = v; res(); }; try { v.currentTime = tt; } catch (e) { v.onseeked(); } };
  v.onerror = () => { clearTimeout(to); rej(new Error('err')); }; }); }
function loadImage(it) { return new Promise((res, rej) => { const im = new Image(); im.decoding = 'async'; im.onload = () => { it.sw = im.naturalWidth; it.sh = im.naturalHeight; it.el = im; it.thumb = snapThumb(im, it.sw, it.sh); res(); }; im.onerror = () => rej(new Error('img')); im.src = it.url; }); }
function snapThumb(el, sw, sh) { const c = mkCanvas(240, 240), g = c.getContext('2d'); const s = Math.max(240 / sw, 240 / sh); try { g.drawImage(el, (240 - sw * s) / 2, (240 - sh * s) / 2, sw * s, sh * s); } catch (e) { } return c.toDataURL('image/jpeg', .7); }
function fmtT(s) { s = Math.round(s || 0); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); }
function drawItems() {
  const list = ITEMS[TAB], box = $('#items');
  box.innerHTML = list.map((it, i) => '<div class="it" data-id="' + it.id + '"><img src="' + it.thumb + '" alt=""><span class="no">' + (i + 1) + '</span>' + (it.kind === 'video' ? '<span class="du">' + fmtT(it.dur) + '</span>' : '') +
    '<div class="b"><button data-a="l" title="앞으로">◀</button><button data-a="r" title="뒤로">▶</button><button data-a="x" title="목록에서 빼기">✕</button></div>' +
    '<input type="text" data-a="c" placeholder="이 장면 문구 (비우면 키워드)" value="' + esc(it.cap) + '">' +
    (it.kind === 'video' ? '<div class="sl"><label><input type="checkbox" data-a="s"' + (it.slow ? ' checked' : '') + '> 이 영상 슬로우</label>' + (it.slow ? '<div>슬로우 위치 ' + it.slowAt + '%</div><input type="range" min="0" max="100" value="' + it.slowAt + '" data-a="p">' : '') + '</div>' : '') + '</div>').join('') +
    (list.length ? '' : '<div class="note">아직 고른 것이 없습니다.</div>');
  box.querySelectorAll('.it').forEach(el => { const id = el.dataset.id, i = list.findIndex(x => x.id === id), it = list[i];
    el.querySelectorAll('[data-a]').forEach(b => { const a = b.dataset.a;
      if (a === 'l') b.onclick = () => { if (i > 0) { [list[i - 1], list[i]] = [list[i], list[i - 1]]; drawItems(); preview(); } };
      if (a === 'r') b.onclick = () => { if (i < list.length - 1) { [list[i + 1], list[i]] = [list[i], list[i + 1]]; drawItems(); preview(); } };
      if (a === 'x') b.onclick = () => { list.splice(i, 1); drawItems(); preview(); toast('목록에서만 뺐습니다. 갤러리의 원본은 그대로입니다.'); };
      if (a === 'c') b.oninput = () => { it.cap = b.value; };
      if (a === 's') b.onchange = () => { it.slow = b.checked; if (b.checked && S.video.slowMode === 'off') { S.video.slowMode = 'pick'; $('#slowMode').value = 'pick'; saveSet(); toast('슬로우를 "내가 고른 영상만"으로 바꿨습니다'); } drawItems(); };
      if (a === 'p') b.onchange = () => { it.slowAt = +b.value; drawItems(); }; }); });
}

/* ---------- 미리 보기 ---------- */
function outSize(T, first) {
  const Q = QUALITY.find(q => q.id === T.q) || QUALITY[0], A = ASPECT.find(a => a.id === T.ar) || ASPECT[0];
  let w = A.w, h = A.h; if (!w) { w = first ? first.sw : 9; h = first ? first.sh : 16; }
  const area = Q.long * Q.long * 9 / 16, W = Math.sqrt(area * w / h), H = Math.sqrt(area * h / w);
  const ev = x => Math.max(2, Math.round(x / 2) * 2); return { W: ev(Math.min(W, Q.long)), H: ev(Math.min(H, Q.long)), Q };
}
let pvT = 0;
function preview() { clearTimeout(pvT); pvT = setTimeout(() => { const T = S[TAB], first = ITEMS[TAB][0], { W, H } = outSize(T, first), s = 420 / Math.max(W, H), w = Math.round(W * s), h = Math.round(H * s), c = $('#pv');
  c.width = w; c.height = h; const g = c.getContext('2d'); g.fillStyle = '#333'; g.fillRect(0, 0, w, h);
  const L = LOOKS[+T.lo][1], cap = CAPS[+T.cap][1], VS = VSTYLES[+T.vs][1], kws = splitKw(SHARED.kw), tone = TONES[+T.tone][1];
  const text = (first && first.cap) || (kws[0] ? tone(kws[0]) : (SHARED.shop || '문구 예시: 직접 뽑은 면'));
  if (first) { g.filter = lookFilter(L); drawMedia(g, first.el, first.sw, first.sh, w, h, T.fit); g.filter = 'none'; }
  else { const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#7a4b2a'); gr.addColorStop(1, '#2a1a10'); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(255,255,255,.6)'; g.font = '700 16px "Noto Sans KR"'; g.textAlign = 'center'; g.fillText('사진·동영상을 고르면 여기에 보입니다', w / 2, h * .4); }
  applyLook(g, w, h, L, 1, false); drawFx(g, w, h, VS.fx, 1.6, 10); drawBars(g, w, h, Math.max(L.bars || 0, VS.ti === 'cinema' ? .07 : 0));
  drawCaption(g, w, h, text, Object.assign({}, cap, { an: 'none' }), 9, 9, 1); }, 120); }
if (document.fonts && document.fonts.ready) document.fonts.ready.then(preview);
const splitKw = s => String(s || '').split(/[,\n，、]+/).map(x => x.trim()).filter(Boolean);

/* ---------- 음악 듣기 ---------- */
function getAC() { if (!AC) { const C = window.AudioContext || window.webkitAudioContext; if (C) AC = new C(); } if (AC && AC.state === 'suspended') AC.resume(); return AC; }
let playing = null;
$('#bPlay').onclick = async () => { const ac = getAC(); if (!ac) { toast('이 브라우저는 소리 만들기를 지원하지 않습니다'); return; }
  if (playing) { try { playing.stop(); } catch (e) { } playing = null; $('#bPlay').textContent = '▶ 듣기'; return; }
  const T = S[TAB], st = MUSIC[+T.mu]; $('#bPlay').textContent = '만드는 중…';
  try { const buf = await makeMusic(st, 10, T.seed || 1); const s = ac.createBufferSource(); s.buffer = buf; s.connect(ac.destination); s.start(); playing = s; $('#bPlay').textContent = '■ 그만';
    s.onended = () => { if (playing === s) { playing = null; $('#bPlay').textContent = '▶ 듣기'; } }; }
  catch (e) { $('#bPlay').textContent = '▶ 듣기'; toast('음악을 만들지 못했습니다: ' + e.message); } };
$('#bSeed').onclick = () => { S[TAB].seed = (S[TAB].seed || 1) + 1; saveSet(); toast('같은 스타일의 다른 곡 (' + S[TAB].seed + '번째)으로 바꿨습니다. [▶ 듣기]로 들어 보세요'); };

/* ---------- 자동 편집 계획 ---------- */
function planVideo(items, T, W, H) {
  const VS = VSTYLES[+T.vs][1], maxCut = Math.max(1.5, Math.min(8, 3.6 * VS.pace)), rate = +T.slowRate, sLen = +T.slowLen, mode = T.slowMode, n = items.length;
  const isSlow = i => mode === 'each' || mode === 'all' || (mode === 'first' && i === 0) || (mode === 'last' && i === n - 1) || (mode === 'pick' && items[i].slow);
  const durs = items.map(it => Math.max(.3, it.dur || 0));
  const caps = durs.map((d, i) => mode === 'all' ? d / rate : isSlow(i) ? d + Math.min(sLen, d * .7) * (1 / rate - 1) : d);
  const sumCap = caps.reduce((a, b) => a + b, 0), extra = VS.ti === 'cinema' ? 7.7 : 0; // 영화관 오프닝·엔딩도 완성 길이 안에 넣는다
  const target = T.len === 'full' ? sumCap : Math.min(sumCap, Math.max(5, (T.len === 'auto' ? 60 : +T.len) - extra));
  // 물 채우듯 나누기: 짧은 영상은 전부, 남는 시간은 긴 영상에 고르게
  const alloc = caps.map(() => 0); let left = target, open = caps.map((c, i) => i);
  while (open.length && left > 1e-6) { const share = left / open.length; const nx = []; for (const i of open) { const room = caps[i] - alloc[i]; if (room <= share) { alloc[i] += room; left -= room; } else nx.push(i); }
    if (nx.length === open.length) { for (const i of nx) { alloc[i] += share; } left = 0; } open = nx; }
  const cutsFrom = (a, b, amount, r, clip, out) => { const len = b - a; if (amount <= .05 || len <= .05) return; const src = amount * r;
    if (src >= len - .05) { out.push({ start: a, src: len, rate: r, clip }); return; }
    const k = Math.max(1, Math.ceil(amount / maxCut)), each = src / k, gap = (len - src) / (k + 1);
    for (let j = 0; j < k; j++) out.push({ start: a + gap * (j + 1) + each * j, src: each, rate: r, clip }); };
  const segs = [];
  items.forEach((it, i) => { const d = durs[i], a = alloc[i]; if (a <= .05) return; const out = [];
    if (mode === 'all') cutsFrom(0, d, a, rate, i, out);
    else if (isSlow(i)) { let Ls = Math.min(sLen, d * .7), sOut = Ls / rate; if (a <= sOut) { Ls = a * rate; sOut = a; }
      const pos = mode === 'pick' ? it.slowAt / 100 : mode === 'last' ? 1 : .5; const ss = Math.max(0, Math.min(d - Ls, pos * d - Ls / 2));
      const normal = a - sOut, before = ss, after = d - (ss + Ls), tot = before + after || 1;
      cutsFrom(0, ss, normal * before / tot, 1, i, out); out.push({ start: ss, src: Ls, rate, clip: i, slow: true }); cutsFrom(ss + Ls, d, normal * after / tot, 1, i, out); }
    else cutsFrom(0, d, a, 1, i, out);
    out.sort((x, y) => x.start - y.start).forEach(c => segs.push(Object.assign(c, { kind: 'video', el: it.el, sw: it.sw, sh: it.sh, dur: c.src / c.rate }))); });
  return finishPlan(segs, VS, W, H);
}
function planPhotos(items, T, W, H) {
  const VS = VSTYLES[+T.vs][1], per = +T.per, amp = T.kb === 'none' ? 0 : T.kb === 'vslow' ? .03 : T.kb === 'slow' ? .06 : .12;
  const segs = items.map((it, i) => ({ kind: 'image', el: it.el, sw: it.sw, sh: it.sh, start: 0, src: per, rate: 1, dur: per, clip: i,
    kb: { z0: i % 2 ? 1 + amp : 1, z1: i % 2 ? 1 : 1 + amp, px: amp ? (i % 3 - 1) * .6 : 0, py: amp ? ((i + 1) % 3 - 1) * .4 : 0 } }));
  return finishPlan(segs, VS, W, H);
}
function finishPlan(segs, VS, W, H) {
  const intro = VS.ti === 'cinema' ? 3.2 : 0, outro = VS.ti === 'cinema' ? 4.5 : 0; let t = intro;
  segs.forEach(s => { s.t0 = t; t += s.dur; });
  return { W, H, segs, intro, outro, body: t - intro, total: t + outro, caps: [] };
}
function buildCaps(plan, items, T) {
  const VS = VSTYLES[+T.vs][1], shop = SHARED.shop.trim(), kws = splitKw(SHARED.kw), tone = TONES[+T.tone][1];
  const bodyStart = plan.intro, bodyEnd = plan.intro + plan.body, caps = [];
  let titleEnd = bodyStart;
  if (shop && VS.ti !== 'cinema') { titleEnd = bodyStart + Math.min(3, plan.body * .3); caps.push({ t0: bodyStart + .1, t1: titleEnd, text: shop, kind: 'title' }); }
  const outroStart = shop && VS.ti !== 'cinema' && plan.body > 6 ? bodyEnd - Math.min(2.6, plan.body * .22) : bodyEnd;
  const spans = []; plan.segs.forEach(s => { const l = spans[spans.length - 1]; if (l && l.clip === s.clip) l.t1 = s.t0 + s.dur; else spans.push({ clip: s.clip, t0: s.t0, t1: s.t0 + s.dur }); });
  let k = 0;
  for (const sp of spans) { const it = items[sp.clip]; const a = Math.max(sp.t0, titleEnd), b = Math.min(sp.t1, outroStart); if (b - a < 1.1) continue;
    const text = (it && it.cap && it.cap.trim()) || (kws.length ? tone(kws[k++ % kws.length]) : ''); if (!text) continue;
    caps.push({ t0: a + .15, t1: b - .1, text, kind: 'kw' }); }
  if (outroStart < bodyEnd) caps.push({ t0: outroStart, t1: bodyEnd, text: shop, sub: '네이버에서 「' + shop + '」 검색', kind: 'outro' });
  plan.caps = caps;
}
function creditLines(T) { const shop = SHARED.shop.trim(), kws = splitKw(SHARED.kw), L = ['#' + (shop || '오늘의 기록')];
  if (kws.length) L.push('메뉴|' + kws.slice(0, 4).join(' · ')); if (shop) L.push('장소|' + shop); if (SHARED.name) L.push('촬영|' + SHARED.name);
  if (+T.mvol > 0) L.push('음악|' + MUSIC[+T.mu][0] + ' (자동으로 만든 음악)'); L.push('편집|' + APPNAME); L.push('#끝'); return L; }
function descText(T, kind) { const shop = SHARED.shop.trim(), kws = splitKw(SHARED.kw);
  const tags = [shop, ...kws].filter(Boolean).map(x => '#' + x.replace(/\s+/g, '')); tags.push('#맛집', '#맛집추천');
  const head = shop ? (kind === 'video' ? '오늘 다녀온 ' + shop + ' 영상입니다!' : '오늘 다녀온 ' + shop + ' 사진입니다!') : '오늘의 기록입니다!';
  return head + (kws.length ? '\n' + kws.join(', ') : '') + '\n' + [...new Set(tags)].join(' '); }

/* ---------- 만들기 (누르면 바로, 하던 일이 있으면 그 뒤에 저절로 이어서) ---------- */
$('#bMake').onclick = () => {
  const tab = TAB, list = ITEMS[tab].slice();
  if (!list.length) { toast(tab === 'video' ? '먼저 [＋ 동영상 고르기]로 동영상을 골라 주세요' : '먼저 [＋ 사진 고르기]로 사진을 골라 주세요'); return; }
  const ac = getAC(); // 누르는 순간 소리 장치를 켜 둔다 (아이폰은 이때만 허락됨)
  if (tab === 'video') for (const it of list) { const v = it.el; if (v && !v._unlocked) { v._unlocked = true; v.muted = false; const p = v.play(); if (p && p.then) p.then(() => v.pause()).catch(() => { v.muted = true; }); else v.pause(); } }
  const j = { tab, list, T: Object.assign({}, S[tab]), label: tab === 'video' ? '동영상 편집 만들기' : '사진 편집 만들기' };
  if (ctl && !ctl.done) { queue.push(j); drawJob(); toast('지금 만드는 것이 끝나면 바로 이어서 저절로 만듭니다. 기다리지 않으셔도 됩니다.'); return; }
  runJob(j);
};
$('#jPause').onclick = () => { if (!ctl) return; ctl.paused = !ctl.paused; if (APP && APP.keepScreen) APP.keepScreen(!ctl.paused); drawJob(); };
$('#jStop').onclick = () => { if (!ctl) return; ctl.stop = true; ctl.paused = false; toast('만들기를 그만둡니다. 원본은 그대로입니다.'); };
document.addEventListener('visibilitychange', () => { if (!ctl || ctl.done || !ctl.recording) return;
  if (document.hidden && !ctl.paused) { ctl.paused = true; ctl.autoPaused = true; drawJob(); }
  else if (!document.hidden && ctl.autoPaused) { ctl.autoPaused = false; ctl.paused = false; drawJob(); toast('화면이 다시 켜져서 이어서 만듭니다'); } });
let wakeLock = null;
async function keepAwake(on) { try { if (APP && APP.keepScreen) APP.keepScreen(!!on); if (on && navigator.wakeLock) wakeLock = await navigator.wakeLock.request('screen'); else if (!on && wakeLock) { wakeLock.release(); wakeLock = null; } } catch (e) { } }
async function loadFonts(capSt) { if (!document.fonts) return; const fams = new Set([capSt.f, 'Noto Sans KR', 'Nanum Myeongjo', 'Nanum Pen Script', 'Nanum Gothic Coding']); const sample = '가나다 맛집 ABC 123';
  await Promise.race([Promise.all([...fams].map(f => document.fonts.load('700 40px "' + f + '"', sample).catch(() => { }))), new Promise(r => setTimeout(r, 4000))]); }

async function runJob(j) {
  const { tab, list, T } = j, label = j.label; ctl = { paused: false, stop: false, done: false }; drawJob();
  await keepAwake(true);
  const stamp = new Date(), ymd = stamp.getFullYear() + String(stamp.getMonth() + 1).padStart(2, '0') + String(stamp.getDate()).padStart(2, '0') + '_' + String(stamp.getHours()).padStart(2, '0') + String(stamp.getMinutes()).padStart(2, '0');
  const base = (SHARED.shop.trim() || '자동편집').replace(/[\\/:*?"<>|]/g, '') + '_' + ymd, Q = QUALITY.find(q => q.id === T.q) || QUALITY[0];
  const out = { tab, files: [], video: null, thumb: null, photos: [], desc: descText(T, tab === 'video' ? 'video' : 'photo'), note: '' };
  try {
    const cap = CAPS[+T.cap][1], look = LOOKS[+T.lo][1], vs = VSTYLES[+T.vs][1];
    job(label, '글꼴 준비', 1); await loadFonts(cap);
    const wantVideo = tab === 'video' || T.pout !== 'photos', wantPhotos = tab === 'photo' && T.pout !== 'video';
    if (wantPhotos) {
      for (let i = 0; i < list.length; i++) { if (ctl.stop) break; const it = list[i];
        job(label, '꾸민 사진 ' + (i + 1) + ' / ' + list.length, (i / list.length) * (wantVideo ? 20 : 95));
        let W, H; if (T.ar === 'orig') { const s = Math.min(1, Q.plong / Math.max(it.sw, it.sh)); W = Math.round(it.sw * s); H = Math.round(it.sh * s); }
        else { const A = ASPECT.find(a => a.id === T.ar); if (A.w >= A.h) { W = Q.plong; H = Math.round(Q.plong * A.h / A.w); } else { H = Q.plong; W = Math.round(Q.plong * A.w / A.h); } }
        const kws = splitKw(SHARED.kw), text = it.cap.trim() || (kws.length ? TONES[+T.tone][1](kws[i % kws.length]) : (i === 0 ? SHARED.shop.trim() : ''));
        const c = decoratePhoto(it.el, it.sw, it.sh, W, H, T.fit, look, text, cap, T.wm === '1' ? SHARED.shop.trim() : '');
        const blob = await new Promise(r => c.toBlob(r, 'image/jpeg', Q.pq));
        out.photos.push({ blob, name: base + '_사진' + String(i + 1).padStart(2, '0') + '.jpg', url: URL.createObjectURL(blob) });
        await new Promise(r => setTimeout(r, 0)); }
    }
    if (wantVideo && !ctl.stop) {
      const { W, H } = outSize(T, list[0]);
      const plan = tab === 'video' ? planVideo(list, T, W, H) : planPhotos(list, T, W, H);
      buildCaps(plan, list, T);
      const p0 = wantPhotos ? 20 : 3;
      let musicBuf = null;
      if (+T.mvol > 0) { job(label, '음악 만들기 (' + MUSIC[+T.mu][0] + ', 저작권 걱정 없는 자체 음악)', p0); const L = Math.min(plan.total, 240); musicBuf = await makeMusic(MUSIC[+T.mu], L, T.seed || 1, 44100); }
      const live = $('#live'); live.style.display = 'block';
      const mime = pickMime();
      ctl.recording = true;
      const r = await recordPlan(plan, { fit: T.fit, look, vs, cap, title: SHARED.shop.trim() || '오늘의 기록', sub: splitKw(SHARED.kw).slice(0, 3).join(' · '), credits: creditLines(T),
        musicBuf, musicVol: +T.mvol, origVol: tab === 'video' ? +T.osnd : 0, br: Q.br, mime, thumbAt: T.thumbAt || 'auto' },
        Object.assign(ctl, { onProg: (f, si) => { const seg = plan.segs[si]; const st = si < 0 ? '영화관 오프닝' : si >= plan.segs.length ? '엔딩 크레딧' : (seg ? (seg.clip + 1) + '번째 ' + (tab === 'video' ? '영상' : '사진') + (seg.slow || seg.rate < 1 ? ' (슬로우)' : '') + ' / 전체 ' + list.length : '');
          job(label, st + ' · ' + Math.round(f * plan.total) + '초 / ' + Math.round(plan.total) + '초', p0 + f * (95 - p0)); } }), AC, live);
      ctl.recording = false; live.style.display = 'none';
      if (r) { const name = base + (tab === 'video' ? '_동영상' : '_사진영상') + '_' + Q.id + '.' + r.ext; out.video = { blob: r.blob, name, url: URL.createObjectURL(r.blob), mime: r.mime, dur: plan.total, W, H };
        if (r.ext !== 'mp4') out.note = '이 브라우저는 MP4로 저장하지 못해 WebM으로 저장했습니다. 크롬(최신)·엣지·모바일 폰 앱판에서 만들면 MP4로 저장됩니다.';
        job(label, '썸네일 만들기', 97); const th = makeThumb(r.thumb, W, H, SHARED.shop.trim(), splitKw(SHARED.kw)[0] || '', cap); const tb = await new Promise(rr => th.toBlob(rr, 'image/jpeg', .92));
        out.thumb = { blob: tb, name: base + '_썸네일.jpg', url: URL.createObjectURL(tb) }; }
    }
    if (ctl.stop) { toast('만들기를 그만뒀습니다. 원본은 그대로입니다.'); }
    else { job(label, '끝', 100); RESULT[tab] = out; if (TAB !== tab) { TAB = tab; showTab(); } else showResult(); toast('다 만들었습니다! 아래 ⑥에서 저장하거나 보내 주세요.' + (out.note ? ' ' + out.note : ''), 9000); try { $('#out').scrollIntoView({ behavior: 'smooth' }); } catch (e) { } }
  } catch (e) { console.error(e); toast('만들지 못했습니다: ' + (e && e.message || e) + ' · 원본은 그대로입니다.', 12000); }
  ctl.done = true; ctl = null; await keepAwake(false); idle();
  if (queue.length) { const nx = queue.shift(); setTimeout(() => runJob(nx), 300); }
  else if (pendingUpd) setTimeout(() => doUpdate(pendingUpd), 1500);
}

/* ---------- 결과 ---------- */
function showResult() {
  const r = RESULT[TAB], box = $('#out'); if (!r) { box.classList.add('hide'); return; } box.classList.remove('hide');
  let h = '';
  if (r.video) h += '<video controls playsinline src="' + r.video.url + '"></video><div class="note">' + esc(r.video.name) + ' · ' + r.video.W + '×' + r.video.H + ' · ' + fmtT(r.video.dur) + ' · ' + (r.video.blob.size / 1048576).toFixed(1) + 'MB' + (r.note ? '<br>' + esc(r.note) : '') + '</div>';
  if (r.thumb) h += '<img class="th" src="' + r.thumb.url + '" alt="썸네일"><div class="note">썸네일: ' + esc(r.thumb.name) + '</div>';
  if (r.photos.length) h += '<div class="note">꾸민 사진 ' + r.photos.length + '장</div><div class="pgrid">' + r.photos.map(p => '<img src="' + p.url + '" alt="">').join('') + '</div>';
  $('#res').innerHTML = h; $('#desc').value = r.desc;
}
const allFiles = r => [r.video, r.thumb, ...r.photos].filter(Boolean);
function copyText(t, msg) { const done = () => toast(msg || '복사했습니다');
  if (APP && APP.copy) { try { APP.copy(t); done(); return; } catch (e) { } }
  if (navigator.clipboard && window.isSecureContext) { navigator.clipboard.writeText(t).then(done, () => copyOld(t) ? done() : toast('복사가 막혀 있습니다. 글을 길게 눌러 복사해 주세요')); return; }
  copyOld(t) ? done() : toast('복사가 막혀 있습니다. 글을 길게 눌러 복사해 주세요'); }
function copyOld(t) { try { const a = document.createElement('textarea'); a.value = t; a.setAttribute('readonly', ''); a.style.cssText = 'position:fixed;top:0;left:0;opacity:0'; document.body.appendChild(a); a.select(); a.setSelectionRange(0, t.length); const ok = document.execCommand('copy'); a.remove(); return ok; } catch (e) { return false; } }
function dl(blob, name) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 8000); }
/* 앱판: 큰 파일을 조각내어 넘겨 갤러리에 저장 */
async function appSave(f) { const id = APP.saveBegin(f.name, f.blob.type || 'application/octet-stream'); if (!id) throw new Error('저장 시작 실패');
  const CH = 768 * 1024; for (let o = 0; o < f.blob.size; o += CH) { const b64 = await new Promise((res, rej) => { const fr = new FileReader(); fr.onload = () => res(String(fr.result).split(',')[1] || ''); fr.onerror = rej; fr.readAsDataURL(f.blob.slice(o, o + CH)); }); APP.saveChunk(id, b64); job(null, '저장: ' + f.name + ' ' + Math.round(o / f.blob.size * 100) + '%', null); }
  const uri = APP.saveEnd(id); if (!uri) throw new Error('저장 실패'); f.uri = uri; return uri; }
async function saveAll(r, quiet) { const fs = allFiles(r); if (!fs.length) return false;
  if (APP) { job('모바일 폰 갤러리에 저장', '0 / ' + fs.length, 0); try { for (let i = 0; i < fs.length; i++) { if (!fs[i].uri) await appSave(fs[i]); job(null, (i + 1) + ' / ' + fs.length, (i + 1) / fs.length * 100); } } finally { idle(); }
    if (!quiet) toast('갤러리에 저장했습니다 (동영상: Movies/자동편집, 사진: Pictures/자동편집). 원본은 그대로입니다.', 8000); return true; }
  if (IOS && navigator.canShare) { const files = fs.map(f => new File([f.blob], f.name, { type: f.blob.type })); if (navigator.canShare({ files })) { try { await navigator.share({ files }); return true; } catch (e) { if (e.name === 'AbortError') return false; } } }
  fs.forEach((f, i) => setTimeout(() => dl(f.blob, f.name), i * 400)); if (!quiet) toast((AND ? '다운로드 폴더(갤러리의 Download)' : '다운로드 폴더') + '에 ' + fs.length + '개 파일을 새로 저장했습니다. 원본은 그대로입니다.', 8000); return true; }
async function sendTo(app) { const r = RESULT[TAB]; if (!r) return; const text = $('#desc').value; copyText(text, '올릴 글을 복사했습니다');
  const fs = allFiles(r).filter(f => app === 'youtube' ? f === r.video : true);
  if (APP) { try { for (const f of fs) if (!f.uri) await appSave(f); idle(); APP.share(fs.map(f => f.uri).join('\n'), fs.length === 1 ? fs[0].blob.type : '*/*', app === 'kakao' ? 'com.kakao.talk' : app === 'youtube' ? 'com.google.android.youtube' : '', text); } catch (e) { idle(); toast('보내지 못했습니다: ' + e.message); } return; }
  if ((AND || IOS) && navigator.canShare) { const files = fs.map(f => new File([f.blob], f.name, { type: f.blob.type })); if (navigator.canShare({ files })) { try { await navigator.share({ files, text }); return; } catch (e) { if (e.name === 'AbortError') return; } } }
  await saveAll(r, true);
  if (app === 'kakao') { tryScheme('kakaotalk://'); toast('파일을 다운로드 폴더에 저장하고 글을 복사했습니다. 열린 PC 카카오톡 대화방에 파일을 끌어다 놓고 글은 Ctrl+V로 붙여 넣어 주세요.', 10000); }
  else if (app === 'youtube') { window.open('https://www.youtube.com/upload', '_blank'); toast('동영상을 저장하고 글을 복사했습니다. 열린 유튜브 올리기 화면에서 방금 저장한 파일을 고르고, 설명 칸에 Ctrl+V로 붙여 넣어 주세요.', 10000); }
  else toast('파일을 저장하고 글을 복사했습니다. 보낼 곳에 파일을 끌어다 놓아 주세요.', 8000); }
$('#oSave').onclick = () => { const r = RESULT[TAB]; if (r) saveAll(r); };
$('#oKakao').onclick = () => sendTo('kakao');
$('#oYt').onclick = () => sendTo('youtube');
$('#oOther').onclick = () => sendTo('other');
$('#oCopy').onclick = () => copyText($('#desc').value, '올릴 글을 복사했습니다');
$('#oPlace').onclick = async () => { const r = RESULT[TAB]; if (!r) return; let u = SHARED.place.trim();
  if (!u) { openPlaceAsk(); return; } if (!/^https?:\/\//.test(u)) u = 'https://' + u;
  copyText($('#desc').value, '올릴 글을 복사했습니다'); await saveAll(r, true);
  if (APP && APP.openUrl) APP.openUrl(u); else window.open(u, '_blank');
  toast('사진·동영상을 저장하고 글을 복사했습니다. 열린 플레이스에서 [리뷰 쓰기](손님) 또는 스마트플레이스 [사진·동영상](사장님)을 누르고 방금 저장한 파일을 고른 뒤, 글은 붙여 넣어 주세요.', 14000); };
function openPlaceAsk() { openS('<h3>지인 가게 네이버 플레이스 주소</h3><div class="note" style="margin-top:0">네이버 지도나 네이버에서 가게를 찾아 [공유] → [링크 복사]한 주소를 붙여 넣어 주세요. 한 번 넣으면 기억합니다.</div><input id="pA" style="width:100%;margin-top:10px;border:2px solid #e5ddd3;border-radius:12px;padding:12px;font-size:16px" placeholder="https://naver.me/..."><button class="btn blue wide" id="pOk">저장하고 올리러 가기</button><button class="btn wide" id="pFind">네이버 지도에서 가게 찾기</button><button class="btn wide" id="pC">닫기</button>', () => {
  $('#pOk').onclick = () => { const v = $('#pA').value.trim(); if (!v) { toast('주소를 붙여 넣어 주세요'); return; } SHARED.place = v; $('#place').value = v; saveSet(); closeS(); $('#oPlace').click(); };
  $('#pFind').onclick = () => { const u = 'https://m.map.naver.com/search2/search.naver?query=' + encodeURIComponent(SHARED.shop.trim() || '맛집'); if (APP && APP.openUrl) APP.openUrl(u); else window.open(u, '_blank'); };
  $('#pC').onclick = closeS; }); }
function openS(html, fn) { $('#sbox').innerHTML = html; $('#sheet').classList.add('on'); fn && fn(); }
function closeS() { $('#sheet').classList.remove('on'); }
$('#sheet').addEventListener('click', e => { if (e.target.id === 'sheet') closeS(); });

/* ---------- 주소 나눠 주기 (주소 복사 + 카카오톡·플로우·문자·QR·다른 앱, 로그인된 앱으로 바로) ---------- */
function shareUrl(tab) { return OFFICIAL + (tab ? '#' + tab : ''); }
const SHARE_TXT = u => APPNAME + ' ' + u;
function tryScheme(href) { try { const f = document.createElement('iframe'); f.style.display = 'none'; f.src = href; document.body.appendChild(f); setTimeout(() => f.remove(), 2000); } catch (e) { } }
function andSend(pkg, u, store) { return 'intent:#Intent;action=android.intent.action.SEND;type=text/plain;S.android.intent.extra.TEXT=' + encodeURIComponent(SHARE_TXT(u)) + ';package=' + pkg + ';S.browser_fallback_url=' + encodeURIComponent(store) + ';end'; }
function appSend(u, app) { copyText(u, '주소를 복사했습니다. 보낼 대화방에 붙여 넣어 주세요'); const pkg = app === 'kakao' ? 'com.kakao.talk' : 'com.webcash.bizplay.collabo';
  if (APP && APP.share) { APP.share('', 'text/plain', pkg, SHARE_TXT(u)); return; }
  const fb = () => { location.href = AND ? andSend(pkg, u, 'https://play.google.com/store/apps/details?id=' + pkg) : (app === 'kakao' ? 'kakaotalk://launch' : 'flow://'); };
  if (AND || IOS) { if (AND) { fb(); return; } if (navigator.share && !KAKAO) { navigator.share({ title: APPNAME, text: SHARE_TXT(u) }).catch(e => { if (!e || e.name !== 'AbortError') fb(); }); } else fb(); return; }
  if (app === 'kakao') { tryScheme('kakaotalk://'); setTimeout(() => toast('주소를 복사했습니다. 열린 PC 카카오톡 대화방에 붙여 넣어(Ctrl+V) 보내 주세요'), 400); }
  else { window.open('https://flow.team/main.act', '_blank'); setTimeout(() => toast('주소를 복사했습니다. 플로우 대화방이나 글쓰기 칸에 붙여 넣어(Ctrl+V) 보내 주세요'), 400); } }
function qrInto(el, txt, size) { el.innerHTML = ''; if (window.QRCode) { new QRCode(el, { text: txt, width: size || 220, height: size || 220, correctLevel: QRCode.CorrectLevel.L }); return; }
  const s = document.createElement('script'); s.src = 'https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js'; s.onload = () => qrInto(el, txt, size); s.onerror = () => el.textContent = '(QR 그림을 불러오지 못했습니다)'; document.head.appendChild(s); }
(function shareInit() { const u = shareUrl(); $('#addr').textContent = u; qrInto($('#qr'), u);
  $('#sCopy').onclick = () => copyText(u, '주소를 복사했습니다'); $('#sKakao').onclick = () => appSend(u, 'kakao'); $('#sFlow').onclick = () => appSend(u, 'flow');
  $('#sSms').href = 'sms:' + (IOS ? '&' : '?') + 'body=' + encodeURIComponent(SHARE_TXT(u)); $('#sSms').onclick = () => copyText(u, '주소를 복사했습니다');
  $('#sQr').onclick = () => openS('<h3>QR로 주소 받기</h3><div id="qrBig" style="display:flex;justify-content:center"></div><div class="mono" style="margin-top:8px">' + esc(u) + '</div><button class="btn wide" id="qC">닫기</button>', () => { qrInto($('#qrBig'), u, 300); $('#qC').onclick = closeS; });
  $('#sOther').onclick = () => { copyText(u, '주소를 복사했습니다'); if (APP && APP.share) APP.share('', 'text/plain', '', SHARE_TXT(u)); else if (navigator.share) navigator.share({ title: APPNAME, text: SHARE_TXT(u), url: u }).catch(() => { }); }; })();

/* ---------- 5초 누르면 이름 바꾸기 (되돌리기 기록) + 분류 메뉴 ---------- */
let LBL = ld('labels', {}), LOG = ld('log', []);
function applyLabels() { $$('[data-lbl]').forEach(e => { const k = e.dataset.lbl; if (e.dataset.orig == null) e.dataset.orig = e.textContent; e.textContent = LBL[k] || e.dataset.orig; }); }
function renameEl(e) { closeMenu(); const k = e.dataset.lbl, cur = e.textContent;
  openS('<h3>이름 바꾸기</h3><div class="note" style="margin-top:0">글자·숫자 무엇이든 넣을 수 있습니다. 바꾼 것은 설정의 [바꾼 이름 기록]에서 되돌릴 수 있습니다.</div><input id="rnI" style="width:100%;margin-top:10px;border:2px solid #e5ddd3;border-radius:12px;padding:12px;font-size:17px"><button class="btn blue wide" id="rnOk">저장</button><button class="btn wide" id="rnOrig">원래 이름으로</button><button class="btn wide" id="rnC">닫기</button>', () => {
    $('#rnI').value = cur; $('#rnI').focus();
    const set = v => { LOG.push({ t: Date.now(), k, from: cur, to: v }); if (v === e.dataset.orig) delete LBL[k]; else LBL[k] = v; sv('labels', LBL); sv('log', LOG.slice(-200)); applyLabels(); closeS(); toast('이름을 바꿨습니다: ' + cur + ' → ' + v); };
    $('#rnOk').onclick = () => { const v = $('#rnI').value.trim(); if (v) set(v); }; $('#rnOrig').onclick = () => set(e.dataset.orig); $('#rnC').onclick = closeS; }); }
$('#bLog').onclick = () => { const rows = LOG.slice().reverse().slice(0, 50);
  openS('<h3>바꾼 이름 기록</h3>' + (rows.length ? rows.map((r, i) => '<div class="chk" style="justify-content:space-between"><span>' + esc(r.from) + ' → ' + esc(r.to) + '<br><small style="color:#6b625a">' + new Date(r.t).toLocaleString('ko-KR') + '</small></span><button class="btn" data-u="' + (LOG.length - 1 - i) + '">↶ 되돌리기</button></div>').join('') : '<div class="note">아직 바꾼 것이 없습니다.</div>') + '<button class="btn wide" id="lgC">닫기</button>', () => {
    $('#lgC').onclick = closeS; $$('#sbox [data-u]').forEach(b => b.onclick = () => { const r = LOG[+b.dataset.u], el = document.querySelector('[data-lbl="' + r.k + '"]'); if (!el) return; const cur = el.textContent;
      LOG.push({ t: Date.now(), k: r.k, from: cur, to: r.from }); if (r.from === el.dataset.orig) delete LBL[r.k]; else LBL[r.k] = r.from; sv('labels', LBL); sv('log', LOG.slice(-200)); applyLabels(); closeS(); toast('되돌렸습니다: ' + cur + ' → ' + r.from); }); }); };
function holdable(e, onMenu) { let tm5 = null, tmM = null, ready = false, moved = false, sx = 0, sy = 0;
  const clear = () => { clearTimeout(tm5); clearTimeout(tmM); e.classList.remove('holding'); };
  e.addEventListener('pointerdown', ev => { if (ev.button > 0) return; moved = false; ready = false; sx = ev.clientX; sy = ev.clientY; e.classList.add('holding');
    tmM = setTimeout(() => { ready = true; }, 600); tm5 = setTimeout(() => { e.classList.remove('holding'); e._ate = true; ready = false; renameEl(e.dataset.lbl ? e : e.querySelector('[data-lbl]') || e); }, 5000); });
  e.addEventListener('pointerup', ev => { const wasReady = ready && !moved; clear(); ready = false; if (wasReady && onMenu) { e._ate = true; onMenu(ev.clientX, ev.clientY); } });
  e.addEventListener('pointercancel', () => { clear(); ready = false; });
  e.addEventListener('pointermove', ev => { if (Math.abs(ev.clientX - sx) + Math.abs(ev.clientY - sy) > 14) { moved = true; clear(); ready = false; } });
  e.addEventListener('click', ev => { if (e._ate) { e._ate = false; ev.stopImmediatePropagation(); ev.preventDefault(); } }, true);
  e.addEventListener('contextmenu', ev => { ev.preventDefault(); if (onMenu) onMenu(ev.clientX, ev.clientY); }); }
function closeMenu() { $('#menu').style.display = 'none'; }
document.addEventListener('pointerdown', e => { if (!e.target.closest('#menu')) closeMenu(); });
function sectionMenu(tab) { return (x, y) => { const m = $('#menu'), name = tab === 'video' ? '동영상 편집' : '사진 편집';
  m.innerHTML = '<button id="mSc">🖥️ 바탕화면에 바로가기 만들기 (이 분류)</button><button id="mCp">📋 주소 복사</button>'; m.style.display = 'block';
  m.style.left = Math.min(x, innerWidth - 270) + 'px'; m.style.top = Math.min(y, innerHeight - 120) + 'px';
  $('#mSc').onclick = () => { closeMenu(); SC = scFor(tab); installAsk(); }; $('#mCp').onclick = () => { closeMenu(); copyText(shareUrl(tab), name + ' 주소를 복사했습니다'); }; }; }
$$('nav.tabs button').forEach(b => holdable(b, sectionMenu(b.dataset.tab)));
$$('[data-lbl]').forEach(e => { if (!e.closest('nav.tabs')) holdable(e.closest('label.f') ? e : e, null); });
holdable($('#bInst'), (x, y) => { const m = $('#menu'); m.innerHTML = '<button id="mSc">🖥️ 바탕화면에 바로가기 만들기</button><button id="mCp">📋 주소 복사</button>'; m.style.display = 'block'; m.style.left = Math.min(x, innerWidth - 270) + 'px'; m.style.top = Math.min(y, innerHeight - 120) + 'px';
  $('#mSc').onclick = () => { closeMenu(); SC = scFor(''); installAsk(); }; $('#mCp').onclick = () => { closeMenu(); copyText(shareUrl(), '주소를 복사했습니다'); }; });

/* ---------- 바탕화면에 바로가기 (어떤 브라우저·운영체제든 단추 하나, 설치 고르기) ---------- */
let instEv = null, SC = null;
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); instEv = e; });
window.addEventListener('appinstalled', () => { instEv = null; lsS('scMade', '1'); lsS('iconV', ICON_V); if (WINPC && !PLAIN_CHROME) setTimeout(() => winIcon({ desk: true }), 800); else toast((AND || IOS ? '홈 화면' : '바탕화면') + '에 필름 아이콘을 만들었습니다'); });
function scFor(tab) { const n = tab === 'video' ? '동영상 자동 편집' : tab === 'photo' ? '사진 자동 편집' : APPNAME; return { tab, name: n, label: tab ? n : '자동편집', url: tab ? OFFICIAL + '?app=' + tab + '#' + tab : OFFICIAL, key: tab || 'main', file: 'photo-video-edit' + (tab ? '-' + tab : '') }; }
SC = scFor('');
function installAsk() {
  if (APP) { toast('앱판은 이미 모바일 폰 홈 화면에 필름 아이콘이 있습니다'); return; }
  const had = lsG('scMade'), phone = AND || IOS;
  const q = had ? '바로가기가 이미 있으면 새 필름 아이콘으로 바꾸시겠습니까?' : '설치하시겠습니까?';
  const pick = ld('scPick', { desk: true, start: true, task: false, auto: false });
  const row = (k, t) => '<label class="chk"><input type="checkbox" data-k="' + k + '"' + (pick[k] ? ' checked' : '') + '><span>' + t + '</span></label>';
  openS('<h3>' + esc(SC.name) + ' 바로가기</h3><div style="font-size:18px;font-weight:800;margin-bottom:6px">' + q + '</div>' +
    (phone ? '<div class="note" style="margin-top:0">' + (IOS ? '홈 화면에 필름 아이콘이 생깁니다 (설정 앱에서 [설치] 한 번).' : '홈 화면에 필름 아이콘이 생깁니다.') + '</div>'
      : row('desk', '🖥️ 바탕화면 바로가기') + row('start', '📋 시작 화면(시작 메뉴)에 고정') + row('task', '📌 작업 표시줄에 고정') + row('auto', '⏻ 컴퓨터 켤 때 같이 시작')) +
    '<button class="btn blue wide" id="iGo">설치</button><button class="btn wide" id="iNo">아니오</button>', () => {
      $('#iNo').onclick = closeS;
      $('#iGo').onclick = () => { const w = {}; $$('#sbox [data-k]').forEach(c => w[c.dataset.k] = c.checked); if (!phone) sv('scPick', w); closeS(); lsS('scMade', '1'); lsS('iconV', ICON_V); doInstall(phone ? { desk: true } : w); }; }); }
$('#bInst').onclick = () => { SC = scFor(''); installAsk(); };
function doInstall(w) {
  if (IOS) { if (KAKAO) { location.href = 'kakaotalk://web/openExternal?url=' + encodeURIComponent(SC.url); return; } if (INAPP) { toast('이 화면은 앱 안 브라우저라서 아이콘을 만들 수 없습니다. 메뉴에서 [사파리로 열기]를 누른 뒤 다시 눌러 주세요', 9000); return; } iosShortcut(); return; }
  if (AND) { if (KAKAO && !instEv) { location.href = 'kakaotalk://web/openExternal?url=' + encodeURIComponent(SC.url); return; }
    if (instEv && SC.key === 'main') { promptInstall(); return; }
    if (INAPP || !LIVE || SC.key !== 'main') { location.href = 'intent://' + SC.url.replace(/^https:\/\//, '') + '#Intent;scheme=https;package=com.android.chrome;end'; if (SC.key !== 'main') toast('크롬에서 열린 뒤 맨 위 [바탕화면에 바로가기]를 한 번 더 누르면 이 분류 아이콘이 생깁니다', 9000); return; }
    toast(/SamsungBrowser/.test(UA) ? '아래 메뉴 ☰ → [페이지 추가] → [홈 화면]을 누르면 필름 아이콘이 생깁니다' : '오른쪽 위 ⋮ 메뉴 → [홈 화면에 추가] → [설치]를 누르면 필름 아이콘이 생깁니다', 10000); return; }
  if (WINPC) { if (instEv && SC.key === 'main' && (w.desk || w.start)) { promptInstall(() => { if (w.auto || w.task || !PLAIN_CHROME) winIcon(w); }); return; } winIcon(w); return; }
  if (instEv && SC.key === 'main') { promptInstall(); return; }
  if (MAC) { fileDl(SC.file + '.webloc', '<?xml version="1.0" encoding="UTF-8"?>\n<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">\n<plist version="1.0"><dict><key>URL</key><string>' + esc(SC.url) + '</string></dict></plist>\n'); toast('받은 파일을 바탕화면에 끌어다 놓으면 바로가기가 됩니다', 8000); return; }
  fileDl(SC.file + '.desktop', '[Desktop Entry]\nType=Link\nName=' + SC.name + '\nURL=' + SC.url + '\nIcon=video-x-generic\n'); toast('받은 파일을 바탕화면에 두면 바로가기가 됩니다', 8000); }
function promptInstall(after) { const e = instEv; instEv = null; try { e.prompt(); e.userChoice.then(r => { if (r && r.outcome === 'accepted' && after) setTimeout(after, 800); }).catch(() => { }); } catch (x) { if (after) after(); } }
function fileDl(name, body) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([body], { type: 'application/octet-stream' })); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 3000); }
function b64u8(u) { let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode.apply(null, u.subarray(i, i + 8192)); return btoa(s); }
function utf16b64(t) { const u = new Uint8Array(t.length * 2); for (let i = 0; i < t.length; i++) { const c = t.charCodeAt(i); u[i * 2] = c & 255; u[i * 2 + 1] = c >> 8; } return b64u8(u); }
const psq = x => "'" + String(x).replace(/'/g, "''") + "'";
function winIconPs(w) { const pref = /Edg\//.test(UA) ? 'edge' : /Whale\//.test(UA) ? 'whale' : 'chrome';
  const want = [w.desk ? "'Desktop'" : '', w.start ? "'Programs'" : '', w.auto ? "'Startup'" : ''].filter(Boolean).join(',');
  return ["$ErrorActionPreference='SilentlyContinue'", '$url=' + psq(SC.url), '$name=' + psq(SC.name), '$pref=' + psq(pref),
    "$h=Join-Path $env:LOCALAPPDATA 'PhotoVideoEdit'; New-Item -ItemType Directory -Force $h | Out-Null",
    "$ico=Join-Path $h ('film_'+" + psq(ICON_V) + "+'.ico')",
    "try{[Net.ServicePointManager]::SecurityProtocol=[Net.SecurityProtocolType]::Tls12}catch{}",
    'Invoke-WebRequest -UseBasicParsing ' + psq(OFFICIAL + 'favicon.ico?v=' + ICON_V) + ' -OutFile $ico',
    "$pf=$env:ProgramFiles; $px=${env:ProgramFiles(x86)}; $la=$env:LOCALAPPDATA",
    "$c=@{chrome=@(\"$pf\\Google\\Chrome\\Application\\chrome.exe\",\"$px\\Google\\Chrome\\Application\\chrome.exe\",\"$la\\Google\\Chrome\\Application\\chrome.exe\");edge=@(\"$px\\Microsoft\\Edge\\Application\\msedge.exe\",\"$pf\\Microsoft\\Edge\\Application\\msedge.exe\");whale=@(\"$pf\\Naver\\Naver Whale\\Application\\whale.exe\",\"$px\\Naver\\Naver Whale\\Application\\whale.exe\",\"$la\\Naver\\Naver Whale\\Application\\whale.exe\")}",
    "$exe=$null; foreach($k in @($pref,'chrome','edge','whale')){ foreach($e in $c[$k]){ if(-not $exe -and (Test-Path $e)){$exe=$e} } }",
    "function MakeLnk($dir){ foreach($x in @('.html','.url','.lnk')){ Remove-Item (Join-Path $dir ($name+$x)) -Force }; $s=(New-Object -ComObject WScript.Shell).CreateShortcut((Join-Path $dir ($name+'.lnk'))); if($exe){$s.TargetPath=$exe; $s.Arguments='--app='+$url; $s.WorkingDirectory=Split-Path $exe}else{$s.TargetPath=$url}; if(Test-Path $ico){$s.IconLocation=$ico+',0'}; $s.Description=$name; $s.Save(); return (Join-Path $dir ($name+'.lnk')) }",
    "$sf=[Environment]::GetFolderPath('Startup'); Remove-Item (Join-Path $sf ($name+'.lnk')) -Force",
    'foreach($f in @(' + want + ')){ $d=[Environment]::GetFolderPath($f); MakeLnk $d | Out-Null }',
    (w.task ? "$tb=Join-Path $env:APPDATA 'Microsoft\\Internet Explorer\\Quick Launch\\User Pinned\\TaskBar'; New-Item -ItemType Directory -Force $tb | Out-Null; $l=MakeLnk $h; try{ $sh=New-Object -ComObject Shell.Application; $it=$sh.Namespace((Split-Path $l)).ParseName((Split-Path $l -Leaf)); foreach($v in $it.Verbs()){ if($v.Name -match '작업 표시줄에 고정|Pin to tas'){ $v.DoIt() } } }catch{}" : ''),
    "try{& (Join-Path $env:SystemRoot 'System32\\ie4uinit.exe') -show}catch{}"].join('\r\n'); }
function winIcon(w) { fileDl('photo_video_edit_icon.bat', '@echo off\r\npowershell -NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -EncodedCommand ' + utf16b64(winIconPs(w || { desk: true })) + '\r\n(goto) 2>nul & del "%~f0"\r\n');
  toast('받은 photo_video_edit_icon 파일을 한 번 열면 고른 곳에 필름 아이콘이 생깁니다.' + (w && w.task ? ' 작업 표시줄 고정은 윈도우가 막으면 바탕화면 아이콘을 오른쪽 단추로 눌러 [작업 표시줄에 고정]을 눌러 주세요.' : ''), 12000); }
function uuid4() { return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => { const r = Math.random() * 16 | 0; return (c === 'x' ? r : (r & 3 | 8)).toString(16).toUpperCase(); }); }
function iosShortcut() { fetch((LIVE ? '' : OFFICIAL) + 'apple-touch-icon.png?v=' + ICON_V).then(r => r.ok ? r.arrayBuffer() : null).catch(() => null).then(buf => {
  const icon = buf ? '<key>Icon</key><data>' + b64u8(new Uint8Array(buf)) + '</data>' : '';
  const x = '<?xml version="1.0" encoding="UTF-8"?>\n<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">\n<plist version="1.0"><dict><key>PayloadContent</key><array><dict><key>FullScreen</key><true/>' + icon + '<key>IsRemovable</key><true/><key>Label</key><string>' + esc(SC.label) + '</string><key>PayloadDisplayName</key><string>' + esc(SC.name) + '</string><key>PayloadIdentifier</key><string>io.github.ds4eqm-lgtm.photo-video-edit.' + SC.key + '.webclip</string><key>PayloadType</key><string>com.apple.webClip.managed</string><key>PayloadUUID</key><string>' + uuid4() + '</string><key>PayloadVersion</key><integer>1</integer><key>Precomposed</key><true/><key>URL</key><string>' + esc(SC.url) + '</string></dict></array><key>PayloadDescription</key><string>홈 화면에 ' + esc(SC.name) + ' 바로가기를 만듭니다</string><key>PayloadDisplayName</key><string>' + esc(SC.name) + ' 바로가기</string><key>PayloadIdentifier</key><string>io.github.ds4eqm-lgtm.photo-video-edit.' + SC.key + '</string><key>PayloadRemovalDisallowed</key><false/><key>PayloadType</key><string>Configuration</string><key>PayloadUUID</key><string>' + uuid4() + '</string><key>PayloadVersion</key><integer>1</integer></dict></plist>\n';
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([x], { type: 'application/x-apple-aspen-config' })); a.download = SC.file + '.mobileconfig'; document.body.appendChild(a); a.click();
  toast('[허용] → 설정 앱 맨 위 [프로필이 다운로드됨] → [설치]를 누르면 홈 화면에 필름 아이콘이 생깁니다', 14000); }); }
// 분류 주소(?app=video)로 열렸으면 그 분류 설치를 바로 묻는다
(function () { const a = new URLSearchParams(location.search).get('app'); if ((a === 'video' || a === 'photo') && !STANDALONE) setTimeout(() => { SC = scFor(a); installAsk(); }, 1200); })();
// 아이콘이 새 그림으로 바뀌면 예전 바로가기도 바꿀지 묻는다
(function () { const had = lsG('scMade'), v = lsG('iconV'); if (had && v && v !== ICON_V && !APP) setTimeout(() => { SC = scFor(''); installAsk(); }, 1500); })();

/* ---------- 지금 접속한 사람 (토큰 없이 공개 알림 통로 사용, 이름·기기만) ---------- */
const NTFY = 'https://ntfy.sh/pve-online-3k9q7x';
const MYID = lsG('id') || (() => { const x = Math.random().toString(36).slice(2, 10); lsS('id', x); return x; })();
const devName = () => APP ? '앱판' : AND ? (/SamsungBrowser/.test(UA) ? '삼성 인터넷' : '안드로이드') : IOS ? (/iPad/.test(UA) || navigator.maxTouchPoints > 1 && /Mac/.test(UA) ? '아이패드' : '아이폰') : WINPC ? 'PC' : MAC ? '맥' : '기기';
const ONLINE = {};
function chips() { const now = Date.now(); ONLINE[MYID] = { n: SHARED.name || '나', d: devName(), t: now, me: 1 };
  const list = Object.entries(ONLINE).filter(([k, v]) => now - v.t < 7 * 60000).sort((a, b) => (b[1].me || 0) - (a[1].me || 0));
  $('#online').innerHTML = '<span style="font-size:13px;color:#cbbfb3">지금 접속 ' + list.length + '명</span>' + list.map(([k, v]) => '<span class="chip"><i></i>' + esc(v.n) + ' · ' + esc(v.d) + (v.me ? ' (나)' : '') + '</span>').join(''); }
function beat(leave) { try { fetch(NTFY, { method: 'POST', body: JSON.stringify({ id: MYID, n: SHARED.name || '', d: devName(), l: leave ? 1 : 0 }), keepalive: !!leave }).catch(() => { }); } catch (e) { } chips(); }
(function presence() { chips(); if (!('EventSource' in window)) return; let es;
  const open = () => { try { es = new EventSource(NTFY + '/sse?since=8m'); es.onmessage = ev => { try { const j = JSON.parse(ev.data), m = JSON.parse(j.message || '{}'); if (!m.id || m.id === MYID) return; if (m.l) delete ONLINE[m.id]; else ONLINE[m.id] = { n: m.n || '이름 없음', d: m.d || '', t: (j.time || Date.now() / 1000) * 1000 }; chips(); } catch (e) { } }; } catch (e) { } };
  open(); beat(); setInterval(() => { if (!document.hidden) beat(); else chips(); }, 3 * 60000);
  document.addEventListener('visibilitychange', () => { if (document.hidden) beat(true); else beat(); });
  window.addEventListener('pagehide', () => beat(true)); })();

/* ---------- 묻지 않고 스스로 새 판으로 (만드는 중·글 쓰는 중이면 끝날 때까지 기다림) ---------- */
let pendingUpd = null, updAt = 0;
function verNum(v) { const p = String(v).split('.'); return (parseInt(p[0], 10) || 0) * 1000 + (parseInt(p[1], 10) || 0); }
function checkUpd(force) { if (!force && Date.now() - updAt < 10 * 60000) return; updAt = Date.now();
  fetch((LIVE ? location.origin + location.pathname.replace(/[^\/]*$/, '') : OFFICIAL) + 'version.json?ts=' + Date.now(), { cache: 'no-store' }).then(r => r.ok ? r.json() : null).then(j => {
    if (!j || !j.ver || verNum(j.ver) <= verNum(VER)) return; if (ctl || busyTyping()) { pendingUpd = j.ver; return; } doUpdate(j.ver); }).catch(() => { }); }
const busyTyping = () => { const a = document.activeElement; return a && /INPUT|TEXTAREA/.test(a.tagName) && a.value; };
document.addEventListener('focusout', () => setTimeout(() => { if (pendingUpd && !ctl && !busyTyping()) doUpdate(pendingUpd); }, 800));
async function doUpdate(v) { if (ctl) { pendingUpd = v; return; } pendingUpd = null; if (!LIVE && !APP) return;
  const box = $('#upd'), T = $('#updT'), B = $('#updB'), Sx = $('#updS'); box.style.display = 'flex';
  const files = ['index.html', 'js/data.js', 'js/music.js', 'js/render.js', 'js/app.js', 'manifest.json'];
  try { for (let i = 0; i < files.length; i++) { T.textContent = '① 새 판(Ver' + v + ') 받는 중 ' + Math.round(i / files.length * 100) + '%'; B.style.width = (i / files.length * 100) + '%'; await fetch(files[i] + (files[i].indexOf('js/') === 0 ? '?v=' + v.replace('.', '') : ''), { cache: 'reload' }).catch(() => { }); } } catch (e) { }
  T.textContent = '① 새 판 100% 받음 ✔ → ② 설치 중 0%'; B.style.width = '0%';
  for (let p = 0; p <= 100; p += 20) { T.textContent = '① 새 판 100% 받음 ✔ → ② 설치 중 ' + p + '%'; B.style.width = p + '%'; await new Promise(r => setTimeout(r, 120)); }
  Sx.textContent = '고른 설정·이름은 그대로 남습니다.'; lsS('updDone', v);
  try { const r = await navigator.serviceWorker?.getRegistration(); if (r) await r.update(); } catch (e) { }
  location.replace(location.pathname + '?u=' + v.replace('.', '') + location.hash); }
(function afterUpd() { const d = lsG('updDone'); if (d && d === VER) { lsS('updDone', ''); setTimeout(() => toast('② 설치 100% ✔ 새 판 Ver' + VER + '으로 바뀌었습니다'), 600); }
  if (/[?&]u=/.test(location.search)) try { history.replaceState(null, '', location.pathname + location.hash); } catch (e) { } })();
checkUpd(true); document.addEventListener('visibilitychange', () => { if (!document.hidden) checkUpd(); }); setInterval(() => checkUpd(), 10 * 60000);
/* 앱판이 자기 새 판을 받을 때 진행을 알려 준다 */
window.pveAppUpd = (stage, pct) => { job('앱판 새 판으로 바꾸기', stage, pct); if (pct >= 100) setTimeout(idle, 4000); };

/* ---------- 시작 ---------- */
$('#ver').textContent = 'Ver' + VER;
$('#foot').textContent = APPNAME + ' Ver' + VER + (APP ? ' · 앱판' : STANDALONE ? ' · 설치판' : '') + ' · 음악은 모두 프로그램이 직접 만든 소리입니다';
if (APP) { $('#bInst').textContent = '앱판 사용 중'; $('#bApk').classList.add('hide'); }
applyLabels(); showTab(); drawJob();
const fixTop = () => { $('#job').style.top = $('.top').offsetHeight + 'px'; }; fixTop(); addEventListener('resize', fixTop); setTimeout(fixTop, 1500);
try { if ('serviceWorker' in navigator && location.protocol === 'https:' && !APP) navigator.serviceWorker.register('sw.js').catch(() => { }); } catch (e) { }
window.PVE = { ITEMS, S, SHARED, planVideo, planPhotos, buildCaps, outSize, addFiles, runJob, RESULT, get ctl() { return ctl; } };

/* ===== 말로 넣기 (Ver0.7, 지시 7): 키워드·가게 이름·올릴 글을 음성으로 ===== */
const MIC = { rec: null, field: '', btn: null, base: '' };
const SR = window.SpeechRecognition || window.webkitSpeechRecognition || null;
function micJoin(field, base, said) {
  said = (said || '').trim(); if (!said) return base;
  if (field === 'kw') {
    said = said.replace(/\s*(쉼표|콤마|다음|그리고 다음)\s*/g, ', ').replace(/[.。]\s*/g, ', ').replace(/(,\s*)+/g, ', ').replace(/^,\s*|,\s*$/g, '');
    if (!said) return base;
    const b = base.replace(/[\s,]+$/, ''); return b ? b + ', ' + said : said;
  }
  if (field === 'shop') return said;
  const b = base.replace(/\s+$/, ''); return b ? b + ' ' + said : said;
}
function micPut(field, text) {
  const el = $('#' + field); el.value = text;
  el.dispatchEvent(new Event('input', { bubbles: true }));
}
window.pveVoice = (field, text) => { // 앱판: 모바일 폰 음성 입력 결과
  const el = $('#' + field); if (!el) return;
  document.querySelectorAll('.mic').forEach(b => b.classList.remove('on')); idle();
  if (!text) { toast('말씀을 알아듣지 못했습니다. 🎤 단추를 다시 눌러 주세요.'); return; }
  micPut(field, micJoin(field, el.value, text)); toast('넣었습니다: ' + text);
};
function micStop() { try { MIC.rec && MIC.rec.stop(); } catch (e) { } }
function micStart(field, btn) {
  const el = $('#' + field), name = { kw: '키워드', shop: '가게 이름', desc: '올릴 글' }[field];
  if (MIC.rec) { const same = MIC.field === field; micStop(); if (same) return; }
  if (APP && APP.listen) { // 안드로이드 앱판: 폰의 음성 입력 화면 사용
    btn.classList.add('on'); job('말로 넣기 (' + name + ')', '말씀하세요', 50, '다 말하면 저절로 들어갑니다');
    if (!APP.listen(field, { kw: '키워드를', shop: '가게 이름을', desc: '올릴 글을' }[field] + ' 말씀하세요')) { btn.classList.remove('on'); idle(); el.focus(); toast('이 폰에 음성 입력이 없습니다. 자판의 🎤 마이크 단추를 눌러 말씀하세요.'); }
    return;
  }
  if (!SR) { el.focus(); toast('이 브라우저는 바로 받아쓰기가 안 됩니다. 글자판(키보드)의 🎤 마이크 단추를 눌러 말씀하세요. 크롬·엣지·삼성 인터넷·사파리에서는 이 단추로 됩니다.', 9000); return; }
  const r = new SR(); r.lang = 'ko-KR'; r.interimResults = true; r.continuous = field !== 'shop'; r.maxAlternatives = 1;
  MIC.rec = r; MIC.field = field; MIC.btn = btn; MIC.base = el.value; let fin = '';
  btn.classList.add('on'); job('말로 넣기 (' + name + ')', '듣는 중… 말씀하세요', 30, '🎤 다시 누르면 멈춤');
  r.onresult = e => {
    let tmp = '';
    for (let i = e.resultIndex; i < e.results.length; i++) {
      const t = e.results[i][0].transcript;
      if (e.results[i].isFinal) { fin = fin ? (field === 'kw' ? fin + ', ' + t.trim() : fin + ' ' + t.trim()) : t.trim(); } else tmp += t;
    }
    micPut(field, micJoin(field, MIC.base, (fin + ' ' + tmp).trim()));
    job(null, tmp ? '받아 적는 중: ' + tmp : '듣는 중… 이어서 말씀하세요', fin ? 70 : 40);
  };
  r.onerror = e => {
    const m = { 'not-allowed': '마이크 사용이 막혀 있습니다. 주소창 옆 자물쇠 → 마이크 → 허용으로 바꿔 주세요.', 'service-not-allowed': '마이크 사용이 막혀 있습니다. 주소창 옆 자물쇠 → 마이크 → 허용으로 바꿔 주세요.', 'no-speech': '말씀이 들리지 않았습니다. 🎤 단추를 다시 눌러 주세요.', 'audio-capture': '마이크를 찾지 못했습니다.', network: '받아쓰기는 인터넷이 필요합니다. 연결을 확인해 주세요.' }[e.error];
    if (m) toast(m, 9000);
  };
  r.onend = () => {
    btn.classList.remove('on'); if (MIC.rec === r) MIC.rec = null;
    micPut(field, micJoin(field, MIC.base, fin)); idle();
    if (fin) toast('넣었습니다: ' + fin);
  };
  try { r.start(); } catch (e) { MIC.rec = null; btn.classList.remove('on'); idle(); el.focus(); toast('받아쓰기를 시작하지 못했습니다. 글자판의 🎤 단추를 눌러 말씀하세요.'); }
}
document.querySelectorAll('.mic').forEach(b => {
  b.parentElement.classList.add('hasmic');
  b.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); micStart(b.dataset.mic, b); });
});
