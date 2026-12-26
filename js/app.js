/* 사진·동영상 자동 편집 - 화면 동작 */
'use strict';
const VER = APP_VER, ICON_V = '07', OFFICIAL = 'https://ds4eqm-lgtm.github.io/photo-video-edit/', APPNAME = '사진·동영상 자동 편집';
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
// Ver0.54 (지침 32 바뀜): 단추를 누를 때 설명을 띄우지 않는다. 설명은 PC 5초 머무름 / 모바일 폰 1초 길게 누름 (tip5.js)

/* ---------- 지금 하는 일 (이름 + 단계 + 막대 + %) ---------- */
const JOB = { name: '', stage: '', pct: 0, next: '', t0: 0 };
function job(name, stage, pct, next) { if (name != null) { if (name !== JOB.name) JOB.t0 = Date.now(); JOB.name = name; } if (stage != null) JOB.stage = stage; if (pct != null) JOB.pct = pct; if (next != null) JOB.next = next; drawJob(); 
  bgNote(); }
/* Ver 0.72: 화면이 꺼져도 만드는 동안 모바일 폰 알림 줄에 '지금 하는 일 · N%'를 띄운다 (앱판 0.72 이상) */
let bgNoteAt = 0, bgNoteTx = '';
function bgNote(force) { try { if (!window.PVEApp || !PVEApp.bgProg || !ctl) return; const tx = (JOB.name || '') + (JOB.stage ? ' · ' + JOB.stage : ''), now = Date.now(); if (!force && (now - bgNoteAt < 1000 || tx === bgNoteTx)) return; bgNoteAt = now; bgNoteTx = tx; PVEApp.bgProg(tx, Math.round(Math.max(0, Math.min(100, JOB.pct || 0)))); } catch (e) { } }
function drawJob() {
  const n = JOB.name;
  $('#jobT').textContent = n ? '지금 하는 일: ' + n + (JOB.stage ? ' · 지금 단계: ' + JOB.stage : '') : '지금 하는 일: 없음 (기다리는 중)';
  const p = Math.max(0, Math.min(100, JOB.pct || 0)); // pct가 -1이면 % 없이 하는 일 (예: 말로 넣기 듣는 중)
  if (n && JOB.pct < 0) { $('#jobP').textContent = '🎤'; $('#jobB').style.width = '100%'; $('#jobB').style.opacity = (Date.now() / 1000 | 0) % 2 ? '.35' : '.8'; }
  else { $('#jobP').textContent = (n ? p.toFixed(p < 100 && p % 1 ? 1 : 0) : 0) + '%'; $('#jobB').style.width = (n ? p : 0) + '%'; $('#jobB').style.opacity = '1'; }
  const q = queue.length ? ' · 끝나면 이어서: ' + queue.map(j => j.label).join(', ') : (JOB.next ? ' · 끝나면 이어서: ' + JOB.next : '');
  $('#jobS').textContent = n ? Math.round((Date.now() - JOB.t0) / 1000) + '초 지남' + (ctl && ctl.paused ? ' · 잠깐 멈춤' : ' · 동작 중') + q : '사진·동영상을 골라 [자동으로 만들기]를 누르세요';
  $('#jobBtns').style.display = ctl && !ctl.done ? 'flex' : 'none'; $('#jPause').textContent = ctl && ctl.paused ? '▶ 이어서 만들기' : '⏸ 잠깐 멈춤';
}
setInterval(() => { if (JOB.name) drawJob(); }, 1000);
function idle() { JOB.name = ''; JOB.stage = ''; JOB.pct = 0; JOB.next = ''; drawJob(); }

/* ---------- 상태 ---------- */
const DEF = {
  video: { tone: 0, q: 'np', ar: '9:16', fit: 'blur', vs: 0, lo: 2, mu: 18, cap: 8, mvol: '0.7', len: 'auto', osnd: '0.35', thumbAt: 'auto', slowMode: 'ai', slowLen: '1', slowRate: '0.33', seed: 1, use: 'custom', beat: '1', hl: '1', kind: 'auto', pro: '1', pp: '1', open: '1', openCuts: '111', age: 'all', still: '1' },
  photo: { tone: 0, q: 'np', ar: 'orig', fit: 'blur', vs: 2, lo: 9, mu: 0, cap: 4, mvol: '0.7', per: '3', kb: 'full', pout: 'both', wm: '1', seed: 1, use: 'custom', beat: '1', kind: 'auto', pro: '1', pp: '1', open: '1', openCuts: '111', age: 'all' },
};
let S = ld('set', null) || {}; for (const k of ['video', 'photo']) S[k] = Object.assign({}, DEF[k], S[k] || {});
function applyUse(tab, id) { const u = USES.find(x => x.id === id); if (!u) return; S[tab].use = id; const pr = tab === 'video' ? u.v : u.p; if (pr) Object.assign(S[tab], pr); }
{ const sv0 = ld('set', null) || {}; for (const k of ['video', 'photo']) if (!sv0[k]) applyUse(k, 'place'); }
{ const sv0 = ld('set', null) || {}; if (sv0.video && !sv0.video.v10 && S.video.slowMode === 'off') S.video.slowMode = 'each'; S.video.v10 = 1; } // 0.10: 슬로우 모션을 기본으로 켬 (한 번만) // 처음 쓰는 분은 네이버 플레이스에 맞춰 시작, 전에 쓰던 분은 고른 그대로(직접 고르기)
{ const sv0 = ld('set', null) || {}; if (!S.video.v36) { if (S.video.slowMode === 'each') S.video.slowMode = 'ai'; if (S.photo.kb === 'normal') S.photo.kb = 'ai'; S.video.v36 = 1; } } // 0.36 (지시 36): 자동 선택은 AI가 영상 전체를 보고 (한 번만 바꿈)
{ if (!S.photo.v75) { S.photo.kb = 'full'; S.photo.v75 = 1; } } // 0.75 (대표님 지시): 사진은 화면 가득 + 넘어가기만을 처음 값으로 (한 번만, 다시 고르면 그대로)
let SHARED = Object.assign({ shop: '', kw: '', place: '', name: '', capAt: '111', capAuto: '1' }, ld('shared', {}));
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
/* Ver 0.84 (대표님 지시): 음악 고를 때 빠르기·분위기 체크 단추 + AI가 알아서 고르기. 체크한 것만 목록에 남긴다 */
function muFill() { const T = S[TAB], on = T.muF || [], sel = $('#mu'), cur = +T.mu; const ok = (m) => !on.length || MU_FILT.some(f => on.includes(f[0]) && f[2](m));
  sel.innerHTML = MUSIC.map((m, i) => ok(m) ? '<option value="' + i + '">' + (i + 1) + '. ' + m[0] + ' (' + m[1] + ')</option>' : '').join('');
  if (!ok(MUSIC[cur])) { const nw = MUSIC.map((m, i) => i).filter(i => i >= 50 && ok(MUSIC[i])), f = nw.length ? nw[0] : MUSIC.findIndex(ok); if (f >= 0) { T.mu = f; saveSet(); } } sel.value = String(T.mu);
  document.querySelectorAll('#muQ label').forEach(l => { const c = l.querySelector('input'); c.checked = on.includes(c.dataset.f); l.classList.toggle('on', c.checked); }); }
$('#muQ').insertAdjacentHTML('beforeend', MU_FILT.map(f => '<label><input type="checkbox" data-f="' + f[0] + '"> ' + f[1] + ' <small>' + MUSIC.filter(f[2]).length + '</small></label>').join(''));
$('#muQ').addEventListener('change', e => { const k = e.target.dataset.f; if (!k) return; const T = S[TAB], on = new Set(T.muF || []); if (e.target.checked) on.add(k); else on.delete(k); T.muF = [...on]; saveSet(); muFill(); try { preview(); } catch (er) { } });
$('#muAI').addEventListener('click', () => { const T = S[TAB], k = kindNow(TAB), K = KINDS[k], v = VSTYLES[+T.vs][1]; T.muF = []; T.mu = K && K.mu != null ? K.mu : v.mu; saveSet(); muFill(); try { preview(); } catch (er) { }
  toast((SENSED[TAB] ? '고른 ' + (TAB === 'video' ? '동영상' : '사진') + '이 "' + K.n + '"(으)로 보여 ' : '아직 고른 것이 없어 지금 영상 스타일에 맞춰 ') + '음악 "' + MUSIC[T.mu][0] + '"을(를) 골랐습니다. 체크 단추로 바꾸셔도 됩니다.', 9000); });
fillSel('cap', CAPS, (x, i) => i, (x, i) => (i + 1) + '. ' + x[0]);
fillSel('use', USES, x => x.id, x => x.n);
fillSel('kind', [['auto', '알아서 (사진·영상을 보고 알아봄)'], ...Object.entries(KINDS).map(([k, v]) => [k, v.n])], x => x[0], x => x[1]);
fillSel('q', QUALITY, x => x.id, x => x.n);
fillSel('ar', ASPECT, x => x.id, x => x.n);
fillSel('fit', FIT, x => x.id, x => x.n);
fillSel('slowMode', SLOW_MODE, x => x[0], x => x[1]);
fillSel('slowLen', SLOW_LEN, x => x[0], x => x[1]);
fillSel('slowRate', SLOW_RATE, x => x[0], x => x[1]);
const TAB_FIELDS = ['use', 'beat', 'hl', 'kind', 'pro', 'pp', 'tone', 'q', 'ar', 'fit', 'vs', 'lo', 'mu', 'cap', 'mvol', 'len', 'still', 'osnd', 'thumbAt', 'slowMode', 'slowLen', 'slowRate', 'per', 'kb', 'pout', 'wm'];
function useWhy() { const u = USES.find(x => x.id === S[TAB].use); $('#useWhy').textContent = u && u.why ? '맞춘 내용: ' + u.why + ' 아래에서 바꾸면 "직접 고르기"가 됩니다.' : '화질·모양·길이를 아래에서 직접 고릅니다.'; }
function slowChips() { const m = S.video.slowMode; document.querySelectorAll('#slowQ button').forEach(b => b.classList.toggle('on', b.dataset.m === m)); $('.slowbox').classList.toggle('off', m === 'off'); }
function showTab() {
  $$('nav.tabs button').forEach(b => b.classList.toggle('on', b.dataset.tab === TAB));
  $$('.v-only').forEach(e => e.classList.toggle('hide', TAB !== 'video')); $$('.p-only').forEach(e => e.classList.toggle('hide', TAB !== 'photo'));
  const T = S[TAB]; try { muFill(); } catch (e) { } for (const f of TAB_FIELDS) { const e = $('#' + f); if (e && T[f] != null) e.value = String(T[f]); } useWhy(); slowChips(); try { opSync(); ageSync(); } catch (e) { }
  $('#shop').value = SHARED.shop; $('#kw').value = SHARED.kw; $('#place').value = SHARED.place; $('#myName').value = SHARED.name;
  $('#pickT').textContent = TAB === 'video' ? '＋ 동영상 고르기 (여러 개)' : '＋ 사진 고르기 (여러 장)'; document.querySelectorAll('#srcPick .spN').forEach(e => e.textContent = TAB === 'video' ? '동영상' : '사진'); try { window.PVEGAL && PVEGAL.counts && PVEGAL.counts(TAB); } catch (e) { }
  $('#fileIn').accept = TAB === 'video' ? 'video/*' : 'image/*';
  $('#len2').value = String(S.video.len); drawItems(); showResult(); preview();
  try { history.replaceState(null, '', location.pathname + location.search + '#' + TAB); } catch (e) { }
}
for (const f of TAB_FIELDS) { const e = $('#' + f); if (!e) continue; e.addEventListener('change', () => { S[TAB][f] = e.value;
  if (f === 'use') { applyUse(TAB, e.value); for (const g of ['q', 'ar', 'len', 'pout']) if ($('#' + g)) $('#' + g).value = String(S[TAB][g]); const u = USES.find(x => x.id === e.value); if (u && u.why) toast(u.n + '에 맞췄습니다. ' + u.why); }
  if (['q', 'ar', 'len', 'pout'].includes(f) && S[TAB].use !== 'custom') { const u = USES.find(x => x.id === S[TAB].use), pr = u && (TAB === 'video' ? u.v : u.p); if (pr && pr[f] != null && String(pr[f]) !== e.value) { S[TAB].use = 'custom'; $('#use').value = 'custom'; } }
  useWhy(); slowChips(); try { kindInfo(); } catch (x) { }
  if (f === 'vs') { const v = VSTYLES[+e.value][1]; S[TAB].mu = v.mu; S[TAB].lo = v.lo; S[TAB].cap = v.ca; S[TAB].muF = []; try { muFill(); } catch (er) { } $("#mu").value = v.mu; $("#lo").value = v.lo; $("#cap").value = v.ca; toast('어울리는 음악·화질 스타일·문구 스타일도 함께 골랐습니다. 따로 바꿔도 됩니다.'); }
  saveSet(); preview(); }); }
/* Ver0.47 (지시 47): 만들기 단추 바로 위 "⏱ 올릴 영상 길이" = ④ 완성 길이와 같은 값 */
$('#len2').innerHTML = $('#len').innerHTML;
$('#len2').addEventListener('change', e => { $('#len').value = e.target.value; $('#len').dispatchEvent(new Event('change')); });
$('#len').addEventListener('change', e => { $('#len2').value = e.target.value; stillNote(); });
$('#still').addEventListener('change', () => stillNote());
$('#shop').addEventListener('keydown', e => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); $('#kw').focus(); } });
for (const f of ['shop', 'kw', 'place']) $('#' + f).addEventListener('input', e => { SHARED[f] = e.target.value; saveSet(); if (f !== 'place') { preview(); try { capAtSync(); } catch (x) { } } });
$('#myName').addEventListener('change', e => { SHARED.name = e.target.value.trim(); saveSet(); beat(); });
$$('nav.tabs button').forEach(b => b.addEventListener('click', () => { TAB = b.dataset.tab; showTab(); }));

document.querySelectorAll('#slowQ button').forEach(b => b.addEventListener('click', () => { if (b.dataset.m === 'more') { $('#slowMode').closest('section').scrollIntoView({ behavior: 'smooth', block: 'center' }); return; }
  S.video.slowMode = b.dataset.m; $('#slowMode').value = b.dataset.m; saveSet(); slowChips(); drawItems();
  toast(b.dataset.m === 'off' ? '슬로우 모션을 껐습니다.' : '영화 같은 슬로우 모션: ' + SLOW_MODE.find(x => x[0] === b.dataset.m)[1] + ' (' + SLOW_RATE.find(x => x[0] === S.video.slowRate)[1] + '). 만든 영상에서 그 부분이 천천히 흐르고 원래 소리는 꺼집니다.'); }));
/* ---------- 갤러리에서 고르기 ---------- */
/* Ver 0.77: 앱판(0.77 이상)에서는 [＋ 고르기]가 앱 안 갤러리를 연다 (고른 것이 사라지지 않음, 100장 제한 없음) */
$('#pickL').addEventListener('click', e => { if (window.PVEGAL && !window.__galSkip && e.target.id !== 'fileIn') { e.preventDefault(); PVEGAL.show(TAB); } }, true);
$('#fileIn').addEventListener('change', async e => { const files = [...e.target.files]; e.target.value = ''; if (!files.length) return; await addFiles(files, TAB); });
/* Ver0.46 (지시 46): 4K·긴 영상 (예: 4K 40분). 원본은 통째로 읽지 않고 필요한 곳만 읽는다 (메모리에 올리지 않음, 원본 그대로).
   PC에서는 장면을 최대 720곳 살펴 좋은 곳을 고르고, 완성 길이 3·5·10분, 4K 출력도 고를 수 있다. 모바일 폰에서는 PC를 권한다 */
function longNote(it) { const d = it.dur || 0, big = Math.max(it.sw || 0, it.sh || 0) >= 2560, mb = it.file && it.file.size ? it.file.size / 1048576 : 0, long = d >= 600;
  if (!long && !big) return; const pc = !(AND || IOS), mm = Math.round(d / 60);
  const what = (big ? '4K ' : '') + (long ? mm + '분 ' : '') + '영상' + (mb ? ' (' + (mb >= 1024 ? (mb / 1024).toFixed(1) + 'GB' : Math.round(mb) + 'MB') + ')' : '');
  if (pc) toast(what + '입니다. PC에서는 원본을 통째로 올리지 않고 필요한 곳만 읽어서, 장면 ' + Math.min(720, Math.round(d * 2)) + '곳을 살펴 좋은 곳을 고릅니다. 완성 길이는 ④에서 3·5·10분까지, 화질은 4K까지 고를 수 있습니다. 만드는 데는 완성 길이만큼 시간이 걸립니다.', 14000);
  else toast(what + '입니다. 모바일 폰에서도 되지만 느리고 전지를 많이 씁니다. 긴 4K 영상은 PC판(바탕화면 바로가기)에서 하시면 훨씬 편합니다. 원본은 그대로입니다.', 14000); }
/* ===== Ver 0.74 (2026-12-26 대표님 지시): 업데이트되거나 앱을 닫았다 켜도 골라 둔 사진·동영상·순서·장면 문구·슬로우·설정이 그대로 남고,
   만들던 것은 저절로 다시 만든다. 고른 파일의 '복사본'을 이 기기 안(IndexedDB)에만 보관한다. 원본은 읽기만 하고 절대 바꾸지 않는다.
   저장 공간: 이 앱이 쓸 수 있는 몫의 80%를 넘기면 그 파일은 보관하지 않고(목록에는 남음) 알려 준다. 목록에서 ✕로 빼면 복사본도 지운다. */
