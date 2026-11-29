/* 고르면 예시 보기 (Ver0.18, 지시 18) + 목록 안에서 눌러 보며 미리 보기 (Ver0.21~0.24, 지시 21·22·23·24)
   칸을 누르면 목록 창이 열리고, 항목을 누를 때마다 위쪽 화면에 그 항목으로 만든 짧은 움직이는 미리 보기가 나온다.
   [이걸로 고르기]를 눌러야 실제로 바뀐다. 미리 보기는 위에서 고른 사진(없으면 샘플 사진)으로 만든다. 원본은 읽기만 한다. */
'use strict';
const EX = { on: lsG('exOn') !== '0', raf: 0, box: null, vids: [], media: null, snd: null, pk: null, thq: [], thBusy: false };
const EX_FIELDS = { vs: '영상 스타일', lo: '화질 스타일(색감)', cap: '문구 스타일', tone: '문구 말투', slowMode: '슬로우 모션', slowRate: '슬로우 빠르기', slowLen: '슬로우 길이', pro: '프로 영상 마감', kind: '찍은 내용', ar: '화면 모양', fit: '맞추는 방법', kb: '사진 움직임', use: '올릴 곳', beat: '박자 맞추기', per: '사진 한 장 시간', mvol: '음악 크기', mu: '음악 스타일',
  hl: '좋은 장면 골라 쓰기', q: '화질', len: '완성 길이', osnd: '원래 동영상 소리', thumbAt: '썸네일 장면', pout: '만들 것', wm: '가게 이름 넣기' };
const EX_THUMB = ['vs', 'lo', 'cap', 'tone', 'kind', 'pro', 'use', 'ar', 'fit', 'kb'];
const EX_SLOW = ['slowMode', 'slowRate', 'slowLen'];
function exImg(src) { return new Promise(r => { const im = new Image(); im.onload = () => r({ el: im, sw: im.naturalWidth, sh: im.naturalHeight, cap: '' }); im.onerror = () => r(null); im.src = src; }); }
function exVid(src) { return new Promise(r => { const v = document.createElement('video'); v.muted = true; v.playsInline = true; v.setAttribute('playsinline', ''); v.loop = true; v.preload = 'auto';
  v.onloadeddata = () => r(v); v.onerror = () => r(null); v.src = src; setTimeout(() => r(v.readyState >= 2 ? v : null), 8000); }); }
async function exPhotos() { // 미리 보기에 쓸 사진 3장: 위에서 고른 사진 → 없으면 샘플
  // Ver0.42 고침: 지금 보고 있는 칸(동영상/사진)에서 고른 것을 먼저 쓴다 (동영상 칸인데 사진 칸의 피자가 나오던 것)
  const mine = ITEMS.photo.filter(x => x.el).slice(0, 3), mp = () => mine.map(x => ({ el: x.el, sw: x.sw, sh: x.sh, cap: '' }));
  if (TAB === 'photo' && mine.length >= 2) return mp();
  const vf = await exVidFrames(); if (vf.length >= 2 || (TAB === 'video' && vf.length)) return vf;
  if (mine.length >= 2) return mp();
  if (!EX.media) EX.media = (await Promise.all(['samples/pizza_p2.jpg', 'samples/sushi_p13.jpg', 'samples/pasta_p14.jpg'].map(exImg))).filter(Boolean);
  return EX.media; }
/* 동영상만 고른 경우: 고른 영상에서 장면 3개를 사진처럼 떠서 미리 보기에 쓴다 (원본은 그대로) */
let exVF = { key: '', list: [] };
async function exVidFrames() {
  const vs = ITEMS.video.filter(x => x.url).slice(0, 3); if (!vs.length) return []; const key = vs.map(x => x.url).join('|'); if (exVF.key === key) return exVF.list;
  const out = [];
  for (let i = 0; i < 3; i++) { const it = vs[i % vs.length], v = await exVid(it.url); if (!v) continue;
    const d = v.duration || 3, at = d * (vs.length >= 3 ? .45 : [.25, .55, .8][i]); await new Promise(r => { v.onseeked = r; v.currentTime = at; setTimeout(r, 2500); });
    const w = v.videoWidth, h = v.videoHeight; if (!w) continue; const s = Math.min(1, 720 / Math.max(w, h)), c = document.createElement('canvas'); c.width = Math.round(w * s); c.height = Math.round(h * s);
    c.getContext('2d').drawImage(v, 0, 0, c.width, c.height); out.push({ el: c, sw: c.width, sh: c.height, cap: '' }); v.removeAttribute('src'); try { v.load(); } catch (e) { } }
  exVF = { key, list: out }; return out; }
function exStop() { cancelAnimationFrame(EX.raf); EX.raf = 0; EX.vids.forEach(v => { try { v.pause(); } catch (e) { } }); EX.vids = []; }
function exSndStop() { if (EX.snd) { try { EX.snd.stop(); } catch (e) { } EX.snd = null; } if (EX.ov) { try { EX.ov.pause(); EX.ov.removeAttribute('src'); EX.ov.load(); } catch (e) { } EX.ov = null; } }
function exClose() { exStop(); exSndStop(); if (EX.box) EX.box.remove(); EX.box = null; }

/* 미리 볼 설정: 지금 설정에 고른 항목 하나만 바꿔 본다 (함께 바뀌는 것도 같이) */
function exT(f, v, base) {
  const T = Object.assign({}, base || S[TAB]); if (f == null) return T; T[f] = v;
  if (f === 'vs') { const s = VSTYLES[+v][1]; T.mu = s.mu; T.lo = s.lo; T.cap = s.ca; }
  if (f === 'use') { const u = USES.find(x => x.id === v), pr = u && (TAB === 'video' ? u.v : u.p); if (pr) Object.assign(T, pr); }
  if (f === 'kind' && v !== 'auto' && KINDS[v]) { const K = KINDS[v], s = VSTYLES[K.vs][1]; T.vs = K.vs; T.mu = K.mu != null ? K.mu : s.mu; T.lo = K.lo != null ? K.lo : s.lo; T.cap = K.cap != null ? K.cap : s.ca; }
  return T; }
