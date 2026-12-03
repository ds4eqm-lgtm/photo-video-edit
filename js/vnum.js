/* 공통 숫자말 알아듣기 (지침 35) — 대표님 프로그램 공통. 팔레트 배치도 0.61 parseVoice를 바탕으로 넓힌 것.
   기수(천육백이십팔)·숫자 하나씩(일육이팔)·끊어 읽기(십육 이십팔, 만이천 삼백 사십오)·아라비아 숫자(1만 2345, 12,345)
   ·영어(one two / twelve thousand)·우리말로 받아 적힌 영어(원 투 쓰리 포)·우리말 수(하나 둘, 열여섯)를 섞어도 숫자로 바꿈.
   VN.num(말)      → 숫자 칸(계기판 km 등)용: 들은 숫자들을 이어 붙인 숫자 문자열 하나 (없으면 '')
   VN.nums(말)     → 숫자 덩어리 목록 ['1628','261116'] (팔레트처럼 번호·날짜를 나눌 때)
   VN.text(말)     → 글 칸(가게 이름·올릴 글)용: 확실한 숫자말만 숫자로 바꾼 글 ("만오천원"→"15,000원", "공일공 일이삼사"→"010 1234")
   그대로 복사해 각 프로그램 안에 넣어 쓴다 (프로그램마다 단독). */