const KEEP = (function () {
  const DBN = 'pve-keep', ST = 'files', MT = 'meta'; let dbp = null, timer = 0, ready = false, warned = false;
  const db = () => dbp || (dbp = new Promise((res, rej) => { try { const r = indexedDB.open(DBN, 1); r.onupgradeneeded = () => { const d = r.result; if (!d.objectStoreNames.contains(ST)) d.createObjectStore(ST); if (!d.objectStoreNames.contains(MT)) d.createObjectStore(MT); }; r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); } catch (e) { rej(e); } }));
  const tx = (st, mode, fn) => db().then(d => new Promise((res, rej) => { const t = d.transaction(st, mode), o = t.objectStore(st); let out; const q = fn(o); if (q) q.onsuccess = () => out = q.result; t.oncomplete = () => res(out); t.onerror = t.onabort = () => rej(t.error); }));
  const metaOf = it => ({ id: it.id, cap: it.cap || '', slow: !!it.slow, slowAt: it.slowAt, sample: !!it.sample, sc: it.sc || null, still: it.still || null, name: it.name });
  async function put(it, tab) { try {
      if (it.mid) { await tx(ST, 'readwrite', o => o.put({ tab, mid: it.mid, mkind: it.mkind, name: it.name, type: it.file && it.file.type, lm: it.file && it.file.lastModified || 0 }, it.id)); it.kept = 1; sync(); return; } /* 0.77 앱 안 갤러리에서 고른 것은 복사본 없이 사진 번호만 적어 둔다 (저장 공간을 쓰지 않음) */
      const f = it.file; if (!f) return; let est = null; try { est = navigator.storage && navigator.storage.estimate ? await navigator.storage.estimate() : null; } catch (e) { }
      if (est && est.quota && (est.usage || 0) + f.size > est.quota * .8) { it.noKeep = 1; if (!warned) { warned = true; toast('모바일 폰(PC) 저장 공간이 모자라 "' + it.name + '" 등 일부는 보관하지 못했습니다. 앱을 닫았다 켜면 그것만 다시 골라 주세요. 원본은 그대로입니다.', 12000); } return; }
      try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (e) { }
      await tx(ST, 'readwrite', o => o.put({ tab, blob: f, name: f.name, type: f.type, lm: f.lastModified || 0 }, it.id)); it.kept = 1; sync(); } catch (e) { it.noKeep = 1; } }
  function sync() { if (!ready) return; clearTimeout(timer); timer = setTimeout(async () => { try {
      const m = { at: Date.now(), video: ITEMS.video.filter(x => x.kept).map(metaOf), photo: ITEMS.photo.filter(x => x.kept).map(metaOf) };
      await tx(MT, 'readwrite', o => o.put(m, 'list'));
      const keep = new Set([...m.video, ...m.photo].map(x => x.id)); const keys = await tx(ST, 'readonly', o => o.getAllKeys());
      const gone = (keys || []).filter(k => !keep.has(k)); if (gone.length) await tx(ST, 'readwrite', o => { gone.forEach(k => o.delete(k)); return null; });
    } catch (e) { } }, 400); }
  async function restore() { try {
      const m = await tx(MT, 'readonly', o => o.get('list')); if (!m) return 0; let n = 0;
      for (const tab of ['video', 'photo']) { const L = m[tab] || []; if (!L.length) continue; const files = [], metas = [];
        for (const x of L) { const r = await tx(ST, 'readonly', o => o.get(x.id));
          if (r && r.mid) { try { const q = await fetch(location.origin + location.pathname.replace(/[^\/]*$/, '') + '__m/file/' + (r.mkind || 'image') + '/' + r.mid); if (q.ok) { const b = await q.blob(), f = new File([b], r.name || x.name || 'file', { type: r.type || b.type, lastModified: r.lm || Date.now() }); f._mid = r.mid; f._mkind = r.mkind; files.push(f); metas.push(x); } } catch (e) { } continue; }
          if (r && r.blob) { files.push(new File([r.blob], r.name || x.name || 'file', { type: r.type || r.blob.type, lastModified: r.lm || Date.now() })); metas.push(x); } }
        if (files.length) { await addFiles(files, tab, metas); n += files.length; } }
      return n; } catch (e) { console.error(e); return 0; } finally { ready = true; sync(); } }
  return { put, sync, restore, get ready() { return ready; } };
})();
async function addFiles(files, tab, metas) {
  const list = ITEMS[tab], name0 = metas ? '지난번에 골라 둔 ' + (tab === 'video' ? '동영상' : '사진') + ' 다시 불러오기' : '고른 ' + (tab === 'video' ? '동영상' : '사진') + ' 불러오기';
  const wasBusy = !!ctl; if (!wasBusy) job(name0, '0 / ' + files.length, 0);
  let n = 0, bad = 0;
  for (const f of files) {
    const it = { id: Math.random().toString(36).slice(2), kind: tab === 'video' ? 'video' : 'image', file: f, name: f.name, url: URL.createObjectURL(f), cap: '', slow: false, slowAt: 50 };
    if (f._mid) { it.mid = f._mid; it.mkind = f._mkind; }
    const M = metas && metas[n]; if (M) { it.id = M.id; it.cap = M.cap || ''; it.slow = !!M.slow; it.slowAt = M.slowAt == null ? 50 : M.slowAt; if (M.sample) it.sample = true; if (M.sc) { it.sc = M.sc; it.still = M.still; } it.kept = 1; }
    try { if (it.kind === 'video') { await loadVideo(it); list.push(it); if (tab === TAB) drawItems();
        if (!it.sc) longNote(it); if (!it.sc) await scanVideo(it, (p, eta) => { if (!wasBusy) job(name0, (n + 1) + ' / ' + files.length + ' · 좋은 장면 찾는 중 ' + Math.round(p * 100) + '%' + (eta || ''), (n + p) / files.length * 100); }); }
      else { await loadImage(it); photoScore(it); list.push(it); }
      if (!it.kept) KEEP.put(it, tab); }
    catch (x) { bad++; URL.revokeObjectURL(it.url); }
    n++; if (!wasBusy) job(name0, n + ' / ' + files.length, n / files.length * 100);
    if (tab === TAB) drawItems();
  }
  if (!wasBusy) idle();
  if (n - bad > 0) senseAfter(tab);
  if (bad) toast(bad + '개는 이 브라우저가 열 수 없는 형식이라 뺐습니다 (예: 아이폰 HEIC 사진을 안드로이드에서 열 때). 원본은 그대로입니다.', 9000);
  preview();
}
function loadVideo(it) { return new Promise((res, rej) => { const v = document.createElement('video'); v.muted = true; v.playsInline = true; v.setAttribute('playsinline', ''); v.preload = 'auto'; v.crossOrigin = 'anonymous'; v.src = it.url;
  const to = setTimeout(() => rej(new Error('timeout')), 20000);
  v.onloadedmetadata = () => { it.dur = isFinite(v.duration) ? v.duration : 0; it.sw = v.videoWidth; it.sh = v.videoHeight; const tt = Math.min(1, it.dur / 3); v.onseeked = async () => { clearTimeout(to); v.onseeked = null; it.el = v; it.thumb = await snapVideo(v, it.sw, it.sh, tt); res(); }; try { v.currentTime = tt; } catch (e) { v.onseeked(); } };
  v.onerror = () => { clearTimeout(to); rej(new Error('err')); }; }); }
/* 좋은 장면 찾기 (Ver0.9): 영상을 작게 여러 번 들여다보고 움직임·또렷함·밝기로 점수를 매긴다.
   원본은 읽기만 한다. 자동 편집 앱들이 '하이라이트 자동 고르기'로 하는 일과 같은 방식 */
async function scanVideo(it, onp) {
  const v = it.el, d = it.dur; if (!v || !(d > 1.5)) return; const cap = !(AND || IOS) ? 720 : d > 120 ? 120 : 40, n = Math.max(8, Math.min(cap, Math.round(d * 2))), w = 128, h = 72, t0s = performance.now(); // Ver0.46: 긴 영상은 촘촘히
  const c = mkCanvas(w, h), g = c.getContext('2d', { willReadFrequently: true }); let prev = null; const sc = [], hist = []; // Ver0.49: hist = 앞의 5곳 (깜빡이 무시용)
  const seek = t => new Promise(r => { const to = setTimeout(r, 1500); v.onseeked = () => { clearTimeout(to); v.onseeked = null; r(); }; try { v.currentTime = t; } catch (e) { clearTimeout(to); r(); } });
  try {
    for (let k = 0; k < n; k++) { const t = (k + .5) * d / n; await seek(t); g.drawImage(v, 0, 0, w, h); const px = g.getImageData(0, 0, w, h).data;
      const L = new Float32Array(w * h); let br = 0; for (let i = 0; i < w * h; i++) { L[i] = px[i * 4] * .3 + px[i * 4 + 1] * .59 + px[i * 4 + 2] * .11; br += L[i]; } br /= w * h;
      let sh = 0; for (let y = 0; y < h; y++) for (let x = 1; x < w; x++) sh += Math.abs(L[y * w + x] - L[y * w + x - 1]); sh /= w * h;
      let mo = 0; if (prev) { for (let i = 0; i < w * h; i++) mo += Math.abs(L[i] - prev[i]); mo /= w * h; } prev = L;
      let mr = 0; const B = new Float32Array(144); if (hist.length) { for (let i = 0; i < w * h; i++) { let m = 1e9; for (const P of hist) { const dd = Math.abs(L[i] - P[i]); if (dd < m) m = dd; } mr += m; B[(((i / w) | 0) / 8 | 0) * 16 + ((i % w) / 8 | 0)] += m / 64; } mr /= w * h; }
      hist.unshift(L); if (hist.length > 5) hist.pop();
      sc.push({ t, mo, sh, br, mr, B }); if (onp) { const el = (performance.now() - t0s) / 1000, rem = el / (k + 1) * (n - k - 1); onp((k + 1) / n, n > 60 && k > 3 ? ' · 남은 시간 약 ' + (rem >= 90 ? Math.round(rem / 60) + '분' : Math.max(1, Math.round(rem)) + '초') + ' (' + (k + 1) + '/' + n + '곳)' : ''); } }
    if (sc.length > 1) { sc[0].mo = sc[1].mo; sc[0].mr = sc[1].mr; sc[0].B = sc[1].B; }
    { const all = []; sc.forEach(x => x.B.forEach(v => all.push(v))); all.sort((a, b) => a - b); const bt = Math.max(6, 3 * (all[Math.floor(all.length * .25)] || 0)); // 잡티(어두운 아침의 화면 잡음)보다 확실히 큰 변화만
      sc.forEach(x => { x.mb = 0; for (const v of x.B) if (v > bt) x.mb++; delete x.B; }); }
    const mx = k => Math.max(1e-6, ...sc.map(x => x[k]));
    const mM = mx('mr'), mS = mx('sh'); sc.forEach(x => { const dark = x.br < 40 ? (40 - x.br) / 40 : 0, blown = x.br > 235 ? (x.br - 235) / 20 : 0;
      const mo = x.mr / mM, shake = mo > .85 ? (mo - .85) * 2 : 0; x.s = mo * .5 + (x.sh / mS) * .5 - dark * .6 - blown * .3 - shake * .4; });
    it.sc = sc; it.still = stillRanges(sc, d);
  } catch (e) { it.sc = null; } // 읽을 수 없으면 고르게 나눠 쓴다
  await seek(Math.min(1, d / 3));
}
/* Ver0.47 (지시 47): 움직임이 없는 기다리는 장면 찾기. 이웃한 살핀 곳끼리 그림이 거의 같으면(움직임 점수가 아주 낮으면) 그 사이는 "멈춘 장면".
   3초 넘게 이어진 곳만 멈춘 장면으로 보고, 앞뒤 0.5초는 남겨 둔다 (움직이기 시작하는 순간은 살림) */
function stillRanges(sc, d) { if (!sc || sc.length < 4) return [];
  const mos = sc.slice(1).map(x => x.mo).sort((a, b) => a - b), p75 = mos[Math.floor(mos.length * .75)] || 0, thr = Math.max(.8, p75 * .12), dt = d / sc.length, out = [];
  const st0 = k => sc[k].mb != null ? sc[k].mb <= 1 : sc[k].mo < thr; // Ver0.49: 비상 깜빡이·불빛만 바뀌면 멈춘 것 (화면 144칸 중 1칸 이하만 바뀜)
  const st = k => st0(k) || (k > 0 && k + 1 < sc.length && st0(k - 1) && st0(k + 1)); // 멈춘 곳 사이에 한 번 튄 것(화면 잡티)은 무시
  let i = 1; while (i < sc.length) { if (!st(i)) { i++; continue; } let j = i; while (j + 1 < sc.length && st(j + 1)) j++;
    let a = sc[i - 1].t, b = sc[j].t; if (i - 1 === 0) a = 0; if (j === sc.length - 1) b = d;
    if (b - a >= Math.max(3, 2 * dt)) { a = a === 0 ? 0 : a + .5; b = b === d ? d : b - .5; if (b - a > 1) out.push([a, b]); } i = j + 1; }
  if (out.reduce((s, [a, b]) => s + b - a, 0) > d * .9) return []; // 영상 전체가 잔잔하면 (가만히 찍은 상품 등) 빼지 않는다
  return out; }
function stillOn(it) { return S.video.still !== '0' && it && it.still && it.still.length; }
function liveParts(it, a, b) { if (!stillOn(it)) return [[a, b]]; let parts = [[a, b]];
  for (const [s, e] of it.still) { const nx = []; for (const [x, y] of parts) { if (e <= x || s >= y) { nx.push([x, y]); continue; } if (s > x) nx.push([x, s]); if (e < y) nx.push([e, y]); } parts = nx; }
  parts = parts.filter(([x, y]) => y - x > .3); return parts.length ? parts : [[a, b]]; }
function liveLen(it, a, b) { return liveParts(it, a, b).reduce((s, [x, y]) => s + y - x, 0); }
function stillNote() { const e = $('#stillNote'); if (!e) return; const vs = ITEMS.video.filter(it => it.still && it.still.length), tot = vs.reduce((s, it) => s + it.still.reduce((a, [x, y]) => a + y - x, 0), 0);
  if (TAB !== 'video' || !vs.length || tot < 3) { e.style.display = 'none'; return; } e.style.display = 'block';
  const f = s => s >= 60 ? Math.floor(s / 60) + '분 ' + Math.round(s % 60) + '초' : Math.round(s) + '초';
  const want = S.video.len === 'full' ? 600 : S.video.len === 'auto' ? 60 : +S.video.len, keep = Math.min(10, Math.max(1, Math.round(want * .05 * 2) / 2));
  e.innerHTML = S.video.still !== '0' ? '⏸ 움직임 없는 장면 <b>' + f(tot) + '</b>(' + vs.reduce((s, it) => s + it.still.length, 0) + '곳)을 찾았습니다. 비상 깜빡이·불빛만 바뀌고 차와 사람이 서 있는 곳도 멈춘 장면으로 봅니다. 완성 영상에는 도착한 모습만 <b>' + keep + '초</b> 짧게 넣고, 나머지는 움직이는 곳에서 고릅니다.' : '⏸ 움직임 없는 장면 ' + f(tot) + '을 찾았지만 "그대로 두기"라서 빼지 않습니다.'; }
/* ===== AI가 영상·사진 전체를 보고 고르기 (Ver0.36, 지시 36) — 모두 모바일 폰 안에서, 원본은 읽기만 =====
   영상: 좋은 장면 찾기(scanVideo)에서 매긴 움직임·또렷함·밝기 점수로, 슬로우 길이만 한 구간마다 점수를 내서
   "움직임이 크고(자르기·붓기·김·불꽃 같은 순간) 흔들리지 않고 또렷한" 구간을 고른다. 영상끼리 비교해 점수가 높은 영상에만 슬로우를 건다.
   사진: 또렷함·색의 풍부함·밝기로 점수를 매겨 위쪽 사진은 천천히 오래 보여 준다 */
function photoScore(it) { try { const c = mkCanvas(64, 64), g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(it.el, 0, 0, 64, 64); const d = g.getImageData(0, 0, 64, 64).data;
  let br = 0, sat = 0, sh = 0; const L = new Float32Array(4096);
  for (let i = 0; i < 4096; i++) { const r = d[i * 4], gg = d[i * 4 + 1], b = d[i * 4 + 2], mx = Math.max(r, gg, b), mn = Math.min(r, gg, b); L[i] = r * .3 + gg * .59 + b * .11; br += L[i]; sat += mx ? (mx - mn) / mx : 0; }
  for (let y = 0; y < 64; y++) for (let x = 1; x < 64; x++) sh += Math.abs(L[y * 64 + x] - L[y * 64 + x - 1]);
  br /= 4096; sat /= 4096; sh /= 4096; const dark = br < 50 ? (50 - br) / 50 : 0, blown = br > 225 ? (br - 225) / 30 : 0;
  it.ps = { br, sat, sh, s: Math.min(1, sh / 18) * .55 + sat * .45 - dark * .5 - blown * .3 }; } catch (e) { it.ps = null; }
  try { it.focus = photoFocus(it.el, it.sw, it.sh); } catch (e) { } }
/* Ver 0.75: 화면 가득 채울 때 어디를 기준으로 자를지 (사람 얼굴·피부색 > 또렷한 곳). 0~1 좌표. 사진은 읽기만 한다 */
function photoFocus(el, sw, sh) { const w = 64, h = Math.max(8, Math.round(64 * sh / sw)), c = mkCanvas(w, h), g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(el, 0, 0, w, h);
  const d = g.getImageData(0, 0, w, h).data, L = new Float32Array(w * h); let sx = 0, sy = 0, sw2 = 0, kx = 0, ky = 0, kw = 0;
  for (let i = 0; i < w * h; i++) { const r = d[i * 4], gg = d[i * 4 + 1], b = d[i * 4 + 2]; L[i] = r * .3 + gg * .59 + b * .11;
    const cb = 128 - .1687 * r - .3313 * gg + .5 * b, cr = 128 + .5 * r - .4187 * gg - .0813 * b; if (cb > 77 && cb < 127 && cr > 137 && cr < 173 && L[i] > 60) { const x = i % w, y = (i / w) | 0; kx += x; ky += y; kw++; } }
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const i = y * w + x, e = Math.abs(L[i + 1] - L[i - 1]) + Math.abs(L[i + w] - L[i - w]), q = e * e; sx += x * q; sy += y * q; sw2 += q; }
  const skin = kw / (w * h); let fx = sw2 ? sx / sw2 / w : .5, fy = sw2 ? sy / sw2 / h : .5;
  if (skin > .015 && skin < .6) { fx = kx / kw / w * .75 + fx * .25; fy = ky / kw / h * .75 + fy * .25; fy = Math.max(0, fy - .05); } /* 사람(피부색)이 있으면 그쪽, 얼굴이 위에 있도록 조금 위로 */
  return { x: Math.min(1, Math.max(0, fx)), y: Math.min(1, Math.max(0, fy)), person: skin > .015 && skin < .6 }; }
