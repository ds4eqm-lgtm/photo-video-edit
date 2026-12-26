/* Ver 0.79 (대표님 지시: 편집 속도가 너무 오래 걸리는데 좀 빨리): 동영상도 실제 길이만큼 틀어 놓고 녹화하지 않는다.
   원본 MP4(모바일 폰 카메라 영상)의 목차(moov)만 읽어 장면이 있는 곳의 조각만 꺼내고,
   모바일 폰의 하드웨어 동영상 풀기(WebCodecs VideoDecoder)로 필요한 장면만 풀어 그린다.
   원본 파일은 읽기만 하고 절대 바꾸지 않는다. 못 읽는 형식이면 예전 방식(실제 시간 녹화)으로 저절로 돌아간다. */
const PVEMP4 = (() => {
  const S = (u, o) => String.fromCharCode(u[o], u[o + 1], u[o + 2], u[o + 3]);
  const rd = async (blob, a, b) => new Uint8Array(await blob.slice(a, b).arrayBuffer());
  function kids(u, a, b) { const out = [], dv = new DataView(u.buffer, u.byteOffset, u.byteLength); let p = a;
    while (p + 8 <= b) { let sz = dv.getUint32(p), hs = 8; const ty = S(u, p + 4); if (sz === 1) { sz = Number(dv.getBigUint64(p + 8)); hs = 16; } else if (sz === 0) sz = b - p; if (sz < 8 || p + sz > b) break; out.push({ ty, a: p + hs, b: p + sz }); p += sz; } return out; }
  const one = (u, box, ty) => box ? kids(u, box.a, box.b).find(k => k.ty === ty) : null;
  const path = (u, box, ...tys) => { for (const t of tys) { box = one(u, box, t); if (!box) return null; } return box; };
  const hex2 = n => ('0' + n.toString(16)).slice(-2), pad2 = n => ('0' + n).slice(-2);
  function findDeep(u, a, b, set, depth) { for (const k of kids(u, a, b)) { if (set.includes(k.ty)) return k; if (depth < 3 && (k.ty === 'wave' || k.ty === 'sinf')) { const r = findDeep(u, k.a, k.b, set, depth + 1); if (r) return r; } } return null; }
  function descLen(u, p) { let n = 0, i = 0; for (; i < 4; i++) { const c = u[p + i]; n = (n << 7) | (c & 127); if (!(c & 128)) { i++; break; } } return [n, p + i]; }
  function esds(u, box) { let p = box.a + 4; if (u[p] !== 3) return null; let [, q] = descLen(u, p + 1); const fl = u[q + 2]; q += 3; if (fl & 128) q += 2; if (fl & 64) q += 1 + u[q]; if (fl & 32) q += 2;
    if (u[q] !== 4) return null; let [, r] = descLen(u, q + 1); const oti = u[r]; r += 13; let dsi = null;
    if (u[r] === 5) { const [n, s] = descLen(u, r + 1); dsi = u.slice(s, s + n); }
    if (oti === 0x40 || oti === 0x66 || oti === 0x67) { let aot = dsi && dsi.length ? dsi[0] >> 3 : 2; if (aot === 31 && dsi.length > 1) aot = 32 + (((dsi[0] & 7) << 3) | (dsi[1] >> 5)); return { codec: 'mp4a.40.' + aot, desc: dsi }; }
    if (oti === 0x6b || oti === 0x69) return { codec: 'mp3', desc: null }; return null; }
  function hevcCodec(ty, c) { const b1 = c[1], sp = b1 >> 6, tier = (b1 >> 5) & 1, pidc = b1 & 31; let cf = ((c[2] << 24) | (c[3] << 16) | (c[4] << 8) | c[5]) >>> 0, rv = 0; for (let i = 0; i < 32; i++) { rv = (rv << 1) | (cf & 1); cf >>>= 1; } rv >>>= 0;
    const cons = Array.from(c.slice(6, 12)); while (cons.length && !cons[cons.length - 1]) cons.pop();
    return ty + '.' + ['', 'A', 'B', 'C'][sp] + pidc + '.' + rv.toString(16) + '.' + (tier ? 'H' : 'L') + c[12] + cons.map(x => '.' + x.toString(16)).join(''); }
  function track(u, trak) { const dv = new DataView(u.buffer, u.byteOffset, u.byteLength), mdia = one(u, trak, 'mdia'), hd = one(u, mdia, 'hdlr'), md = one(u, mdia, 'mdhd'); if (!hd || !md) return null;
    const handler = S(u, hd.a + 8), v = u[md.a], ts = dv.getUint32(md.a + (v ? 20 : 12)); if (!ts) return null;
    let rot = 0; const th = one(u, trak, 'tkhd'); if (th) { const m = th.a + (u[th.a] ? 36 : 24) + 16, A = dv.getInt32(m), B = dv.getInt32(m + 4); if (A === 0 && B > 0) rot = 90; else if (A === 0 && B < 0) rot = 270; else if (A < 0) rot = 180; }
    let eoff = 0; const el = path(u, trak, 'edts', 'elst'); if (el) { const ev = u[el.a], n = dv.getUint32(el.a + 4), sz = ev ? 20 : 12; for (let i = 0; i < n; i++) { const p = el.a + 8 + i * sz, mt = ev ? Number(dv.getBigInt64(p + 8)) : dv.getInt32(p + 4); if (mt >= 0) { eoff = mt; break; } } }
    const stbl = path(u, mdia, 'minf', 'stbl'); if (!stbl) return null; const sd = one(u, stbl, 'stsd'); if (!sd) return null;
    const ea = sd.a + 8, ety = S(u, ea + 4), eb = ea + dv.getUint32(ea); let codec = null, desc = null, ch = 2, sr = 48000;
    if (handler === 'vide') { const c0 = ea + 8 + 78, cfg = findDeep(u, c0, eb, ['avcC', 'hvcC', 'vpcC', 'av1C'], 0); if (!cfg) return null; const c = u.slice(cfg.a, cfg.b);
      if (cfg.ty === 'avcC') { codec = (ety === 'avc3' ? 'avc3.' : 'avc1.') + hex2(c[1]) + hex2(c[2]) + hex2(c[3]); desc = c; }
      else if (cfg.ty === 'hvcC') { codec = hevcCodec(ety === 'hev1' ? 'hev1' : 'hvc1', c); desc = c; }
      else if (cfg.ty === 'vpcC') codec = 'vp09.' + pad2(c[4]) + '.' + pad2(c[5]) + '.' + pad2(c[6] >> 4);
      else { const pr = c[1] >> 5, lv = c[1] & 31, ti = c[2] >> 7, hb = (c[2] >> 6) & 1, tw = (c[2] >> 5) & 1; codec = 'av01.' + pr + '.' + pad2(lv) + (ti ? 'H' : 'M') + '.' + (tw ? '12' : hb ? '10' : '08'); desc = c; } }
    else if (handler === 'soun') { const ver = dv.getUint16(ea + 16); ch = dv.getUint16(ea + 24); sr = dv.getUint32(ea + 32) >>> 16; const c0 = ea + 36 + (ver === 1 ? 16 : ver === 2 ? 36 : 0);
      if (ety === 'mp4a') { const e = findDeep(u, c0, eb, ['esds'], 0); if (!e) return null; const r = esds(u, e); if (!r) return null; codec = r.codec; desc = r.desc; if (desc && desc.length >= 2) { const fi = ((desc[0] & 7) << 1) | (desc[1] >> 7), T = [96000, 88200, 64000, 48000, 44100, 32000, 24000, 22050, 16000, 12000, 11025, 8000, 7350]; if (T[fi]) sr = T[fi]; const cc = (desc[1] >> 3) & 15; if (cc && cc < 3) ch = cc; } }
      else if (ety === 'Opus') { codec = 'opus'; }
      else return { handler, unsupported: ety }; }
    else return null;
    // 장면 목록 (sample table)
    const g = t => one(u, stbl, t), stts = g('stts'), ctts = g('ctts'), stss = g('stss'), stsz = g('stsz'), stsc = g('stsc'), stco = g('stco') || g('co64'); if (!stts || !stsz || !stsc || !stco) return null;
    const n = dv.getUint32(stsz.a + 8), fixed = dv.getUint32(stsz.a + 4), size = new Uint32Array(n); for (let i = 0; i < n; i++) size[i] = fixed || dv.getUint32(stsz.a + 12 + i * 4);
    const dts = new Float64Array(n), cts = new Float64Array(n); { let k = 0, t = 0; const m = dv.getUint32(stts.a + 4); for (let e = 0; e < m && k < n; e++) { const c = dv.getUint32(stts.a + 8 + e * 8), d = dv.getUint32(stts.a + 12 + e * 8); for (let j = 0; j < c && k < n; j++) { dts[k++] = t; t += d; } } while (k < n) dts[k++] = t; }
    cts.set(dts); if (ctts) { let k = 0; const m = dv.getUint32(ctts.a + 4); for (let e = 0; e < m && k < n; e++) { const c = dv.getUint32(ctts.a + 8 + e * 8), o = dv.getInt32(ctts.a + 12 + e * 8); for (let j = 0; j < c && k < n; j++) { cts[k] = dts[k] + o; k++; } } }
    const sync = new Uint8Array(n); if (stss) { const m = dv.getUint32(stss.a + 4); for (let e = 0; e < m; e++) { const i = dv.getUint32(stss.a + 8 + e * 4) - 1; if (i < n) sync[i] = 1; } } else sync.fill(1);
    const co64 = S(u, stco.a - 4) === 'co64', nc = dv.getUint32(stco.a + 4), chunkOff = new Float64Array(nc); for (let i = 0; i < nc; i++) chunkOff[i] = co64 ? Number(dv.getBigUint64(stco.a + 8 + i * 8)) : dv.getUint32(stco.a + 8 + i * 4);
    const off = new Float64Array(n); { const m = dv.getUint32(stsc.a + 4); let k = 0; for (let e = 0; e < m; e++) { const fc = dv.getUint32(stsc.a + 8 + e * 12) - 1, spc = dv.getUint32(stsc.a + 12 + e * 12), last = e + 1 < m ? dv.getUint32(stsc.a + 8 + (e + 1) * 12) - 1 : nc;
        for (let c = fc; c < last && k < n; c++) { let o = chunkOff[c]; for (let j = 0; j < spc && k < n; j++) { off[k] = o; o += size[k]; k++; } } } }
    return { handler, codec, desc, ts, rot, eoff, ch, sr, n, size, dts, cts, sync, off }; }
  /* 파일 하나의 목차 읽기: 맨 위 상자들만 훑어 moov(목차)를 찾아 읽는다 (영상 본문 mdat는 읽지 않음) */
  async function parse(blob) { let p = 0, moov = null; while (p + 8 <= blob.size) { const h = await rd(blob, p, p + 16), dv = new DataView(h.buffer); let sz = dv.getUint32(0); const ty = S(h, 4);
      if (sz === 1) sz = Number(dv.getBigUint64(8)); else if (sz === 0) sz = blob.size - p; if (sz < 8) break;
      if (ty === 'moov') { if (sz > 96 * 1048576) return null; moov = await rd(blob, p, p + sz); break; } p += sz; }
    if (!moov) return null; const root = { a: 8, b: moov.length }, out = { v: null, a: null };
    for (const k of kids(moov, root.a, root.b)) if (k.ty === 'trak') { let t = null; try { t = track(moov, k); } catch (e) { t = null; } if (!t) continue; if (t.handler === 'vide' && !out.v) out.v = t; else if (t.handler === 'soun' && !out.a) out.a = t; }
    return out; }
  const cache = new WeakMap();
  function info(file) { let p = cache.get(file); if (!p) { p = parse(file).catch(() => null); cache.set(file, p); } return p; }
  /* 원본의 일부만 조금씩 읽는 창 (4MB) */
  function reader(blob) { let wa = -1, wb = -1, buf = null; return async (o, n) => { if (o < wa || o + n > wb) { wa = o; wb = Math.min(blob.size, o + Math.max(n, 4 * 1048576)); buf = await rd(blob, wa, wb); } return buf.subarray(o - wa, o - wa + n); }; }
  async function videoOk(t) { if (typeof VideoDecoder === 'undefined' || !t || !t.v || !t.v.codec) return false; const c = { codec: t.v.codec }; if (t.v.desc) c.description = t.v.desc;
    try { const r = await VideoDecoder.isConfigSupported(c); return !!(r && r.supported); } catch (e) { return false; } }

  /* 한 장면(segment)의 원본 화면을 차례로 풀어 주는 것. at(초) → {a, b, f}: a = 그 시각 화면, b = 다음 화면(느린 화면 섞기용) */
  function segReader(file, t, t0, t1, outW, outH) {
    const V = t.v, ts = V.ts, toSec = c => (c - V.eoff) / ts, get = reader(file), pool = [], q = [], fps = V.n > 1 ? (V.n - 1) / Math.max(1e-6, toSec(V.cts[V.n - 1]) - toSec(V.cts[0]) || 1) : 30;
    const k = Math.min(1, 1920 / Math.max(outW, outH)), cw = Math.max(2, Math.round(outW * k)), chh = Math.max(2, Math.round(outH * k)), lo = t0 - 1.5 / fps;
    let first = 0; for (let i = 0; i < V.n; i++) if (V.sync[i] && toSec(V.cts[i]) <= t0 + 1e-4) first = i; // 시작 시각 앞의 가장 가까운 기준 화면(키 프레임)
    let lim = first; for (let i = first; i < V.n; i++) if (toSec(V.cts[i]) <= t1 + 1.5 / fps) lim = i + 1; else if (toSec(V.dts[i]) > t1 + 2) break;
    let next = first, flushed = false, err = null, closed = false;
    const canvasFor = () => pool.pop() || mkCanvas(cw, chh);
    const dec = new VideoDecoder({ error: e => { err = e; }, output: (fr) => { try { const s = fr.timestamp / 1e6; if (closed || s < lo) return; const c = canvasFor(), g = c.getContext('2d');
        if (V.rot) { g.save(); g.translate(cw / 2, chh / 2); g.rotate(V.rot * Math.PI / 180); const dw = V.rot % 180 ? chh : cw, dh = V.rot % 180 ? cw : chh; g.drawImage(fr, -dw / 2, -dh / 2, dw, dh); g.restore(); } else g.drawImage(fr, 0, 0, cw, chh);
        let i = q.length; while (i > 0 && q[i - 1].t > s) i--; q.splice(i, 0, { t: s, c }); } finally { fr.close(); } } });
    const cfg = { codec: V.codec, hardwareAcceleration: 'no-preference', optimizeForLatency: false }; if (V.desc) cfg.description = V.desc; dec.configure(cfg);
    const blend = mkCanvas(cw, chh), bg = blend.getContext('2d');
    async function feed(m) { for (let j = 0; j < m && next < lim; j++, next++) { const i = next, data = await get(V.off[i], V.size[i]);
        dec.decode(new EncodedVideoChunk({ type: V.sync[i] || i === first ? 'key' : 'delta', timestamp: Math.round(toSec(V.cts[i]) * 1e6), duration: Math.round(1e6 / fps), data })); }
      let w = 0; while (dec.decodeQueueSize > 2 && !err && w++ < 2000) await new Promise(r => setTimeout(r, 1)); }
    async function at(s) { if (err) throw err;
      let guard = 0; while (!(q.length && q[q.length - 1].t > s) && !err) { if (next < lim) await feed(6); else if (!flushed) { flushed = true; await dec.flush(); } else break; if (++guard > 100000) break; await null; }
      if (err) throw err;
      while (q.length >= 2 && q[1].t <= s + 1e-4) pool.push(q.shift().c);
      const a = q[0], b = q[1]; if (!a) return null; return { a, b, f: b && b.t > a.t ? Math.min(1, Math.max(0, (s - a.t) / (b.t - a.t))) : 0 }; }
    async function src(s, smooth) { const r = await at(s); if (!r) return null; if (!smooth || !r.b || r.f < .02 || s < r.a.t) return r.a.c;
      bg.globalAlpha = 1; bg.drawImage(r.a.c, 0, 0); bg.globalAlpha = r.f; bg.drawImage(r.b.c, 0, 0); bg.globalAlpha = 1; return blend; }
    function close() { closed = true; try { if (dec.state !== 'closed') dec.close(); } catch (e) { } q.length = 0; pool.length = 0; }
    return { src, close, w: cw, h: chh };
  }

  /* 원본 소리: 필요한 부분만 풀어(AudioDecoder) 소리 판(AudioBuffer)으로 */
  async function audioPart(file, t, t0, t1, ctx) {
    const A = t && t.a; if (!A || A.unsupported || !A.codec) return 'none';
    if (typeof AudioDecoder !== 'undefined') { const cfg = { codec: A.codec, sampleRate: A.sr, numberOfChannels: A.ch }; if (A.desc) cfg.description = A.desc; let ok = false;
      try { const r = await AudioDecoder.isConfigSupported(cfg); ok = !!(r && r.supported); } catch (e) { }
      if (ok) { const toSec = c => (c - A.eoff) / A.ts, get = reader(file), parts = []; let err = null, sr = A.sr, nch = A.ch;
        const dec = new AudioDecoder({ error: e => { err = e; }, output: ad => { try { sr = ad.sampleRate; nch = ad.numberOfChannels; const n = ad.numberOfFrames, chs = []; for (let c = 0; c < nch; c++) { const d = new Float32Array(n); ad.copyTo(d, { planeIndex: c, format: 'f32-planar' }); chs.push(d); } parts.push({ t: ad.timestamp / 1e6, n, chs }); } finally { ad.close(); } } });
        dec.configure(cfg); let i0 = 0; for (let i = 0; i < A.n; i++) if (toSec(A.cts[i]) <= t0 - .2) i0 = i;
        for (let i = i0; i < A.n && toSec(A.cts[i]) < t1 + .1; i++) { const data = await get(A.off[i], A.size[i]); dec.decode(new EncodedAudioChunk({ type: 'key', timestamp: Math.round(toSec(A.cts[i]) * 1e6), data })); if (dec.decodeQueueSize > 64) await new Promise(r => setTimeout(r, 0)); if (err) break; }
        if (!err) await dec.flush(); try { dec.close(); } catch (e) { } if (err) throw err;
        const len = Math.max(1, Math.ceil((t1 - t0) * sr)), buf = ctx.createBuffer(Math.min(2, nch), len, sr);
        for (const p of parts) { const o = Math.round((p.t - t0) * sr); for (let c = 0; c < buf.numberOfChannels; c++) { const out = buf.getChannelData(c), d = p.chs[c]; for (let j = Math.max(0, -o); j < p.n && o + j < len; j++) out[o + j] = d[j]; } }
        return buf; } }
    return null; // 이 기기에서 원본 소리를 풀 수 없음 → 예전 방식
  }
  return { info, videoOk, segReader, audioPart };
})();
