/* Ver 0.80 (대표님 지시: 인물이 돋보이게, 4K처럼 또렷하게)
   사람이 있는 장면에서만 사람 부분을 조금 밝고 또렷하게, 뒤 배경은 살짝 흐리고 조금 어둡게 해서 사람이 앞으로 나와 보이게 한다.
   얼굴·몸·피부의 모양과 색은 바꾸지 않는다(늘리기·줄이기·뽀샵·피부 매끈하게 하기 없음). 밝기·대비·선명함만 조금 올린다.
   사람 찾기는 구글 MediaPipe(미디어파이프 / 사람 모양 찾는 무료 도구, Apache-2.0)의 인물 분리(selfie segmenter)로 모바일 폰 안에서만 하고, 사진은 밖으로 나가지 않는다.
   음식 사진처럼 사람이 없으면(사람 부분이 화면의 3% 미만) 아무것도 바꾸지 않는다. 도구를 못 불러오면 원래대로 만든다. */
const PVEPERSON = (() => {
  let segP = null, segV = null, loading = null, failed = false, lastTs = 0;
  const LV = { 1: { sharp: .35, bright: 1.04, con: 1.04, blur: .0025, dim: .92 }, 2: { sharp: .6, bright: 1.06, con: 1.07, blur: .006, dim: .84 } };
  function addScript(src) { return new Promise((ok, no) => { if (window.Vision) return ok(); const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = no; document.head.appendChild(s); }); }
  function sharpSvg(a) { const id = 'pveSharp' + Math.round(a * 100); if (document.getElementById(id)) return id;
    const ns = 'http://www.w3.org/2000/svg', svg = document.createElementNS(ns, 'svg'); svg.setAttribute('width', 0); svg.setAttribute('height', 0); svg.style.position = 'absolute';
    const f = document.createElementNS(ns, 'filter'); f.id = id; f.setAttribute('color-interpolation-filters', 'sRGB'); const m = document.createElementNS(ns, 'feConvolveMatrix');
    m.setAttribute('order', '3'); m.setAttribute('kernelMatrix', `0 ${-a} 0 ${-a} ${1 + 4 * a} ${-a} 0 ${-a} 0`); m.setAttribute('preserveAlpha', 'true'); m.setAttribute('edgeMode', 'duplicate'); f.appendChild(m); svg.appendChild(f); document.body.appendChild(svg); return id; }
  async function load() { if (failed) return null; if (segP) return true; if (loading) return loading;
    loading = (async () => { try { const base = new URL('js/mp/', location.href).href; await addScript(base + 'vision_bundle.js?v=080'); const V = window.Vision, fs = await V.FilesetResolver.forVisionTasks(base.replace(/\/$/, ''));
        const mk = async (mode, dl) => V.ImageSegmenter.createFromOptions(fs, { baseOptions: { modelAssetPath: base + 'selfie_segmenter.tflite', delegate: dl }, runningMode: mode, outputConfidenceMasks: true, outputCategoryMask: false });
        for (const dl of ['GPU', 'CPU']) { try { segP = await mk('IMAGE', dl); segV = await mk('VIDEO', dl); break; } catch (e) { segP = segV = null; } }
        if (!segP) throw new Error('no segmenter'); return true; } catch (e) { console.warn('인물 찾기 도구를 못 불러옴', e); failed = true; return null; } finally { loading = null; } })();
    return loading; }
  let small = null;
  /* 사람 부분 찾기 → {m: 사람 모양 캔버스(투명도), area, focus} */
  function findPerson(src, w, h, video) { if (!small) small = mkCanvas(2, 2); const k = Math.min(1, 384 / Math.max(w, h)), sw = Math.max(16, Math.round(w * k)), sh = Math.max(16, Math.round(h * k)); if (small.width !== sw || small.height !== sh) { small.width = sw; small.height = sh; }
    const sg = small.getContext('2d'); sg.drawImage(src, 0, 0, sw, sh); let r;
    if (video) { lastTs = Math.max(lastTs + 1, Math.round(performance.now())); r = segV.segmentForVideo(small, lastTs); } else r = segP.segment(small);
    const mk = r.confidenceMasks && r.confidenceMasks[0]; if (!mk) { r.close && r.close(); return null; }
    const mw = mk.width, mh = mk.height, f = mk.getAsFloat32Array(), m = mkCanvas(mw, mh), mg = m.getContext('2d'), id = mg.createImageData(mw, mh); let on = 0, sx = 0, top = mh, bot = 0;
    for (let i = 0, j = 0; i < f.length; i++, j += 4) { const c = f[i], a = c <= .35 ? 0 : c >= .65 ? 255 : Math.round((c - .35) / .3 * 255); id.data[j] = id.data[j + 1] = id.data[j + 2] = 255; id.data[j + 3] = a;
      if (c > .5) { on++; const x = i % mw, y = (i / mw) | 0; sx += x; if (y < top) top = y; if (y > bot) bot = y; } }
    mg.putImageData(id, 0, 0); r.close && r.close(); const area = on / f.length;
    return { m, area, focus: on ? { x: sx / on / mw, y: (top + (bot - top) * .18) / mh } : null }; }
  /* 효과 입히기: c = 원본(같은 크기로 그려 둔 것) → out */
  function apply(c, out, P, L, st) { const w = c.width, h = c.height, g = out.getContext('2d'); g.globalAlpha = 1; g.filter = 'none'; g.drawImage(c, 0, 0);
    if (st <= 0) return; const hw = Math.max(2, Math.round(w / 2)), hh = Math.max(2, Math.round(h / 2));
    const b = P._b && P._b.width === hw && P._b.height === hh ? P._b : (P._b = mkCanvas(hw, hh)), bg = b.getContext('2d'); bg.filter = 'blur(' + Math.max(1, Math.max(w, h) * L.blur / 2).toFixed(1) + 'px) brightness(' + L.dim + ')'; bg.drawImage(c, 0, 0, hw, hh); bg.filter = 'none';
    const p = P._p && P._p.width === w && P._p.height === h ? P._p : (P._p = mkCanvas(w, h)), pg = p.getContext('2d'); pg.globalCompositeOperation = 'source-over'; pg.clearRect(0, 0, w, h);
    pg.filter = 'url(#' + sharpSvg(L.sharp) + ') brightness(' + L.bright + ') contrast(' + L.con + ')'; pg.drawImage(c, 0, 0); pg.filter = 'none';
    pg.globalCompositeOperation = 'destination-in'; pg.imageSmoothingEnabled = true; pg.imageSmoothingQuality = 'high'; pg.filter = 'blur(' + Math.max(.5, Math.max(w, h) * .0015).toFixed(1) + 'px)'; pg.drawImage(P.m, 0, 0, w, h); pg.filter = 'none'; pg.globalCompositeOperation = 'source-over';
    g.globalAlpha = st; g.imageSmoothingEnabled = true; g.drawImage(b, 0, 0, w, h); g.drawImage(p, 0, 0); g.globalAlpha = 1; }
  const strength = a => a < .03 ? 0 : a < .06 ? (a - .03) / .03 : 1;
  /* 사진 한 장: 사람이 있으면 효과를 입힌 새 그림과 얼굴 쪽 가운데(focus)를 돌려준다. 없으면 null */
  async function photo(el, sw, sh, level, maxSide) { if (!level || !(await load())) return null; const k = Math.min(1, (maxSide || 2560) / Math.max(sw, sh)), w = Math.round(sw * k), h = Math.round(sh * k);
    const c = mkCanvas(w, h); c.getContext('2d').drawImage(el, 0, 0, w, h); let P; try { P = findPerson(c, w, h, false); } catch (e) { console.warn(e); return null; }
    if (!P || strength(P.area) <= 0) return { none: true, area: P ? P.area : 0 }; const out = mkCanvas(w, h); apply(c, out, P, LV[level] || LV[1], strength(P.area)); P._b = P._p = null; return { canvas: out, area: P.area, focus: P.focus, w, h }; }
  /* 동영상 한 장면(빠르게 만들기 중): 매 장면 사람을 찾아 효과 (사람이 들어오고 나갈 때 부드럽게) */
  function frameFx(state) { return { st: 0, n: 0, F: null, snap: true, out: null, P: {}, run(c, level) { const L = LV[level] || LV[1], w = c.width, h = c.height; let F = this.F; /* 사람 찾기는 3장에 한 번 (사이 장면은 바로 앞에서 찾은 모양을 씀) */ if (this.snap || !(this.n++ % 3)) { try { F = this.F = findPerson(c, w, h, true); } catch (e) { return c; } }
      const want = F ? strength(F.area) : 0; if (this.snap) { this.snap = false; this.st = want; } else this.st += (want - this.st) * .35; if (this.st < .02) { this.st = want ? this.st : 0; if (!want) return c; }
      if (!this.out || this.out.width !== w || this.out.height !== h) this.out = mkCanvas(w, h); this.P.m = F ? F.m : this.P.m; if (!this.P.m) return c; apply(c, this.out, this.P, L, this.st); return this.out; } }; }
  return { load, photo, frameFx, ready: () => !!segP, failed: () => failed };
})();