function aiSlowWin(it, Ls) { const sc = it.sc, d = it.dur || 0; if (!sc || sc.length < 3 || !(d > Ls * 1.2)) return null;
  const mM = Math.max(1e-6, ...sc.map(x => x.mo)), sM = Math.max(1e-6, ...sc.map(x => x.sh)); let best = null;
  for (let t = Ls / 2; t <= d - Ls / 2 + 1e-6; t += Math.max(.1, d / 60)) { let s = 0, n = 0;
    for (const x of sc) if (Math.abs(x.t - t) <= Ls / 2 + .2) { const mo = x.mo / mM, shake = mo > .9 ? (mo - .9) * 3 : 0, dark = x.br < 40 ? (40 - x.br) / 40 : 0; s += mo * .65 + (x.sh / sM) * .35 - shake * .5 - dark * .6; n++; }
    if (n && (!best || s / n > best.s)) best = { t, s: s / n }; }
  if (!best) return null; best.pct = Math.round(best.t / d * 100); return best; }
function aiPlan(tab) { const T = S[tab], out = { slow: {}, hero: {}, lines: [] };
  if (tab === 'video') { const items = ITEMS.video, Ls = +T.slowLen || 1, w = items.map(it => aiSlowWin(it, Math.min(Ls, (it.dur || 1) * .7)));
    const sc = w.filter(Boolean).map(x => x.s).sort((a, b) => b - a), k = Math.max(1, Math.ceil(sc.length * .6)), cut = sc.length ? sc[Math.min(k, sc.length) - 1] : 0;
    items.forEach((it, i) => { const x = w[i]; if (x && x.s >= cut && x.s > .2) { out.slow[i] = x; out.lines.push('영상 ' + (i + 1) + ': ' + x.t.toFixed(1) + '초 지점(영상의 ' + x.pct + '%)을 슬로우 — 움직임이 크고 또렷한 순간'); }
      else out.lines.push('영상 ' + (i + 1) + ': 슬로우 없이 보통 빠르기 — ' + (x ? '움직임이 적거나 흔들림이 많음' : '짧아서')); }); }
  else { const items = ITEMS.photo, ss = items.map(it => it.ps ? it.ps.s : 0), srt = ss.slice().sort((a, b) => b - a), k = Math.max(1, Math.round(items.length * .3)), cut = srt[k - 1];
    items.forEach((it, i) => { if (it.ps && ss[i] >= cut) { out.hero[i] = 1; out.lines.push('사진 ' + (i + 1) + ': 천천히 오래 (또렷하고 색이 풍부함)'); } }); if (!out.lines.length && items.length) out.lines.push('특별히 눈에 띄는 사진이 없어 모두 같은 빠르기로'); }
  return out; }
function aiNote() { const e = $('#aiNote'); if (!e) return; const T = S[TAB], on = TAB === 'video' ? T.slowMode === 'ai' : T.kb === 'ai';
  if (!on || !ITEMS[TAB].length) { e.style.display = 'none'; return; } const P = aiPlan(TAB);
  e.style.display = 'block'; e.innerHTML = '<b>🤖 AI가 ' + (TAB === 'video' ? '영상' : '사진') + ' 전체를 보고 고른 것</b> (모바일 폰 안에서 판단, 사진·영상은 밖으로 안 나감)<br>' + P.lines.map(esc).join('<br>') + (SENSED[TAB] ? '<br>찍은 내용: ' + esc(KINDS[SENSED[TAB].kind].n) + ' → 어울리는 스타일·음악·색감·문구로 맞춤' : '') + (TAB === 'video' && T.hl === '1' ? '<br>좋은 장면 골라 쓰기: 영상마다 움직임 많고 또렷한 곳부터 씀' : ''); }
function aiPlanFor(items, T) { const Ls = +T.slowLen || 1, w = items.map(it => aiSlowWin(it, Math.min(Ls, (it.dur || 1) * .7))), sc = w.filter(Boolean).map(x => x.s).sort((a, b) => b - a);
  const k = Math.max(1, Math.ceil(sc.length * .6)), cut = sc.length ? sc[Math.min(k, sc.length) - 1] : 0, o = {}; w.forEach((x, i) => { if (x && x.s >= cut && x.s > .2) o[i] = x; });
  if (!Object.keys(o).length && items.length) { let bi = 0, bd = 0; items.forEach((it, i) => { if ((it.dur || 0) > bd) { bd = it.dur; bi = i; } }); o[bi] = { t: (items[bi].dur || 2) * .5, s: 0 }; } return o; }
function aiOrder() { const list = ITEMS[TAB]; if (list.length < 3) { toast('3개 이상 고르면 AI가 순서를 추천합니다.'); return; }
  const sc = it => it.kind === 'video' ? (it.sc ? Math.max(...it.sc.map(x => x.s || 0)) : 0) : (it.ps ? it.ps.s : 0), byS = list.slice().sort((a, b) => sc(b) - sc(a)), first = byS[0], last = byS[1];
  const mid = list.filter(x => x !== first && x !== last); list.length = 0; list.push(first, ...mid, last); drawItems(); preview(); aiNote();
  toast('AI 순서 추천: 가장 눈에 띄는 ' + (TAB === 'video' ? '영상' : '사진') + '을 맨 앞에(첫 1초에 눈길), 두 번째로 좋은 것을 맨 끝에(여운) 두었습니다. 나머지는 고른 순서 그대로입니다. ◀ ▶로 바꿀 수 있습니다.', 10000); }
function sceneScore(it, a, b) { const sc = it.sc; if (!sc) return 0; let s = 0, n = 0; for (const x of sc) if (x.t >= a - .25 && x.t <= b + .25) { s += x.s; n++; }
  if (!n) { let best = sc[0]; for (const x of sc) if (Math.abs(x.t - (a + b) / 2) < Math.abs(best.t - (a + b) / 2)) best = x; return best.s; } return s / n; }
function loadImage(it) { return new Promise((res, rej) => { const im = new Image(); im.decoding = 'async'; im.onload = () => { it.sw = im.naturalWidth; it.sh = im.naturalHeight; it.el = im; it.thumb = snapThumb(im, it.sw, it.sh); res(); }; im.onerror = () => rej(new Error('img')); im.src = it.url; }); }
function snapThumb(el, sw, sh) { const c = mkCanvas(240, 240), g = c.getContext('2d'); const s = Math.max(240 / sw, 240 / sh); try { g.drawImage(el, (240 - sw * s) / 2, (240 - sh * s) / 2, sw * s, sh * s); } catch (e) { } return c.toDataURL('image/jpeg', .7); }
/* Ver0.29: 영상 칸이 검게만 보이던 문제. 모바일 폰은 자리 옮김(seek) 직후 화면이 아직 안 그려져 검은 그림이 찍힐 때가 있다.
   그림이 실제로 그려질 때까지 기다리고, 그래도 검으면 조금 옆 장면으로 다시 찍고, 마지막에는 잠깐 재생했다 멈춰서 찍는다 (원본은 그대로) */
function frameReady(v) { return new Promise(r => { let done = false; const ok = () => { if (!done) { done = true; r(); } }; try { if (v.requestVideoFrameCallback) v.requestVideoFrameCallback(ok); } catch (e) { } setTimeout(ok, 350); }); }
function darkPic(el, sw, sh) { try { const c = mkCanvas(16, 16), g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(el, 0, 0, 16, 16); const d = g.getImageData(0, 0, 16, 16).data; let s = 0; for (let i = 0; i < d.length; i += 4) s += d[i] + d[i + 1] + d[i + 2]; return s / (d.length / 4 * 3) < 6; } catch (e) { return false; } }
async function snapVideo(v, sw, sh, t) {
  const seek = x => new Promise(r => { const to = setTimeout(r, 1500); v.onseeked = () => { clearTimeout(to); v.onseeked = null; r(); }; try { v.currentTime = x; } catch (e) { clearTimeout(to); r(); } });
  await frameReady(v); if (!darkPic(v, sw, sh)) return snapThumb(v, sw, sh);
  for (const x of [t + .4, (v.duration || 2) * .5, (v.duration || 2) * .3]) { await seek(Math.max(0, Math.min((v.duration || 1) - .05, x))); await frameReady(v); if (!darkPic(v, sw, sh)) return snapThumb(v, sw, sh); }
  try { await v.play(); await new Promise(r => setTimeout(r, 400)); v.pause(); await frameReady(v); } catch (e) { } return snapThumb(v, sw, sh); }
/* 슬로우 위치를 초와 %로 함께 (Ver0.28, 지시 28), 그 자리 장면도 작게 */
function slowPosText(it) { const d = it.dur || 0, t = d * it.slowAt / 100; return '슬로우 위치: ' + t.toFixed(1) + '초 지점 · 영상의 ' + it.slowAt + '% (전체 ' + d.toFixed(1) + '초)'; }
async function slowSnap(it) { const v = it.el; if (!v || !(it.dur > 0)) return; const t = it.dur * it.slowAt / 100;
  await new Promise(r => { const to = setTimeout(r, 1500); v.onseeked = () => { clearTimeout(to); v.onseeked = null; r(); }; try { v.currentTime = t; } catch (e) { clearTimeout(to); r(); } }); await frameReady(v);
  it.slowTh = snapThumb(v, it.sw, it.sh); const im = document.querySelector('.it[data-id="' + it.id + '"] .slth'); if (im) im.src = it.slowTh; }
/* 사진·영상 크게 보기 (Ver0.27, 지시 27): 목록의 그림을 누르면 화면 가득 크게, ◀ ▶로 넘기기 */
function bigView(i) { const list = ITEMS[TAB]; if (!list.length) return; let k = i; let d = $('#bigv'); if (!d) { d = document.createElement('div'); d.id = 'bigv'; document.body.appendChild(d); }
  const show = () => { const it = list[k]; d.innerHTML = '<div class="bvT"><b>' + (k + 1) + ' / ' + list.length + '</b><button type="button" id="bvX">닫기 ✕</button></div><div class="bvM">' + (it.kind === 'video' ? '<video src="' + it.url + '" controls playsinline autoplay muted loop></video>' : '<img src="' + it.url + '" alt="">') + '</div><div class="bvB"><button type="button" id="bvP">◀ 앞</button><button type="button" id="bvN">뒤 ▶</button></div>';
    $('#bvX').onclick = () => { d.remove(); }; $('#bvP').onclick = () => { k = (k - 1 + list.length) % list.length; show(); }; $('#bvN').onclick = () => { k = (k + 1) % list.length; show(); };
    let sx = null; const m = d.querySelector('.bvM'); m.addEventListener('touchstart', e => { sx = e.touches[0].clientX; }, { passive: true }); m.addEventListener('touchend', e => { if (sx == null) return; const dx = e.changedTouches[0].clientX - sx; sx = null; if (Math.abs(dx) > 50) { k = (k + (dx < 0 ? 1 : -1) + list.length) % list.length; show(); } }); };
  show(); }
