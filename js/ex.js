/* 고르면 예시 보기 (Ver0.18, 지시 18)
   스타일·문구·색감·슬로우·장면 넘김·올릴 곳 등을 고르면, 고른 칸 바로 아래에 짧은 움직이는 예시를 보여 준다.
   내가 고른 사진·영상이 있으면 그걸로, 없으면 샘플(피자) 사진·영상으로 보여 준다. 원본은 읽기만 한다. */
'use strict';
const EX = { on: lsG('exOn') !== '0', raf: 0, box: null, vids: [], media: null };
const EX_FIELDS = { vs: '영상 스타일', lo: '화질 스타일(색감)', cap: '문구 스타일', tone: '문구 말투', slowMode: '슬로우 모션', slowRate: '슬로우 빠르기', slowLen: '슬로우 길이', pro: '프로 영상 마감', kind: '찍은 내용', ar: '화면 모양', fit: '맞추는 방법', kb: '사진 움직임', use: '올릴 곳', beat: '박자 맞추기', per: '사진 한 장 시간', mvol: '음악 크기', mu: '음악 스타일' };
function exImg(src) { return new Promise(r => { const im = new Image(); im.onload = () => r({ el: im, sw: im.naturalWidth, sh: im.naturalHeight, cap: '' }); im.onerror = () => r(null); im.src = src; }); }
function exVid(src) { return new Promise(r => { const v = document.createElement('video'); v.muted = true; v.playsInline = true; v.setAttribute('playsinline', ''); v.loop = true; v.preload = 'auto';
  v.onloadeddata = () => r(v); v.onerror = () => r(null); v.src = src; setTimeout(() => r(v.readyState >= 2 ? v : null), 8000); }); }
async function exPhotos() { // 예시에 쓸 사진 3장: 내가 고른 사진 → 없으면 샘플
  const mine = ITEMS.photo.filter(x => x.el).slice(0, 3); if (mine.length >= 2) return mine.map(x => ({ el: x.el, sw: x.sw, sh: x.sh, cap: '' }));
  if (!EX.media) EX.media = (await Promise.all(['samples/pizza_p2.jpg', 'samples/sushi_p13.jpg', 'samples/pasta_p14.jpg'].map(exImg))).filter(Boolean);
  return EX.media; }