function exGrade(T) { if (T.pro !== '1') return null; const k = T.kind && T.kind !== 'auto' && KINDS[T.kind] ? T.kind : kindNow(TAB); return KINDS[k].grade; }
/* 설정 T로 사진 3장짜리 짧은 영상 계획 + 그리는 함수 */
function exBuild(items, T, size) {
  const P = Object.assign({}, T, { per: TAB === 'photo' ? T.per : '2' }), o = outSize(P, items[0]), s = size / Math.max(o.W, o.H), W = Math.max(2, Math.round(o.W * s / 2) * 2), H = Math.max(2, Math.round(o.H * s / 2) * 2);
  const plan = planPhotos(items, P, W, H), bk = { shop: SHARED.shop, kw: SHARED.kw };
  if (!SHARED.kw.trim()) SHARED.kw = '갓 구운 화덕 피자, 오늘 들어온 생선, 진한 토마토 소스'; if (!SHARED.shop.trim()) SHARED.shop = '샘플 가게';
  let cr; try { buildCaps(plan, items, P); cr = creditLines(P); } finally { SHARED.shop = bk.shop; SHARED.kw = bk.kw; }
  const vs = VSTYLES[+P.vs][1];
  const draw = makeFrameDrawer(plan, { fit: P.fit, look: LOOKS[+P.lo][1], vs, cap: CAPS[+P.cap][1], grade: exGrade(P), capBig: ageBig(P), title: SHARED.shop.trim() || '샘플 가게', sub: '미리 보기', credits: cr });
  return { plan, draw, W, H }; }
/* 캔버스 c에 계속 돌아가는 미리 보기. whole이면 오프닝·엔딩까지 전체, 아니면 본편만 */
function exLoop(c, B, whole) {
  exStop(); c.width = B.W; c.height = B.H; const g = c.getContext('2d'), plan = B.plan, t0 = performance.now();
  const loop = () => { if (!document.body.contains(c)) return; const a = whole ? 0 : plan.intro, len = whole ? plan.total : Math.max(1, plan.body), t = a + ((performance.now() - t0) / 1000) % len; try { B.draw(g, t); } catch (e) { } EX.raf = requestAnimationFrame(loop); }; loop(); }
function exPanel(anchor, title, acts) {
  exStop(); exSndStop(); if (!EX.box) { EX.box = document.createElement('div'); EX.box.id = 'exBox'; }
  const lab = anchor.closest('label') || anchor; const host = lab.closest('.row') || lab; host.after(EX.box);
  EX.box.innerHTML = '<div class="exT"><b>미리 보기: ' + esc(title) + '</b><button type="button" id="exX">닫기</button></div><canvas id="exC"></canvas><div class="exN" id="exN"></div>' + (acts ? '<div class="exA">' + acts + '</div>' : '');
  $('#exX').onclick = exClose; return $('#exC');
}
/* 스타일 미리 보기: 고른 설정 그대로 사진 3장으로 짧은 영상을 그려서 계속 돌려 보여 준다 */
async function exStyle(anchor, title, note, whole, T, acts) {
  const c = exPanel(anchor, title, acts), items = await exPhotos(); if (!items.length) { $('#exN').textContent = '미리 보기를 불러오지 못했습니다.'; return; }
  T = T || S[TAB]; const B = exBuild(items, T, 440);
  $('#exN').textContent = note || ('영상 스타일 "' + VSTYLES[+T.vs][0] + '", 색감 "' + LOOKS[+T.lo][0] + '", 문구 "' + CAPS[+T.cap][0] + '"로 만든 모습입니다. 계속 돌아갑니다.');
  exLoop(c, B, whole); return c; }
/* 슬로우 미리 보기: 같은 장면을 왼쪽은 보통, 오른쪽은 고른 슬로우로 나란히 */
async function exSlowOn(c, T, noteEl) {
  exStop();
  if (T.slowMode === 'off') { c.width = 300; c.height = 60; const g = c.getContext('2d'); g.fillStyle = '#eee'; g.fillRect(0, 0, 300, 60); g.fillStyle = '#333'; g.font = '700 16px "Noto Sans KR"'; g.textAlign = 'center'; g.fillText('슬로우를 쓰지 않습니다', 150, 36); noteEl.textContent = '모든 장면이 보통 빠르기로 나옵니다.'; return; }
  noteEl.textContent = '불러오는 중…';
  const mine = ITEMS.video.find(x => x.url), src = mine ? mine.url : 'samples/pizza_1.' + (typeof vidExt !== 'undefined' ? vidExt : 'mp4');
  const [a, b] = await Promise.all([exVid(src), exVid(src)]); if (!a || !b) { noteEl.textContent = '미리 보기 영상을 불러오지 못했습니다.'; return; }
  if (!document.body.contains(c)) return; exStop();
  EX.vids = [a, b]; const rate = +T.slowRate, L = Math.min(+T.slowLen, (a.duration || 4) * .8), st = Math.max(0, (a.duration || 4) * (T.slowMode === 'first' ? .15 : T.slowMode === 'last' ? .75 : .4) - L / 2);
  const W = 320, H = 200; c.width = W; c.height = H; const g = c.getContext('2d');
  a.playbackRate = 1; b.playbackRate = rate; a.currentTime = st; b.currentTime = st; a.play().catch(() => { }); b.play().catch(() => { });
  const where = { ai: 'AI가 영상 전체를 보고 고른 움직임 큰 순간', each: '영상마다 가운데 한 구간', last: '마지막 영상의 끝부분', first: '첫 영상의 앞부분', all: '모든 장면 전체', pick: '영상 칸에서 직접 고른 곳' }[T.slowMode] || '';
  noteEl.textContent = (where ? where + '이(가) 슬로우가 됩니다. ' : '') + '같은 ' + L + '초를 왼쪽은 보통 빠르기, 오른쪽은 ' + SLOW_RATE.find(x => x[0] === String(T.slowRate))[1] + '로 보여 줍니다. 완성 영상에서는 이 부분이 ' + (L / rate).toFixed(1) + '초 동안 천천히 흐르고, 원래 소리는 꺼지고 음악만 나옵니다.';
  const half = (v) => { g.save(); g.beginPath(); g.rect(0, 0, W / 2 - 2, H); g.clip(); g.fillStyle = '#000'; g.fillRect(0, 0, W / 2, H); drawMedia(g, v === b ? blendSrc({ kind: 'video', el: b, rate, sw: v.videoWidth, sh: v.videoHeight }) : v, v.videoWidth, v.videoHeight, W / 2 - 2, H, 'cover'); g.restore(); };
  const loop = () => { if (!document.body.contains(c)) { exStop(); return; }
    if (a.currentTime > st + L || a.currentTime < st - .3) a.currentTime = st; if (b.currentTime > st + L || b.currentTime < st - .3) b.currentTime = st;
    g.fillStyle = '#000'; g.fillRect(0, 0, W, H); half(a); g.save(); g.translate(W / 2 + 2, 0); half(b); g.restore();
    g.font = '800 15px "Noto Sans KR"'; g.textAlign = 'center'; g.fillStyle = 'rgba(0,0,0,.6)'; g.fillRect(0, H - 28, W, 28); g.fillStyle = '#fff'; g.fillText('보통', W / 4, H - 9); g.fillStyle = '#ffd54f'; g.fillText('슬로우 ' + Math.round(1 / rate) + '배 느리게', W * .75, H - 9);
    EX.raf = requestAnimationFrame(loop); }; loop(); }