function fmtT(s) { s = Math.round(s || 0); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); }
function drawItems() {
  KEEP.sync();
  const list = ITEMS[TAB], box = $('#items'), AIP = (TAB === 'video' ? S.video.slowMode === 'ai' : S.photo.kb === 'ai') && list.length ? aiPlan(TAB) : null; setTimeout(() => { aiNote(); try { capAtSync(); stillNote(); } catch (x) { } }, 0);
  box.innerHTML = list.map((it, i) => '<div class="it" data-id="' + it.id + '"><img src="' + it.thumb + '" alt="" data-a="v" title="눌러서 크게 보기"><span class="no">' + (i + 1) + '</span>' + (it.kind === 'video' ? '<span class="du">' + fmtT(it.dur) + '</span>' : '') +
    '<div class="b"><button data-a="l" title="앞으로">◀</button><button data-a="r" title="뒤로">▶</button><button data-a="x" title="목록에서 빼기">✕</button></div>' +
    '<input type="text" data-a="c" placeholder="이 장면 문구 (비우면 키워드)" value="' + esc(it.cap) + '">' +
    (AIP && (AIP.slow[i] || AIP.hero[i]) ? '<div class="aip">🤖 ' + (AIP.slow[i] ? 'AI 슬로우: ' + AIP.slow[i].t.toFixed(1) + '초 지점 · ' + AIP.slow[i].pct + '%' : 'AI: 천천히 오래') + '</div>' : '') +
    (it.kind === 'video' ? '<div class="sl"><label><input type="checkbox" data-a="s"' + (it.slow ? ' checked' : '') + '> 이 영상 슬로우</label>' + (it.slow ? '<div class="slpos">' + slowPosText(it) + '</div><input type="range" min="0" max="100" value="' + it.slowAt + '" data-a="p"><div class="slthw"><img class="slth" alt="" src="' + (it.slowTh || it.thumb) + '"><span>이 장면 근처가 천천히 흐릅니다</span></div>' : '') + '</div>' : '') + '</div>').join('') +
    (list.length ? '' : '<div class="note">아직 고른 것이 없습니다.</div>');
  box.querySelectorAll('.it').forEach(el => { const id = el.dataset.id, i = list.findIndex(x => x.id === id), it = list[i];
    el.querySelectorAll('[data-a]').forEach(b => { const a = b.dataset.a;
      if (a === 'l') b.onclick = () => { if (i > 0) { [list[i - 1], list[i]] = [list[i], list[i - 1]]; drawItems(); preview(); } };
      if (a === 'r') b.onclick = () => { if (i < list.length - 1) { [list[i + 1], list[i]] = [list[i], list[i + 1]]; drawItems(); preview(); } };
      if (a === 'x') b.onclick = () => { list.splice(i, 1); drawItems(); preview(); toast('목록에서만 뺐습니다. 갤러리의 원본은 그대로입니다.'); };
      if (a === 'c') b.oninput = () => { it.cap = b.value; KEEP.sync(); };
      if (a === 'v') b.onclick = () => bigView(i);
      if (a === 's') b.onchange = () => { it.slow = b.checked; if (b.checked) setTimeout(() => slowSnap(it), 50); if (b.checked && S.video.slowMode === 'off') { S.video.slowMode = 'pick'; $('#slowMode').value = 'pick'; saveSet(); toast('슬로우를 "내가 고른 영상만"으로 바꿨습니다'); } drawItems(); };
      if (a === 'p') { b.oninput = () => { it.slowAt = +b.value; KEEP.sync(); const e = el.querySelector('.slpos'); if (e) e.textContent = slowPosText(it); }; b.onchange = () => { it.slowAt = +b.value; const e = el.querySelector('.slpos'); if (e) e.textContent = slowPosText(it); slowSnap(it); }; } }); });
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
/* 지시 24: 같은 풍 안에서 바로 전 곡과 겹치지 않게 무작위로 새 곡 번호를 고른다 */
function newSeed(old) { let s; do { s = 2 + Math.floor(Math.random() * 99998); } while (s === old); return s; }
$('#bSeed').onclick = () => { S[TAB].seed = newSeed(S[TAB].seed); saveSet(); toast('같은 풍의 다른 곡(무작위)으로 바꿨습니다. [▶ 듣기]로 들어 보세요'); };

/* ---------- 자동 편집 계획 ---------- */
function planVideo(items, T, W, H) {
  const VS = VSTYLES[+T.vs][1], maxCut = Math.max(1.5, Math.min(8, 3.6 * VS.pace)), rate = +T.slowRate, sLen = +T.slowLen, mode = T.slowMode, n = items.length;
  const AI = mode === 'ai' ? aiPlanFor(items, T) : null;
  const isSlow = i => mode === 'each' || mode === 'all' || (mode === 'first' && i === 0) || (mode === 'last' && i === n - 1) || (mode === 'pick' && items[i].slow) || (AI && !!AI[i]);
  const durs = items.map(it => Math.max(.3, it.dur || 0)), lives = items.map((it, i) => Math.max(.3, liveLen(it, 0, durs[i]))); // Ver0.47: 움직임 없는 장면은 빼고 잰 길이
  const caps = lives.map((d, i) => mode === 'all' ? d / rate : isSlow(i) ? d + Math.min(sLen, durs[i] * .7) * (1 / rate - 1) : d);
  // Ver0.49 (지시 49): 서 있는 차량 같은 멈춘 장면은 빼되, 도착한 모습이 보이게 가장 긴 멈춘 곳에서 아주 짧게 한 번만 넣는다
  let SC = null; if (mode !== 'all') items.forEach((it, i) => { if (!stillOn(it)) return; for (const r of it.still) if (!SC || r[1] - r[0] > SC.r[1] - SC.r[0]) SC = { i, r }; });
  if (SC) { const want = T.len === 'full' ? 600 : T.len === 'auto' ? 60 : +T.len; SC.len = Math.min(10, SC.r[1] - SC.r[0], Math.max(1, Math.round(want * .05 * 2) / 2)); caps[SC.i] += SC.len; }
  const sumCap = caps.reduce((a, b) => a + b, 0), extra = (VS.ti === 'cinema' ? 7.7 : 0) + openLen(T); // 영화관 오프닝·엔딩도 완성 길이 안에 넣는다
  const target = T.len === 'full' ? sumCap : Math.min(sumCap, Math.max(5, (T.len === 'auto' ? 60 : +T.len) - extra));
  // 물 채우듯 나누기: 짧은 영상은 전부, 남는 시간은 긴 영상에 고르게
  const alloc = caps.map(() => 0); let left = target, open = caps.map((c, i) => i);
  while (open.length && left > 1e-6) { const share = left / open.length; const nx = []; for (const i of open) { const room = caps[i] - alloc[i]; if (room <= share) { alloc[i] += room; left -= room; } else nx.push(i); }
    if (nx.length === open.length) { for (const i of nx) { alloc[i] += share; } left = 0; } open = nx; }
  const cutsFrom = (a, b, amount, r, clip, out) => { const ps = liveParts(items[clip], a, b); if (ps.length === 1 && ps[0][0] === a && ps[0][1] === b) return cutsRaw(a, b, amount, r, clip, out);
    const tot = ps.reduce((s, [x, y]) => s + y - x, 0); let left = amount; // 움직이는 부분마다 길이에 맞게 나눠서 고른다
    ps.forEach(([x, y], j) => { const share = j === ps.length - 1 ? left : Math.min(left, amount * (y - x) / tot); left -= share; cutsRaw(x, y, share, r, clip, out); }); };
  const cutsRaw = (a, b, amount, r, clip, out) => { const len = b - a; if (amount <= .05 || len <= .05) return; const src = amount * r;
    if (src >= len - .05) { out.push({ start: a, src: len, rate: r, clip }); return; }
    const k = Math.max(1, Math.ceil(amount / maxCut)), each = src / k, gap = (len - src) / (k + 1), it = items[clip];
    if (T.hl === '1' && it.sc && len - src > .5) { // 좋은 장면 먼저: 점수가 높은 곳부터 겹치지 않게 k곳
      const pick = [], st = Math.max(.1, each / 4, (b - a) / 1500);
      for (let j = 0; j < k; j++) { let bs = -1e9, bt = -1;
        for (let t = a; t <= b - each + 1e-6; t += st) { if (pick.some(p => t < p + each && p < t + each)) continue; const v = sceneScore(it, t, t + each); if (v > bs) { bs = v; bt = t; } }
        if (bt < 0) break; pick.push(bt); }
      if (pick.length === k) { pick.sort((x, y) => x - y).forEach(t => out.push({ start: t, src: each, rate: r, clip })); return; } }
    for (let j = 0; j < k; j++) out.push({ start: a + gap * (j + 1) + each * j, src: each, rate: r, clip }); };
  const segs = [];
  items.forEach((it, i) => { const d = durs[i]; let a = alloc[i]; if (a <= .05) return; const out = [];
    if (SC && SC.i === i && a > SC.len + .5) { a -= SC.len; const m = (SC.r[0] + SC.r[1]) / 2; out.push({ start: Math.max(SC.r[0], m - SC.len / 2), src: SC.len, rate: 1, clip: i, still: true }); }
    if (mode === 'all') cutsFrom(0, d, a, rate, i, out);
    else if (isSlow(i)) { let Ls = Math.min(sLen, d * .7), sOut = Ls / rate; if (a <= sOut) { Ls = a * rate; sOut = a; }
      const pos = mode === 'pick' ? it.slowAt / 100 : AI && AI[i] ? AI[i].t / d : mode === 'last' ? 1 : .5; const ss = Math.max(0, Math.min(d - Ls, pos * d - Ls / 2));
      const normal = a - sOut, before = ss, after = d - (ss + Ls), tot = before + after || 1;
      cutsFrom(0, ss, normal * before / tot, 1, i, out); out.push({ start: ss, src: Ls, rate, clip: i, slow: true }); cutsFrom(ss + Ls, d, normal * after / tot, 1, i, out); }
    else cutsFrom(0, d, a, 1, i, out);
    out.sort((x, y) => x.start - y.start).forEach(c => segs.push(Object.assign(c, { kind: 'video', el: it.el, sw: it.sw, sh: it.sh, dur: c.src / c.rate }))); });
  if (T.beat === '1' && +T.mvol > 0) beatSnap(segs, T, VS, (i) => durs[i]);
  return finishPlan(segs, VS, W, H, T);
}
/* 박자 맞추기 (Ver0.9): 장면이 바뀌는 순간을 음악 박자 위에 놓는다. 끝나는 시각을 누적으로 반올림해서 전체 길이는 거의 그대로 */
function beatUnit(T, VS) { const bpm = MUSIC[+T.mu][1], b = 60 / bpm; let u = b; while (u < .55 * Math.max(.6, VS.pace || 1)) u *= 2; return u; }
function beatSnap(segs, T, VS, clipDur) {
  if (!segs.length) return; const u = beatUnit(T, VS), intro = (VS.ti === 'cinema' ? 3.2 : 0) + openLen(T); let t = intro, want = intro;
  segs.forEach(sg => { want += sg.dur; let end = Math.round(want / u) * u; if (end - t < u * .75) end = t + u; let nd = end - t;
    const d = clipDur ? clipDur(sg.clip) : Infinity, need = nd * sg.rate;
    if (need > d) { nd = Math.max(u, Math.floor(d / sg.rate / u) * u); if (nd * sg.rate > d) nd = d / sg.rate; }
    sg.src = nd * sg.rate; if (sg.start + sg.src > d) sg.start = Math.max(0, d - sg.src); sg.dur = nd; sg.beat = true; t += nd; });
}
/* Ver 0.74: 사진 편집에서 "음악 박자에 맞추기"가 켜져 있으면, 사진 초는 그대로 두고 음악 빠르기를 사진 초에 딱 맞춘다
   (예: 1초 → 1분에 60 또는 120박, 원래 빠르기와 가장 가까운 것). 사진이 넘어가는 순간이 박자와 맞는다 */
function photoStyle(st, T, tab) { if (tab !== 'photo' || T.beat !== '1') return st; const per = +T.per || 3, bpm = st[1]; let best = bpm, bd = 1e9;
  for (let k = 1; k <= 16; k++) { const b = 60 * k / per; if (b < 50 || b > 180) continue; if (Math.abs(b - bpm) < bd) { bd = Math.abs(b - bpm); best = b; } }
  const o = st.slice(); o[1] = best; return o; }
function planPhotos(items, T, W, H) {
  const VS = VSTYLES[+T.vs][1], per = +T.per || 3, /* Ver 0.74: 고른 초를 그대로 지킨다 (1초면 1초). 박자는 음악 빠르기를 사진 초에 맞춰 맞춘다(photoBpm) */ amp = T.kb === 'none' ? 0 : T.kb === 'vslow' ? .03 : T.kb === 'slow' ? .06 : T.kb === 'ai' ? .1 : .12;
  let hero = {}; if (T.kb === 'ai') { const ss = items.map(it => it.ps ? it.ps.s : 0), srt = ss.slice().sort((a, b) => b - a), k = Math.max(1, Math.round(items.length * .3)); if (items.some(it => it.ps)) items.forEach((it, i) => { if (ss[i] >= srt[k - 1]) hero[i] = 1; }); }
  const segs = items.map((it, i) => { const h = hero[i], a = T.kb === 'full' ? 0 : h ? .035 : amp, dd = h && per >= 3 ? per * 1.6 : per; /* 1~2초처럼 빠르게 고르면 좋은 사진도 고른 초 그대로 */ return { kind: 'image', el: it.el, sw: it.sw, sh: it.sh, start: 0, src: dd, rate: 1, dur: dd, clip: i, hero: !!h,
    kb: { z0: i % 2 ? 1 + a : 1, z1: i % 2 ? 1 : 1 + a, px: a ? (i % 3 - 1) * .6 : 0, py: a ? ((i + 1) % 3 - 1) * .4 : 0 }, full: T.kb === 'full', focus: it.focus || null }; });
  return finishPlan(segs, VS, W, H, T);
}
/* 색감 맞춤 오프닝 컷 (Ver0.19~0.20, 지시 19·20): 체크한 컷만 맨 앞에 넣는다 (컷 하나 0.9초) */
function openCuts(T) { if (!T || T.open === '0' || typeof OPEN_LEN === 'undefined') return []; const s = String(T.openCuts || '111'); return [0, 1, 2].filter(i => s[i] !== '0'); }
function openLen(T) { return openCuts(T).length * (typeof OPEN_LEN === 'undefined' ? 0 : OPEN_LEN / 3); }
function finishPlan(segs, VS, W, H, T) {
  const cuts = openCuts(T), open = openLen(T), intro = open + (VS.ti === 'cinema' ? 3.2 : 0), outro = VS.ti === 'cinema' ? 4.5 : 0; let t = intro;
  segs.forEach(s => { s.t0 = t; t += s.dur; });
  return { W, H, segs, open, openCuts: cuts, theme: T && typeof openTheme === 'function' ? openTheme(T.lo) : 'light', intro, outro, body: t - intro, total: t + outro, caps: [] };
}
/* Ver0.37 (지시 37): 가게 이름·키워드를 넣을 곳을 AI가 정한다.
   영상 종류(쇼츠·릴스·유튜브…), 보는 연령대, 사진·영상 품질(또렷함·색·움직임), 찍은 내용, 길이, 가게 이름·키워드가 있는지를 함께 따진다. */
function itemQ(it) { if (it.ps) return it.ps.s; if (it.sc && it.sc.length) { const a = it.sc.reduce((s, x) => s + (x.s || 0), 0) / it.sc.length; return Math.max(0, Math.min(1, a)); } return .45; }
function capAutoPlan(T, items, body) {
  const u = T.use || '', ag = T.age && T.age !== 'all' ? +T.age : 0, shop = SHARED.shop.trim(), kws = splitKw(SHARED.kw), L = [];
  const short = ['shorts', 'reels', 'tiktok'].includes(u), feed = ['insta', 'kakao', 'kakaoL'].includes(u), naver = ['place', 'receipt', 'blog'].includes(u);
  const q = items.length ? items.reduce((s, it) => s + itemQ(it), 0) / items.length : .45;
  let f = 1, m = 1, l = 1, every = 1, tl = 3;
  if (short) { tl = 1.6; L.push('쇼츠·릴스·틱톡: 넘기기 전 처음 1~2초에 가게 이름을 짧고 크게 (PR은 처음이 가장 중요)'); if (body < 10) { l = 0; L.push('영상이 ' + Math.round(body) + '초로 짧아 끝 화면은 빼고 내용에 시간을 씀'); } else L.push('끝 화면에 가게 이름 한 번 더 (다시 찾기 쉽게)'); }
  else if (feed) { tl = 2.5; L.push((u === 'insta' ? '인스타 피드' : '카카오톡') + ': 처음 제목과 끝 화면 위주로 깔끔하게'); if (kws.length < 2) { m = 0; L.push('키워드가 적어 장면마다 넣지 않음'); } }
  else if (naver) { L.push('네이버 플레이스·리뷰·블로그: 처음 제목 + 끝 화면 "네이버에서 「가게 이름」 검색"을 꼭 넣음 (검색으로 찾아오게)'); }
  else if (u === 'youtube') { tl = 3.5; L.push('유튜브 일반: 길게 보는 영상이라 처음·중간·끝 모두'); }
  else L.push('영상 종류를 고르지 않아 처음·중간·끝 모두 (③의 🎯 영상 종류를 고르면 더 알맞게 정합니다)');
  if (ag && ag <= 20) { tl = Math.min(tl, 2); L.push(ag + '대: 제목은 짧게, 키워드는 장면마다 빠르게'); }
  else if (ag >= 50) { every = 2; tl = Math.max(tl, 3.5); L.push(ag + '대: 글씨를 읽을 시간이 넉넉하게, 제목은 길게 · 키워드는 장면 하나 건너 하나씩 오래'); }
  if (m && q >= .55) { every = Math.max(every, 2); L.push('사진·영상이 또렷하고 색이 좋아(품질 ' + Math.round(q * 100) + '점) 글씨를 줄여 화면을 살림'); }
  else if (m && q < .3 && items.length) { every = 1; L.push('화면이 어둡거나 흐려(품질 ' + Math.round(q * 100) + '점) 키워드로 내용을 채움'); }
  else if (items.length) L.push('사진·영상 품질 ' + Math.round(q * 100) + '점: 보통');
  const tab = items[0] && items[0].kind === 'video' ? 'video' : 'photo'; try { if (SENSED[tab]) L.push('찍은 내용 "' + KINDS[SENSED[tab].kind].n + '"에 맞춰 키워드를 그 장면에 붙임'); } catch (e) { }
  if (!kws.length && m) { m = 0; L.push('키워드가 없어 중간은 비움'); }
  if (!shop && l) { l = 0; L.push('가게 이름이 없어 끝 화면은 비움'); }
  if (!shop && !kws.length) { f = 0; L.length = 0; L.push('가게 이름·키워드를 쓰면 AI가 넣을 곳을 정합니다'); }
  return { at: '' + f + m + l, every, tl, q, lines: L };
}
function buildCaps(plan, items, T) {
  const VS = VSTYLES[+T.vs][1], shop = SHARED.shop.trim(), kws = splitKw(SHARED.kw), tone = TONES[+T.tone][1];
  const bodyStart = plan.intro, bodyEnd = plan.intro + plan.body, caps = [];
  // Ver0.26 (지시 26): 가게 이름·키워드를 처음·중간·마지막 중 고른 곳에만 넣는다
  const AU = SHARED.capAuto !== '0' ? capAutoPlan(T, items, plan.body) : null; plan.capAuto = AU;
  const at = AU ? AU.at : String(SHARED.capAt || '111'), atF = at[0] !== '0', atM = at[1] !== '0', atL = at[2] !== '0';
  let titleEnd = bodyStart, jm = 0;
  if (atF && (shop || kws.length) && VS.ti !== 'cinema') { titleEnd = bodyStart + Math.min(AU ? AU.tl : 3, plan.body * .3);
    caps.push({ t0: bodyStart + .1, t1: titleEnd, text: shop || kws.slice(0, 2).join(' · '), sub: shop && kws.length ? kws.slice(0, 3).join(' · ') : '', kind: 'title' }); }
  const outroStart = atL && shop && VS.ti !== 'cinema' && plan.body > 6 ? bodyEnd - Math.min(2.6, plan.body * .22) : bodyEnd;
  const spans = []; plan.segs.forEach(s => { const l = spans[spans.length - 1]; if (l && l.clip === s.clip) l.t1 = s.t0 + s.dur; else spans.push({ clip: s.clip, t0: s.t0, t1: s.t0 + s.dur }); });
  let k = 0;
  for (const sp of spans) { if (!atM) break; const it = items[sp.clip]; const a = Math.max(sp.t0, titleEnd), b = Math.min(sp.t1, outroStart); if (b - a < 1.1) continue;
    if (AU && AU.every > 1 && (jm++ % AU.every) && !(it && it.cap && it.cap.trim())) continue;
    const text = (it && it.cap && it.cap.trim()) || (kws.length ? tone(kws[k++ % kws.length]) : ''); if (!text) continue;
    caps.push({ t0: a + .15, t1: b - .1, text, kind: 'kw' }); }
  if (outroStart < bodyEnd) caps.push({ t0: outroStart, t1: bodyEnd, text: shop, sub: '네이버에서 「' + shop + '」 검색', kind: 'outro' });
  plan.caps = caps;
}
function creditLines(T) { const shop = SHARED.shop.trim(), kws = splitKw(SHARED.kw), L = ['#' + (shop || '오늘의 기록')];
  if (kws.length) L.push('메뉴|' + kws.slice(0, 4).join(' · ')); if (shop) L.push('장소|' + shop); if (SHARED.name) L.push('촬영|' + SHARED.name);
  L.push('#끝'); return L; } // Ver0.10 (지시 10): 엔딩 크레딧에 음악 이름·만든 음악·편집 프로그램 문구는 넣지 않음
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
  /* 앱판 0.72 이상은 화면이 꺼져도 화면을 '보이는 중'으로 두어 여기로 오지 않는다. 그래도 숨겨지면(브라우저·예전 앱판) 영상이 망가지지 않게 잠깐 멈췄다가 다시 켜지면 이어 간다 */
  if (document.hidden && !ctl.paused) { ctl.paused = true; ctl.autoPaused = true; drawJob(); }
  else if (!document.hidden && ctl.autoPaused) { ctl.autoPaused = false; ctl.paused = false; drawJob(); toast('화면이 다시 켜져서 이어서 만듭니다. (브라우저에서는 화면이 꺼지면 멈춥니다. 모바일 폰 앱판은 화면이 꺼져도 계속 만듭니다)', 9000); } });
let wakeLock = null;
/* Ver 0.72 (2026-12-26 대표님 지시): 화면이 꺼지거나 다른 앱으로 가도 만들기를 멈추지 않는다.
   앱판(0.72 이상)이 '만드는 중' 알림을 띄우고(포그라운드 서비스) CPU가 잠들지 않게 붙잡으며, 화면이 꺼져도 편집 화면을 '보이는 중'으로 둔다. */
const BGOK = !!(APP && APP.bgWork);
function bgWork(on) { try { if (BGOK) APP.bgWork(!!on, JOB.name || '사진·동영상 만들기'); } catch (e) { } }
async function keepAwake(on) { bgWork(on); try { if (APP && APP.keepScreen) APP.keepScreen(!!on); if (on && navigator.wakeLock) wakeLock = await navigator.wakeLock.request('screen'); else if (!on && wakeLock) { wakeLock.release(); wakeLock = null; } } catch (e) { } }
async function loadFonts(capSt) { if (!document.fonts) return; const fams = new Set([capSt.f, 'Noto Sans KR', 'Nanum Myeongjo', 'Nanum Pen Script', 'Nanum Gothic Coding']); const sample = '가나다 맛집 ABC 123';
  await Promise.race([Promise.all([...fams].map(f => document.fonts.load('700 40px "' + f + '"', sample).catch(() => { }))), new Promise(r => setTimeout(r, 4000))]); }

