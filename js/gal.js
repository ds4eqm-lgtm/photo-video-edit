/* Ver 0.77 (2026-12-26 대표님 지시): 앱 안 갤러리 — 사진을 고르다가 다른 화면으로 넘어가도 고른 것이 사라지지 않게.
   안드로이드 사진 고르기 창은 다른 데 다녀오거나 앱이 잠깐 꺼지면 고르던 것이 모두 사라지고, 한 번에 100장까지만 고를 수 있었다.
   이 화면은 앱판(0.77 이상)이 모바일 폰의 사진·동영상 목록을 읽어(읽기만, 밖으로 보내지 않음) 보여 주고,
   한 장 누를 때마다 고른 것을 바로 이 기기에 적어 두어 앱을 닫았다 켜도, 앨범을 바꿔도, 다른 앱에 다녀와도 그대로 남는다.
   날짜마다 [이 날 모두 고르기], 길게 누른 채 끌어서 여러 장 고르기, 위에 늘 "N장 골랐습니다"와 [✔ 다 골랐습니다]. 원본은 바꾸지 않는다. */
(function () {
  const APPX = window.PVEApp; if (!APPX || !APPX.galList) { window.PVEGAL = null; return; }
  const BASE = location.origin + location.pathname.replace(/[^\/]*$/, '');
  const G = window.PVEGAL = { open: false, kind: 'image', tab: 'photo' };
  const KEY = k => 'pveGal_' + k;
  const st = k => { try { return JSON.parse(localStorage.getItem(KEY(k)) || 'null') || { sel: [], meta: {}, bucket: '', scroll: 0 }; } catch (e) { return { sel: [], meta: {}, bucket: '', scroll: 0 }; } };
  const save = () => { try { localStorage.setItem(KEY(G.kind), JSON.stringify(G.S)); } catch (e) { } };
  const css = document.createElement('style'); css.textContent = '#gal{position:fixed;inset:0;z-index:9000;background:#f4f1ea;display:flex;flex-direction:column;font-size:16px}#gal .gt{background:#1d1b18;color:#fff;padding:10px 12px;display:flex;flex-wrap:wrap;gap:8px;align-items:center}#gal .gt b{font-size:19px;flex:1 1 auto}#gal .gt button{font-size:17px;padding:10px 14px;border-radius:10px;border:0;font-weight:700}#gal .ok{background:#2e7d32;color:#fff}#gal .cl{background:#e8e2d6;color:#222}#gal .g2{padding:8px 12px;display:flex;gap:8px;flex-wrap:wrap;align-items:center;background:#fff;border-bottom:1px solid #ddd}#gal .g2 select{font-size:16px;padding:6px;max-width:60vw}#gal .g2 button{font-size:15px;padding:7px 10px;border-radius:8px;border:1px solid #bbb;background:#fff}#gal .gsrc{display:flex;flex-wrap:wrap;gap:6px;padding:8px 10px;background:#fff;border-bottom:1px solid #ddd}#gal .gsrc label{display:flex;align-items:center;gap:6px;font-size:16px;font-weight:700;padding:8px 12px;border:2px solid #bbb;border-radius:22px;background:#fff;color:#444}#gal .gsrc label.on{border-color:#2e7d32;background:#e8f5e9;color:#1b5e20}#gal .gsrc input{width:20px;height:20px;accent-color:#2e7d32}#gal .gsrc small{font-weight:400;color:#777}#gal .gnone{width:100%;color:#c62828;font-size:14px;padding:4px 2px}#gal .gs{flex:1;overflow-y:auto;-webkit-overflow-scrolling:touch}#gal .dh{position:sticky;top:0;z-index:2;background:#f4f1ea;padding:10px 12px 6px;display:flex;justify-content:space-between;align-items:center;font-weight:700}#gal .dh button{font-size:15px;padding:6px 10px;border-radius:8px;border:1px solid #2e7d32;background:#fff;color:#2e7d32;font-weight:700}#gal .gg{display:grid;grid-template-columns:repeat(auto-fill,minmax(96px,1fr));gap:3px;padding:0 3px}#gal .tl{position:relative;aspect-ratio:1;background:#ddd;overflow:hidden;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none}#gal .tl img{width:100%;height:100%;object-fit:cover;pointer-events:none}#gal .tl .ck{position:absolute;top:5px;right:5px;width:26px;height:26px;border-radius:50%;border:2px solid #fff;background:rgba(0,0,0,.25);color:#fff;font-weight:800;font-size:13px;display:flex;align-items:center;justify-content:center}#gal .tl.on .ck{background:#2e7d32}#gal .tl.on img{opacity:.75}#gal .tl .du{position:absolute;left:4px;bottom:4px;color:#fff;font-size:12px;text-shadow:0 0 3px #000}#gal .more{padding:18px;text-align:center;color:#666}#gal.drag .gs{touch-action:none}';
  document.head.appendChild(css);
  let el = null, items = [], off = 0, total = 0, loading = false, done = false, idx = new Map();
  const fmtD = d => { const x = new Date(d); return x.getFullYear() + '년 ' + (x.getMonth() + 1) + '월 ' + x.getDate() + '일 (' + '일월화수목금토'[x.getDay()] + ')'; };
  const dkey = d => { const x = new Date(d); return x.getFullYear() + '-' + (x.getMonth() + 1) + '-' + x.getDate(); };
  const isSel = id => G.set.has(id);
  function setSel(it, on) { if (on === isSel(it.i)) return; if (on) { G.set.add(it.i); G.S.sel.push(it.i); G.S.meta[it.i] = { d: it.d, n: it.n, m: it.m, s: it.s }; } else { G.set.delete(it.i); G.S.sel = G.S.sel.filter(x => x !== it.i); delete G.S.meta[it.i]; }
    const t = el && el.querySelector('.tl[data-i="' + it.i + '"]'); if (t) { t.classList.toggle('on', on); t.querySelector('.ck').textContent = on ? '✔' : ''; } }
  function count() { const n = G.S.sel.length, w = G.kind === 'video' ? '개' : '장'; el.querySelector('#galN').textContent = n + w + ' 골랐습니다'; el.querySelector('#galOk').textContent = '✔ 다 골랐습니다 (' + n + w + ' 넣기)'; el.querySelector('#galOk').disabled = !n; }
  function tileHtml(it) { const on = isSel(it.i); return '<div class="tl' + (on ? ' on' : '') + '" data-i="' + it.i + '"><img loading="lazy" decoding="async" src="' + BASE + '__m/thumb/' + G.kind + '/' + it.i + '" alt=""><span class="ck">' + (on ? '✔' : '') + '</span>' + (it.du ? '<span class="du">' + Math.floor(it.du / 60000) + ':' + String(Math.round(it.du / 1000) % 60).padStart(2, '0') + '</span>' : '') + '</div>'; }
  function more() { if (loading || done) return; loading = true;
    const arr = JSON.parse(APPX.galList(G.kind, G.S.bucket || '', off, 300) || '[]'); off += arr.length; if (arr.length < 300) done = true;
    const box = el.querySelector('#galS'); let last = box.lastElementChild && box.lastElementChild.classList.contains('gday') ? box.lastElementChild : null;
    for (const it of arr) { idx.set(it.i, items.length); items.push(it); const k = dkey(it.d);
      if (!last || last.dataset.k !== k) { last = document.createElement('div'); last.className = 'gday'; last.dataset.k = k; last.innerHTML = '<div class="dh"><span>' + fmtD(it.d) + '</span><button data-day="' + k + '">이 날 모두 고르기</button></div><div class="gg"></div>'; box.appendChild(last); }
      last.querySelector('.gg').insertAdjacentHTML('beforeend', tileHtml(it)); }
    el.querySelector('#galMore').innerHTML = (done ? '끝 · 체크한 곳의 ' + (G.kind === 'video' ? '동영상' : '사진') + ' 모두 ' + items.length + (G.kind === 'video' ? '개' : '장') : '아래로 내리면 더 보입니다 (' + items.length + ' / ' + total + ')') + (done ? '<br><br><a href="#" id="galOther" style="color:#999;font-size:13px">카메라 밖의 사진(캡처·다운로드 등)이 꼭 필요할 때</a>' : '');
    const o = el.querySelector('#galOther'); if (o) o.onclick = e => { e.preventDefault(); close(false); window.__galSkip = true; try { document.getElementById('fileIn').click(); } finally { setTimeout(() => window.__galSkip = false, 500); } };
    box.appendChild(el.querySelector('#galMore')); loading = false; }
  function dayItems(k) { return items.filter(it => dkey(it.d) === k); }
  function reload() { items = []; off = 0; done = false; idx = new Map(); total = APPX.galCount(G.kind, G.S.bucket || ''); const box = el.querySelector('#galS'); box.innerHTML = '<div class="more" id="galMore"></div>'; more(); }
  function build() {
    el = document.createElement('div'); el.id = 'gal';
    el.innerHTML = '<div class="gt"><b id="galN"></b><span style="width:100%;order:9;font-size:13px;color:#ccc">아래에서 체크한 곳의 것만 · 최근 것부터 · 길게 누른 채 끌면 여러 장</span><button class="cl" id="galX" data-tip="닫아도 고른 것은 그대로 남습니다. 다시 [＋ 고르기]를 누르면 이어서 고릅니다.">닫기 (고른 것 그대로)</button><button class="ok" id="galOk"></button></div>' +
      '<div class="g2" style="display:none"><select id="galB"></select><button id="galAll">보이는 것 모두 고르기</button><button id="galNone">고른 것 모두 풀기</button></div>' + /* 0.78: 앨범 고르는 줄 등 군더더기는 숨김 (카메라만) */
      '<div class="gsrc" id="galSrc"></div><div class="gs" id="galS"></div>';
    document.body.appendChild(el);
    /* Ver 0.78 (대표님 지시): 카메라로 찍은 것만 (DCIM/Camera). 캡처·다운로드·카카오톡 등은 보이지 않음. 카메라 폴더가 비어 있으면 모든 사진 */
    /* Ver 0.81 (대표님 지시): 카메라·카카오톡·다운로드·스크린샷을 체크 단추로 고른다. 처음은 카메라만. 체크는 다음에도 남고, 체크를 바꿔도 골라 둔 것은 그대로 */
    const SRC = [['cam', '📷 카메라'], ['kakao', '💬 카카오톡'], ['down', '⬇ 다운로드'], ['shot', '📱 스크린샷']], SK = 'pveGalSrc_' + G.kind;
    let on = (() => { try { const v = JSON.parse(localStorage.getItem(SK) || 'null'); return Array.isArray(v) ? v : ['cam']; } catch (e) { return ['cam']; } })();
    const srcBox = el.querySelector('#galSrc'), noun = G.kind === 'video' ? '동영상' : '사진';
    const drawSrc = () => { srcBox.innerHTML = SRC.map(([k, n]) => { const c = APPX.galCount(G.kind, '__src:' + k); return '<label class="' + (on.includes(k) ? 'on' : '') + '"><input type="checkbox" data-src="' + k + '"' + (on.includes(k) ? ' checked' : '') + '> ' + n + ' <small>' + c + '</small></label>'; }).join('') + (on.length ? '' : '<div class="gnone">위에서 하나 이상 체크해 주세요. 체크한 곳의 ' + noun + '만 보입니다.</div>'); };
    srcBox.addEventListener('change', e => { const k = e.target.dataset && e.target.dataset.src; if (!k) return; on = SRC.map(x => x[0]).filter(x => x === k ? e.target.checked : on.includes(x)); try { localStorage.setItem(SK, JSON.stringify(on)); } catch (er) { } G.S.bucket = '__src:' + on.join(','); G.S.scroll = 0; save(); drawSrc(); reload(); });
    G.S.bucket = '__src:' + on.join(','); drawSrc();
    const bs = JSON.parse(APPX.galBuckets(G.kind) || '[]'), all = APPX.galCount(G.kind, '');
    el.querySelector('#galB').innerHTML = '<option value="">모든 ' + (G.kind === 'video' ? '동영상' : '사진') + ' (' + all + ')</option>' + bs.map(b => '<option value="' + b.b + '">' + String(b.n).replace(/[<&]/g, '') + ' (' + b.c + ')</option>').join('');
    el.querySelector('#galB').value = G.S.bucket || ''; el.querySelector('#galB').onchange = e => { G.S.bucket = e.target.value; G.S.scroll = 0; save(); reload(); };
    el.querySelector('#galX').onclick = () => close(true);
    el.querySelector('#galOk').onclick = finish;
    el.querySelector('#galAll').onclick = () => { items.forEach(it => setSel(it, true)); save(); count(); };
    el.querySelector('#galNone').onclick = () => { if (!G.S.sel.length) return; if (!confirm('고른 ' + G.S.sel.length + '개를 모두 풀까요? (사진은 그대로, 고른 표시만 풀림)')) return; G.S.sel.slice().forEach(i => setSel({ i }, false)); G.S.sel = []; G.S.meta = {}; G.set.clear(); save(); count(); };
    const S = el.querySelector('#galS');
    S.addEventListener('click', e => { const b = e.target.closest('button[data-day]'); if (b) { const L = dayItems(b.dataset.day), on = !L.every(it => isSel(it.i)); L.forEach(it => setSel(it, on)); save(); count(); return; }
      if (G.dragged) { G.dragged = false; return; } const t = e.target.closest('.tl'); if (!t) return; const it = items[idx.get(+t.dataset.i)]; if (!it) return; setSel(it, !isSel(it.i)); save(); count(); });
    let lp = 0, sx = 0, sy = 0, dragOn = false, from = -1, want = true;
    const tileAt = (x, y) => { const t = document.elementFromPoint(x, y); return t && t.closest ? t.closest('#gal .tl') : null; };
    const applyRange = (a, b) => { const lo = Math.min(a, b), hi = Math.max(a, b); for (let k = lo; k <= hi; k++) setSel(items[k], want); count(); };
    S.addEventListener('touchstart', e => { if (e.touches.length !== 1) return; const t = tileAt(e.touches[0].clientX, e.touches[0].clientY); if (!t) return; sx = e.touches[0].clientX; sy = e.touches[0].clientY;
      clearTimeout(lp); lp = setTimeout(() => { dragOn = true; el.classList.add('drag'); from = idx.get(+t.dataset.i); want = !isSel(+t.dataset.i); applyRange(from, from); if (navigator.vibrate) try { navigator.vibrate(20); } catch (x) { } }, 380); }, { passive: true });
    S.addEventListener('touchmove', e => { const p = e.touches[0]; if (!dragOn) { if (Math.abs(p.clientX - sx) + Math.abs(p.clientY - sy) > 10) clearTimeout(lp); return; } e.preventDefault();
      const t = tileAt(p.clientX, p.clientY); if (t) applyRange(from, idx.get(+t.dataset.i));
      const r = S.getBoundingClientRect(); if (p.clientY > r.bottom - 60) S.scrollTop += 18; else if (p.clientY < r.top + 60) S.scrollTop -= 18; }, { passive: false });
    const end = () => { clearTimeout(lp); if (dragOn) { dragOn = false; G.dragged = true; el.classList.remove('drag'); save(); setTimeout(() => G.dragged = false, 400); } };
    S.addEventListener('touchend', end); S.addEventListener('touchcancel', end);
    S.addEventListener('contextmenu', e => e.preventDefault());
    let sT = 0; S.addEventListener('scroll', () => { if (S.scrollTop + S.clientHeight > S.scrollHeight - 1500) more(); clearTimeout(sT); sT = setTimeout(() => { G.S.scroll = S.scrollTop; save(); }, 300); });
    reload(); count();
    // 보던 자리로 돌아가기
    const want0 = G.S.scroll || 0; let guard = 0; while (S.scrollHeight < want0 + S.clientHeight && !done && guard++ < 40) more(); S.scrollTop = want0;
  }
  async function finish() {
    const ids = G.S.sel.slice(); if (!ids.length) return; const metas = ids.map(i => Object.assign({ i }, G.S.meta[i] || {})).sort((a, b) => (a.d || 0) - (b.d || 0)); // 찍은 날짜 순서로
    close(false); const tab = G.tab, w = G.kind === 'video' ? '동영상' : '사진', N = metas.length; let n = 0, bad = 0;
    for (let k = 0; k < N; k += 10) { const part = metas.slice(k, k + 10), files = [];
      for (const m of part) { try { job('고른 ' + w + ' 넣기', (n + 1) + ' / ' + N + ' 받는 중', n / N * 100); const r = await fetch(BASE + '__m/file/' + G.kind + '/' + m.i); if (!r.ok) throw 0; const b = await r.blob();
          const f = new File([b], m.n || (w + m.i), { type: m.m || b.type, lastModified: m.d || Date.now() }); f._mid = m.i; f._mkind = G.kind; files.push(f); } catch (e) { bad++; } n++; }
      if (files.length) await addFiles(files, tab);
      const done = new Set(part.map(m => m.i)); G.S.sel = G.S.sel.filter(i => !done.has(i)); part.forEach(m => { delete G.S.meta[m.i]; G.set.delete(m.i); }); save(); /* 넣은 것은 고른 목록에서 빼 둔다 (도중에 꺼져도 다시 켜면 남은 것만 이어 넣음) */ }
    idle(); toast(w + ' ' + (N - bad) + '개를 넣었습니다.' + (bad ? ' ' + bad + '개는 지워졌거나 열 수 없어 뺐습니다.' : '') + ' 원본은 그대로입니다.', 9000);
  }
  function close(msg) { if (!el) return; el.remove(); el = null; G.open = false; if (msg && G.S.sel.length) toast('고른 ' + G.S.sel.length + (G.kind === 'video' ? '개' : '장') + '은 그대로 있습니다. 다시 [＋ 고르기]를 누르면 이어서 고릅니다.', 8000); }
  /* Ver 0.82: 첫 화면 단추 1~4 (카메라·다운로드·카카오톡·스크린샷). 누르면 그곳만 체크하고 바로 연다. 골라 둔 것은 그대로 */
  const SP = document.getElementById('srcPick'), PL = document.getElementById('pickL');
  if (SP) { SP.style.display = ''; if (PL) PL.style.display = 'none';
    SP.addEventListener('click', e => { const b = e.target.closest('button[data-src]'); if (!b) return; const tab = window.PVE && PVE.TAB ? PVE.TAB : (document.querySelector('.tabs .on') || {}).dataset.tab || 'video';
      try { localStorage.setItem('pveGalSrc_' + (tab === 'video' ? 'video' : 'image'), JSON.stringify([b.dataset.src])); } catch (er) { } G.show(tab); }); }
  G.counts = function (tab) { if (!SP) return; const kind = tab === 'video' ? 'video' : 'image', unit = tab === 'video' ? '개' : '장';
    SP.querySelectorAll('button[data-src]').forEach(b => { let n = 0; try { n = APPX.galPerm() === 'ok' ? APPX.galCount(kind, '__src:' + b.dataset.src) : -1; } catch (e) { n = -1; } let s = b.querySelector('small'); if (!s) { s = document.createElement('small'); b.appendChild(s); } s.textContent = n >= 0 ? n.toLocaleString() + unit : ''; }); };
  setTimeout(() => { try { G.counts(window.PVE && PVE.TAB || 'video'); } catch (e) { } }, 300);
  G.show = function (tab) { G.tab = tab; G.kind = tab === 'video' ? 'video' : 'image'; G.S = st(G.kind); G.set = new Set(G.S.sel);
    if (APPX.galPerm() !== 'ok') { G.pend = tab; toast('모바일 폰의 사진·동영상을 앱 안에서 보여 드리려면 한 번만 허락이 필요합니다. 뜨는 창에서 [허용]을 눌러 주세요. 사진은 밖으로 보내지 않습니다.', 10000); APPX.galAsk(); return; }
    G.open = true; build(); };
  window.pveGalPerm = ok => { const t = G.pend; G.pend = null; if (ok && t) G.show(t); else if (!ok) { toast('허락하지 않으셔서 예전 고르기 창을 엽니다 (한 번에 100장까지, 다른 화면에 다녀오면 고르던 것이 사라질 수 있음).', 10000); try { document.getElementById('fileIn').click(); } catch (e) { } } };
  G.back = () => { if (!G.open) return false; close(true); return true; };
  G.pending = k => st(k).sel.length;
})();