(function (G) {
  'use strict';
  const SD = { '영': 0, '공': 0, '빵': 0, '일': 1, '이': 2, '삼': 3, '사': 4, '오': 5, '육': 6, '륙': 6, '칠': 7, '팔': 8, '구': 9 };
  const SU = { '십': 10, '백': 100, '천': 1000, '만': 10000, '억': 100000000 };
  const EN = { zero: 0, oh: 0, one: 1, two: 2, three: 3, four: 4, for: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19 };
  const EN10 = { twenty: 20, thirty: 30, forty: 40, fourty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90 };
  const ENU = { hundred: 100, thousand: 1000, million: 1000000 };
  /* 우리말로 받아 적힌 영어 숫자 (한국어 받아쓰기는 영어로 말해도 이렇게 적음) */
  const KE = { '제로': 0, '원': 1, '투': 2, '쓰리': 3, '스리': 3, '뜨리': 3, '포': 4, '파이브': 5, '파이부': 5, '식스': 6, '씩스': 6, '세븐': 7, '쎄븐': 7, '에잇': 8, '에이트': 8, '나인': 9, '텐': 10, '일레븐': 11, '트웰브': 12, '써티': 30, '서티': 30, '포티': 40, '피프티': 50, '식스티': 60, '세븐티': 70, '에이티': 80, '나인티': 90, '트웬티': 20, '투엔티': 20, '서틴': 13, '써틴': 13, '포틴': 14, '피프틴': 15, '식스틴': 16, '세븐틴': 17, '에이틴': 18, '나인틴': 19 };
  const KEU = { '헌드레드': 100, '헌드렛': 100, '사우전드': 1000, '싸우전드': 1000, '따우전드': 1000 };
  const KN1 = { '하나': 1, '한': 1, '둘': 2, '두': 2, '셋': 3, '세': 3, '석': 3, '넷': 4, '네': 4, '넉': 4, '다섯': 5, '여섯': 6, '일곱': 7, '여덟': 8, '아홉': 9 };
  const KN10 = { '열': 10, '스물': 20, '스무': 20, '서른': 30, '마흔': 40, '쉰': 50, '예순': 60, '일흔': 70, '여든': 80, '아흔': 90 };
  const keys = o => Object.keys(o).sort((a, b) => b.length - a.length);
  const KEK = keys(KE).concat(keys(KEU)).sort((a, b) => b.length - a.length);
  const KNK = keys(KN10).concat(keys(KN1)).sort((a, b) => b.length - a.length);

  /* 한 낱말(띄어 쓰지 않은 덩어리) 안의 숫자말 → 토큰. 토큰: {v:값, k:'d'(한 자리)|'l'(아라비아 숫자)|'t'(영어 20·30…)|'x'(그 밖 값)} 또는 {u:단위} */
  function tokWord(w, aggr) {
    const out = []; let i = 0;
    while (i < w.length) {
      const c = w[i];
      if (/\d/.test(c)) { let j = i; while (j < w.length && /\d/.test(w[j])) j++; out.push({ v: +w.slice(i, j), s: w.slice(i, j), k: 'l' }); i = j; continue; }
      if (c in SD) { out.push({ v: SD[c], k: 'd' }); i++; continue; }
      if (c in SU) { out.push({ u: SU[c] }); i++; continue; }
      let hit = null;
      if (aggr) {
        for (const k of KEK) if (w.startsWith(k, i)) { hit = k; break; }
        if (hit) { if (hit in KEU) out.push({ u: KEU[hit] }); else out.push({ v: KE[hit], k: KE[hit] >= 20 ? 't' : KE[hit] < 10 ? 'd' : 'x' }); i += hit.length; continue; }
        let tens = 0, j = i;
        for (const k of keys(KN10)) if (w.startsWith(k, j)) { tens = KN10[k]; j += k.length; break; }
        let one = 0;
        for (const k of keys(KN1)) if (w.startsWith(k, j)) { one = KN1[k]; j += k.length; break; }
        if (tens || one) { out.push({ v: tens + one, k: tens + one < 10 ? 'd' : 'x' }); i = j; continue; }
      }
      return null; // 숫자말이 아닌 글자가 섞임
    }
    return out;
  }
  /* 토큰 → 숫자 덩어리들. {s:'1628', seq:true(한 자리씩 읽음)} */
  function evalToks(T) {
    const out = []; let tot = 0, sec = 0, cur = null, last = Infinity, any = false, single = false;
    const fin = () => {
      if (any || cur !== null) {
        const v = tot + sec + (cur ? cur.v : 0);
        if (!any && cur && cur.k === 'l') out.push({ s: cur.s, seq: false });
        else out.push({ s: String(v), seq: !any && cur && cur.k === 'd' });
      }
      tot = 0; sec = 0; cur = null; last = Infinity; any = false;
    };
    for (const t of T) {
      if (t.u) {
        const u = t.u;
        if (u >= 10000) { tot = (tot + sec + (cur ? cur.v : 0) || 1) * u; sec = 0; cur = null; last = u; any = true; continue; }
        if (cur === null && u >= last) { fin(); sec = u; last = u; any = true; continue; }
        if (cur !== null && u >= last && !(cur.k === 'x' || cur.k === 'l')) { sec += cur.v; cur = null; fin(); sec = u; last = u; any = true; continue; }
        if (cur !== null && u === 100 && cur.v >= 10 && sec === 0) { sec = cur.v * 100; cur = null; last = 100; any = true; continue; } // twelve hundred
        sec += (cur === null ? 1 : cur.v) * u; cur = null; last = u; any = true; continue;
      }
      if (cur !== null) {
        if (cur.k === 't' && t.v < 10) { cur = { v: cur.v + t.v, k: 'x' }; continue; }
        fin();
      }
      cur = t;
    }
    fin(); return out;
  }
  /* 영어 낱말 줄 → 토큰 */
  function enTok(w) { if (w in EN) return { v: EN[w], k: EN[w] < 10 ? 'd' : 'x' }; if (w in EN10) return { v: EN10[w], k: 't' }; if (w in ENU) return { u: ENU[w] }; return null; }
  const END = /(입니다|이에요|예요|이요|요|쯤|정도|킬로미터|킬로|키로|km|미터|번째|번|째|에서|으로|로|이고|고)$/;

  /* 말 → 덩어리 목록 (숫자 칸용, 넉넉하게 알아들음) */
  function groups(raw) {
    let t = String(raw || '').toLowerCase().replace(/(\d),(?=\d{3}(?!\d))/g, '$1').replace(/[,.·:\-\/~]/g, ' ');
    t = t.replace(/(\d)\s*(만|천|백|십|억)/g, '$1$2');
    const words = t.split(/\s+/).filter(Boolean), G = [];
    let run = [];
    const flush = () => { if (run.length) { G.push(...evalToks(run)); run = []; } };
    for (let w of words) {
      const e = enTok(w);
      if (e) { run.push(e); continue; }
      let w2 = w === '첫' ? '하나' : w; for (let k = 0; k < 3; k++) { const x = w2.replace(END, ''); if (!x || x === w2) break; w2 = x; }
      const T = tokWord(w2, true);
      if (T && T.length) { run.push(...T); continue; }
      flush();
      // 글자 사이에 섞인 아라비아 숫자는 그대로 꺼냄 (예: "a4", "3번")
      const m = w.match(/\d+/g); if (m) m.forEach(s => G.push({ s, seq: false }));
    }
    flush(); return G;
  }
  /* 끊어 말한 덩어리 잇기: 앞 덩어리 끝의 0 자리에 들어가면 더하고(만이천 삼백 → 12300), 아니면 이어 붙임(십육 이십팔 → 1628) */
  function joinGroups(G) {
    let s = '';
    for (const g of G) {
      if (!s) { s = g.s; continue; }
      const z = (s.match(/0+$/) || [''])[0].length;
      if (!g.seq && z && g.s.length <= z && !/^0/.test(g.s)) s = String(BigInt(s) + BigInt(g.s));
      else s += g.s;
    }
    return s;
  }
  function num(raw) { return joinGroups(groups(raw)); }
  function nums(raw) { return groups(raw).map(g => g.s); }

  /* 글 칸용: 확실한 숫자말만 바꿈 */
  const CNT = '원|시간|시|분|초|개|명|인분|번째|번|층|호|년|개월|월|일|살|세|도|킬로|키로|km|미터|센티|그램|kg|g|퍼센트|%|장|병|잔|그릇|대|평|박|주년|주|가지|곳';
  function text(raw) {
    let t = String(raw || '');
    // 영어 숫자 낱말이 둘 이상 이어지면 숫자로 (one two three → 123)
    t = t.replace(/\b((?:zero|oh|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety|hundred|thousand)(?:\s+|$)){2,}/gi, m => { const s = joinGroups(groups(m)); return s ? s + (/\s$/.test(m) ? ' ' : '') : m; });
    // 끊어 말한 금액·수량 잇기: "이만 오천원" → "이만오천원"
    t = t.replace(new RegExp('([0-9영공일이삼사오육륙칠팔구십백천만억]*[만천백억])\\s+(?=[0-9영공일이삼사오육륙칠팔구십백천]+(?:' + CNT + '))', 'g'), '$1');
    // 한자어 숫자말: 단위(십백천만)가 있고 뒤에 세는 말이 붙은 것, 또는 3자리 넘게 한 자리씩 읽은 것
    t = t.replace(/(^|[^가-힣0-9])([0-9영공일이삼사오육륙칠팔구십백천만억]+)(?=$|[^가-힣0-9])/g, (m, a, w) => conv(w, '') === null ? m : a + conv(w, ''));
    t = t.replace(new RegExp('(^|[^가-힣0-9])([0-9영공일이삼사오육륙칠팔구십백천만억]+)(' + CNT + ')(?=$|[^가-힣]|은|는|이|가|을|를|에|도|만|씩|짜리|부터|까지|정도|쯤|입니다|이에요|예요|요)', 'g'), (m, a, w, c) => { const r = conv(w, c); return r === null ? m : a + r + c; });
    return t;
  }
  function conv(w, c) {
    if (/^\d+$/.test(w)) return null;
    const hasU = /[십백천만억]/.test(w), kor = w.replace(/\d/g, '');
    if (!hasU) {
      if (/\d/.test(w)) return null;
      if (c) { if (w.length === 1 && c !== '월' && c !== '층') return null; }
      else if (w.length < 3) return null;
      return [...w].map(x => SD[x]).join('');
    }
    if (kor.length < 2 && c !== '원') return null; // 백일 잔치·십분 활용처럼 단위 하나뿐인 말은 그대로
    if (!c && !/\d/.test(w)) return null; // 단위 있는 한글 숫자말이 홀로 있으면 낱말일 수 있음 (백일, 천만) → 세는 말이 붙을 때만
    const T = tokWord(w, false); if (!T) return null;
    const G = evalToks(T); if (G.length !== 1) return null;
    const s = G[0].s; return c === '원' && s.length >= 4 ? (+s).toLocaleString('en-US') : s;
  }
  const API = { num, nums, text, groups, joinGroups };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  G.VN = API;
})(typeof window !== 'undefined' ? window : globalThis);