async function runJob(j) {
  const { tab, list, T } = j, label = j.label; ctl = { paused: false, stop: false, done: false }; drawJob();
  try { localStorage.setItem('pveRun', JSON.stringify({ label: label.replace(/ \(.*\)$/, ''), tab, T, at: Date.now(), n: list.length, ids: list.map(x => x.id), tries: j.tries || 0 })); } catch (e) { }
  JOB.name = label; await keepAwake(true);
  const stamp = new Date(), ymd = stamp.getFullYear() + String(stamp.getMonth() + 1).padStart(2, '0') + String(stamp.getDate()).padStart(2, '0') + '_' + String(stamp.getHours()).padStart(2, '0') + String(stamp.getMinutes()).padStart(2, '0');
  const base = (SHARED.shop.trim() || '자동편집').replace(/[\\/:*?"<>|]/g, '') + '_' + ymd, Q = QUALITY.find(q => q.id === T.q) || QUALITY[0];
  const out = { tab, files: [], video: null, thumb: null, photos: [], desc: descText(T, tab === 'video' ? 'video' : 'photo'), note: '' };
  try {
    const cap = CAPS[+T.cap][1], look = LOOKS[+T.lo][1], vs = VSTYLES[+T.vs][1], grade = T.pro === '1' ? KINDS[kindNow(tab)].grade : null;
    job(label, '글꼴 준비', 1); await loadFonts(cap);
    const wantVideo = tab === 'video' || T.pout !== 'photos', wantPhotos = tab === 'photo' && T.pout !== 'video';
    /* Ver 0.80 인물 돋보이게: 사진마다 한 번만 사람을 찾아 효과를 입혀 두고(같은 사진은 다시 안 함), 꾸민 사진·영상 모두 그것을 쓴다 */
    const ppL = +(T.pp || 0), ppMax = Math.max(Q.plong || 0, Q.long || 0), ppOf = it => it._pp && it._pp.canvas ? it._pp.canvas : it.el; let ppN = 0, ppFail = false;
    if (ppL && tab === 'photo') { for (let i = 0; i < list.length; i++) { if (ctl.stop) break; const it = list[i]; if (it._pp && it._pp.key === ppL + '/' + ppMax) { if (it._pp.canvas) ppN++; continue; }
        job(label, '인물 돋보이게 (사람 찾기) ' + (i + 1) + ' / ' + list.length, (i / list.length) * 5); const r = await PVEPERSON.photo(it.el, it.sw, it.sh, ppL, ppMax).catch(() => null);
        if (!r) { ppFail = PVEPERSON.failed(); if (ppFail) break; continue; } it._pp = { key: ppL + '/' + ppMax, canvas: r.canvas || null, focus: r.focus || null }; if (r.canvas) ppN++; await new Promise(z => setTimeout(z, 0)); } }
    if (ppFail) out.note = (out.note ? out.note + ' ' : '') + '인물 돋보이게 도구를 불러오지 못해(인터넷 연결 확인) 이번에는 찍은 그대로 만들었습니다.';
    if (T.q === '4k') { const big = Math.max(...list.map(it => Math.max(it.sw || 0, it.sh || 0))); if (big && big < 3600) out.note = (out.note ? out.note + ' ' : '') + '알림: 고른 ' + (tab === 'video' ? '동영상' : '사진') + '의 긴 쪽이 ' + big + '픽셀이라 4K(3840픽셀)로 키워도 원본에 없던 잔무늬까지 생기지는 않습니다. 인물 또렷하게는 들어갔지만, 진짜 4K 선명함은 4K로 찍은 원본에서만 나옵니다.'; }
    if (wantPhotos) {
      for (let i = 0; i < list.length; i++) { if (ctl.stop) break; const it = list[i];
        job(label, '꾸민 사진 ' + (i + 1) + ' / ' + list.length, (i / list.length) * (wantVideo ? 20 : 95));
        let W, H; if (T.ar === 'orig') { const s = Math.min(1, Q.plong / Math.max(it.sw, it.sh)); W = Math.round(it.sw * s); H = Math.round(it.sh * s); }
        else { const A = ASPECT.find(a => a.id === T.ar); if (A.w >= A.h) { W = Q.plong; H = Math.round(Q.plong * A.h / A.w); } else { H = Q.plong; W = Math.round(Q.plong * A.w / A.h); } }
        const kws = splitKw(SHARED.kw), text = it.cap.trim() || (kws.length ? TONES[+T.tone][1](kws[i % kws.length]) : (i === 0 ? SHARED.shop.trim() : ''));
        const c = decoratePhoto(ppOf(it), it.sw, it.sh, W, H, T.fit, look, text, cap, T.wm === '1' ? SHARED.shop.trim() : '', grade);
        const blob = await new Promise(r => c.toBlob(r, 'image/jpeg', Q.pq));
        out.photos.push({ blob, name: base + '_사진' + String(i + 1).padStart(2, '0') + '.jpg', url: URL.createObjectURL(blob) });
        await new Promise(r => setTimeout(r, 0)); }
    }
    if (wantVideo && !ctl.stop) {
      const { W, H } = outSize(T, list[0]);
      const plan = tab === 'video' ? planVideo(list, T, W, H) : planPhotos(list, T, W, H);
      buildCaps(plan, list, T);
      if (tab === 'photo' && ppN) for (const sg of plan.segs) { const it = list[sg.clip]; if (sg.kind === 'image' && it && it._pp && it._pp.canvas) { sg.el = it._pp.canvas; if (it._pp.focus) sg.focus = it._pp.focus; } }
      const p0 = wantPhotos ? 20 : 3;
      let musicBuf = null;
      let musicLoop = false;
      if (+T.mvol > 0) { /* Ver 0.73: 음악은 짧은 묶음을 만들어 되풀이 → 몇 초 안에 끝남, % 움직임, [■ 그만 만들기] 바로 들음, 60초 넘게 걸리면 음악 없이 다음 단계로 */
        const mlab = '음악 만들기 (' + MUSIC[+T.mu][0] + ' 풍에서 지난번과 다른 곡을 무작위로, 저작권 걱정 없음)', mp = wantPhotos ? 5 : 3;
        job(label, mlab + ' 0%', p0); const L = Math.min(plan.total, 240); T.seed = newSeed(S[tab].seed); S[tab].seed = T.seed; saveSet();
        let fin = false; const mt0 = Date.now();
        const work = makeMusicFast(photoStyle(MUSIC[+T.mu], T, tab), L, T.seed || 1, 44100, { onProg: f => { if (!fin) job(label, mlab + ' ' + Math.round(f * 100) + '%', p0 + f * mp); } }).catch(e => { console.error(e); return null; });
        const guard = new Promise(r => { const iv = setInterval(() => { if (fin) { clearInterval(iv); return; } if (ctl.stop) { clearInterval(iv); r('stop'); } else if (Date.now() - mt0 > 60000) { clearInterval(iv); r('slow'); } }, 200); });
        const got = await Promise.race([work, guard]); fin = true;
        if (got && got.buf) { musicBuf = got.buf; musicLoop = got.loop; job(label, mlab + ' 100%', p0 + mp); }
        else if (got === 'slow' || got === null) toast('음악 만들기가 1분 넘게 걸려(또는 실패해) 음악 없이 다음 단계로 넘어갑니다. 원래 소리·문구는 그대로 들어갑니다.', 10000); }
      const live = $('#live');
      const mime = pickMime();
      const ropt = { fit: T.fit, look, vs, cap, grade, capBig: ageBig(T), title: SHARED.shop.trim() || '오늘의 기록', sub: splitKw(SHARED.kw).slice(0, 3).join(' · '), credits: creditLines(T),
        musicBuf, musicFade: musicLoop, musicVol: +T.mvol, origVol: tab === 'video' ? +T.osnd : 0, br: Q.br, mime, thumbAt: T.thumbAt || 'auto', pp: tab === 'video' ? ppL : 0, fileOf: el => { const it = list.find(x => x.el === el); return it && it.file || null; } }, rctl = Object.assign(ctl, { onProg: (f, si) => { const seg = plan.segs[si]; const st = si < 0 ? '영화관 오프닝' : si >= plan.segs.length ? '엔딩 크레딧' : (seg ? (seg.clip + 1) + '번째 ' + (tab === 'video' ? '영상' : '사진') + (seg.slow || seg.rate < 1 ? ' (슬로우)' : '') + ' / 전체 ' + list.length : '');
          job(label, st + ' · ' + Math.round(f * plan.total) + '초 / ' + Math.round(plan.total) + '초', p0 + f * (95 - p0)); } });
      /* Ver 0.76·0.79: 사진 영상과 동영상 모두 하드웨어 인코더로 실제 시간을 기다리지 않고 빠르게 만든다. 안 되면 예전 방식 */
      let r = null, fastUsed = false; const fsup = await fastSupport(plan, ropt).catch(() => null);
      if (fsup) { const ft0 = Date.now(); try { r = await renderFast(plan, ropt, rctl, fsup); fastUsed = !!r; if (r) r.sec = (Date.now() - ft0) / 1000; } catch (e) { console.error(e); r = null; if (!ctl.stop) toast('빠르게 만들기가 이 기기에서 안 되어 예전 방식(영상 길이만큼 걸림)으로 만듭니다. 원본은 그대로입니다.', 9000); } }
      if (!r && !ctl.stop) { live.style.display = 'block'; ctl.recording = true; r = await recordPlan(plan, ropt, rctl, AC, live); }
      ctl.recording = false; live.style.display = 'none';
      if (r) { const name = base + (tab === 'video' ? '_동영상' : '_사진영상') + '_' + Q.id + '.' + r.ext; out.video = { blob: r.blob, name, url: URL.createObjectURL(r.blob), mime: r.mime, dur: plan.total, W, H, fast: !!r.fast, sec: r.sec };
        if (r.ext !== 'mp4') out.note = '이 브라우저는 MP4로 저장하지 못해 WebM으로 저장했습니다. 크롬(최신)·엣지·모바일 폰 앱판에서 만들면 MP4로 저장됩니다.';
        job(label, '썸네일 만들기', 97); const th = makeThumb(r.thumb, W, H, SHARED.shop.trim(), splitKw(SHARED.kw)[0] || '', cap); const tb = await new Promise(rr => th.toBlob(rr, 'image/jpeg', .92));
        out.thumb = { blob: tb, name: base + '_썸네일.jpg', url: URL.createObjectURL(tb) }; }
    }
    const stall = ctl.stallSec || 0;
    if (!ctl.stop && out.video && stall >= 1.5 && !j.redo) { /* Ver 0.72: 모바일 폰이 앱을 아주 멈춰 영상 일부가 멈춰 보이면, 망가진 것을 주지 않고 저절로 다시 만든다 */
      toast('모바일 폰이 앱을 ' + stall.toFixed(1) + '초 동안 멈추게 해서 영상 일부가 멈춰 보일 수 있습니다. 저절로 처음부터 다시 만듭니다. (원본은 그대로)', 12000);
      queue.unshift(Object.assign({}, j, { redo: 1, label: label + ' (다시 만들기)' })); }
    else if (ctl.stop) { toast('만들기를 그만뒀습니다. 원본은 그대로입니다.'); }
    else { job(label, '끝', 100); RESULT[tab] = out; out.at = Date.now(); if (stall >= 1.5) out.note = (out.note ? out.note + ' ' : '') + '만드는 동안 모바일 폰이 앱을 ' + stall.toFixed(1) + '초 멈추게 해서 그 부분이 멈춰 보일 수 있습니다.'; if (TAB !== tab) { TAB = tab; showTab(); } else showResult(); toast('다 만들었습니다! 아래 ⑥에서 저장하거나 보내 주세요.' + (out.note ? ' ' + out.note : ''), 9000); try { $('#out').scrollIntoView({ behavior: 'smooth' }); } catch (e) { } }
  } catch (e) { console.error(e); toast('만들지 못했습니다: ' + (e && e.message || e) + ' · 원본은 그대로입니다.', 12000); }
  /* Ver 0.72: 화면이 꺼진 동안(또는 다른 앱을 보는 동안) 다 만들었으면, 날아가지 않게 갤러리에 저절로 저장하고 알림으로 알려 준다 */
  const doneOut = !ctl.stop && RESULT[tab] === out && out.at ? out : null;
  let away = false; try { away = BGOK && APP.isAway && APP.isAway(); } catch (e) { }
  if (doneOut && away && !queue.length) { JOB.name = '다 만든 것 갤러리에 저장'; try { await saveAll(doneOut, true); } catch (e) { } }
  ctl.done = true; ctl = null;
  try { localStorage.removeItem('pveRun'); } catch (e) { }
  if (doneOut && BGOK && APP.bgDone && !queue.length) { try { APP.bgDone(doneOut.saved ? '다 만들어 갤러리(Movies·Pictures/자동편집)에 저장했습니다. 눌러서 보내기' : '다 만들었습니다. 눌러서 저장하거나 보내 주세요', allFiles(doneOut).map(f => f.name).join(', ')); } catch (e) { } }
  await keepAwake(false); idle();
  if (queue.length) { const nx = queue.shift(); setTimeout(() => runJob(nx), 300); }
  else if (pendingUpd) setTimeout(() => doUpdate(pendingUpd), 1500);
}
/* Ver 0.74: 켤 때 지난번에 골라 둔 사진·동영상을 다시 불러오고, 만들던 것이 끝나기 전에 앱이 꺼졌으면(업데이트·메모리 모자람·밀어서 닫음 등)
   진짜 까닭과 시각을 보여 주고 같은 설정으로 저절로 처음부터 다시 만든다 (같은 것이 두 번 연달아 끊기면 더 하지 않고 알려 준다) */
setTimeout(async () => { let r = null; try { r = JSON.parse(localStorage.getItem('pveRun') || 'null'); } catch (e) { }
  const n = await KEEP.restore(); if (n) { try { showTab(); } catch (e) { } toast('지난번에 골라 두신 사진·동영상 ' + n + '개를 그대로 다시 불러왔습니다. (원본은 그대로)', 8000); }
  if (!r) return; localStorage.removeItem('pveRun');
  let why = ''; try { why = window.PVEApp && PVEApp.lastExit ? PVEApp.lastExit() : ''; } catch (e) { }
  const d = new Date(r.at), hm = d.getMonth() + 1 + '월 ' + d.getDate() + '일 ' + String(d.getHours()).padStart(2, '0') + '시 ' + String(d.getMinutes()).padStart(2, '0') + '분 ' + String(d.getSeconds()).padStart(2, '0') + '초';
  const list = r.tab && ITEMS[r.tab] ? ITEMS[r.tab].filter(it => !r.ids || r.ids.includes(it.id)) : [];
  const head = '지난번 ' + hm + '에 시작한 "' + r.label + '"이 끝나기 전에 앱이 꺼졌습니다' + (why ? ' (까닭: ' + why + ')' : '') + '. ';
  if (!list.length || !r.T) { toast(head + '골라 둔 것이 보관되지 않아 이어 만들 수 없습니다. 다시 골라 [자동으로 만들기]를 눌러 주세요. 원본은 그대로입니다.', 20000); return; }
  if ((r.tries || 0) >= 1) { toast(head + '같은 것이 두 번 연달아 끊겨 저절로 다시 만들지 않았습니다. 골라 둔 것은 그대로 있으니 [자동으로 만들기]를 눌러 주세요.', 20000); return; }
  toast(head + '골라 두신 ' + list.length + '개와 설정 그대로 저절로 처음부터 다시 만듭니다.', 15000);
  const j = { tab: r.tab, list, T: Object.assign({}, S[r.tab], r.T), label: r.label + ' (이어 만들기)', tries: (r.tries || 0) + 1 };
  if (ctl && !ctl.done) { queue.push(j); drawJob(); } else runJob(j); }, 1200);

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
async function saveAll(r, quiet) { const ok = await saveAll0(r, quiet); if (ok) r.saved = true; if (ok && pendingUpd && !ctl) setTimeout(() => { if (pendingUpd && !ctl) doUpdate(pendingUpd); }, 3000); return ok; }
async function saveAll0(r, quiet) { const fs = allFiles(r); if (!fs.length) return false;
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
  if (APP) { if (window.PVEApp && PVEApp.shortcut) PVEApp.shortcut(); else toast('앱판 새 판(0.53)으로 바뀌면 여기서 켤 때 같이 시작·홈 화면 아이콘 등을 고를 수 있습니다. 맨 위 [⟳ 업데이트]를 눌러 주세요', 9000); return; }
  const had = lsG('scMade'), phone = AND || IOS;
  const q = had ? '바로가기가 이미 있으면 새 필름 아이콘으로 바꾸시겠습니까?' : '설치하시겠습니까?';
  const pick = ld('scPick', { desk: true, start: true, task: false, auto: false });
  const off = (t, why) => '<label class="chk" style="opacity:.55"><input type="checkbox" disabled><span>' + t + '<br><small>' + why + '</small></span></label>';
  const row = (k, t) => '<label class="chk"><input type="checkbox" data-k="' + k + '"' + (pick[k] ? ' checked' : '') + '><span>' + t + '</span></label>';
  openS('<h3>' + esc(SC.name) + ' 바로가기</h3><div style="font-size:18px;font-weight:800;margin-bottom:6px">' + q + '</div>' +
    (phone ? off('⏻ 모바일 폰 켤 때 같이 시작', IOS ? '아이폰·아이패드는 허락하지 않습니다' : '웹 화면은 안드로이드가 막습니다. 앱판(APK)에서는 고를 수 있습니다') + off('📋 앱 목록에 넣기', '홈 화면 아이콘을 만들면 함께 들어갑니다') + off('📌 홈 화면 아래 줄(독) 고정', '만든 아이콘을 길게 눌러 아래 줄로 옮겨 주세요') + '<label class="chk"><input type="checkbox" checked disabled><span>📱 홈 화면 아이콘' + (IOS ? ' (설정 앱에서 [설치] 한 번)' : '') + '</span></label>'
      : row('auto', '⏻ 컴퓨터 켤 때 같이 시작') + row('start', '📋 시작 화면(시작 메뉴)에 고정') + row('task', '📌 작업 표시줄에 고정') + row('desk', '🖥️ 바탕화면 바로가기')) +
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
const NTFY = 'https://ntfy.sh/pve-online-v15-7rq2m'; // Ver0.15: 새 통로 (예전 시험 접속 기록이 남지 않게)
const BOT = !!navigator.webdriver || /HeadlessChrome|Playwright|Lighthouse|bot|crawler|spider/i.test(navigator.userAgent) || /[?&]test=1/.test(location.search); // 자동 시험·검색 로봇은 접속자로 세지 않음
const MYID = lsG('id') || (() => { const x = Math.random().toString(36).slice(2, 10); lsS('id', x); return x; })();
const devName = () => APP ? '앱판' : AND ? (/SamsungBrowser/.test(UA) ? '삼성 인터넷' : '안드로이드') : IOS ? (/iPad/.test(UA) || navigator.maxTouchPoints > 1 && /Mac/.test(UA) ? '아이패드' : '아이폰') : WINPC ? 'PC' : MAC ? '맥' : '기기';
const ONLINE = {};
function chips() { const now = Date.now(); ONLINE[MYID] = { n: SHARED.name || '나', d: devName(), t: now, me: 1 };
  const list = Object.entries(ONLINE).filter(([k, v]) => v.me || now - v.t < 150000).sort((a, b) => (b[1].me || 0) - (a[1].me || 0));
  $('#online').innerHTML = '<span style="font-size:13px;color:#cbbfb3" data-tip="지금 이 프로그램을 켜 놓은 기기만 보입니다 (2분 넘게 소식이 없으면 빠짐). 같은 분이 폰과 PC를 함께 켜면 2대로 보입니다. 설정에서 내 이름을 넣으면 이름으로 보입니다.">지금 켜 놓은 기기 ' + list.length + '대</span>' + list.map(([k, v]) => '<span class="chip"><i></i>' + esc(v.n) + ' · ' + esc(v.d) + (v.me ? ' (나)' : '') + '</span>').join(''); }
/* Ver 0.74: 새 화면(0.74 이상)이 열린 것을 알리는 작은 신호 (판 번호·앱판 번호·만드는 중인지만, 사진·이름은 보내지 않음).
   모든 기기가 0.74 이상 화면으로 바뀐 것을 확인한 뒤에야 앱판 새 판을 저절로 깔리게 하려고 쓴다 (예전 0.71 화면이 골라 둔 사진을 잃지 않게) */
function seenPing() { if (BOT) return; try { fetch('https://ntfy.sh/pve-seen-74k2q9', { method: 'POST', body: JSON.stringify({ id: MYID, v: VER, sh: APP && APP.ver ? String(APP.ver()) : '', busy: !!ctl }) }).catch(() => { }); } catch (e) { } }
setTimeout(seenPing, 5000); setInterval(seenPing, 5 * 60000);
function beat(leave) { if (BOT) { chips(); return; } try { fetch(NTFY, { method: 'POST', body: JSON.stringify({ id: MYID, n: SHARED.name || '', d: devName(), l: leave ? 1 : 0 }), keepalive: !!leave }).catch(() => { }); } catch (e) { } chips(); }
(function presence() { chips(); if (!('EventSource' in window)) return; let es;
  const open = () => { try { es = new EventSource(NTFY + '/sse?since=3m'); es.onmessage = ev => { try { const j = JSON.parse(ev.data), m = JSON.parse(j.message || '{}'); if (!m.id || m.id === MYID || m.b) return; if (m.l) delete ONLINE[m.id]; else ONLINE[m.id] = { n: m.n || '이름 없음', d: m.d || '', t: (j.time || Date.now() / 1000) * 1000 }; chips(); } catch (e) { } }; } catch (e) { } };
  open(); beat(); setInterval(() => { if (!document.hidden) beat(); else chips(); }, 60000);
  document.addEventListener('visibilitychange', () => { if (document.hidden) beat(true); else beat(); });
  window.addEventListener('pagehide', () => beat(true)); })();

/* ---------- 묻지 않고 스스로 새 판으로 (만드는 중·글 쓰는 중이면 끝날 때까지 기다림) ---------- */
let pendingUpd = null, updAt = 0;
function verNum(v) { const p = String(v).split('.'); return (parseInt(p[0], 10) || 0) * 1000 + (parseInt(p[1], 10) || 0); }
function checkUpd(force) { if (!force && Date.now() - updAt < 10 * 60000) return; updAt = Date.now();
  fetch((LIVE ? location.origin + location.pathname.replace(/[^\/]*$/, '') : OFFICIAL) + 'version.json?ts=' + Date.now(), { cache: 'no-store' }).then(r => r.ok ? r.json() : null).then(j => {
    const wv = j && (j.web || j.ver); /* Ver 0.85: 화면 판(web)과 앱 껍데기 판(ver)을 따로 → 화면만 바뀐 판은 apk 설치 없이 바뀜 */
    if (!j || !wv || verNum(wv) <= verNum(VER)) { UPDBLINK.off('bUpd'); return; }
    /* Ver0.66: 새 판이 있으면 [⟳ 업데이트] 깜빡임 (만드는 중·적는 중이라 기다릴 때, 웹이 아닌 곳에서 저절로 못 바꿀 때 눈에 띄게) */
    if (ctl || busyTyping()) { pendingUpd = wv; UPDBLINK.on('bUpd', wv, '지금 만드는 영상·적는 글이 끝나면 저절로 바뀝니다. 지금 바로 바꾸려면 이 단추를 누르세요.'); return; }
    if (!LIVE && !APP) { UPDBLINK.on('bUpd', wv, '이 화면은 저절로 바꿀 수 없는 곳에서 열렸습니다. 이 단추를 누르면 새 판 주소로 엽니다.'); return; }
    UPDBLINK.on('bUpd', wv); doUpdate(wv); }).catch(() => { }); }
/* 0.63 잠금(관리자 확인) 창의 비밀번호 칸은 적는 중으로 보지 않음 → 잠금 화면에서도 저절로 업데이트 */
const busyTyping = () => { const a = document.activeElement; if (a && a.closest && a.closest('.alk-bg')) return false; return a && /INPUT|TEXTAREA/.test(a.tagName) && a.value; };
document.addEventListener('focusout', () => setTimeout(() => { if (pendingUpd && !ctl && !busyTyping()) doUpdate(pendingUpd); }, 800));
/* Ver 0.72: 다 만들고 아직 저장하지 않은 결과(30분 안)가 있으면 새 판으로 바꾸지 않고 기다린다 (바꾸면 만든 영상이 날아감) */
const freshUnsaved = () => Object.keys(RESULT).some(k => RESULT[k] && !RESULT[k].saved && Date.now() - (RESULT[k].at || 0) < 30 * 60000);
async function doUpdate(v) { if (ctl || freshUnsaved() || (window.PVEGAL && PVEGAL.open)) { pendingUpd = v; return; } pendingUpd = null; if (!LIVE && !APP) { location.href = OFFICIAL; return; } UPDBLINK.on('bUpd', v, '지금 받아서 설치하는 중입니다.');
  const box = $('#upd'), T = $('#updT'), B = $('#updB'), Sx = $('#updS'); box.style.display = 'flex';
  const files = ['index.html', 'js/data.js', 'js/sense.js', 'js/music.js', 'js/opening.js', 'js/mp4-muxer.js', 'js/fastvid.js', 'js/person.js', 'js/render.js', 'js/app.js', 'js/gal.js', 'js/ex.js', 'manifest.json'];
  try { for (let i = 0; i < files.length; i++) { T.textContent = '① 새 판(Ver ' + v + ') 받는 중 ' + Math.round(i / files.length * 100) + '%'; B.style.width = (i / files.length * 100) + '%'; await fetch(files[i] + (files[i].indexOf('js/') === 0 ? '?v=' + v.replace('.', '') : ''), { cache: 'reload' }).catch(() => { }); } } catch (e) { }
  T.textContent = '① 새 판 100% 받음 ✔ → ② 설치 중 0%'; B.style.width = '0%';
  for (let p = 0; p <= 100; p += 20) { T.textContent = '① 새 판 100% 받음 ✔ → ② 설치 중 ' + p + '%'; B.style.width = p + '%'; await new Promise(r => setTimeout(r, 120)); }
  Sx.textContent = '고른 설정·이름은 그대로 남습니다.'; lsS('updDone', v);
  try { const r = await navigator.serviceWorker?.getRegistration(); if (r) await r.update(); } catch (e) { }
  try{window.ADMLOCK&&ADMLOCK.updPass&&ADMLOCK.updPass()}catch(e){} /* 2026-12-11 업데이트 통행증 */
  location.replace(location.pathname + '?u=' + v.replace('.', '') + location.hash); }
(function afterUpd() { const d = lsG('updDone'); if (d && d === VER) { lsS('updDone', ''); setTimeout(() => toast('② 설치 100% ✔ 새 판 Ver ' + VER + '으로 바뀌었습니다'), 600); }
  if (/[?&]u=/.test(location.search)) try { history.replaceState(null, '', location.pathname + location.hash); } catch (e) { } })();
/* Ver0.50 (지시 50): 맨 위 [⟳ 업데이트] = 지금 바로 새 판 확인 → ① 받기 N% → ② 설치 N%, 없으면 "최신판입니다".
   앱판은 앱 껍데기도 함께 확인한다 (0.50 이상 껍데기는 바로 받아 설치, 예전 껍데기는 다음에 켤 때 저절로) */
$('#bUpd').onclick = async () => { const b = $('#bUpd'); if (b.disabled) return; b.disabled = true; b.textContent = '⟳ 확인 중…'; job('새 판 확인', '새 판이 있는지 보는 중', 5);
  try { const r = await fetch((LIVE ? location.origin + location.pathname.replace(/[^\/]*$/, '') : OFFICIAL) + 'version.json?ts=' + Date.now(), { cache: 'no-store' }), j = r.ok ? await r.json() : null;
    if (!j || !j.ver) throw new Error('version');
    const wv = j.web || j.ver, webNew = verNum(wv) > verNum(VER), shellV = APP && APP.ver ? String(APP.ver()) : '', shellNew = !!shellV && verNum(j.ver) > verNum(shellV);
    if (shellNew) { if (APP.updateNow) { try{window.ADMLOCK&&ADMLOCK.updPass&&ADMLOCK.updPass()}catch(e){} APP.updateNow(); toast('앱판 새 판 Ver ' + j.ver + '을 지금 받습니다. 위에 ① 받기 N% → ② 설치 N%가 보입니다.', 8000); }
      else toast('앱판 껍데기는 예전 판(Ver ' + shellV + ')이라 다음에 앱을 켤 때 저절로 새 판으로 바뀝니다. 화면은 지금 새 판으로 바꿉니다.', 9000); }
    if (webNew) { if (ctl) { pendingUpd = wv; toast('새 판 Ver ' + wv + '이 있습니다. 지금 만드는 영상이 날아가지 않게, 다 만들면 바로 설치합니다.', 9000); }
      else { idle(); doUpdate(wv); return; } }
    if (webNew) UPDBLINK.on('bUpd', wv); else UPDBLINK.off('bUpd');
    if (!webNew && !shellNew) { job('새 판 확인', '최신판입니다', 100); toast('✔ 지금 쓰는 Ver ' + VER + '이 최신판입니다.', 6000); setTimeout(() => { if (JOB.name === '새 판 확인') idle(); }, 3000); }
    else if (!webNew && JOB.name === '새 판 확인') idle();
  } catch (e) { if (JOB.name === '새 판 확인') idle(); toast('새 판을 확인하지 못했습니다. 인터넷이 연결되어 있는지 확인해 주세요.', 7000); }
  finally { b.disabled = false; b.textContent = '⟳ 업데이트'; } };
checkUpd(true); document.addEventListener('visibilitychange', () => { if (!document.hidden) checkUpd(); }); setInterval(() => checkUpd(), 10 * 60000);
/* 앱판이 자기 새 판을 받을 때 진행을 알려 준다 */
/* Ver0.42 (지시 42): 앱판 새 판 설치가 '출처를 알 수 없는 앱 설치' 허락이 꺼져서 막히면, 한글로 알려 주고 그 허락 화면을 바로 연다.
   켜고 돌아오면 새 앱판은 저절로 설치하고, 예전 앱판(0.18 등)은 앱을 닫았다 다시 켜면 저절로 설치한다. */
const ALLOW_URL = 'intent:package:kr.ds4eqm.photovideoedit#Intent;action=android.settings.MANAGE_UNKNOWN_APP_SOURCES;end';
let allowAsked = false;
function updKo(s) { s = String(s || '');
  if (/unknown source/i.test(s)) return '새 판을 설치하지 못했습니다: 이 앱에 \'출처를 알 수 없는 앱 설치\' 허락이 꺼져 있어 안드로이드가 막았습니다. 위 [설치 허용 켜기]를 눌러 켜 주세요.';
  return s.replace(/\(?INSTALL_FAILED_ABORTED[^)]*\)?/g, '(설치가 중간에 멈춤)').replace(/\(?INSTALL_FAILED_INSUFFICIENT_STORAGE[^)]*\)?/g, '(저장 공간 모자람)').replace(/\(?INSTALL_FAILED_UPDATE_INCOMPATIBLE[^)]*\)?/g, '(서명이 달라 덮어 설치 불가)'); }
function allowBar(show) { let d = $('#allowBar'); if (!show) { if (d) d.remove(); return; } if (d) return;
  d = document.createElement('div'); d.id = 'allowBar'; d.style.cssText = 'background:#ffe9e6;border-bottom:2px solid #e2553f;padding:10px 14px;font-size:15px;line-height:1.55';
  d.innerHTML = '<b>📲 새 앱판을 설치하려면 한 번만 허락이 필요합니다</b><br>1) [설치 허용 켜기]를 누르면 설정 화면이 열립니다.<br>2) <b>"이 출처 허용"</b>(또는 "출처를 알 수 없는 앱 설치")을 켭니다.<br>3) ◀ 뒤로 돌아와 [앱 다시 켜기]를 누르면(또는 앱을 닫고 다시 켜면) 저절로 설치됩니다. 기록은 그대로입니다.'
    + '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px"><button class="btn blue" id="allowGo">설치 허용 켜기</button><button class="btn" id="allowRe">앱 다시 켜기</button><button class="btn" id="allowApk">새 앱판 직접 받기</button></div>';
  ($('#oldApp') || $('header.top')).after(d);
  $('#allowGo').onclick = () => { allowAsked = true; try { APP.openUrl(ALLOW_URL); } catch (e) { toast('설정 > 애플리케이션 > 사진·동영상 자동 편집 > 출처를 알 수 없는 앱 설치 > 허용 을 켜 주세요.', 15000); } };
  $('#allowRe').onclick = () => { try { if (APP.exit) { toast('앱을 닫습니다. 다시 켜면 새 판을 설치합니다.', 3000); setTimeout(() => APP.exit(), 1500); return; } } catch (e) { } toast('아래 ◀ 뒤로 단추를 눌러 앱을 닫고, 다시 켜 주세요. 켜면 저절로 새 판을 설치합니다.', 12000); };
  $('#allowApk').onclick = () => { try { APP.openUrl(OFFICIAL + 'download/photo-video-edit.apk?v=' + VER); } catch (e) { location.href = OFFICIAL + 'download/photo-video-edit.apk'; } }; }
window.pveAppUpd = (stage, pct) => { const blocked = /unknown source|출처를 알 수 없는/i.test(stage); job('앱판 새 판으로 바꾸기', updKo(stage), pct); if (blocked) allowBar(true); if (/허락을 받았습니다|설치 중|100%/.test(stage) && !blocked) allowBar(false); if (pct >= 100) setTimeout(idle, 4000); };
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && allowAsked && $('#allowBar')) toast('허락을 켜셨다면 [앱 다시 켜기]를 눌러 주세요. 다시 켜면 저절로 새 판을 설치합니다.', 10000); });

