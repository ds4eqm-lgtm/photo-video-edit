/* 내용 알아보기 (Ver0.13, 지시 13)
   고른 사진·영상이 음식인지, 옷인지, 화장품인지, 수영복·바다인지 등을 모바일 폰(이 기기) 안에서 알아본다.
   사진은 밖으로 나가지 않는다: 알아보는 프로그램(MobileNet, 공개 이미지 인식 모델)을 이 주소에서 받아 기기 안에서만 돌린다. */
'use strict';

/* 내용 종류마다 어울리는 편집: 영상 스타일·음악·색감·문구 스타일·말투, 자동 키워드, 프로 마감 색 */
const KINDS = {
  food:   { n: '음식', vs: 4, mu: 1, lo: 9, cap: 0, kw: ['오늘의 메뉴', '갓 만든 맛', '푸짐한 한 상'], grade: { s: 1.22, c: 1.08, b: 1.03, warm: .10, edge: .55, glow: .10 }, why: '음식은 따뜻하고 먹음직스러운 색, 천천히 다가가는 카메라, 가장자리를 살짝 흐리게 해서 음식에 눈이 가게 합니다.' },
  cafe:   { n: '카페·음료', vs: 26, mu: 0, lo: 9, cap: 4, kw: ['향긋한 커피', '달콤한 디저트', '여유 한 잔'], grade: { s: 1.10, c: 1.04, b: 1.05, warm: .08, edge: .45, glow: .16 }, why: '카페는 부드럽고 밝은 색, 은은한 빛 번짐으로 감성 있게 만듭니다.' },
  fashion:{ n: '옷·패션', vs: 9, mu: 7, lo: 1, cap: 8, kw: ['오늘의 룩', '데일리 코디', '신상 입고'], grade: { s: .92, c: 1.14, b: 1.02, warm: -.04, edge: .25, glow: .04 }, why: '옷은 잡지 화보처럼 차분한 색과 또렷한 대비로 세련되게 만듭니다.' },
  beauty: { n: '화장품·뷰티', vs: 9, mu: 2, lo: 10, cap: 9, kw: ['촉촉한 발림', '은은한 향', '선물 추천'], grade: { s: 1.05, c: .98, b: 1.08, warm: .03, pink: .06, edge: .5, glow: .22 }, why: '화장품은 광고처럼 밝고 맑은 빛, 부드러운 빛 번짐으로 고급스럽게 만듭니다.' },
  swim:   { n: '수영복·여름', vs: 35, mu: 1, lo: 12, cap: 12, kw: ['여름 휴가', '시원한 바다', '신상 수영복'], grade: { s: 1.25, c: 1.10, b: 1.04, warm: .02, teal: .08, edge: .3, glow: .10 }, why: '수영복·여름은 쨍한 바다색과 햇빛 느낌으로 시원하게 만듭니다.' },
  place:  { n: '가게·실내', vs: 48, mu: 5, lo: 10, cap: 0, kw: ['넓고 편한 자리', '깔끔한 실내', '단체석 완비'], grade: { s: 1.08, c: 1.05, b: 1.04, warm: .06, edge: .35, glow: .08 }, why: '가게 안은 밝고 따뜻하게, 천천히 둘러보는 카메라로 만듭니다.' },
  night:  { n: '밤·도시', vs: 18, mu: 4, lo: 13, cap: 14, kw: ['반짝이는 밤', '늦은 저녁', '데이트 코스'], grade: { s: 1.12, c: 1.10, b: 1.0, warm: -.02, teal: .06, edge: .4, glow: .18 }, why: '밤 풍경은 불빛이 번지는 느낌과 깊은 색으로 만듭니다.' },
  nature: { n: '자연·풍경', vs: 11, mu: 0, lo: 12, cap: 0, kw: ['맑은 하늘', '푸른 자연', '가볍게 나들이'], grade: { s: 1.15, c: 1.06, b: 1.03, warm: .04, edge: .3, glow: .08 }, why: '풍경은 맑고 선명한 색으로 만듭니다.' },
  other:  { n: '일상', vs: 2, mu: 0, lo: 1, cap: 0, kw: [], grade: { s: 1.10, c: 1.05, b: 1.03, warm: .05, edge: .35, glow: .08 }, why: '일상은 자연스럽고 깨끗한 색으로 만듭니다.' },
};
/* 이미지 인식 이름 → 종류, 한국어 키워드 */
const SENSE_RULES = [
  ['food', /pizza|carbonara|hotdog|cheeseburger|burrito|meat loaf|potpie|bagel|pretzel|french loaf|trifle|ice cream|ice lolly|consomme|hot pot|guacamole|mashed potato|broccoli|cauliflower|head cabbage|zucchini|cucumber|bell pepper|mushroom|plate|soup bowl|wok|frying pan|Dutch oven|caldron|spatula|mixing bowl|ladle|corn|dough|butcher shop|lemon|orange|banana|strawberry|pineapple|pomegranate|fig|granny smith|chocolate sauce|potpie|eggnog|crock pot|rotisserie|tray|cleaver|carving knife|ear, spike|artichoke|spaghetti squash|acorn squash|butternut squash|American lobster|crayfish|king crab|Dungeness crab|rock crab|dining table/i],
  ['cafe', /espresso|cup|coffee mug|coffeepot|espresso maker|red wine|beer glass|wine bottle|beer bottle|pop bottle|teapot|goblet|cocktail shaker|water jug|pitcher|bakery|confectionery|waffle iron|toaster/i],
  ['beauty', /lipstick|mask|ski mask|bathing cap|lotion|perfume|face powder|sunscreen|hair spray|soap dispenser|nipple|wig|hand blower|powder|cream|band aid|pill bottle|vase/i],
  ['swim', /bikini|maillot|swimming trunks|sandbar|seashore|lakeside|snorkel|scuba diver|water ski|paddle|swimming|sarong|lifeboat|catamaran|beach wagon/i],
  ['fashion', /bearskin|jersey|suit|miniskirt|cardigan|sweatshirt|trench coat|fur coat|kimono|abaya|gown|overskirt|hoopskirt|jean|pajama|poncho|lab coat|military uniform|cowboy hat|sombrero|bow tie|Windsor tie|sunglass|purse|wallet|backpack|sandal|running shoe|Loafer|clog|cowboy boot|brassiere|stole|vestment|velvet|wool|bonnet|cloak|mitten|sock|apron|bulletproof vest|chain mail|feather boa|mink|shoe shop|boutique|clothes|T-shirt|tank|buckle|necklace|bolo tie|mortarboard|academic gown/i],
  ['place', /restaurant|dining table|grocery store|toyshop|barbershop|library|cinema|patio|home theater|studio couch|folding chair|rocking chair|throne|chiffonier|wardrobe|china cabinet|bookcase|desk|window shade|shoji|sliding door|prison|church|monastery|palace|planetarium|stage|altar|tobacco shop|bookshop|butcher|toilet seat|four-poster|quilt|chest/i],
  ['night', /streetcar|traffic light|street sign|trolleybus|cab|limousine|police van|scoreboard|spotlight|torch|candle|lampshade|table lamp|jack-o'-lantern|fountain|tower|bell cote|obelisk|triumphal arch|suspension bridge|steel arch bridge|pier|dock|container ship|liner|airship|monitor|television|screen/i],
  ['nature', /valley|alp|cliff|volcano|promontory|geyser|coral reef|lakeside|daisy|yellow lady's slipper|rapeseed|hay|maze|bubble|sea|mountain|tent|canoe|park bench|boathouse/i],
];
const FOOD_KO = [
  [/pizza/i, '화덕 피자'], [/carbonara/i, '크림 파스타'], [/cheeseburger/i, '수제 버거'], [/hotdog/i, '핫도그'], [/burrito/i, '부리토'], [/ice cream|ice lolly/i, '아이스크림'], [/bagel|pretzel|french loaf|bakery/i, '갓 구운 빵'],
  [/trifle|confectionery/i, '디저트'], [/consomme|soup bowl|hot pot|caldron|Dutch oven|crock pot/i, '진한 국물'], [/wok|frying pan/i, '불맛 가득'], [/meat loaf|rotisserie|cleaver|butcher/i, '두툼한 고기'],
  [/lobster|crab|crayfish/i, '싱싱한 해산물'], [/espresso|coffee/i, '향긋한 커피'], [/red wine|wine bottle|goblet/i, '와인 한 잔'], [/beer/i, '시원한 맥주'], [/guacamole|broccoli|cucumber|zucchini|cabbage/i, '신선한 채소'],
  [/strawberry|pineapple|banana|orange|lemon|pomegranate|fig/i, '제철 과일'], [/plate|dining table/i, '정갈한 한 상'],
];

const SENSE = { model: null, loading: null, ok: null };
function loadScript(src) { return new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = rej; document.head.appendChild(s); }); }
async function senseLoad() {
  if (SENSE.model) return SENSE.model; if (SENSE.loading) return SENSE.loading;
  SENSE.loading = (async () => {
    if (!window.tf) await loadScript('ml/tf.min.js?v=1');
    if (typeof IMAGENET === 'undefined') await loadScript('ml/classes.js?v=1');
    try { await tf.setBackend('webgl'); } catch (e) { }
    if (tf.getBackend() !== 'webgl') { try { await tf.setBackend('cpu'); } catch (e) { } }
    await tf.ready();
    const m = await tf.loadLayersModel('ml/model.json?v=1'); SENSE.model = m; SENSE.ok = true; return m;
  })().catch(e => { SENSE.ok = false; SENSE.loading = null; throw e; });
  return SENSE.loading;
}
/* 한 장(또는 영상의 한 장면)을 보고 상위 5개 이름 */
async function senseOne(el, sw, sh) {
  const m = await senseLoad(); const c = document.createElement('canvas'); c.width = 224; c.height = 224; const g = c.getContext('2d');
  const s = Math.max(224 / sw, 224 / sh); g.drawImage(el, (224 - sw * s) / 2, (224 - sh * s) / 2, sw * s, sh * s);
  const out = tf.tidy(() => m.predict(tf.browser.fromPixels(c).toFloat().div(127.5).sub(1).expandDims(0)));
  const p = await out.data(); out.dispose();
  const idx = [...p.keys()].sort((a, b) => p[b] - p[a]).slice(0, 5); return idx.map(i => ({ name: IMAGENET[i], p: p[i] }));
}
function kindOf(name) { for (const [k, re] of SENSE_RULES) if (re.test(name)) return k; return null; }
/* 고른 것 전체를 보고 가장 많은 종류를 고른다 */
async function senseItems(items, onp) {
  const score = {}, words = []; let n = 0;
  const frames = [];
  for (const it of items) { if (it.kind === 'image') frames.push({ it, t: null }); else { const d = it.dur || 1; for (const f of [.2, .5, .8]) frames.push({ it, t: d * f }); } }
  for (const fr of frames.slice(0, 18)) {
    const it = fr.it; try {
      if (fr.t != null) { const v = it.el; await new Promise(r => { const to = setTimeout(r, 1500); v.onseeked = () => { clearTimeout(to); v.onseeked = null; r(); }; try { v.currentTime = fr.t; } catch (e) { clearTimeout(to); r(); } }); }
      const top = await senseOne(it.el, it.sw, it.sh);
      top.forEach((x, r) => { const k = kindOf(x.name); if (k) score[k] = (score[k] || 0) + x.p * (r === 0 ? 1.5 : 1); if (r < 2) for (const [re, ko] of FOOD_KO) if (re.test(x.name) && x.p > .08) { words.push(ko); break; } });
    } catch (e) { if (SENSE.ok === false) throw e; }
    n++; onp && onp(n / Math.min(18, frames.length));
  }
  let best = 'other', bs = .12; for (const k in score) if (score[k] > bs) { bs = score[k]; best = k; }
  const cnt = {}; words.forEach(w => cnt[w] = (cnt[w] || 0) + 1);
  return { kind: best, score, words: best === 'food' || best === 'cafe' ? Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a]).slice(0, 3) : [] };
}