function exSlow(anchor, title, T) { const c = exPanel(anchor, title); exSlowOn(c, T || S.video, $('#exN')); }
function exNote(f, val) {
  return { cap: '문구 스타일 "' + val + '" 글자가 장면 위에 나오는 모습입니다. 글자 모양·색·나오는 움직임을 보세요.', tone: '문구 말투 "' + val + '"로 키워드가 바뀐 모습입니다.', lo: '색감 "' + val + '"을 입히고, 그 색감에 맞는 오프닝 컷도 맨 앞에 넣은 모습입니다.', pro: val + ': 카메라 움직임·색·가장자리 흐림이 어떻게 들어가는지 보세요.',
    ar: '화면 모양 "' + val + '" 모습입니다.', fit: '맞추는 방법 "' + val + '": 사진·영상과 화면 모양이 다를 때 빈 곳을 어떻게 채우는지 보세요.', use: '"' + val + '"에 맞춘 모양·문구로 만든 모습입니다.', kb: '사진 움직임 "' + val + '" 모습입니다.', vs: '영상 스타일 "' + val + '"로 처음부터 끝까지 만든 모습입니다 (어울리는 색감·문구도 함께 바뀜).',
    kind: '"' + val + '"(으)로 보고 어울리는 스타일·색감·문구로 만든 모습입니다.', mu: '음악 "' + val + '"을 10초 들려 드립니다 (만들 때마다 같은 풍의 다른 곡). 그림은 지금 설정으로 만든 모습입니다.', mvol: '음악 크기 "' + val + '"로 10초 들려 드립니다.',
    beat: '박자 맞추기 "' + val + '": 켜면 장면이 음악 박자에 딱 맞춰 바뀝니다. 소리와 함께 들어 보세요.', per: '사진 한 장을 "' + val + '" 동안 보여 주는 빠르기입니다.', hl: '좋은 장면 골라 쓰기 "' + val + '": 켜면 영상에서 움직임이 많고 또렷한 곳을 먼저 씁니다. 그림은 지금 설정으로 만든 모습입니다.',
    q: '화질 "' + val + '": 높을수록 또렷하지만 파일이 커집니다. 그림은 지금 설정으로 만든 모습입니다.', len: '완성 길이 "' + val + '"로 맞춥니다. 그림은 지금 설정으로 만든 모습입니다.', osnd: '원래 동영상 소리 "' + val + '". 그림은 지금 설정으로 만든 모습입니다.',
    thumbAt: '썸네일 장면 "' + val + '"을 대표 그림으로 씁니다.', pout: '"' + val + '"을 만듭니다.', wm: '꾸민 사진 구석에 가게 이름을 "' + val + '".' }[f] || ''; }
function exFor(f, el) {
  if (!EX.on || (typeof ctl !== 'undefined' && ctl && !ctl.done)) return; // 만드는 중에는 미리 보기를 띄우지 않음
  const name = EX_FIELDS[f]; if (!name) return; const opt = el.options ? el.options[el.selectedIndex] : null, val = opt ? opt.textContent.replace(/^\d+\.\s*/, '') : '';
  if (EX_SLOW.includes(f)) { if (TAB === 'video') exSlow(el, name + ' "' + val + '"'); return; }
  const SND = ['mu', 'mvol', 'beat', 'osnd'].includes(f), note = exNote(f, val) + exTextEx(f);
  exStyle(el, name + ' "' + val + '"', note, f === 'vs' || f === 'use' || f === 'lo' || f === 'kind', null, (SND ? '<button type="button" id="exPlay">🔊 다시 듣기</button><button type="button" id="exHush">🔇 소리 멈춤</button>' : '') + exTextHtml(f))
    .then(() => { if (!SND) return; const p = $('#exPlay'), h = $('#exHush'); if (p) p.onclick = () => exHear(f); if (h) h.onclick = exSndStop; exHear(f); });
}
/* Ver0.40 (지시 40): 소리 설정은 바로 들려준다. 원래 동영상 소리는 고른 영상의 진짜 소리를 그 크기로 + 음악 */
async function exHear(f) { const T = S[TAB]; exSndStop();
  if (f === 'osnd') { const it = ITEMS.video.find(x => x.url); exMusic(T, 8); if (!it || +T.osnd <= 0) return; const v = await exVid(it.url); if (!v) return; v.muted = false; v.loop = false; v.volume = Math.min(1, +T.osnd / 1.2); v.currentTime = 0; EX.ov = v; v.play().catch(() => { }); setTimeout(() => { if (EX.ov === v) exSndStop(); }, 8000); return; }
  exMusic(T, 10); }