/* ---------- 시작 ---------- */
$('#ver').textContent = 'Ver ' + VER;
$('#foot').textContent = APPNAME + ' Ver ' + VER + (APP ? ' · 앱판' : STANDALONE ? ' · 설치판' : '') + ' · 음악은 모두 프로그램이 직접 만든 소리입니다';
if (APP) { $('#bApk').classList.add('hide'); }
applyLabels(); showTab(); drawJob();
const fixTop = () => { $('#job').style.top = $('.top').offsetHeight + 'px'; }; fixTop(); addEventListener('resize', fixTop); setTimeout(fixTop, 1500);
try { if ('serviceWorker' in navigator && location.protocol === 'https:' && !APP) navigator.serviceWorker.register('sw.js').catch(() => { }); } catch (e) { }
window.PVE = { ITEMS, S, SHARED, planVideo, planPhotos, buildCaps, outSize, addFiles, runJob, RESULT, get ctl() { return ctl; }, get busy() { return !!ctl || freshUnsaved() || !!(window.PVEGAL && PVEGAL.open); } };
if (window.SAVEWARN && SAVEWARN.back) { const b0 = SAVEWARN.back; SAVEWARN.back = function () { if (window.PVEGAL && PVEGAL.back && PVEGAL.back()) return true; return b0.apply(this, arguments); }; } // 0.77 갤러리에서 ◀ 뒤로 = 갤러리만 닫기 (고른 것 그대로)

/* ===== 말로 넣기 (Ver0.7, 지시 7): 키워드·가게 이름·올릴 글을 음성으로 ===== */
const MIC = { rec: null, field: '', btn: null, base: '' };
const SR = window.SpeechRecognition || window.webkitSpeechRecognition || null;
function micJoin(field, base, said) {
  said = (said || '').trim(); if (!said) return base;
  if (window.VN) said = VN.text(said); // Ver0.52 (지시 52 = 지침 35): 숫자말은 숫자로 ("만오천원" → 15,000원, "공일공 일이삼사" → 010 1234)
  if (field === 'kw') {
    said = said.replace(/\s*(쉼표|콤마|다음|그리고 다음)\s*/g, ', ').replace(/[.。]\s*/g, ', ').replace(/(,\s*)+/g, ', ').replace(/^,\s*|,\s*$/g, '');
    if (!said) return base;
    const b = base.replace(/[\s,]+$/, ''); return b ? b + ', ' + said : said;
  }
  if (field === 'shop') return said;
  const b = base.replace(/\s+$/, ''); return b ? b + ' ' + said : said;
}
/* Ver0.44 (지시 44): 말 끝에 "엔터"라고 하면 그 말은 빼고 보내기를 누른 것처럼.
   올릴 글 → 마지막에 쓴 보내기 단추(처음엔 카카오톡), 가게 이름 → 키워드 칸으로 넘어감, 키워드 → 입력을 마치고 미리 보기 */
const ENTER_RE = /[\s,.]*(엔터\s*(키|쳐|치기|눌러|누르기|쳐\s*줘|눌러\s*줘)?|enter)[\s,.!?]*$/i;
function micEnter(field, text) { const m = String(text || '').match(ENTER_RE); return m ? { text: text.slice(0, m.index).trim(), go: true } : { text, go: false }; }
function micGo(field) { micStop(); const name = { kw: '키워드', shop: '가게 이름', desc: '올릴 글' }[field];
  if (field === 'shop') { const k = $('#kw'); k.focus(); toast('"엔터": 가게 이름을 넣고 키워드 칸으로 넘어갑니다.', 5000); return; }
  if (field === 'kw') { $('#kw').blur(); try { preview(); } catch (e) { } toast('"엔터": 키워드 넣기를 마쳤습니다. 미리 보기에 바로 들어갑니다.', 5000); return; }
  if (field === 'desc') { const id = lsG('lastSend') || 'oKakao', b = $('#' + id); if (!b || $('#out').classList.contains('hide')) { toast('"엔터": 글을 넣었습니다. 영상을 만든 뒤 보내기 단추를 누르면 함께 보내집니다.', 6000); return; }
    toast('"엔터": ' + b.textContent.trim() + '를 누릅니다.', 4000); setTimeout(() => b.click(), 300); } }