function exStop() { cancelAnimationFrame(EX.raf); EX.raf = 0; EX.vids.forEach(v => { try { v.pause(); } catch (e) { } }); }
function exClose() { exStop(); if (EX.box) EX.box.remove(); EX.box = null; }
function exPanel(anchor, title) {
  exStop(); if (!EX.box) { EX.box = document.createElement('div'); EX.box.id = 'exBox'; }
  const lab = anchor.closest('label') || anchor; const host = lab.closest('.row') || lab; host.after(EX.box);
  EX.box.innerHTML = '<div class="exT"><b>예시: ' + esc(title) + '</b><button type="button" id="exX">닫기</button></div><canvas id="exC"></canvas><div class="exN" id="exN"></div>';
  $('#exX').onclick = exClose; return $('#exC');
}
/* 스타일 예시: 고른 설정 그대로 사진 3장으로 짧은 영상을 그려서 계속 돌려 보여 준다 */
async function exStyle(anchor, title, note, whole) {
  const c = exPanel(anchor, title), items = await exPhotos(); if (!items.length) { $('#exN').textContent = '예시를 불러오지 못했습니다.'; return; }
  const T = Object.assign({}, S[TAB], { per: TAB === 'photo' ? S.photo.per : '2' }), first = items[0], o = outSize(T, first), s = 440 / Math.max(o.W, o.H), W = Math.round(o.W * s / 2) * 2, H = Math.round(o.H * s / 2) * 2;
  c.width = W; c.height = H;
  const plan = planPhotos(items, T, W, H), bk = { shop: SHARED.shop, kw: SHARED.kw };
  if (!SHARED.kw.trim()) SHARED.kw = '갓 구운 화덕 피자, 오늘 들어온 생선, 진한 토마토 소스'; if (!SHARED.shop.trim()) SHARED.shop = '샘플 가게';
  buildCaps(plan, items, T); const cr = creditLines(T); SHARED.shop = bk.shop; SHARED.kw = bk.kw;
  const vs = VSTYLES[+T.vs][1], grade = T.pro === '1' ? KINDS[kindNow(TAB)].grade : null;
  const draw = makeFrameDrawer(plan, { fit: T.fit, look: LOOKS[+T.lo][1], vs, cap: CAPS[+T.cap][1], grade, title: '샘플 가게', sub: '예시 화면', credits: cr });
  const g = c.getContext('2d'), t0 = performance.now();
  $('#exN').textContent = note || ('지금 고른 영상 스타일 "' + VSTYLES[+T.vs][0] + '", 색감 "' + LOOKS[+T.lo][0] + '", 문구 "' + CAPS[+T.cap][0] + '"로 만든 모습입니다. 계속 돌아갑니다.');
  const loop = () => { if (!EX.box || !document.body.contains(c)) return; const t0b = whole ? 0 : plan.intro, len = whole ? plan.total : Math.max(1, plan.intro + plan.body - t0b), t = t0b + ((performance.now() - t0) / 1000) % len; try { draw(g, t); } catch (e) { } EX.raf = requestAnimationFrame(loop); }; loop();
}
/* 슬로우 예시: 같은 장면을 왼쪽은 보통, 오른쪽은 고른 슬로우로 나란히 */
async function exSlow(anchor, title) {
  const c = exPanel(anchor, title), T = S.video;
  if (T.slowMode === 'off') { c.width = 300; c.height = 60; const g = c.getContext('2d'); g.fillStyle = '#eee'; g.fillRect(0, 0, 300, 60); g.fillStyle = '#333'; g.font = '700 16px "Noto Sans KR"'; g.textAlign = 'center'; g.fillText('슬로우를 쓰지 않습니다', 150, 36); $('#exN').textContent = ''; return; }
  $('#exN').textContent = '불러오는 중…';
  const mine = ITEMS.video.find(x => x.url), src = mine ? mine.url : 'samples/pizza_1.' + (typeof vidExt !== 'undefined' ? vidExt : 'mp4');
  const [a, b] = await Promise.all([exVid(src), exVid(src)]); if (!a || !b) { $('#exN').textContent = '예시 영상을 불러오지 못했습니다.'; return; }
  EX.vids = [a, b]; const rate = +T.slowRate, L = Math.min(+T.slowLen, (a.duration || 4) * .8), st = Math.max(0, (a.duration || 4) * .4 - L / 2);
  const W = 320, H = 200; c.width = W; c.height = H; const g = c.getContext('2d');
  a.playbackRate = 1; b.playbackRate = rate; a.currentTime = st; b.currentTime = st; a.play().catch(() => { }); b.play().catch(() => { });
  $('#exN').textContent = '같은 ' + L + '초를 왼쪽은 보통 빠르기, 오른쪽은 ' + SLOW_RATE.find(x => x[0] === T.slowRate)[1] + '로 보여 줍니다. 완성 영상에서는 이 부분이 ' + (L / rate).toFixed(1) + '초 동안 천천히 흐르고, 원래 소리는 꺼지고 음악만 나옵니다. (' + SLOW_MODE.find(x => x[0] === T.slowMode)[1] + ')';
  const half = (v, x, lab) => { g.save(); g.beginPath(); g.rect(x, 0, W / 2 - 2, H); g.clip(); g.fillStyle = '#000'; g.fillRect(x, 0, W / 2, H); drawMedia(g, v, v.videoWidth, v.videoHeight, W / 2 - 2, H, 'cover'); g.restore(); };
  const loop = () => { if (!EX.box || !document.body.contains(c)) { exStop(); return; }
    if (a.currentTime > st + L || a.currentTime < st - .3) a.currentTime = st; if (b.currentTime > st + L || b.currentTime < st - .3) b.currentTime = st;
    g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
    g.save(); g.translate(0, 0); half(a, 0); g.restore(); g.save(); g.translate(W / 2 + 2, 0); half(b, 0); g.restore();
    g.font = '800 15px "Noto Sans KR"'; g.textAlign = 'center'; g.fillStyle = 'rgba(0,0,0,.6)'; g.fillRect(0, H - 28, W, 28); g.fillStyle = '#fff'; g.fillText('보통', W / 4, H - 9); g.fillStyle = '#ffd54f'; g.fillText('슬로우 ' + Math.round(1 / rate) + '배 느리게', W * .75, H - 9);
    EX.raf = requestAnimationFrame(loop); }; loop();
}
function exFor(f, el) {
  if (!EX.on || (typeof ctl !== 'undefined' && ctl && !ctl.done)) return; // 만드는 중에는 예시를 띄우지 않음
  const name = EX_FIELDS[f]; if (!name) return; const opt = el.options ? el.options[el.selectedIndex] : null, val = opt ? opt.textContent.replace(/^\d+\.\s*/, '') : '';
  if (f === 'slowMode' || f === 'slowRate' || f === 'slowLen') { if (TAB === 'video') exSlow(el, name + ' "' + val + '"'); return; }
  if (f === 'mu' || f === 'mvol') { exStyle(el, name + ' "' + val + '"', '음악은 소리라서 그림으로 보여 드릴 수 없습니다. 바로 옆 [▶ 듣기]를 누르면 10초 들어 볼 수 있습니다. 아래는 지금 설정 전체로 만든 모습입니다.'); return; }
  const notes = { cap: '고른 문구 스타일 "' + val + '" 글자가 장면 위에 나오는 모습입니다. 글자 모양·색·나오는 움직임을 확인하세요.', tone: '문구 말투 "' + val + '"로 키워드가 바뀐 모습입니다.', lo: '고른 색감 "' + val + '" 그대로 입힌 모습입니다.', pro: val + ': 카메라 움직임·색·가장자리 흐림이 어떻게 들어가는지 보세요.', ar: '화면 모양 "' + val + '" 모습입니다.', use: '"' + val + '"에 맞춘 모양·문구로 만든 모습입니다.', kb: '사진 움직임 "' + val + '" 모습입니다.' };
  exStyle(el, name + ' "' + val + '"', notes[f], f === 'vs' || f === 'use');
}
document.addEventListener('change', e => { const el = e.target; if (!el || !el.id) return; if (el.id === 'exOn') return; if (EX_FIELDS[el.id]) setTimeout(() => exFor(el.id, el), 30); });
$('#exOn').checked = EX.on; $('#exOn').addEventListener('change', e => { EX.on = e.target.checked; lsS('exOn', EX.on ? '1' : '0'); if (!EX.on) exClose(); else toast('이제 칸에서 하나를 고르면 바로 아래에 예시가 나옵니다.'); });
/* 빠른 단추(슬로우·분위기)도 예시 */
document.querySelectorAll('#slowQ button').forEach(b => b.addEventListener('click', () => { if (b.dataset.m !== 'more' && EX.on) setTimeout(() => exSlow($('#slowQ').closest('.slowbox'), '슬로우 모션 "' + b.textContent + '"'), 50); }));