/* 문구·말투·가게 이름 칸은 실제 글자로 예시를 보여 준다 */
function exKws() { const k = splitKw(SHARED.kw); return k.length ? k.slice(0, 3) : ['직접 뽑은 면', '진한 국물', '주차 가능']; }
function exTextEx(f) { return ''; }
function exTextHtml(f) { const T = S[TAB];
  if (f === 'tone') return '<div class="exTx">' + exKws().map(k => '<div><span>' + esc(k) + '</span> → <b>' + esc(TONES[+T.tone][1](k)) + '</b></div>').join('') + '</div>';
  if (f === 'cap') { const c = CAPS[+T.cap][1] || {}, sh = SHARED.shop.trim() || '샘플 가게'; return '<div class="exTx"><div class="exCap" style="' + 'background:' + (c.bg || '#333') + ';color:' + (c.col || '#fff') + ';font-family:&quot;' + (c.f || 'Noto Sans KR') + '&quot;,sans-serif' + (c.st ? ';-webkit-text-stroke:1px ' + c.st : '') + '">' + esc(sh) + ' · ' + esc(TONES[+T.tone][1](exKws()[0])) + '</div><small>장면 위에 이런 글자로 나옵니다 (그림 속 글자가 실제 모양)</small></div>'; }
  if (f === 'wm') return '<div class="exTx"><small>' + (T.wm === '0' ? '꾸민 사진에 가게 이름을 넣지 않습니다.' : '꾸민 사진 오른쪽 아래 구석에 "' + esc(SHARED.shop.trim() || '샘플 가게') + '"가 작게 들어갑니다.') + '</small></div>';
  return ''; }
document.addEventListener('change', e => { const el = e.target; if (!el || !el.id) return; if (el.id === 'exOn') return; if (EX_FIELDS[el.id] && !EX.pk) setTimeout(() => exFor(el.id, el), 30); });
$('#exOn').checked = EX.on; $('#exOn').addEventListener('change', e => { EX.on = e.target.checked; lsS('exOn', EX.on ? '1' : '0'); document.body.classList.toggle('nopk', !EX.on); if (!EX.on) exClose(); else toast('이제 칸을 누르면 목록 창이 열리고, 항목을 누를 때마다 미리 보기가 나옵니다.'); });
document.body.classList.toggle('nopk', !EX.on);
/* 슬로우 빠른 단추도 누르면 바로 미리 보기 (지시 22) */
document.querySelectorAll('#slowQ button').forEach(b => b.addEventListener('click', () => { if (b.dataset.m !== 'more' && EX.on) setTimeout(() => exSlow($('#slowQ').closest('.slowbox'), '슬로우 모션 "' + b.textContent + '"'), 50); }));

/* 음악 10초 들려주기 (미리 보기용) */
async function exMusic(T, sec) { exSndStop(); const ac = getAC(); if (!ac || +T.mvol <= 0) return; try { const buf = await makeMusic(MUSIC[+T.mu], sec || 10, T.seed || 1); const s = ac.createBufferSource(), gn = ac.createGain(); gn.gain.value = Math.min(1, +T.mvol / .7 * .8); s.buffer = buf; s.connect(gn); gn.connect(ac.destination); s.start(); EX.snd = s; } catch (e) { } }

/* ===== 목록 창 (지시 21·24): 항목마다 작은 그림, 누르면 위에 큰 미리 보기, [이걸로 고르기]로 확정 ===== */
function pkBuild() {
  const d = document.createElement('div'); d.id = 'pk'; d.innerHTML = '<div class="pkS" role="dialog"><div class="pkH"><b id="pkT"></b><button type="button" id="pkX">닫기</button></div>'
    + '<div class="pkV"><canvas id="pkC"></canvas><div id="pkN"></div><div id="pkSl" class="slowsel pksl"></div></div><div class="pkL" id="pkL"></div>'
    + '<div class="pkB"><button type="button" id="pkNo">그대로 두기</button><button type="button" id="pkOk">이걸로 고르기</button></div></div>';
  document.body.appendChild(d); d.addEventListener('click', e => { if (e.target === d) pkClose(); }); $('#pkX').onclick = pkClose; $('#pkNo').onclick = pkClose; return d; }
function pkClose() { exStop(); exSndStop(); EX.thq = []; if (EX.pk && EX.pk.io) EX.pk.io.disconnect(); const d = $('#pk'); if (d) d.classList.remove('on'); document.body.classList.remove('pkOpen'); EX.pk = null; }
async function pkShow(f, v) {
  const P = EX.pk; if (!P) return; P.cur = v; const sel = P.sel, o = [...sel.options].find(x => x.value === v), val = o ? o.textContent.replace(/^\d+\.\s*/, '') : '';
  $$('#pkL .pkR').forEach(r => r.classList.toggle('on', r.dataset.v === v)); $('#pkOk').textContent = v === sel.value ? '이걸로 고르기 (지금 고른 것)' : '이걸로 고르기: ' + val;
  const T = exT(f, v), c = $('#pkC'), n = $('#pkN');
  const sl = $('#pkSl'); sl.style.display = EX_SLOW.includes(f) ? 'flex' : 'none';
  if (EX_SLOW.includes(f)) { // Ver0.35 (지시 35): 이 창 안에서도 슬로우 시간·느리기를 바로 조정, 위 나란히 보기에 바로 반영
    sl.innerHTML = '<label>슬로우로 흐르는 시간 <select id="pkSec">' + $('#slowSec').innerHTML + '</select></label><label>얼마나 느리게 <select id="pkRate">' + $('#qRate').innerHTML + '</select></label>';
    $('#pkSec').value = $('#slowSec').value; $('#pkRate').value = String(f === 'slowRate' ? v : S.video.slowRate);
    const re = () => { $('#slowSec').value = $('#pkSec').value; S.video.slowRate = $('#pkRate').value; slowSecSet(true); const nv = f === 'slowRate' ? String(S.video.slowRate) : f === 'slowLen' ? String(S.video.slowLen) : (EX.pk ? EX.pk.cur : v); if (f === 'slowLen' && EX.pk && ![...EX.pk.sel.options].some(o => o.value === nv)) ensureOpt(EX.pk.sel, nv, nv + '초'); pkShow(f, nv); };
    $('#pkSec').onchange = re; $('#pkRate').onchange = re;
    exSlowOn(c, Object.assign({}, S.video, T), n); return; }
  if (f === 'mu' || f === 'mvol' || f === 'beat') exMusic(T, 10);
  const items = await exPhotos(); if (!EX.pk || EX.pk.cur !== v) return; if (!items.length) { n.textContent = '미리 보기를 불러오지 못했습니다.'; return; }
  const B = exBuild(items, T, 360); n.textContent = exNote(f, val); exLoop(c, B, ['vs', 'use', 'lo', 'kind'].includes(f)); }