['oKakao', 'oPlace', 'oYt', 'oOther'].forEach(id => { const b = $('#' + id); if (b) b.addEventListener('click', () => lsS('lastSend', id)); });
function micPut(field, text) {
  const el = $('#' + field); el.value = text;
  el.dispatchEvent(new Event('input', { bubbles: true }));
}
window.pveVoice = (field, text) => { // 앱판: 모바일 폰 음성 입력 결과
  const el = $('#' + field); if (!el) return;
  document.querySelectorAll('.mic').forEach(b => b.classList.remove('on')); idle();
  if (!text) { toast('말씀을 알아듣지 못했습니다. 🎤 단추를 다시 눌러 주세요.'); return; }
  const E = micEnter(field, text), base0 = el.value; if (E.text) { micPut(field, micJoin(field, base0, E.text)); micHeard(field, base0, E.text); } toast('넣었습니다: ' + (E.text || '(엔터)')); if (E.go) setTimeout(() => micGo(field), 400);
};
/* Ver0.52: 들은 말을 고칠 수 있게 칸 아래에 보여 주고 [들은 말 적용]으로 다시 넣음 */
function micHeard(field, base, said) {
  const el = $('#' + field); if (!el || !said) return; const lab = el.closest('label') || el.parentElement;
  let h = lab.nextElementSibling; if (!h || !h.classList.contains('heard')) { h = document.createElement('div'); h.className = 'heard'; lab.after(h);
    h.innerHTML = '<span>들은 말</span><input class="hTxt" autocomplete="off" data-tip="받아 적은 말 그대로입니다. 잘못 들은 곳을 고친 뒤 [들은 말 적용]을 누르면 이번에 말로 넣은 부분만 바꿔 넣습니다. 숫자는 일이삼·천이백·one two·원 투처럼 어떻게 말해도 숫자로 바꿉니다."><button type="button" class="hGo" data-tip="위 들은 말 칸의 글로 이번에 말로 넣은 부분을 다시 넣습니다.">들은 말 적용</button><button type="button" class="hX" data-tip="들은 말 칸을 닫습니다. 넣은 글은 그대로 남습니다.">✕</button>';
    h.querySelector('.hGo').onclick = () => { micPut(field, micJoin(field, h.dataset.base || '', h.querySelector('.hTxt').value)); toast('들은 말을 고쳐 넣었습니다', 2500); };
    h.querySelector('.hX').onclick = () => h.remove(); }
  h.dataset.base = base; h.querySelector('.hTxt').value = said;
}
function micStop() { try { MIC.rec && MIC.rec.stop(); } catch (e) { } }
function micStart(field, btn) {
  const el = $('#' + field), name = { kw: '키워드', shop: '가게 이름', desc: '올릴 글' }[field];
  if (MIC.rec) { const same = MIC.field === field; micStop(); if (same) return; }
  if (APP && APP.listen) { // 안드로이드 앱판: 폰의 음성 입력 화면 사용
    btn.classList.add('on'); job('말로 넣기 (' + name + ')', '말씀하세요', -1, '다 말하면 저절로 들어갑니다');
    if (!APP.listen(field, { kw: '키워드를', shop: '가게 이름을', desc: '올릴 글을' }[field] + ' 말씀하세요')) { btn.classList.remove('on'); idle(); el.focus(); toast('이 폰에 음성 입력이 없습니다. 자판의 🎤 마이크 단추를 눌러 말씀하세요.'); }
    return;
  }
  if (APP && !APP.listen) { el.focus(); toast('이 앱판은 아직 예전 판이라 말로 넣기가 없습니다. 맨 위 [앱 새 판 받기]를 눌러 한 번만 설치해 주세요. 지금은 글자판(키보드)의 🎤 마이크 단추를 눌러 말씀하세요.', 10000); return; }
  if (!SR) { el.focus(); toast('이 브라우저는 바로 받아쓰기가 안 됩니다. 글자판(키보드)의 🎤 마이크 단추를 눌러 말씀하세요. 크롬·엣지·삼성 인터넷·사파리에서는 이 단추로 됩니다.', 9000); return; }
  const r = new SR(); r.lang = 'ko-KR'; r.interimResults = true; r.continuous = field !== 'shop'; r.maxAlternatives = 1;
  MIC.rec = r; MIC.field = field; MIC.btn = btn; MIC.base = el.value; let fin = '', goAfter = false;
  btn.classList.add('on'); job('말로 넣기 (' + name + ')', '마이크 켜는 중…', -1, '🎤 다시 누르면 멈춤');
  let heard = false; // 4초 안에 마이크가 켜지지 않으면(카톡 안 화면·일부 브라우저) 글자판 마이크로 안내
  const wd = setTimeout(() => { if (!heard && MIC.rec === r) { try { r.abort(); } catch (e) { } el.focus(); toast('이 화면에서는 바로 받아쓰기가 켜지지 않습니다. 글자판(키보드)의 🎤 마이크 단추를 눌러 말씀하세요. (카카오톡 안에서 열었다면 오른쪽 위 ⋮ → 다른 브라우저로 열기, 크롬에서는 이 단추가 됩니다)', 12000); } }, 4000);
  r.onaudiostart = () => { heard = true; clearTimeout(wd); job(null, '듣는 중… 말씀하세요', -1); };
  r.onresult = e => { heard = true;
    let tmp = '';
    for (let i = e.resultIndex; i < e.results.length; i++) {
      const t = e.results[i][0].transcript;
      if (e.results[i].isFinal) { const E = micEnter(field, t.trim()); if (E.text) fin = fin ? (field === 'kw' ? fin + ', ' + E.text : fin + ' ' + E.text) : E.text; if (E.go) { goAfter = true; } } else tmp += t;
    }
    if (goAfter) tmp = '';
    micPut(field, micJoin(field, MIC.base, (fin + ' ' + tmp).trim()));
    if (goAfter) { try { r.stop(); } catch (x) { } return; }
    job(null, tmp ? '받아 적는 중: ' + tmp : '듣는 중… 이어서 말씀하세요', -1);
  };
  r.onerror = e => {
    const m = { 'not-allowed': '마이크 사용이 막혀 있습니다. 주소창 옆 자물쇠 → 마이크 → 허용으로 바꿔 주세요.', 'service-not-allowed': '마이크 사용이 막혀 있습니다. 주소창 옆 자물쇠 → 마이크 → 허용으로 바꿔 주세요.', 'no-speech': '말씀이 들리지 않았습니다. 🎤 단추를 다시 눌러 주세요.', 'audio-capture': '마이크를 찾지 못했습니다.', network: '받아쓰기는 인터넷이 필요합니다. 연결을 확인해 주세요.' }[e.error];
    clearTimeout(wd); heard = true;
    /* Ver 0.85 (아이폰): 홈 화면 아이콘으로 연 화면에서는 아이폰이 받아쓰기를 막는다 → 글자판 🎤로 안내 (안드로이드·PC는 그대로) */
    if (IOS && (e.error === 'not-allowed' || e.error === 'service-not-allowed')) { el.focus(); toast('아이폰은 이 화면에서 바로 받아쓰기를 막습니다. 글자판(키보드)의 🎤 마이크 단추를 눌러 말씀하세요. (사파리에서 열면 이 단추로도 됩니다)', 12000); return; }
    if (m) toast(m, 9000); else if (e.error !== 'aborted') { el.focus(); toast('받아쓰기가 멈췄습니다 (' + e.error + '). 글자판의 🎤 마이크 단추로 말해도 됩니다.', 9000); }
  };
  r.onend = () => { clearTimeout(wd);
    btn.classList.remove('on'); if (MIC.rec === r) MIC.rec = null;
    micPut(field, micJoin(field, MIC.base, fin)); idle(); if (fin) micHeard(field, MIC.base, fin);
    if (fin) toast('넣었습니다: ' + fin);
    if (goAfter) setTimeout(() => micGo(field), 300);
  };
  try { r.start(); } catch (e) { MIC.rec = null; btn.classList.remove('on'); idle(); el.focus(); toast('받아쓰기를 시작하지 못했습니다. 글자판의 🎤 단추를 눌러 말씀하세요.'); }
}
document.querySelectorAll('.mic').forEach(b => {
  b.parentElement.classList.add('hasmic');
  b.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); micStart(b.dataset.mic, b); });
});

/* ===== 샘플로 먼저 해 보기 (Ver0.8, 지시 8) =====
   음식·인물·배경 샘플(위키미디어 커먼즈 자유 이용 자료)을 넣어서, 고른 스타일로 어떻게 나오는지 먼저 본다 */