/* 작은 그림: 한 장면만 그려서 넣는다. 화면에 보이는 줄만, 하나씩 차례로 */
async function pkThumbRun() { if (EX.thBusy) return; EX.thBusy = true;
  try { const items = await exPhotos();
    while (EX.thq.length && EX.pk) { const { c, f, v } = EX.thq.shift(); if (!document.body.contains(c)) continue;
      try { const B = exBuild(items, exT(f, v), 150), g = c.getContext('2d'); c.width = B.W; c.height = B.H; const t = B.plan.intro + Math.min(1.8, B.plan.body * .45); B.draw(g, Math.max(B.plan.intro, t - 1)); B.draw(g, t); } catch (e) { }
      await new Promise(r => setTimeout(r, 16)); } } finally { EX.thBusy = false; } }
function pkOpen(sel) {
  const f = sel.id; if (!EX_FIELDS[f]) return; exClose(); const d = $('#pk') || pkBuild();
  EX.pk = { f, sel, cur: sel.value }; $('#pkT').textContent = (sel.closest('label') && sel.closest('label').querySelector('span') ? sel.closest('label').querySelector('span').textContent : EX_FIELDS[f]);
  const th = EX_THUMB.includes(f);
  $('#pkL').innerHTML = [...sel.options].map(o => '<button type="button" class="pkR' + (th ? ' th' : '') + '" data-v="' + esc(o.value) + '">' + (th ? '<canvas width="2" height="2"></canvas>' : '') + '<span>' + esc(o.textContent) + '</span></button>').join('');
  $$('#pkL .pkR').forEach(r => r.onclick = () => pkShow(f, r.dataset.v));
  if (th && 'IntersectionObserver' in window) { EX.pk.io = new IntersectionObserver(es => { es.forEach(e => { if (e.isIntersecting) { const r = e.target; EX.pk.io.unobserve(r); EX.thq.push({ c: r.querySelector('canvas'), f, v: r.dataset.v }); } }); pkThumbRun(); }, { root: $('#pkL') }); $$('#pkL .pkR').forEach(r => EX.pk.io.observe(r)); }
  d.classList.add('on'); document.body.classList.add('pkOpen');
  $('#pkOk').onclick = () => { const v = EX.pk ? EX.pk.cur : sel.value; pkClose(); if (sel.value !== v) { sel.value = v; sel.dispatchEvent(new Event('change', { bubbles: true })); } };
  pkShow(f, sel.value); const on = $('#pkL .pkR.on'); if (on) setTimeout(() => on.scrollIntoView({ block: 'center' }), 30); }
/* 칸 위에 투명한 덮개를 씌워서, 누르면 기본 목록 대신 미리 보기 목록 창이 열린다 ([고르면 예시 보기]를 끄면 원래 목록) */
Object.keys(EX_FIELDS).forEach(id => { const sel = $('#' + id); if (!sel || sel.tagName !== 'SELECT') return;
  const w = document.createElement('span'); w.className = 'pkW'; sel.parentNode.insertBefore(w, sel); w.appendChild(sel);
  const cv = document.createElement('span'); cv.className = 'pkO'; cv.title = '눌러서 미리 보며 고르기'; w.appendChild(cv);
  cv.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); if (typeof ctl !== 'undefined' && ctl && !ctl.done) { sel.focus(); return; } pkOpen(sel); }); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && EX.pk) pkClose(); });

/* ===== 분위기 단추·자동 추천도 먼저 미리 보기 (지시 23) ===== */
function exMood(title, note) {
  if (!EX.on) return false; const box = $('#moodQ').closest('.slowbox');
  exStyle(box, title, note, true, S[TAB], '<button type="button" class="btn red" id="exMake">✨ 이대로 만들기</button><button type="button" class="btn" id="exBack">원래 설정으로 되돌리기</button>').then(() => {
    const mk = $('#exMake'), bk = $('#exBack'); if (mk) mk.onclick = () => { exClose(); if (!ITEMS[TAB].length) { toast('먼저 ①에서 ' + (TAB === 'video' ? '동영상' : '사진') + '을 고르거나 [🍝 샘플로 먼저 해 보기]를 누르세요.', 8000); return; } $('#bMake').click(); };
    if (bk) bk.onclick = () => { if (MOOD_BK[TAB]) { S[TAB] = Object.assign({}, MOOD_BK[TAB]); MOOD_BK[TAB] = null; saveSet(); showTab(); $$('#moodQ button').forEach(x => x.classList.remove('on')); toast('분위기를 누르기 전 설정으로 되돌렸습니다.'); } exClose(); }; });
  return true; }

/* ===== 색감 맞춤 오프닝 컷 고르기 (지시 19·20): 컷마다 작은 움직이는 그림 + 체크로 빼기 ===== */
const OPX = { raf: 0, vis: false };
function opSync() {
  const T = S[TAB], th = openTheme(T.lo), on = T.open !== '0', cuts = String(T.openCuts || '111'); $('#openOn').checked = on; $('#opName').textContent = OPEN_NAME[th] + ' (색감 "' + LOOKS[+T.lo][0] + '"에 맞춤)';
  $$('#opCuts input').forEach((x, i) => { x.checked = cuts[i] !== '0'; x.disabled = !on; }); $('#opBox').classList.toggle('off', !on);
  const n = on ? [...cuts].filter(x => x !== '0').length : 0; $('#opInfo').textContent = n ? '맨 앞에 컷 ' + n + '개 (' + (n * OPEN_LEN / 3).toFixed(1) + '초)가 들어갑니다. 체크를 끈 컷은 빠집니다.' : '오프닝 컷을 넣지 않습니다.'; }
function opSave(cuts) { S[TAB].openCuts = cuts; if (!/1/.test(cuts)) S[TAB].open = '0'; else S[TAB].open = '1'; saveSet(); opSync(); try { preview(); } catch (e) { } }
$('#openOn').addEventListener('change', e => { S[TAB].open = e.target.checked ? '1' : '0'; if (e.target.checked && !/1/.test(S[TAB].openCuts || '')) S[TAB].openCuts = '111'; saveSet(); opSync(); });
$$('#opCuts input').forEach((x, i) => x.addEventListener('change', () => { const a = String(S[TAB].openCuts || '111').split(''); a[i] = x.checked ? '1' : '0'; opSave(a.join('')); }));
$('#opNone').onclick = () => { S[TAB].open = '0'; saveSet(); opSync(); toast('오프닝 컷을 모두 뺐습니다.'); };
$('#opAll').onclick = () => { S[TAB].open = '1'; opSave('111'); toast('오프닝 컷 3개를 모두 넣습니다.'); };
$('#lo').addEventListener('change', () => setTimeout(opSync, 0)); $('#vs').addEventListener('change', () => setTimeout(opSync, 0));
async function opMedia() { try { const it = await exPhotos(); OPX.media = it.length > 1 ? [it[1], it[0]] : it; } catch (e) { } }
setInterval(() => { if (OPX.vis) opMedia(); }, 4000); opMedia();
function opBig(start) { const T = S[TAB], th = openTheme(T.lo), L = LOOKS[+T.lo][1], cuts = [0, 1, 2], kept = String(T.openCuts || '111'), cl = OPEN_LEN / 3;
  let d = $('#bigv'); if (d) d.remove(); d = document.createElement('div'); d.id = 'bigv'; document.body.appendChild(d);
  d.innerHTML = '<div class="bvT"><b id="bvL"></b><button type="button" id="bvX">닫기 ✕</button></div><div class="bvM"><canvas id="bvC"></canvas></div><div class="bvB"><button type="button" id="bvP">◀ 앞 컷</button><button type="button" id="bvN">뒤 컷 ▶</button></div>';
  const c = $('#bvC'), first = (OPX.media && OPX.media[0]) || null, ar = T.ar && T.ar !== 'orig' ? T.ar.split(':').map(Number) : [9, 16]; const H = Math.min(innerHeight - 140, 900), W = Math.round(H * ar[0] / ar[1] / 2) * 2; c.width = Math.min(W, innerWidth - 20); c.height = Math.round(c.width * ar[1] / ar[0]);
  const g = c.getContext('2d'); let k = Math.max(0, cuts.indexOf(start)); if (k < 0) k = 0; let t0 = performance.now(), raf = 0;
  const go = dk => { k = (k + dk + cuts.length) % cuts.length; t0 = performance.now(); };
  $('#bvX').onclick = () => { cancelAnimationFrame(raf); d.remove(); }; $('#bvP').onclick = () => go(-1); $('#bvN').onclick = () => go(1);
  const loop = () => { if (!document.body.contains(c)) return; const tt = (performance.now() - t0) / 1000; if (tt > cl) t0 = performance.now(); const ci = cuts[k] != null ? cuts[k] : start;
    $('#bvL').textContent = '오프닝 컷 ' + (ci + 1) + ' (' + OPEN_NAME[th] + ')' + (T.open === '0' || kept[ci] === '0' ? ' · 지금은 빠진 컷' : '');
    try { drawOpening(g, c.width, c.height, ci * cl + Math.min(cl - .001, (performance.now() - t0) / 1000), th, OPEN_LEN, OPX.media, SHARED.shop.trim() || '샘플 가게'); applyLook(g, c.width, c.height, L, tt, false); } catch (e) { }
    raf = requestAnimationFrame(loop); }; loop(); }
$$('#opCuts canvas').forEach((c, i) => { c.title = '눌러서 크게 보기'; c.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); opBig(i); }); });
(function opAnim() { const cs = $$('#opCuts canvas'), t0 = performance.now(), cl = OPEN_LEN / 3;
  if ('IntersectionObserver' in window) new IntersectionObserver(es => { OPX.vis = es.some(e => e.isIntersecting); }).observe($('#opBox')); else OPX.vis = true;
  const loop = () => { if (OPX.vis && !document.hidden && !(typeof ctl !== 'undefined' && ctl && !ctl.done)) { const T = S[TAB], th = openTheme(T.lo), L = LOOKS[+T.lo][1], t = ((performance.now() - t0) / 1000) % cl;
      cs.forEach((c, i) => { const g = c.getContext('2d'); try { drawOpening(g, c.width, c.height, i * cl + t, th, OPEN_LEN, OPX.media, SHARED.shop.trim() || '샘플 가게'); applyLook(g, c.width, c.height, L, t, false); } catch (e) { } }); }
    OPX.raf = requestAnimationFrame(loop); }; loop(); })();
opSync();

/* ===== 슬로우로 흐르는 시간 고르기 (Ver0.25, 지시 25): 완성 영상에서 몇 초 동안 슬로우가 흐를지 + 얼마나 느리게, 고르면 바로 미리 보기 ===== */
const SLOW_SECS = [1, 1.5, 2, 3, 4, 5, 6, 8, 10, 12, 15, 20];
function ensureOpt(sel, v, t) { if (![...sel.options].some(o => o.value === v)) { const o = document.createElement('option'); o.value = v; o.textContent = t; sel.appendChild(o); } sel.value = v; }
function slowSecSync() { const T = S.video, rate = +T.slowRate, out = +T.slowLen / rate, ss = $('#slowSec');
  let best = SLOW_SECS[0]; SLOW_SECS.forEach(x => { if (Math.abs(x - out) < Math.abs(best - out)) best = x; }); ss.value = String(best); $('#qRate').value = String(T.slowRate);
  $('#slowSecN').textContent = '원본 ' + (+T.slowLen) + '초를 ' + Math.round(1 / rate) + '배 느리게 → 완성 영상에서 ' + out.toFixed(1) + '초 동안 슬로우 (영상이 짧으면 그 영상 길이 안에서 맞춥니다)'; }