const SL = typeof SAMPLE_LIST !== 'undefined' ? SAMPLE_LIST : [];
const vidExt = (() => { try { const v = document.createElement('video'); return v.canPlayType('video/mp4; codecs="avc1.42E01E"') ? 'mp4' : 'webm'; } catch (e) { return 'mp4'; } })();
$('#bSample').onclick = () => {
  if (!SL.length) { toast('샘플을 불러오지 못했습니다. 잠시 뒤 다시 눌러 주세요.'); return; }
  const cats = [...new Set(SL.map(x => x.cat))];
  openS('<h3>샘플 고르기 (' + (TAB === 'video' ? '동영상' : '사진') + ' 편집)</h3><div class="note" style="margin-top:0">하나를 누르면 샘플 ' + (TAB === 'video' ? '영상 2개' : '사진 15장') + '이 ① 목록에 들어갑니다. 그다음 스타일·올릴 곳을 고르고 [✨ 자동으로 만들기]를 누르면 결과가 어떻게 나오는지 볼 수 있습니다. 스타일을 바꿔 가며 여러 번 만들어 보세요.</div>' +
    cats.map(c => '<div style="font-weight:800;margin:12px 0 6px">' + esc(c) + '</div><div class="smp">' + SL.filter(x => x.cat === c).map(x =>
      '<button data-s="' + x.id + '"><img src="' + (TAB === 'photo' && x.s && x.s[0] ? x.p[0] : x.th) + '" alt="" loading="lazy">' + (TAB === 'photo' && x.s && x.s.length > 1 ? '<span class="strip">' + x.s.slice(1).map(u => '<img src="' + u + '" alt="" loading="lazy">').join('') + '<em>+' + (x.p.length - x.s.length) + '</em></span>' : '') + '<b>' + esc(x.n) + (TAB === 'photo' ? ' · 사진 ' + x.p.length + '장' : '') + '</b><small>' + esc(x.d || '') + '</small></button>').join('') + '</div>').join('') +
    '<label class="chk" style="margin-top:12px" data-tip="예: 내 사진 5장을 골라 둔 상태에서 피자 샘플(15장)을 누르면, 켜 두었을 때는 내 사진 5장을 잠시 목록에서 빼고 샘플 15장만 남습니다. 꺼 두었을 때는 내 사진 5장 뒤에 샘플 15장이 붙어 모두 20장이 됩니다. 어느 쪽이든 [샘플 빼기]를 누르면 샘플만 빠지고 내 사진 5장만 있는 원래 목록으로 돌아갑니다. 갤러리의 원본 사진은 지워지지도 바뀌지도 않습니다."><input type="checkbox" id="smpClr" checked><span>지금 목록을 비우고 샘플만 넣기</span></label><label class="chk" data-tip="켜 두면: ② 칸의 가게 이름·키워드를 샘플 것(예: 샘플 화덕피자, 갓 구운 화덕 피자…)으로 채웁니다. 내가 써 둔 글은 기억해 두었다가 [샘플 빼기]를 누르면 원래 글로 돌아옵니다. 꺼 두면: 내가 쓴 가게 이름·키워드를 그대로 씁니다."><input type="checkbox" id="smpKw" checked><span>샘플 가게 이름·키워드도 넣기 (내가 쓴 것은 기억해 두었다가 [샘플 빼기]로 되돌림)</span></label>' +
    '<div class="note">샘플 출처: 위키미디어 커먼즈 (자유 이용 허락 자료). 출처와 만든 분은 samples/출처.txt 에 적어 두었습니다. 샘플로 만든 결과는 시험용으로만 보세요.</div><button class="btn wide" id="smpC">닫기</button>', () => {
    $('#smpC').onclick = closeS;
    $$('#sbox [data-s]').forEach(b => b.onclick = () => { const x = SL.find(y => y.id === b.dataset.s); const clr = $('#smpClr').checked, kw = $('#smpKw').checked; closeS(); loadSample(x, clr, kw); }); });
};
let SMP_BACK = null; const SMP_KEEP = { video: null, photo: null }; // Ver0.31: 비우기 전에 있던 목록 (샘플 빼기로 되돌림)
async function loadSample(x, clr, kw) {
  const tab = TAB, urls = tab === 'video' ? x.v.map(u => u + '.' + vidExt) : x.p, name = '샘플 불러오기 (' + x.n + ')';
  if (clr) { const mine = ITEMS[tab].filter(it => !it.sample); if (mine.length) SMP_KEEP[tab] = (SMP_KEEP[tab] || []).concat(mine); ITEMS[tab].length = 0; drawItems(); }
  if (kw) { if (!SMP_BACK) SMP_BACK = { shop: SHARED.shop, kw: SHARED.kw }; SHARED.shop = x.shop; SHARED.kw = x.kw; $('#shop').value = x.shop; $('#kw').value = x.kw; saveSet(); }
  const files = [];
  for (let i = 0; i < urls.length; i++) { job(name, '받는 중 ' + (i + 1) + ' / ' + urls.length, i / urls.length * 60);
    try { const r = await fetch(urls[i]); if (!r.ok) throw 0; const b = await r.blob(); files.push(new File([b], '샘플_' + x.n + '_' + (i + 1) + '.' + urls[i].split('.').pop(), { type: b.type || (tab === 'video' ? 'video/' + vidExt : 'image/jpeg') })); }
    catch (e) { toast('샘플 하나를 받지 못했습니다. 인터넷 연결을 확인해 주세요.'); } }
  idle(); const before = ITEMS[tab].length; await addFiles(files, tab); ITEMS[tab].slice(before).forEach(it => it.sample = true); drawItems(); sampleBar();
  toast('샘플 "' + x.n + '"을 넣었습니다. 아래 그림을 누르면 크게 볼 수 있습니다. 스타일·올릴 곳을 고르고 [✨ 자동으로 만들기]를 누르면 결과를 볼 수 있습니다.', 8000);
  try { (document.querySelector('#smpBar') || $('#items')).scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (e) { } // Ver0.29 (지시 29): 맨 아래로 내려가지 않고 들어간 샘플 사진이 보이는 곳에 머문다
}
function sampleBar() { let e = $('#smpBar'); const has = ITEMS[TAB].some(it => it.sample);
  if (!e) { e = document.createElement('div'); e.id = 'smpBar'; e.className = 'note'; e.style.cssText = 'background:#fff4e0;border-radius:10px;padding:8px 10px;gap:8px;align-items:center;justify-content:space-between'; $('#items').before(e); }
  e.style.display = has ? 'flex' : 'none'; if (!has) return;
  e.innerHTML = '<span>지금 목록에 샘플이 들어 있습니다 (시험용).</span><button class="btn" id="smpOut">샘플 빼기</button>';
  $('#smpOut').onclick = () => { let back = 0; for (const k of ['video', 'photo']) { const keep = (SMP_KEEP[k] || []).concat(ITEMS[k].filter(it => !it.sample)); back += (SMP_KEEP[k] || []).length; SMP_KEEP[k] = null; ITEMS[k].length = 0; ITEMS[k].push(...keep); }
    if (SMP_BACK) { SHARED.shop = SMP_BACK.shop; SHARED.kw = SMP_BACK.kw; $('#shop').value = SHARED.shop; $('#kw').value = SHARED.kw; saveSet(); SMP_BACK = null; }
    drawItems(); sampleBar(); preview(); toast('샘플을 뺐습니다.' + (back ? ' 샘플을 넣기 전에 고르셨던 ' + back + '개를 목록에 다시 넣었습니다.' : '') + ' 가게 이름·키워드도 원래대로 돌렸습니다.'); }; }
$$('nav.tabs button').forEach(b => b.addEventListener('click', () => sampleBar()));


/* ===== 내용 보고 알아서 (Ver0.13, 지시 13) + 분위기 하나로 바로 만들기 (Ver0.12, 지시 12) ===== */
const SENSED = { video: null, photo: null };
function kindNow(tab) { const k = S[tab].kind; if (k && k !== 'auto' && KINDS[k]) return k; return (SENSED[tab] && SENSED[tab].kind) || 'other'; }
function kindInfo() { const e = $('#kindNote'); if (!e) return; const T = S[TAB], k = kindNow(TAB), K = KINDS[k];
  e.textContent = (T.kind === 'auto' ? (SENSED[TAB] ? '알아본 내용: ' + K.n + (SENSED[TAB].words.length ? ' (' + SENSED[TAB].words.join(', ') + ')' : '') + '. ' : '사진·영상을 고르면 무엇인지 알아보고 맞춰 드립니다. ') : '고른 내용: ' + K.n + '. ') + (T.pro === '1' ? K.why : ''); }
function applyKind(tab, k, quiet) { const K = KINDS[k], T = S[tab], v = VSTYLES[K.vs][1];
  T.vs = K.vs; T.mu = K.mu != null ? K.mu : v.mu; T.lo = K.lo != null ? K.lo : v.lo; T.cap = K.cap != null ? K.cap : v.cap; saveSet();
  T.muF = []; if (tab === TAB) { try { muFill(); } catch (e) { } for (const f of ['vs', 'mu', 'lo', 'cap']) $('#' + f).value = String(T[f]); }
  const sw = SENSED[tab] ? SENSED[tab].words : [], kws = [...new Set([...sw, ...K.kw])].slice(0, 4);
  if (!SHARED.kw.trim() && kws.length) { SHARED.kw = kws.join(', '); $('#kw').value = SHARED.kw; saveSet(); }
  kindInfo(); preview();
  if (!quiet) toast(K.n + '(으)로 보입니다. 영상 스타일 "' + VSTYLES[K.vs][0] + '", 음악 "' + MUSIC[T.mu][0] + '"' + (kws.length ? ', 키워드 "' + kws.join(', ') + '"' : '') + '로 맞췄습니다. ' + K.why + ' 따로 바꾸셔도 됩니다.', 10000); }
let senseBusy = false;
async function senseAfter(tab) {
  if (senseBusy) return; senseBusy = true; const name = '내용 알아보기 (이 기기 안에서, 사진은 밖으로 안 나감)';
  try {
    if (!ctl) job(name, '알아보는 프로그램 준비', 5);
    await senseLoad();
    const r = await senseItems(ITEMS[tab], p => { if (!ctl) job(name, '살펴보는 중', 10 + p * 88); });
    SENSED[tab] = r; if (!ctl) idle();
    if (S[tab].kind === 'auto') applyKind(tab, r.kind); else kindInfo();
  } catch (e) { if (!ctl) idle(); SENSED[tab] = null; kindInfo(); toast('내용 알아보기를 이 기기에서 할 수 없어 "일상"으로 맞춥니다. 내용 칸에서 직접 고를 수 있습니다.'); }
  senseBusy = false;
}
$('#kind').addEventListener('change', () => { const v = $('#kind').value; if (v === 'auto') { if (ITEMS[TAB].length) { SENSED[TAB] = null; senseAfter(TAB); } } else applyKind(TAB, v); kindInfo(); });
$('#pro').addEventListener('change', kindInfo);
/* 분위기 하나만 누르면: 영상 스타일 + 어울리는 음악·색감·문구·장면 넘김·슬로우를 맞추고 바로 만든다 */
// Ver0.32 (지시 32): 분위기 50가지 모두 (자주 쓰는 11개 먼저, 나머지는 [모두 보기]로 펼치기)
const MOOD_EMO = ['🎬', '🎉', '📝', '🎥', '🍕', '☕', '🍷', '🎞', '🖤', '📢', '📰', '✈️', '💍', '🎵', '🏆', '🧸', '🔍', '⚡', '🌙', '🎄', '✨', '🎂', '🎊', '🏷', '📋', '🍳', '🍰', '🍺', '🥩', '🦐', '👨‍👩‍👧', '💑', '🐶', '⛺', '🌸', '🏖', '🍁', '❄️', '📷', '😆', '🐢', '✂️', '💥', '💕', '👻', '🎩', '📼', '🎪', '🏪', '🎤'];
const MOOD_TOP = [0, 4, 6, 5, 1, 2, 9, 18, 40, 17];
const MOODS = [['auto', '🤖 AI 추천']].concat(MOOD_TOP.concat(VSTYLES.map((v, i) => i).filter(i => !MOOD_TOP.includes(i))).map(i => [i, MOOD_EMO[i] + ' ' + VSTYLES[i][0].replace(/\s*\(.*\)$/, '')]));
$('#moodQ').innerHTML = MOODS.map((m, i) => '<button data-v="' + m[0] + '"' + (i > 10 ? ' class="more hide"' : '') + '>' + m[1] + '</button>').join('') + '<button type="button" id="moodMore" class="mmore">＋ 50가지 모두 보기 ▾</button>';
$('#moodMore').onclick = () => { const open = $('#moodMore').classList.toggle('open'); $$('#moodQ .more').forEach(b => b.classList.toggle('hide', !open)); $('#moodMore').textContent = open ? '－ 접기 ▴' : '＋ 50가지 모두 보기 ▾'; };
const MOOD_BK = { video: null, photo: null }; // 분위기를 누르기 전 설정 (되돌리기용)
$$('#moodQ button[data-v]').forEach(b => b.addEventListener('click', async () => {
  const tab = TAB; if (!MOOD_BK[tab]) MOOD_BK[tab] = Object.assign({}, S[tab]); const T = S[tab]; let vi;
  let why = '';
  if (b.dataset.v === 'auto') { T.kind = 'auto'; $('#kind').value = 'auto'; if (ITEMS[tab].length && !SENSED[tab]) await senseAfter(tab); else if (SENSED[tab]) applyKind(tab, SENSED[tab].kind, true);
    const ak = [T.use, T.age, kindNow(tab), ITEMS[tab].length].join('|'); if (AIM['k' + tab] !== ak) { AIM['k' + tab] = ak; AIM[tab] = 0; } const P = aiMood(tab, AIM[tab]++); vi = P.vi; const v = VSTYLES[vi][1]; T.vs = vi; T.mu = v.mu; T.lo = v.lo; T.cap = v.ca != null ? v.ca : v.cap;
    const A = AGES.find(x => x.id === T.age); if (A && A.id !== 'all') { T.mu = A.mu[0]; T.cap = A.cap[0]; T.tone = A.tone; P.lines.push('음악·문구·말투는 ' + A.n + '에 맞춤'); }
    T.seed = newSeed(T.seed); why = ' 🤖 AI가 50가지 중 고른 ' + P.rank + '위 (점수 ' + P.score + '): ' + P.lines.join(' / ') + '. 다시 누르면 ' + (P.rank < 5 ? (P.rank + 1) + '위 추천이 나옵니다.' : '1위로 돌아갑니다.'); }
  else { vi = +b.dataset.v; const v = VSTYLES[vi][1]; T.vs = vi; T.mu = v.mu; T.lo = v.lo; T.cap = v.ca != null ? v.ca : v.cap; }
  const pace = VSTYLES[vi][1].pace || 1; T.pro = '1'; $('#pro').value = '1';
  if (tab === 'video') { T.slowMode = b.dataset.v === 'auto' ? 'ai' : pace >= 1.2 ? 'each' : 'last'; T.slowRate = pace >= 1.4 ? '0.25' : pace >= 1.1 ? '0.33' : '0.5'; }
  saveSet(); showTab(); $$('#moodQ button').forEach(x => x.classList.toggle('on', x === b));
  // Ver0.23 (지시 23): 누르면 먼저 미리 보기를 보여 주고, [이대로 만들기]를 누르면 만든다
  if (typeof exMood === 'function' && exMood('분위기 "' + b.textContent.trim() + '"', '"' + VSTYLES[vi][0] + '" 분위기로 음악 "' + MUSIC[T.mu][0] + '", 색감 "' + LOOKS[T.lo][0] + '", 문구 "' + CAPS[T.cap][0] + '"을(를) 맞춘 모습입니다' + (ITEMS[tab].length ? ' (위에서 고른 사진으로).' : ' (샘플 사진으로).') + why + ' 마음에 들면 아래 [✨ 이대로 만들기]를 누르세요.')) return;
  if (!ITEMS[tab].length) { toast('분위기를 맞췄습니다: ' + VSTYLES[vi][0] + '. 이제 ①에서 ' + (tab === 'video' ? '동영상' : '사진') + '을 고르거나 [🍝 샘플로 먼저 해 보기]를 누르면 바로 만들 수 있습니다.', 8000); return; }
  toast('"' + VSTYLES[vi][0] + '" 분위기로 음악·색감·문구·장면 넘김·슬로우를 맞추고 바로 만듭니다.', 6000); $('#bMake').click(); }));

/* ===== 🤖 AI 추천 분위기 (Ver0.41, 지시 41): 50가지 분위기마다 점수를 매겨 가장 어울리는 것을 고른다.
   찍은 내용(음식·카페·야경…), 밝기·색·움직임(사진·영상 품질), 영상 종류(쇼츠·릴스·유튜브·네이버…), 보는 연령대, 지금 계절을 함께 본다. 모두 모바일 폰 안에서 판단 */
const AIM = { video: 0, photo: 0 };
const USE_VS = { shorts: [41, 17, 39, 13, 4], reels: [17, 41, 5, 13, 43], tiktok: [41, 39, 17, 13, 1], insta: [5, 38, 17, 26, 3], youtube: [0, 16, 24, 25, 49], place: [24, 48, 4, 9, 6], receipt: [4, 24, 28, 3, 2], blog: [2, 3, 24, 25, 11], kakao: [30, 2, 20, 3, 21], kakaoL: [30, 2, 20, 3, 21] };
function aiMood(tab, n) { const T = S[tab], items = ITEMS[tab], k = kindNow(tab), K = KINDS[k] || { n: '일상' }, A = AGES.find(x => x.id === T.age), ag = A && A.id !== 'all' ? +A.id : 0;
  let br = 0, sat = 0, mo = 0, nb = 0, nm = 0;
  items.forEach(it => { if (it.ps) { br += it.ps.br; sat += it.ps.sat; nb++; } if (it.sc && it.sc.length) { const m = it.sc.reduce((s, x) => s + (x.mo || 0), 0) / it.sc.length, b = it.sc.reduce((s, x) => s + (x.br || 0), 0) / it.sc.length; mo += m; nm++; br += b; nb++; } });
  br = nb ? br / nb : 128; sat = nb && tab === 'photo' ? sat / nb : .35; mo = nm ? mo / nm : 0;
  const mon = new Date().getMonth() + 1, season = mon >= 3 && mon <= 5 ? [34, '봄'] : mon >= 6 && mon <= 8 ? [35, '여름'] : mon >= 9 && mon <= 11 ? [36, '가을'] : [37, '겨울'], xmas = mon === 12;
  const first = ALT[k] || ALT.other, uv = USE_VS[T.use] || [], useN = (USES.find(x => x.id === T.use) || {}).n;
  const all = VSTYLES.map((V, i) => { const v = V[1], pace = v.pace || 1, why = []; let s = 0;
    const ki = first.indexOf(i); if (ki >= 0) { s += 3 - ki * .4; why.push('찍은 내용 "' + K.n + '"에 어울림'); }
    const ui = uv.indexOf(i); if (ui >= 0) { s += 2.4 - ui * .3; why.push('"' + useN + '"에 잘 맞음'); }
    if (A && A.vs && A.vs.includes(i)) { s += 2.2; why.push(A.n + '가 좋아하는 분위기'); }
    if (ag >= 50 && pace >= 1.2) { s -= 2; } if (ag && ag <= 20 && pace < .95) s -= 1.5; if (ag >= 50 && pace < 1) { s += .6; }
    if (nb && br < 70 && [18, 27, 13, 20].includes(i)) { s += 1.5; why.push('화면이 어두운 편(밝기 ' + Math.round(br) + ')이라 밤 분위기가 자연스러움'); }
    if (nb && br > 150 && sat > .4 && [10, 26, 34, 35, 15].includes(i)) { s += 1.2; why.push('밝고 색이 화사함'); }
    if (nm && mo > 25 && [41, 14, 42, 13, 25].includes(i)) { s += 1.3; why.push('움직임이 많은 영상'); }
    if (nm && mo < 8 && [40, 6, 5, 16].includes(i)) { s += 1; why.push('움직임이 잔잔한 영상'); }
    if (i === season[0]) { s += .8; why.push('지금은 ' + season[1]); } if (xmas && i === 19) { s += 1.2; why.push('12월 연말'); }
    if (i === 0 && !T.use) s += .3; return { vi: i, s, why }; }).sort((a, b) => b.s - a.s);
  const r = n % 5, p = all[r]; return { vi: p.vi, rank: r + 1, score: Math.round(p.s * 10) / 10, lines: p.why.length ? p.why : ['특별히 치우친 점이 없어 무난한 분위기'] }; }

/* ===== 자동 추천 (Ver0.14, 지시 14): 누를 때마다 내용에 맞는 다른 조합을 골라 준다 (바로 만들지는 않음) ===== */
const ALT = { food: [4, 28, 6, 24, 0, 25], cafe: [26, 5, 38, 2, 31], fashion: [9, 13, 17, 43, 0], beauty: [9, 12, 40, 10, 43], swim: [35, 17, 11, 1, 13], place: [48, 6, 2, 20, 0], night: [18, 31, 43, 13, 0], nature: [11, 33, 34, 30, 2], other: [2, 3, 20, 30, 0] };
const RECO = { video: 0, photo: 0 };
$('#bReco').onclick = async () => {
  const tab = TAB, T = S[tab];
  if (ITEMS[tab].length && !SENSED[tab]) { await senseAfter(tab); }
  if (!MOOD_BK[tab]) MOOD_BK[tab] = Object.assign({}, S[tab]);
  const k = kindNow(tab), first = ALT[k] || ALT.other, list = first.concat(VSTYLES.map((x, i) => i).filter(i => !first.includes(i))), n = RECO[tab]++ % list.length, vi = list[n], v = VSTYLES[vi][1], K = KINDS[k]; // Ver0.32: 내용에 맞는 것 먼저, 그다음 나머지까지 50가지
  T.vs = vi; T.mu = n === 0 ? K.mu : v.mu; T.lo = n === 0 ? K.lo : v.lo; T.cap = n === 0 ? K.cap : v.ca; T.pro = '1'; T.seed = newSeed(T.seed);
  const pace = v.pace || 1; if (tab === 'video') { T.slowMode = pace >= 1.2 ? 'each' : 'last'; T.slowRate = pace >= 1.4 ? '0.25' : pace >= 1.1 ? '0.33' : '0.5'; }
  { const A = AGES.find(x => x.id === T.age); if (A && A.id !== 'all') { T.mu = A.mu[n % A.mu.length]; T.cap = A.cap[n % A.cap.length]; T.tone = A.tone; if (n < A.vs.length) { T.vs = A.vs[n]; T.lo = A.lo[n % A.lo.length]; } if (tab === 'video') T.slowRate = A.rate; else T.per = A.per; } } // 지시 33: 연령대에 맞춰 추천
  if (!SHARED.kw.trim()) { const kws = [...new Set([...(SENSED[tab] ? SENSED[tab].words : []), ...K.kw])].slice(0, 4); if (kws.length) { SHARED.kw = kws.join(', '); } }
  if (!MOOD_BK[tab]) MOOD_BK[tab] = Object.assign({}, S[tab]); saveSet(); showTab();
  if (typeof exMood === 'function') exMood('자동 추천 ' + (n + 1) + '/' + list.length, '추천: 분위기 "' + VSTYLES[vi][0] + '", 음악 "' + MUSIC[T.mu][0] + '", 색감 "' + LOOKS[T.lo][0] + '", 문구 "' + CAPS[T.cap][0] + '". 다시 누르면 다른 추천이 나옵니다.');
  toast('자동 추천 ' + (n + 1) + '/' + list.length + ' (' + K.n + '): 분위기 "' + VSTYLES[vi][0] + '", 음악 "' + MUSIC[T.mu][0] + '", 색감 "' + LOOKS[T.lo][0] + '", 문구 "' + CAPS[T.cap][0] + '". 다시 누르면 다른 추천이 나옵니다. 마음에 들면 [✨ 자동으로 만들기]를 누르세요.', 12000);
};

/* ===== 앱 닫기 (Ver0.16, 지시 16) ===== */
/* Ver 0.70 (2026-12-24 대표님 지시, 모든 프로그램): 만든 결과를 저장하지 않고 닫으려 하면 "⚠ 저장하지 않고 닫으려고 합니다" (공통 SAVEWARN) */
function unsavedRes() { return Object.keys(RESULT).filter(k => RESULT[k] && !RESULT[k].saved).map(k => RESULT[k]); }
function unsavedNames() { return unsavedRes().map(r => '만든 결과 ' + allFiles(r).length + '개 파일 (' + allFiles(r).map(f => f.name).slice(0, 2).join(', ') + (allFiles(r).length > 2 ? ' …' : '') + ') 아직 모바일 폰·PC에 저장 안 함'); }
async function saveUnsaved() { for (const r of unsavedRes()) { if (!(await saveAll(r))) return false; } return true; }
function doExit() {
  try { beat(true); } catch (e) { }
  if (APP && APP.exit) { APP.exit(); return; }
  try { window.close(); } catch (e) { }
}
if (window.SAVEWARN) { SAVEWARN.extra = unsavedNames; SAVEWARN.extraSave = () => saveUnsaved().then(ok => { if (ok) setTimeout(doExit, 1500); }); SAVEWARN.exitFn = doExit; }
$('#bClose').onclick = () => {
  if (ctl && !ctl.done) { toast('지금 만드는 중입니다. [■ 그만 만들기]를 누른 뒤 닫아 주세요. 원본은 그대로입니다.'); return; }
  if (window.SAVEWARN && unsavedRes().length) { SAVEWARN.list(unsavedNames(), () => saveUnsaved().then(ok => { if (ok) setTimeout(doExit, 1500); }), doExit); return; }
  try { beat(true); } catch (e) { }
  if (APP && APP.exit) { APP.exit(); return; }
  try { window.close(); } catch (e) { }
  setTimeout(() => toast(APP ? '이 앱판은 예전 판이라 닫기 단추가 아직 안 됩니다. 아래 ◀ 뒤로 단추로 닫아 주세요. 맨 위 [앱 새 판 받기]로 새 판을 설치하면 바로 닫힙니다.' : '브라우저에서 연 경우에는 닫기를 허락하지 않습니다. 탭의 ✕를 눌러 닫아 주세요. (바탕화면 아이콘이나 앱판으로 열면 이 단추로 바로 닫힙니다)', 9000), 400);
};

/* 앱판이 예전 판이면 맨 위에 [앱 새 판 받기] (말로 넣기·앱 닫기는 새 앱판에 들어 있음) */
/* Ver0.67: 앱 껍데기 번호가 화면 번호보다 낮다는 까닭만으로 띄우지 않는다 (웹만 바뀐 판은 껍데기 번호가 그대로라서
   "예전 판" 안내가 잘못 떴음). 말로 넣기·앱 닫기가 정말 없는 아주 예전 껍데기일 때만 띄운다. */
(function () { try { if (!APP || !APP.ver) return; const av = APP.ver(); if (APP.listen && APP.exit) return; if (verNum(av) >= verNum(VER)) return;
  const d = document.createElement('div'); d.id = 'oldApp'; d.style.cssText = 'background:#fff4e0;border-bottom:2px solid #f2a900;padding:10px 14px;font-size:15px;display:flex;gap:8px;align-items:center;justify-content:space-between;flex-wrap:wrap';
  d.innerHTML = '<span>이 앱판은 예전 판(Ver ' + esc(av) + ')이라 🎤 말로 넣기·앱 닫기가 안 됩니다. 한 번만 새 앱판을 받아 설치해 주세요 (덮어 설치, 기록 그대로).</span><button class="btn blue" id="oldGo">앱 새 판 받기</button>';
  $('header.top').after(d); $('#oldGo').onclick = () => { try { APP.openUrl(OFFICIAL + 'download/photo-video-edit.apk?v=' + VER); } catch (e) { location.href = OFFICIAL + 'download/photo-video-edit.apk'; } };
} catch (e) { } })();