$('#slowSec').innerHTML = SLOW_SECS.map(x => '<option value="' + x + '">' + x + '초</option>').join('');
$('#qRate').innerHTML = SLOW_RATE.map(x => '<option value="' + x[0] + '">' + x[1].replace(/ \(.*\)/, '') + '</option>').join('');
function slowSecSet(quiet) { const T = S.video, rate = +T.slowRate, sec = +$('#slowSec').value, len = Math.round(sec * rate * 100) / 100;
  T.slowLen = String(len); ensureOpt($('#slowLen'), T.slowLen, len + '초'); $('#slowRate').value = String(T.slowRate); if (T.slowMode === 'off' && !quiet) { T.slowMode = 'each'; $('#slowMode').value = 'each'; try { slowChips(); } catch (e) { } }
  saveSet(); slowSecSync(); if (EX.on && !quiet) exSlow($('#slowQ').closest('.slowbox'), '슬로우 ' + sec + '초 · ' + Math.round(1 / rate) + '배 느리게'); }
$('#slowSec').addEventListener('change', () => slowSecSet());
$('#qRate').addEventListener('change', () => { const sec = +$('#slowSec').value; S.video.slowRate = $('#qRate').value; slowSecSet(); });
['slowLen', 'slowRate', 'slowMode'].forEach(id => $('#' + id).addEventListener('change', () => setTimeout(slowSecSync, 0)));
if (S.video.slowLen && ![...$('#slowLen').options].some(o => o.value === String(S.video.slowLen))) ensureOpt($('#slowLen'), String(S.video.slowLen), (+S.video.slowLen) + '초');
slowSecSync();

/* ===== 가게 이름·키워드를 넣을 곳 (Ver0.26, 지시 26): 처음·중간·마지막 체크, 고르면 미리 보기 ===== */
function capAutoNow() { const T = S[TAB], it = ITEMS[TAB], body = TAB === 'video' ? Math.min(+T.len || 60, it.reduce((s, x) => s + (x.dur || 3), 0)) : it.length * (+T.per || 3); return capAutoPlan(T, it, body || 15); }
function capAtSync() { const au = SHARED.capAuto !== '0', AU = au ? capAutoNow() : null, a = AU ? AU.at : String(SHARED.capAt || '111'); $('#capAuto').checked = au; $('#capAt').classList.toggle('au', au);
  $$('#capAt input[data-i]').forEach(x => { x.checked = a[+x.dataset.i] !== '0'; });
  const n = ['처음', '중간', '마지막'].filter((x, i) => a[i] !== '0'), e = $('#capAtN');
  if (AU) { e.innerHTML = '<b>🤖 AI가 정한 곳: ' + (n.join('·') || '넣지 않음') + (AU.every > 1 && a[1] !== '0' ? ' (중간 키워드는 장면 하나 건너 하나씩)' : '') + '</b><br>' + AU.lines.map(x => '· ' + esc(x)).join('<br>') + '<br>직접 정하려면 아래 칸을 누르세요 (자동이 꺼집니다).'; return; }
  e.textContent = n.length ? n.join('·') + '에 넣습니다.' + (a[0] !== '0' ? ' 처음 제목 화면에는 가게 이름과 키워드 몇 개가 함께 나옵니다.' : '') : '가게 이름·키워드를 넣지 않습니다 (장면 칸에 쓴 "이 장면 문구"도 빠집니다).'; }
$('#capAuto').addEventListener('change', () => { if ($('#capAuto').checked) SHARED.capAuto = '1'; else { SHARED.capAuto = '0'; SHARED.capAt = capAutoNow().at; } saveSet(); capAtSync(); try { preview(); } catch (e) { }
  if (EX.on) exStyle($('#capAt'), '가게 이름·키워드 넣을 곳: ' + (SHARED.capAuto === '1' ? '🤖 자동' : '직접'), SHARED.capAuto === '1' ? 'AI가 영상 종류·연령대·품질·내용을 보고 정한 곳에 넣은 모습입니다.' : '지금 체크된 곳에 넣은 모습입니다.', false); });
$$('#capAt input[data-i]').forEach(x => x.addEventListener('change', () => { if (SHARED.capAuto !== '0') { SHARED.capAt = capAutoNow().at; SHARED.capAuto = '0'; } const a = String(SHARED.capAt || '111').split(''); a[+x.dataset.i] = x.checked ? '1' : '0'; SHARED.capAt = a.join(''); saveSet(); capAtSync(); try { preview(); } catch (e) { }
  if (EX.on) { const n = ['처음', '중간', '마지막'].filter((y, i) => SHARED.capAt[i] !== '0'); exStyle($('#capAt'), '가게 이름·키워드 넣을 곳: ' + (n.join('·') || '넣지 않음'), '가게 이름·키워드가 ' + (n.length ? n.join('·') + '에' : '어디에도 안') + ' 들어간 모습입니다 (본편 처음부터 끝까지 돌아갑니다).', false); } }));
capAtSync();

/* ===== 손가락을 길게 누르거나 마우스를 올리면 설명 (Ver0.30, 지시 30) =====
   설명이 있는 체크 칸·단추에 파란 ⓘ 표시도 붙여, 눌러서 바로 볼 수 있게 한다 */
function tipTitle(b) { return (b.querySelector('span') || b).textContent.trim().replace(/\s+/g, ' ').replace(/ⓘ$/, '').slice(0, 30); }
function tipBubble(b, x, y) { let d = $('#tipb'); if (!d) { d = document.createElement('div'); d.id = 'tipb'; document.body.appendChild(d); }
  d.innerHTML = '<b></b><span></span><button type="button" aria-label="닫기">✕</button>'; d.querySelector('b').textContent = tipTitle(b); d.querySelector('span').textContent = b.dataset.tip; d.querySelector('button').onclick = tipHide;
  d.style.display = 'block'; const r = b.getBoundingClientRect(), w = d.offsetWidth, h = d.offsetHeight; let L = Math.min(innerWidth - w - 8, Math.max(8, (x != null ? x : r.left) - w / 2)), T = r.bottom + 8; if (T + h > innerHeight - 8) T = Math.max(8, r.top - h - 8);
  d.style.left = L + 'px'; d.style.top = T + 'px'; }
function tipHide() { const d = $('#tipb'); if (d) d.style.display = 'none'; }
(function () { let lp = null, sx = 0, sy = 0, hv = null, fired = null;
  document.addEventListener('pointerdown', e => { const tb = $('#tipb'); if (tb && tb.style.display === 'block' && !tb.contains(e.target) && !e.target.closest('.tipq')) tipHide();
    const b = e.target.closest('[data-tip]'); if (!b || e.pointerType === 'mouse') return; sx = e.clientX; sy = e.clientY; clearTimeout(lp);
    lp = setTimeout(() => { lp = null; fired = b; tipBubble(b, sx); try { navigator.vibrate && navigator.vibrate(15); } catch (x) { } }, 550); }, true);
  document.addEventListener('pointermove', e => { if (lp && Math.hypot(e.clientX - sx, e.clientY - sy) > 12) { clearTimeout(lp); lp = null; } }, true);
  ['pointerup', 'pointercancel'].forEach(n => document.addEventListener(n, () => { clearTimeout(lp); lp = null; }, true));
  window.addEventListener('click', e => { if (fired && fired.contains(e.target)) { e.preventDefault(); e.stopPropagation(); fired = null; return; } fired = null;
    const q = e.target.closest('.tipq'); if (q) { e.preventDefault(); e.stopPropagation(); tipBubble(q.closest('[data-tip]'), e.clientX); } }, true);
  document.addEventListener('contextmenu', e => { if (e.target.closest('[data-tip]') && fired) e.preventDefault(); }, true);
  document.addEventListener('pointerover', e => { if (e.pointerType !== 'mouse') return; const b = e.target.closest('[data-tip]'); clearTimeout(hv); if (!b) return; hv = setTimeout(() => tipBubble(b, e.clientX), 450); });
  document.addEventListener('pointerout', e => { if (e.pointerType !== 'mouse') return; const b = e.target.closest('[data-tip]'); if (b && !b.contains(e.relatedTarget)) { clearTimeout(hv); tipHide(); } });
  const mark = root => (root || document).querySelectorAll('label[data-tip], .capat[data-tip] .sbt, .slowsel[data-tip]').forEach(el => { const host = el.matches('.sbt') ? el : (el.querySelector('span') || el); if (host.querySelector('.tipq')) return; const q = document.createElement('span'); q.className = 'tipq'; q.textContent = 'ⓘ'; q.title = '눌러서 설명 보기'; host.appendChild(q); });
  mark(); new MutationObserver(() => mark($('#sbox'))).observe($('#sbox'), { childList: true }); })();

/* ===== 영상 종류 + 보는 사람 연령대 (Ver0.33, 지시 33) ===== */
function ageBig(T) { const a = AGES.find(x => x.id === (T && T.age)); return a && a.big ? a.big : 1; }
function applyAge(tab, id, n) { const A = AGES.find(x => x.id === id), T = S[tab]; if (!A) return; T.age = id; if (id === 'all') return;
  const k = n || 0, pick = L => L[k % L.length]; T.vs = pick(A.vs); T.mu = pick(A.mu); T.cap = pick(A.cap); T.lo = pick(A.lo); T.tone = A.tone; T.seed = newSeed(T.seed);
  if (tab === 'photo') { T.per = A.per; if (T.kb !== 'ai') T.kb = +A.per >= 4 ? 'slow' : 'normal'; } else { T.slowRate = A.rate; } }
const TYPEQ = [['shorts', '▶ 유튜브 쇼츠'], ['reels', '📸 인스타 릴스'], ['tiktok', '🎵 틱톡'], ['insta', '🖼 인스타 피드'], ['youtube', '📺 유튜브 일반'], ['place', '📍 네이버 플레이스'], ['receipt', '🧾 영수증 리뷰'], ['blog', '📝 블로그'], ['kakao', '💬 카카오톡']];
$('#typeQ').innerHTML = TYPEQ.map(x => '<button type="button" data-u="' + x[0] + '">' + x[1] + '</button>').join('');
$('#ageQ').innerHTML = AGES.map(a => '<button type="button" data-a="' + a.id + '">' + a.n + '</button>').join('');
function ageSync() { const T = S[TAB]; $$('#typeQ button').forEach(b => b.classList.toggle('on2', b.dataset.u === T.use)); $$('#ageQ button').forEach(b => b.classList.toggle('on2', b.dataset.a === (T.age || 'all')));
  const A = AGES.find(x => x.id === (T.age || 'all')); $('#ageN').textContent = A ? A.why : ''; try { capAtSync(); } catch (e) { } }
$$('#typeQ button').forEach(b => b.onclick = () => { const sel = $('#use'); sel.value = b.dataset.u; sel.dispatchEvent(new Event('change', { bubbles: true })); ageSync();
  setTimeout(() => { if (EX.on) exStyle($('#ageBox'), '영상 종류 "' + b.textContent.trim() + '"', '"' + b.textContent.trim() + '"에 맞춘 화면 모양·길이로 만든 모습입니다. ' + ((USES.find(x => x.id === b.dataset.u) || {}).why || ''), true); }, 60); });
const AGE_N = { video: 0, photo: 0 };
$$('#ageQ button').forEach(b => b.onclick = () => { const tab = TAB; if (!MOOD_BK[tab]) MOOD_BK[tab] = Object.assign({}, S[tab]); const id = b.dataset.a; applyAge(tab, id, AGE_N[tab]++); saveSet(); showTab(); ageSync();
  const A = AGES.find(x => x.id === id), T = S[tab];
  if (id === 'all') { toast('연령대를 "전체"로 했습니다. 지금 고른 스타일 그대로 만듭니다.'); return; }
  exMood('연령대 "' + A.n + '"', A.why + ' 지금: 스타일 "' + VSTYLES[+T.vs][0] + '", 음악 "' + MUSIC[+T.mu][0] + '", 문구 "' + CAPS[+T.cap][0] + '", 말투 "' + TONES[+T.tone][0] + '". 다시 누르면 같은 나이대의 다른 조합이 나옵니다.'); });
ageSync();

$('#bAiOrd').onclick = () => aiOrder();
['slowMode', 'kb', 'slowLen', 'hl'].forEach(id => { const e = $('#' + id); if (e) e.addEventListener('change', () => setTimeout(() => { drawItems(); }, 0)); });
