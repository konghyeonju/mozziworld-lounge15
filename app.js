/* =========================================================================
   🌀💗 모찌월드 웹 에디션 (Mozzi World — faithful standalone web edition)
   - '테스트 용 🌀💓 2' 제작명세서(2026-12-30) + 실제 에셋 21개(배경 8·음성 13)
   - 외부 서버·외부 AI 호출 없음 · 모든 기록은 이 브라우저 localStorage에만 저장
   - 라운지 15(3D 도서관)는 lounge15/index.html 로 연결
   ========================================================================= */
'use strict';
(function () {

/* ------------------------------------------------------------------ *
 * 0. 공통 유틸
 * ------------------------------------------------------------------ */
const $ = (s, r) => (r || document).querySelector(s);
const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const num = (key, fb) => { const v = Number(lsGet(key, fb)); return Number.isFinite(v) ? v : fb; };
function lsGet(key, fb) { try { const raw = localStorage.getItem(key); if (raw === null) return fb; return JSON.parse(raw); } catch (e) { return fb; } }
function lsSet(key, val) { try { localStorage.setItem(key, JSON.stringify(val)); return true; } catch (e) { return false; } }
const pad2 = (n) => String(n).padStart(2, '0');
function ymd(d) { d = d || new Date(); return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); }
function ymdOffset(days) { const d = new Date(); d.setDate(d.getDate() + days); return ymd(d); }
function daysBetween(a, b) { if (!a || !b) return 999; const da = new Date(a + 'T00:00:00'); const db = new Date(b + 'T00:00:00'); return Math.round((db - da) / 86400000); }
function shuffle(arr) { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
function fmtDate(ts) { const d = new Date(ts); return (d.getMonth() + 1) + '월 ' + d.getDate() + '일'; }
function roundRectPath(ctx, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  ctx.beginPath(); ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
function drawWrapped(ctx, text, cx, cy, maxW, lineH, maxLines) {
  const words = String(text || '').split(' ');
  const lines = []; let cur = '';
  const flushLong = (str) => { let s = ''; for (const ch of str) { if (ctx.measureText(s + ch).width > maxW && s) { lines.push(s); s = ch; } else s += ch; } if (s) lines.push(s); };
  for (const w of words) {
    const test = cur ? cur + ' ' + w : w;
    if (ctx.measureText(test).width <= maxW) cur = test;
    else { if (cur) { lines.push(cur); cur = ''; } if (ctx.measureText(w).width > maxW) flushLong(w); else cur = w; }
  }
  if (cur) lines.push(cur);
  const show = lines.slice(0, maxLines);
  if (lines.length > maxLines && show.length) show[show.length - 1] = show[show.length - 1].slice(0, -1) + '…';
  const startY = cy - ((show.length - 1) * lineH) / 2;
  show.forEach((ln, i) => ctx.fillText(ln, cx, startY + i * lineH));
}

/* ------------------------------------------------------------------ *
 * 1. 데이터 (제작명세서의 이름·수치·목록을 그대로 사용)
 * ------------------------------------------------------------------ */
/* =========================================================================
   1) 유은이 원본 데이터 (「테스트 용 🌀💓 2」 10_pet.js 원문 그대로)
   - PET_LEVELS · PET_HOUSES · PET_STAGE_BGS · PET_ITEMS · PET_FRIENDS · PET_MILESTONES
   ========================================================================= */
/* ---------- 성장 단계 (10단계 · Lv.1~Lv.10) ---------- */
const PET_LEVELS = [
  { lv: 1, name: '아기 모찌', xp: 0, emoji: '🍼', desc: '갓 태어난 말랑 모찌' },
  { lv: 2, name: '새싹 모찌', xp: 40, emoji: '🌱', desc: '새싹이 쑥쑥 자라요' },
  { lv: 3, name: '꽃봉오리 모찌', xp: 100, emoji: '🌸', desc: '꽃봉오리를 활짝 피워 가요' },
  { lv: 4, name: '별빛 모찌', xp: 180, emoji: '✨', desc: '반짝반짝 별빛이 나요' },
  { lv: 5, name: '황금 왕관 모찌', xp: 280, emoji: '👑', desc: '모찌월드 최고의 모찌!' },
  { lv: 6, name: '한옥 정원 모찌', xp: 400, emoji: '🏯', desc: '기와 처마 아래 정원을 걷는 모찌' },
  { lv: 7, name: '별빛 온실 모찌', xp: 550, emoji: '🌿', desc: '별빛과 꽃이 가득한 온실 속 모찌' },
  { lv: 8, name: '구름 타워 모찌', xp: 730, emoji: '☁️', desc: '구름 위 전망대에서 무지개를 보는 모찌' },
  { lv: 9, name: '크리스탈 모찌', xp: 940, emoji: '💎', desc: '보석 결정처럼 반짝이는 모찌' },
  { lv: 10, name: '황금 궁전 모찌', xp: 1200, emoji: '🌟', desc: '남산 뷰 황금 궁전의 주인공 모찌!' }
];
const PET_MAX_LEVEL = PET_LEVELS.length;
function petLevelInfo(xp) {
  xp = Math.max(0, +xp || 0);
  let cur = PET_LEVELS[0], next = null;
  for (let i = 0; i < PET_LEVELS.length; i++) {
    if (xp >= PET_LEVELS[i].xp) { cur = PET_LEVELS[i]; next = PET_LEVELS[i + 1] || null; }
  }
  const pct = next ? Math.max(0, Math.min(100, Math.round((xp - cur.xp) / (next.xp - cur.xp) * 100))) : 100;
  return { lv: cur.lv, name: cur.name, emoji: cur.emoji, desc: cur.desc, min: cur.xp, next: next ? next.xp : null, nextLv: next ? next.lv : null, nextName: next ? next.name : null, toNext: next ? Math.max(0, next.xp - xp) : 0, pct: pct };
}

/* ---------- 모찌의 집: 모찌 레벨에 따라 함께 진화하는 집 (Lv.1~10) ---------- */
const PET_HOUSES = [
  { lv: 1, name: '낡은 오두막', emoji: '🛖', desc: '덕지덕지 테이프를 붙인 낡은 오두막. 그래도 우리 집!' },
  { lv: 2, name: '따뜻한 나무집', emoji: '🏡', desc: '울퉁불퉁 나무를 다듬어 꾸민 아늑한 나무집이에요.' },
  { lv: 3, name: '벽돌 2층집', emoji: '🏘️', desc: '벽돌로 올린 2층집! 줄무늬 차양과 꽃상자가 생겼어요.' },
  { lv: 4, name: '유리 테라스 빌라', emoji: '🏙️', desc: '큰 유리창과 옥상 정원, 반짝 조명이 있는 멋진 빌라!' },
  { lv: 5, name: '남산 뷰 드림 하우스', emoji: '🏰', desc: '황금빛 지붕과 탑, 분수까지! 남산이 내려다보이는 꿈의 저택!' },
  { lv: 6, name: '한옥 정원채', emoji: '🏯', desc: '처마가 곱게 굽은 기와 한옥! 연못과 소나무 정원이 있는 정원채예요.' },
  { lv: 7, name: '별빛 온실 저택', emoji: '🌿', desc: '유리 돔 천장으로 별빛이 쏟아지는 온실 저택. 꽃과 반딧불이 반짝여요.' },
  { lv: 8, name: '구름 타워 하우스', emoji: '☁️', desc: '구름 위로 쑥 올라간 하늘 전망대 타워! 무지개가 걸려 있어요.' },
  { lv: 9, name: '크리스탈 캐슬', emoji: '💎', desc: '보석 결정으로 빛나는 크리스탈 성! 밤마다 무지개빛으로 반짝여요.' },
  { lv: 10, name: '남산 뷰 황금 궁전', emoji: '👑', desc: '남산이 내려다보이는 최고의 황금 궁전! 왕관 지붕과 황금 분수, 별빛 축제가 펼쳐져요.' }
];
function petHouseInfo(lv) {
  lv = Math.max(1, Math.min(PET_HOUSES.length, Math.round(+lv || 1)));
  return PET_HOUSES[lv - 1];
}

/* ---------- 🌍 레벨별 세계 배경 (Lv.1~10) ----------
   Lv.1~3 🇰🇷 서울·남산 / Lv.4~5 🇯🇵 일본·도쿄타워 / Lv.6 🇸🇬 싱가포르·마리나 베이 /
   Lv.7 🇲🇻 몰디브·바다 앞 / Lv.8 🇫🇷 프랑스·에펠탑 / Lv.9 🪐 우주·달 표면 / Lv.10 🌌 은하계 */
const PET_STAGE_BGS = [
  { minLv: 1, key: 'seoul', img: 'assets/bg/bg_seoul_night.jpg', loc: '📍 서울 · 남산', place: '서울 · 남산', modal: '📍 서울 · 남산 배경' },
  { minLv: 4, key: 'japan', img: 'assets/bg/bg_japan.jpg', loc: '🇯🇵 일본 · 도쿄', place: '일본 · 도쿄타워', modal: '✈️ 배경 해금 · 🇯🇵 일본 배경' },
  { minLv: 6, key: 'singapore', img: 'assets/bg/bg_singapore.jpg', loc: '🇸🇬 싱가포르', place: '싱가포르 · 마리나 베이', modal: '✈️ 배경 해금 · 🇸🇬 싱가포르 배경' },
  { minLv: 7, key: 'maldives', img: 'assets/bg/bg_maldives.jpg', loc: '🇲🇻 몰디브', place: '몰디브 · 바다 앞', modal: '✈️ 배경 해금 · 🇲🇻 몰디브 배경' },
  { minLv: 8, key: 'france', img: 'assets/bg/bg_france.jpg', loc: '🇫🇷 프랑스 · 파리', place: '프랑스 · 에펠탑', modal: '✈️ 배경 해금 · 🇫🇷 프랑스 배경' },
  { minLv: 9, key: 'space', img: 'assets/bg/bg_space.jpg', loc: '🪐 우주', place: '우주 · 달 표면', modal: '✈️ 배경 해금 · 🪐 우주 배경' },
  { minLv: 10, key: 'galaxy', img: 'assets/bg/bg_galaxy.jpg', loc: '🌌 은하계', place: '은하계', modal: '✈️ 배경 해금 · 🌌 은하계 배경' }
];
function petStageBg(lv) {
  lv = Math.max(1, Math.min(10, Math.round(+lv || 1)));
  let cur = PET_STAGE_BGS[0];
  for (let i = 0; i < PET_STAGE_BGS.length; i++) if (lv >= PET_STAGE_BGS[i].minLv) cur = PET_STAGE_BGS[i];
  return cur;
}
/* ---------- ✈️ 여행지: 내 레벨 이하의 나라·세계를 자유롭게 골라 다니기 ----------
   - 고른 여행지는 전용 저장 키(mw_visit_world)에만 저장하고, 레벨·XP·코인은 건드리지 않는다.
   - 저장된 여행지가 없거나 내 레벨보다 높은 곳이면 내 레벨 기본 배경으로 안전하게 돌아간다. */
function petWorldByKey(key) {
  for (let i = 0; i < PET_STAGE_BGS.length; i++) if (PET_STAGE_BGS[i].key === key) return PET_STAGE_BGS[i];
  return null;
}
function petDefaultWorld() { return petStageBg(petLevelInfo(PET.xp).lv); }
function petWorldEffective() {
  const def = petDefaultWorld();
  const w = petWorldByKey(PET.visitWorld);
  if (w && w.minLv <= def.minLv) return w;
  return def;
}
function petWorldLvRange(i) {
  const w = PET_STAGE_BGS[i], next = PET_STAGE_BGS[i + 1];
  const max = next ? (next.minLv - 1) : 10;
  return w.minLv === max ? ('Lv.' + w.minLv) : ('Lv.' + w.minLv + '~' + max);
}
function petWorldSet(key) {
  const w = petWorldByKey(key);
  if (!w) return false;
  const def = petDefaultWorld();
  if (w.minLv > def.minLv) {
    toast('🔒 ' + w.loc + '은(는) Lv.' + w.minLv + ' 달성 시 열리는 여행지예요!', 'warn');
    return false;
  }
  PET.visitWorld = w.key;
  lsSet(K.visitWorld, w.key);
  toast(w.key === def.key ? ('🏠 내 레벨 기본 배경 · ' + w.loc + '(으)로 돌아왔어요!') : ('✈️ ' + w.loc + '(으)로 여행을 떠났어요!'), 'ok');
  if (typeof petRefreshUI === 'function') petRefreshUI(false);
  return true;
}

/* ---------- 꾸미기 카테고리 · 아이템 ---------- */
const PET_CATS = [
  { id: 'head', name: '머리 장식', emoji: '🎀' },
  { id: 'wear', name: '옷(의상)', emoji: '👕' },
  { id: 'prop', name: '소품·얼굴', emoji: '👓' },
  { id: 'color', name: '모찌 컬러', emoji: '🎨' },
  { id: 'bg', name: '배경 소품', emoji: '⛺' }
];
const PET_DEFAULT_EQUIP = { head: 'sprout', wear: 'season', prop: 'none', color: 'cream' };

const PET_ITEMS = [
  /* 머리 장식 */
  { id: 'sprout', cat: 'head', name: '기본 새싹', emoji: '🌱', free: true, desc: '모찌의 기본 새싹이에요' },
  { id: 'clip', cat: 'head', name: '반짝 머리핀', emoji: '✨', price: 40, desc: '반짝반짝 별 머리핀' },
  { id: 'bloom', cat: 'head', name: '꽃봉오리', emoji: '🌸', price: 80, snack: 3, lv: 3, desc: '머리 위에 핀 꽃봉오리' },
  { id: 'beret', cat: 'head', name: '베리 베레모', emoji: '🧢', price: 100, desc: '톡톡 튀는 베레모' },
  { id: 'starpin', cat: 'head', name: '별빛 핀', emoji: '⭐', price: 120, snack: 4, lv: 4, desc: '별빛이 반짝이는 핀' },
  { id: 'bearears', cat: 'head', name: '곰돌이 귀', emoji: '🐻', price: 120, desc: '동글동글 곰돌이 귀' },
  { id: 'chefhat', cat: 'head', name: '셰프 모자', emoji: '👨‍🍳', price: 140, desc: '뽀송뽀송 셰프 모자' },
  { id: 'frog', cat: 'head', name: '개구리 모자', emoji: '🐸', price: 160, desc: '깜찍한 개구리 모자' },
  { id: 'wizhat', cat: 'head', name: '별빛 마법사 모자', emoji: '🧙', price: 180, desc: '반짝이는 별빛 마법사 모자' },
  { id: 'ribbon', cat: 'head', name: '분홍 리본', emoji: '🎀', stamp: 30, desc: '🎁 비밀 보물상자에서 나오는 한정 리본' },
  { id: 'catears', cat: 'head', name: '고양이 귀', emoji: '🐱', stamp: 45, desc: '🎁 비밀 보물상자에서 나오는 한정 고양이 귀' },
  { id: 'bunny', cat: 'head', name: '토끼 귀', emoji: '🐰', stamp: 60, desc: '🎁 비밀 보물상자에서 나오는 한정 토끼 귀' },
  { id: 'flowercrown', cat: 'head', name: '데이지 화관', emoji: '🌼', stamp: 75, desc: '🎁 비밀 보물상자에서 나오는 한정 데이지 화관' },
  { id: 'tiara', cat: 'head', name: '반짝 티아라', emoji: '💎', stamp: 90, desc: '🎁 비밀 보물상자에서 나오는 한정 티아라' },
  { id: 'crown', cat: 'head', name: '황금 왕관', emoji: '👑', stamp: 100, desc: '🎁 비밀 보물상자 한정 황금 왕관 세트' },
  { id: 'santahat', cat: 'head', name: '산타 모자', emoji: '🎅', stamp: 100, desc: '🎁 비밀 보물상자에서 나오는 한정 산타 모자' },
  { id: 'partyhat', cat: 'head', name: '생일 파티 모자', emoji: '🎉', stamp: 100, desc: '🎁 비밀 보물상자에서 나오는 한정 생일 파티 모자' },
  /* 옷(의상) */
  { id: 'season', cat: 'wear', name: '기본 (계절 복장 유지)', emoji: '🍃', free: true, desc: '계절·시간대에 맞춰 갈아입어요' },
  { id: 'hoodie', cat: 'wear', name: '후드티', emoji: '👕', price: 90, desc: '포근한 캥거루 후드티' },
  { id: 'dress', cat: 'wear', name: '꽃무늬 원피스', emoji: '👗', price: 110, desc: '봄날 같은 꽃무늬 원피스' },
  { id: 'blazer', cat: 'wear', name: '교복 블레이저', emoji: '🎓', price: 130, desc: '단정한 교복 블레이저' },
  { id: 'stripe', cat: 'wear', name: '스트라이프 티셔츠', emoji: '👕', price: 110, desc: '빨강 줄무늬 스트라이프 티' },
  { id: 'pajama', cat: 'wear', name: '별빛 파자마', emoji: '🌙', price: 150, desc: '별이 반짝이는 밤하늘 파자마' },
  { id: 'explorer', cat: 'wear', name: '탐험가 조끼', emoji: '🧭', price: 160, desc: '주머니 가득 탐험가 조끼' },
  { id: 'princess', cat: 'wear', name: '공주 드레스', emoji: '👸', price: 220, desc: '사뿐사뿐 공주 드레스' },
  { id: 'check', cat: 'wear', name: '체크 멜빵', emoji: '👖', stamp: 60, desc: '🎁 비밀 보물상자에서 나오는 한정 체크 멜빵' },
  { id: 'knit', cat: 'wear', name: '포근 니트', emoji: '🧶', stamp: 60, desc: '🎁 비밀 보물상자에서 나오는 한정 포근 니트' },
  { id: 'wizard', cat: 'wear', name: '마법사 망토', emoji: '🧙', stamp: 75, desc: '🎁 비밀 보물상자에서 나오는 한정 마법사 망토' },
  { id: 'sport', cat: 'wear', name: '운동복', emoji: '⚽', stamp: 75, desc: '🎁 비밀 보물상자에서 나오는 한정 운동복' },
  { id: 'raincoat', cat: 'wear', name: '노란 우비', emoji: '☂️', stamp: 90, desc: '🎁 비밀 보물상자에서 나오는 한정 노란 우비' },
  { id: 'space', cat: 'wear', name: '우주복', emoji: '🚀', stamp: 90, desc: '🎁 비밀 보물상자에서 나오는 한정 우주복' },
  { id: 'royal', cat: 'wear', name: '황금 왕실 망토', emoji: '👑', stamp: 100, desc: '🎁 비밀 보물상자 한정 황금 왕실 망토' },
  /* 소품·얼굴 */
  { id: 'none', cat: 'prop', name: '기본', emoji: '🍃', free: true, desc: '계절·시간대 소품을 그대로 보여요' },
  { id: 'glasses', cat: 'prop', name: '동그란 안경', emoji: '👓', price: 40, snack: 2, desc: '말랑 동그란 안경' },
  { id: 'backpack', cat: 'prop', name: '미니 백팩', emoji: '🎒', price: 90, desc: '귀여운 미니 백팩' },
  { id: 'wand', cat: 'prop', name: '반짝 별 요술봉', emoji: '🪄', price: 110, snack: 5, desc: '별빛이 톡톡 터지는 요술봉' },
  { id: 'headphones', cat: 'prop', name: '헤드폰', emoji: '🎧', price: 120, desc: '노래 들을 때 딱인 헤드폰' },
  { id: 'balloon', cat: 'prop', name: '풍선', emoji: '🎈', price: 90, desc: '두둥실 빨간 풍선' },
  { id: 'icecream', cat: 'prop', name: '아이스크림 콘', emoji: '🍦', price: 100, desc: '달콤한 아이스크림 콘' },
  { id: 'camera', cat: 'prop', name: '미니 카메라', emoji: '📷', price: 130, desc: '찰칵! 미니 카메라' },
  { id: 'guitar', cat: 'prop', name: '미니 기타', emoji: '🎸', price: 180, desc: '통통 튀는 미니 기타' },
  { id: 'fairywings', cat: 'prop', name: '요정 날개', emoji: '🧚', price: 200, desc: '사르르 날아오르는 요정 날개' },
  { id: 'heart', cat: 'prop', name: '하트 선글라스', emoji: '💗', stamp: 45, desc: '🎁 비밀 보물상자에서 나오는 한정 하트 선글라스' },
  { id: 'halo', cat: 'prop', name: '천사 후광', emoji: '😇', stamp: 75, desc: '🎁 비밀 보물상자에서 나오는 한정 천사 후광' },
  { id: 'starface', cat: 'prop', name: '반짝 별 페이스 스티커', emoji: '⭐', stamp: 90, desc: '🎁 비밀 보물상자에서 나오는 한정 별 페이스 스티커' },
  { id: 'starmask', cat: 'prop', name: '무도회 가면', emoji: '🎭', stamp: 100, desc: '🎁 비밀 보물상자에서 나오는 한정 무도회 가면' },
  { id: 'mustache', cat: 'prop', name: '멋쟁이 콧수염', emoji: '🥸', stamp: 100, desc: '🎁 비밀 보물상자에서 나오는 한정 멋쟁이 콧수염' },
  /* 모찌 컬러 */
  { id: 'cream', cat: 'color', name: '크림 기본', emoji: '🤍', free: true, desc: '말랑 크림빛 기본 모찌' },
  { id: 'pink', cat: 'color', name: '딸기우유 핑크', emoji: '🍓', price: 50, snack: 2, desc: '달콤한 딸기우유빛' },
  { id: 'mint', cat: 'color', name: '민트초코', emoji: '🍫', price: 70, snack: 3, desc: '시원한 민트초코빛' },
  { id: 'lavender', cat: 'color', name: '라벤더', emoji: '💜', price: 90, snack: 4, desc: '은은한 라벤더빛' },
  { id: 'lemon', cat: 'color', name: '레몬', emoji: '🍋', price: 110, snack: 5, desc: '상큼한 레몬빛' },
  { id: 'peach', cat: 'color', name: '피치', emoji: '🍑', price: 130, desc: '복숭아처럼 말랑한 피치빛' },
  { id: 'matcha', cat: 'color', name: '말차 라떼', emoji: '🍵', price: 120, desc: '고소한 말차 라떼빛' },
  { id: 'blueberry', cat: 'color', name: '블루베리', emoji: '🫐', price: 130, desc: '톡톡 터지는 블루베리빛' },
  { id: 'cottoncandy', cat: 'color', name: '솜사탕', emoji: '🍬', price: 140, desc: '핑크빛 하늘빛 솜사탕 그라데이션' },
  { id: 'aurora', cat: 'color', name: '오로라', emoji: '🌈', price: 260, desc: '초록빛 보랏빛 오로라 그라데이션' },
  { id: 'galaxy', cat: 'color', name: '은하수', emoji: '🌌', stamp: 90, desc: '🎁 비밀 보물상자에서 나오는 한정 은하수빛' },
  /* 배경 소품 (전용 무대) */
  { id: 'tent', cat: 'bg', name: '텐트', emoji: '⛺', price: 60, desc: '무대에 세우는 아늑한 텐트' },
  { id: 'lamp', cat: 'bg', name: '가로등', emoji: '🏮', price: 50, desc: '무대를 밝혀 주는 가로등' },
  { id: 'bike', cat: 'bg', name: '자전거', emoji: '🚲', price: 80, desc: '산책길에 어울리는 자전거' },
  { id: 'house', cat: 'bg', name: '작은 집', emoji: '🏠', price: 120, desc: '모찌의 아지트 작은 집' },
  { id: 'cat', cat: 'bg', name: '반려 고양이', emoji: '🐱', price: 150, desc: '모찌의 단짝 모찌냥' },
  { id: 'picnic', cat: 'bg', name: '피크닉 매트', emoji: '🧺', price: 100, desc: '깔고 앉으면 피크닉 준비 완료' },
  { id: 'campfire', cat: 'bg', name: '캠프파이어', emoji: '🔥', price: 120, desc: '타닥타닥 따뜻한 모닥불' },
  { id: 'snowman', cat: 'bg', name: '눈사람', emoji: '⛄', price: 130, desc: '무대에 세운 포근한 눈사람' },
  { id: 'rainbow', cat: 'bg', name: '무지개', emoji: '🌈', price: 140, desc: '무대 위에 뜬 알록달록 무지개' },
  { id: 'sakura', cat: 'bg', name: '벚꽃 나무', emoji: '🌸', price: 160, desc: '흩날리는 분홍 벚꽃 나무' }
];

/* ---------- 100칸 도장판: 15칸마다 비밀 보물상자 (15·30·45·60·75·90 + 100 완주) — 총 7개 ---------- */
const PET_MILESTONES = [
  { n: 15, coins: 300 },
  { n: 30, coins: 500, items: ['ribbon'] },
  { n: 45, coins: 800, items: ['catears', 'heart'] },
  { n: 60, coins: 1000, items: ['knit', 'check', 'bunny'] },
  { n: 75, coins: 1200, items: ['flowercrown', 'sport', 'wizard', 'halo'] },
  { n: 90, coins: 1300, items: ['tiara', 'starface', 'raincoat', 'space', 'galaxy'], medal: 'medal_90', medalEmoji: '🥈', medalName: '90칸 마스터 메달' },
  { n: 100, coins: 1500, items: ['crown', 'royal', 'santahat', 'partyhat', 'starmask', 'mustache'], medal: 'medal_100', medalEmoji: '🥇', medalName: '100칸 레전드 황금 메달' }
];
function petMilestones() { return PET_MILESTONES; }
function petMilestone(n) { n = +n; for (let i = 0; i < PET_MILESTONES.length; i++) if (PET_MILESTONES[i].n === n) return PET_MILESTONES[i]; return null; }
function petClaimed(n) { return !!PET.milestones[String(n)]; }
function petClaimable(n) { return PET.stamps >= n && !petClaimed(n); }

/* ---------- 날짜 · 스트릭 ---------- */
function petDateStr(d) {
  d = d || new Date();
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}
function petYesterdayStr(now) {
  const d = new Date((now || Date.now()) - 86400000);
  return petDateStr(d);
}
function petDayDiff(fromStr, toStr) {
  const a = String(fromStr || '').split('-'), b = String(toStr || '').split('-');
  if (a.length !== 3 || b.length !== 3) return NaN;
  const da = new Date(+a[0], +a[1] - 1, +a[2]), db = new Date(+b[0], +b[1] - 1, +b[2]);
  if (isNaN(da.getTime()) || isNaN(db.getTime())) return NaN;
  return Math.round((db.getTime() - da.getTime()) / 86400000);
}
const STREAK_RECOVER_COST = 300; /* 연승 복구 비용 (코인) */
function petSaveStreakLost() { PET.lostStreak = PET.lostStreak; PET.lostLast = PET.lostLast; }
/* 하루(어제)까지는 연승 유지 · 이틀 이상 건너뛰면 연승 끊김 → 잃은 연승 기록을 저장하고 활성 연승을 0으로 리셋 */
function petStreakCheckBreak(now) {
  if (!(PET.streak > 0) || !PET.streakLast) return false;
  const today = petDateStr(now ? new Date(now) : undefined);
  if (PET.streakLast === today) return false;
  const gap = petDayDiff(PET.streakLast, today);
  if (!(gap >= 2)) return false; /* 어제(last = gap 1)는 유지, 미래 날짜도 건드리지 않음 */
  PET.lostStreak = PET.streak;
  PET.lostLast = PET.streakLast;
  PET.streak = 0;
  petSaveStreakLost();
  return true;
}
function petStreakStatus() {
  try { petStreakCheckBreak(); } catch (e) { }
  const today = petDateStr();
  const done = PET.streakLast === today;
  const cont = PET.streakLast === petYesterdayStr();
  const lost = Math.max(0, +PET.lostStreak || 0);
  const next = done ? PET.streak : (cont ? PET.streak + 1 : 1);
  let display;
  if (lost > 0) display = '😢 연승이 끊겼어요 (이전 ' + lost + '일)';
  else if (done) display = '🔥 ' + Math.max(1, PET.streak) + '일 연속';
  else display = '🔥 오늘 하면 ' + next + '일째!';
  return { done: done && lost === 0, streak: PET.streak, best: PET.best, next: next, lost: lost, broken: lost > 0, display: display };
}

/* ---------- 🐾 500코인 펫 친구 8종 (입양해서 함께 키워요) ---------- */
const PET_FRIEND_PRICE = 500;
const PET_FRIENDS = [
  { id: 'shiba', name: '시바 강아지', emoji: '🐕', price: 500, tint: '#FFF0DC', desc: '포근한 주황빛 시바, 꼬리를 동글게 말고 웃어요' },
  { id: 'cat', name: '치즈 고양이', emoji: '🐈', price: 500, tint: '#FFF4D6', desc: '줄무늬가 귀여운 치즈 고양이' },
  { id: 'hamster', name: '햄스터', emoji: '🐹', price: 500, tint: '#FFF6E0', desc: '해바라기씨를 꼭 안고 있는 동글 햄스터' },
  { id: 'bunny', name: '아기 토끼', emoji: '🐰', price: 500, tint: '#F3F8FF', desc: '분홍 귀가 살랑살랑 아기 토끼' },
  { id: 'raccoon', name: '라쿤', emoji: '🦝', price: 500, tint: '#EEF2F8', desc: '도둑 마스크와 줄무늬 꼬리를 가진 라쿤' },
  { id: 'fennec', name: '사막여우', emoji: '🦊', price: 500, tint: '#FFF3E2', desc: '커다란 귀가 매력인 사막여우' },
  { id: 'penguin', name: '펭귄', emoji: '🐧', price: 500, tint: '#EAF1FF', desc: '목도리를 착용한 아기 펭귄' },
  { id: 'momonga', name: '하늘다람쥐', emoji: '🐿️', price: 500, tint: '#F6F0FF', desc: '반짝이는 눈과 폭신 꼬리를 가진 하늘다람쥐' }
];
function petFriend(id) { for (let i = 0; i < PET_FRIENDS.length; i++) if (PET_FRIENDS[i].id === id) return PET_FRIENDS[i]; return null; }
function petOwnsFriend(id) { return PET.pets.indexOf(id) >= 0; }
function petActiveFriend() { return (PET.activePet && petOwnsFriend(PET.activePet)) ? petFriend(PET.activePet) : null; }
function petJosa(name, withBatchim, withoutBatchim) {
  const s = String(name || '');
  if (!s) return withBatchim;
  const c = s.charCodeAt(s.length - 1);
  if (c >= 0xAC00 && c <= 0xD7A3) return ((c - 0xAC00) % 28 === 0) ? withoutBatchim : withBatchim;
  return withBatchim;
}
function petItem(id) { for (let i = 0; i < PET_ITEMS.length; i++) if (PET_ITEMS[i].id === id) return PET_ITEMS[i]; return null; }
function petItemsOf(cat) { return PET_ITEMS.filter(function (it) { return it.cat === cat; }); }
function petDefEquipOf(cat) { return PET_DEFAULT_EQUIP[cat] || null; }
function petCatMeta(id) { for (let i = 0; i < PET_CATS.length; i++) if (PET_CATS[i].id === id) return PET_CATS[i]; return { id: id, name: id, emoji: '🎀' }; }

/* ---------- 꾸미기 도우미 (petNextGoal 등에서 사용) ---------- */
function petIsUnlocked(it) { if (!it) return false; if (it.free) return true; return !!st.unlocked()[it.id]; }

/* =========================================================================
   1-b) 기존 웹 앱 호환 데이터 (원본 데이터에서 파생 — 이름·ID·목록 그대로)
   ========================================================================= */
const LEVELS = PET_LEVELS.map(function (L, i) { return Object.assign({}, L, { house: PET_HOUSES[i].name, he: PET_HOUSES[i].emoji }); });
const WORLDS = PET_STAGE_BGS.map(function (w, i) {
  const emoji = w.loc.split(' ')[0];
  return { key: w.key, emoji: emoji, name: w.loc.replace(/^[^ ]+ /, ''), sub: w.place, file: w.img, lv: w.minLv, lvLabel: petWorldLvRange(i) };
});
const WALK_WORLD = { key: 'gyeongbokgung', emoji: '🏯', name: '경복궁', sub: '산책길', file: 'assets/bg/bg_gyeongbokgung.jpg', lv: 0, lvLabel: '산책' };
const ALL_WORLDS = WORLDS.concat([WALK_WORLD]);

/* 모찌 컬러 스와치(상점 카드용) — 원본 그라데이션 색감 */
const PET_COLOR_HEX = {
  cream: 'radial-gradient(circle at 35% 30%,#FFFFFF,#FFFDF9 45%,#E3D7F6 92%,#D0C1EC)',
  pink: 'radial-gradient(circle at 35% 30%,#FFFFFF,#FFE3EF 70%,#F9A8C9)',
  mint: 'radial-gradient(circle at 35% 30%,#FFFFFF,#DDF8EC 70%,#9CE2C7)',
  lavender: 'radial-gradient(circle at 35% 30%,#FFFFFF,#E9E0FF 70%,#B9A4EA)',
  lemon: 'radial-gradient(circle at 35% 30%,#FFFFFF,#FFF7CF 70%,#F7D97A)',
  peach: 'radial-gradient(circle at 35% 30%,#FFFFFF,#FFE7D8 70%,#F7B694)',
  galaxy: 'radial-gradient(circle at 35% 30%,#E6E1FF,#B8A6F2 55%,#6C5BC4)',
  matcha: 'radial-gradient(circle at 35% 30%,#FFFFFF,#E6F5D2 70%,#A8D47E)',
  blueberry: 'radial-gradient(circle at 35% 30%,#FFFFFF,#DFE5FF 70%,#8E9EE4)',
  cottoncandy: 'radial-gradient(circle at 35% 30%,#FFF2FB,#FFD9EE 48%,#C4D4FF)',
  aurora: 'linear-gradient(135deg,#EFFFF8,#C4F2E0 40%,#C8D8FF 72%,#E0C8FF)'
};
const ITEMS = PET_ITEMS.map(function (it) {
  const o = Object.assign({}, it, { price: it.price || 0, chest: it.stamp || null });
  if (o.cat === 'color') o.hex = PET_COLOR_HEX[o.id] || 'linear-gradient(135deg,#FFD3EA,#CDE7FF,#D6FFE9)';
  return o;
});
const ITEM_MAP = {};
ITEMS.forEach(function (it) { ITEM_MAP[it.id] = it; });
const CAT_LABEL = { head: '머리 장식', wear: '옷', prop: '소품·얼굴', color: '모찌 컬러', bg: '배경 소품' };
const CAT_EMOJI = { head: '🎀', wear: '👕', prop: '👓', color: '🎨', bg: '⛺' };

/* 비밀 보물상자 7개 — PET_MILESTONES 원문 그대로 */
const CHESTS = PET_MILESTONES.map(function (m) { return { n: m.n, coins: m.coins, items: (m.items || []).slice(), medal: m.medal || null }; });
const MEDAL_LABEL = { medal_90: '🥈 90칸 마스터 메달', medal_100: '🥇 100칸 레전드 황금 메달' };

const PETS = PET_FRIENDS;
const PET_PRICE = PET_FRIEND_PRICE;

/* ---------- 예전 저장값(localStorage) 안전 마이그레이션 ---------- */
const LEGACY_ITEM_MAP = {
  bud: 'bloom', bow: 'ribbon', catear: 'catears', rabbitear: 'bunny', daisy: 'flowercrown',
  santa: 'santahat', bparty: 'partyhat', overall: 'check', spacesuit: 'space',
  heartsunglass: 'heart', wings: 'fairywings', mask: 'starmask',
  strawberry: 'pink', sky: 'blueberry', milkyway: 'galaxy',
  smallhouse: 'house', cherry: 'sakura', moonlamp: 'lamp'
};
const LEGACY_PET_MAP = { rabbit: 'bunny', squirrel: 'momonga' };
function migrateLegacy() {
  try {
    const un = lsGet(K.unlocked, null);
    if (un && typeof un === 'object') {
      const out = {};
      Object.keys(un).forEach(function (k) { if (!un[k]) return; const nk = LEGACY_ITEM_MAP[k] || k; if (ITEM_MAP[nk]) out[nk] = true; });
      lsSet(K.unlocked, out);
    }
    const eq = lsGet(K.equip, null);
    if (eq && typeof eq === 'object') {
      const fix = function (v, cat, def) { const id = LEGACY_ITEM_MAP[v] || v; const it = ITEM_MAP[id]; return (it && it.cat === cat) ? id : def; };
      const out = { head: fix(eq.head, 'head', 'sprout'), wear: fix(eq.wear, 'wear', 'season'), prop: fix(eq.prop, 'prop', 'none'), color: fix(eq.color, 'color', 'cream'), bg: [] };
      (Array.isArray(eq.bg) ? eq.bg : []).forEach(function (b) { const id = LEGACY_ITEM_MAP[b] || b; const it = ITEM_MAP[id]; if (it && it.cat === 'bg' && out.bg.indexOf(id) < 0) out.bg.push(id); });
      out.bg = out.bg.slice(0, 3);
      lsSet(K.equip, out);
    }
    const pets = lsGet(K.pets, null);
    if (Array.isArray(pets)) {
      const out = [];
      pets.forEach(function (p) { const id = LEGACY_PET_MAP[p] || p; if (petFriend(id) && out.indexOf(id) < 0) out.push(id); });
      lsSet(K.pets, out);
    }
    const act = lsGet(K.activePet, null);
    if (act) { const id = LEGACY_PET_MAP[act] || act; lsSet(K.activePet, petFriend(id) ? id : null); }
    const vw = lsGet(K.visitWorld, '');
    if (vw && !petWorldByKey(vw)) lsSet(K.visitWorld, '');
  } catch (e) { /* 저장값이 없거나 깨져도 기본값으로 안전하게 시작 */ }
}

/* ---------- 원본처럼 숫자 천 단위 쉼표 ---------- */
function nfmt(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }

const AVATARS = [
  { n: 1, name: '기본 모찌', emoji: '🥚' },
  { n: 2, name: '새싹 모찌', emoji: '🌱' },
  { n: 3, name: '별빛 모찌', emoji: '✨' },
  { n: 4, name: '딸기 모찌', emoji: '🍓' },
  { n: 5, name: '천사 모찌', emoji: '😇' },
  { n: 6, name: '왕관 모찌', emoji: '👑' },
  { n: 7, name: '힙스터 모찌', emoji: '🕶️' },
  { n: 8, name: '목도리 모찌', emoji: '🧣' },
  { n: 9, name: '꽃화관 모찌', emoji: '🌸' },
  { n: 10, name: '잠옷 모찌', emoji: '🌙' },
];

/* 활동 보상 표 (명세서 코드 값) */
const ACT_REWARD = {
  checkin: { xp: 10, snack: 1, coin: 10, stamp: 1 },
  quiz: { xp: 15, snack: 1, coin: 5, stamp: 1 },
  post: { xp: 25, snack: 2, coin: 10, stamp: 1 },
  feed: { xp: 10, snack: -1, coin: 0, stamp: 0 },
};
const STREAK_BONUS = { 3: 20, 7: 50, 14: 100, 30: 200 };
const TAMA_DECAY = { hunger: 4.0, happy: 3.4, clean: 3.0, energy: 2.8 };

const TABS = [
  { id: 'home', label: '홈', emoji: '🏠' },
  { id: 'learn', label: '학습', emoji: '📚' },
  { id: 'decorate', label: '꾸미기', emoji: '🎨' },
  { id: 'create', label: '만들기', emoji: '✏️' },
  { id: 'walk', label: '산책', emoji: '🚶' },
  { id: 'stamps', label: '도장·보상', emoji: '🏅' },
];
const TAB_VOICE = { learn: 'learn', decorate: 'decorate', create: 'create', walk: 'walk', stamps: 'stamp' };

/* 퀴즈 은행 (롤러코스터 · 레벨 테스트 · 단원 퀴즈 공용) */
const QUIZ_BANK = {
  math: [
    { q: '12를 소인수분해하면?', opts: ['2×2×3', '2×3×3', '3×3×3', '2×2×2'], a: 0, ex: '12 = 2×2×3 이에요. 2와 3은 모두 소수!' },
    { q: '다음 중 소수(prime number)가 아닌 것은?', opts: ['2', '7', '9', '11'], a: 2, ex: '9 = 3×3 이라서 소수가 아니에요. 소수는 1과 자기 자신만으로 나누어지는 수예요.' },
    { q: '18과 24의 최대공약수는?', opts: ['4', '6', '8', '12'], a: 1, ex: '18=2×3×3, 24=2×2×2×3 → 공통인 2×3=6이 최대공약수예요.' },
    { q: '(-3) + (+7)은?', opts: ['4', '-4', '10', '-10'], a: 0, ex: '수직선에서 -3에서 오른쪽으로 7칸 가면 +4예요.' },
    { q: '3x + 5 = 20일 때 x는?', opts: ['3', '5', '7', '15'], a: 1, ex: '3x = 15 → 양변을 3으로 나누면 x = 5예요.' },
    { q: '2⁴은?', opts: ['8', '12', '16', '24'], a: 2, ex: '2를 4번 곱해요. 2×2×2×2 = 16!' },
    { q: '일차방정식 2x - 4 = 0의 해는?', opts: ['1', '2', '4', '-2'], a: 1, ex: '2x = 4 → x = 2예요.' },
    { q: '0.25를 분수로 나타내면?', opts: ['1/2', '1/4', '2/5', '1/5'], a: 1, ex: '0.25 = 25/100 = 1/4 이에요.' },
  ],
  english: [
    { q: '"사과"를 영어로 하면?', opts: ['apple', 'banana', 'orange', 'grape'], a: 0, ex: 'apple이 사과예요. "An apple a day keeps the doctor away!"' },
    { q: 'She ___ a student. 빈칸에 알맞은 be동사는?', opts: ['am', 'is', 'are', 'be'], a: 1, ex: 'She는 3인칭 단수라서 is를 써요. I am / You are / She is!' },
    { q: '"happy"의 뜻은?', opts: ['슬픈', '행복한', '빠른', '조용한'], a: 1, ex: 'happy = 행복한! 반대말은 sad(슬픈)예요.' },
    { q: 'child의 올바른 복수형은?', opts: ['childs', 'children', 'childes', 'childrens'], a: 1, ex: 'child의 복수형은 children이에요. 불규칙 복수형!' },
    { q: 'I ___ breakfast at 7 every day. 빈칸에 알맞은 것은?', opts: ['eat', 'eats', 'eating', 'ate'], a: 0, ex: '주어 I에는 동사원형 eat을 써요. 매일 반복되니까 현재형!' },
    { q: '"delicious"의 뜻은?', opts: ['위험한', '맛있는', '어려운', '따뜻한'], a: 1, ex: 'delicious = 맛있는! 음식을 칭찬할 때 써요.' },
  ],
  science: [
    { q: '식물이 빛을 이용해 양분을 만드는 과정은?', opts: ['호흡', '광합성', '증산', '소화'], a: 1, ex: '빛 + 물 + 이산화탄소 → 양분과 산소! 광합성이에요.' },
    { q: '물이 수증기로 바뀌는 현상은?', opts: ['응고', '융해', '기화', '액화'], a: 2, ex: '액체인 물이 기체 수증기로 변하는 것을 기화라고 해요.' },
    { q: '지구에서 가장 가까운 별은?', opts: ['북극성', '태양', '달', '시리우스'], a: 1, ex: '태양은 지구에서 가장 가까운 별이에요. 달은 별이 아니에요!' },
    { q: '자석의 같은 극끼리는 어떻게 될까요?', opts: ['서로 당긴다', '서로 밀어낸다', '붙는다', '사라진다'], a: 1, ex: '같은 극은 밀어내고, 다른 극은 당겨요!' },
    { q: '1기압에서 물의 끓는점은?', opts: ['50℃', '80℃', '100℃', '120℃'], a: 2, ex: '물은 1기압에서 100℃에 끓어요.' },
    { q: '빛이 프리즘을 통과할 때 무지개색으로 나뉘는 현상은?', opts: ['반사', '분산', '흡수', '발광'], a: 1, ex: '빛이 색깔별로 나뉘는 것을 분산이라고 해요.' },
  ],
  social: [
    { q: '고조선을 세운 사람은?', opts: ['단군왕검', '이성계', '세종대왕', '주몽'], a: 0, ex: '단군왕검이 고조선을 세웠다고 전해져요. 개천절(10월 3일)이 기념해요.' },
    { q: '한글을 창제한 왕은?', opts: ['태조', '세종', '정조', '영조'], a: 1, ex: '세종대왕이 1443년 훈민정음(한글)을 만들었어요.' },
    { q: '고구려를 세운 사람은?', opts: ['주몽', '온조', '박혁거세', '김수로'], a: 0, ex: '주몽(동명성왕)이 고구려를 세웠어요. 백제는 온조, 신라는 박혁거세!' },
    { q: '삼국을 통일한 나라는?', opts: ['고구려', '백제', '신라', '가야'], a: 2, ex: '신라가 당과 힘을 합쳐 삼국을 통일했어요.' },
    { q: '조선의 수도는?', opts: ['평양', '한양', '개성', '경주'], a: 1, ex: '조선은 한양(지금의 서울)에 도읍을 정했어요.' },
    { q: '임진왜란 때 바다에서 큰 승리를 거둔 장군은?', opts: ['이순신', '강감찬', '을지문덕', '김유신'], a: 0, ex: '이순신 장군은 거북선과 학익진으로 왜군을 물리쳤어요.' },
  ],
  economy: [
    { q: '물건값이 계속 오르는 현상은?', opts: ['디플레이션', '인플레이션', '환율', '이자'], a: 1, ex: '인플레이션은 물가가 오르는 현상이에요.' },
    { q: '은행에 돈을 맡기면 받는 것은?', opts: ['세금', '이자', '월급', '배당'], a: 1, ex: '은행에 예금하면 이자를 받아요.' },
    { q: '수요와 공급이 만나 정해지는 것은?', opts: ['가격', '세금', '환율', '이자율'], a: 0, ex: '수요와 공급이 균형을 이룰 때 가격이 정해져요.' },
    { q: '용돈을 쓰지 않고 모으는 것은?', opts: ['소비', '저축', '투자', '기부'], a: 1, ex: '저축은 나중을 위해 돈을 모으는 거예요.' },
    { q: '주식을 가진 사람이 받을 수 있는 것은?', opts: ['이자만', '배당금과 시세 차익', '원금 보장', '월급'], a: 1, ex: '주식은 배당금과 시세 차익을 기대할 수 있지만 손실 위험도 있어요!' },
  ],
  coding: [
    { q: '컴퓨터에게 명령을 내리는 문장들의 모음은?', opts: ['프로그램', '하드웨어', '네트워크', '모니터'], a: 0, ex: '명령을 순서대로 모아 놓은 것이 프로그램이에요.' },
    { q: '같은 명령을 여러 번 반복해서 실행하는 것은?', opts: ['조건문', '반복문', '주석', '변수'], a: 1, ex: '반복문(for, while)은 같은 일을 여러 번 해요.' },
    { q: '정보를 담아 두는 이름 붙은 상자는?', opts: ['변수', '함수', '반복문', '출력'], a: 0, ex: '변수는 값을 담아 두는 이름이에요.' },
    { q: '"Hello"를 화면에 보여 주는 것은?', opts: ['입력', '출력', '저장', '삭제'], a: 1, ex: '화면에 보여 주는 것을 출력이라고 해요.' },
    { q: '조건이 참일 때만 실행하는 것은?', opts: ['조건문', '반복문', '변수', '함수'], a: 0, ex: '조건문(if)은 조건이 맞을 때만 실행해요.' },
  ],
};
const SUBJECT_LABEL = { math: '📐 수학', english: '🔤 영어', science: '🔬 과학', social: '🗺️ 사회', economy: '💰 경제', coding: '💻 코딩' };

/* 빠른 수업 6개 (6과목 195단원 중 대표 단원만 담은 웹판) */
const LESSONS = [
  {
    id: 'prime-factor', subject: '수학', grade: '중1', title: '소인수분해', emoji: '🧮',
    concept: ['소수: 1과 자기 자신만으로 나누어지는 수 (2, 3, 5, 7, 11 …)', '합성수: 1보다 큰 수 중 소수가 아닌 수 (4, 6, 8, 9 …)', '소인수분해: 자연수를 소수들의 곱으로 나타내는 것'],
    example: '예) 12 = 2 × 2 × 3 = 2² × 3',
    quiz: [
      { q: '20을 소인수분해하면?', opts: ['2×2×5', '2×5×5', '4×5', '2×2×2×5'], a: 0, ex: '20 = 4×5 = 2×2×5 = 2²×5' },
      { q: '다음 중 합성수는?', opts: ['2', '3', '7', '9'], a: 3, ex: '9 = 3×3 이라서 합성수예요.' },
    ],
  },
  {
    id: 'gcd-lcm', subject: '수학', grade: '중1', title: '최대공약수와 최소공배수', emoji: '🧩',
    concept: ['최대공약수(GCD): 두 수를 모두 나누어떨어지게 하는 가장 큰 수', '최소공배수(LCM): 두 수의 공통인 배수 중 가장 작은 수', '최대공약수 × 최소공배수 = 두 수의 곱'],
    example: '12와 18 → 최대공약수 6, 최소공배수 36',
    quiz: [
      { q: '12와 18의 최대공약수는?', opts: ['6', '9', '12', '36'], a: 0, ex: '12=2²×3, 18=2×3² → 공통 부분 2×3=6' },
      { q: '4와 6의 최소공배수는?', opts: ['2', '10', '12', '24'], a: 2, ex: '4의 배수 4, 8, 12… / 6의 배수 6, 12… → 가장 작은 공통은 12' },
    ],
  },
  {
    id: 'be-verb', subject: '영어', grade: '웹툰영문법', title: 'be동사 am / is / are', emoji: '🔤',
    concept: ['be동사는 "~이다 / ~에 있다"를 나타내요.', 'I am / You are / He·She·It is / We·You·They are', '부정문은 be동사 뒤에 not: I am not, She is not(isn\'t)'],
    example: 'She is my friend. (그녀는 내 친구야.)',
    quiz: [
      { q: 'They ___ my classmates.', opts: ['am', 'is', 'are', 'be'], a: 2, ex: 'They(그들)는 복수라서 are를 써요.' },
      { q: '"He is not tall."을 줄이면?', opts: ['He isn\'t tall.', 'He aren\'t tall.', 'He amn\'t tall.', 'He not is tall.'], a: 0, ex: 'is not = isn\'t 로 줄여 써요.' },
    ],
  },
  {
    id: 'reading-words', subject: '영어', grade: '리딩', title: '리딩 핵심 단어 다섯', emoji: '📖',
    concept: ['curious: 궁금한', 'discover: 발견하다', 'brave: 용감한', 'practice: 연습하다', 'imagine: 상상하다'],
    example: 'A curious cat discovers a new world. (궁금한 고양이가 새로운 세계를 발견해요.)',
    quiz: [
      { q: '"brave"의 뜻은?', opts: ['용감한', '조용한', '배고픈', '어두운'], a: 0, ex: 'brave = 용감한!' },
      { q: '"imagine"의 뜻은?', opts: ['상상하다', '계산하다', '달리다', '숨다'], a: 0, ex: 'imagine = 상상하다!' },
    ],
  },
  {
    id: 'water-cycle', subject: '과학', grade: '초등 고학년', title: '물의 순환', emoji: '💧',
    concept: ['증발: 물이 수증기로 변해 공기 중으로 올라가요.', '응결: 수증기가 식어 작은 물방울이 되어 구름이 돼요.', '강수: 구름 속 물방울이 뭉쳐 비나 눈으로 내려요.'],
    example: '태양열 → 증발 → 응결(구름) → 강수(비) → 다시 바다로!',
    quiz: [
      { q: '물이 수증기로 변하는 과정은?', opts: ['증발', '응결', '강수', '결빙'], a: 0, ex: '액체가 기체로 변하는 것은 증발(기화)이에요.' },
      { q: '구름이 만들어지는 과정은?', opts: ['증발', '응결', '강수', '침식'], a: 1, ex: '수증기가 식어 물방울이 되는 응결 과정이에요.' },
    ],
  },
  {
    id: 'gojoseon', subject: '사회·역사', grade: '중1', title: '고조선의 건국', emoji: '🏯',
    concept: ['환웅이 하늘에서 내려와 풍백·우사·운사를 데리고 세상을 다스렸어요.', '곰(웅녀)이 쑥과 마늘을 먹고 사람이 되었어요.', '단군왕검이 고조선을 세웠고, 10월 3일을 개천절로 기념해요.'],
    example: '우리 역사에서 첫 국가 → 고조선!',
    quiz: [
      { q: '고조선을 세운 인물은?', opts: ['단군왕검', '주몽', '온조', '박혁거세'], a: 0, ex: '단군왕검이 고조선을 세웠어요.' },
      { q: '고조선의 건국을 기념하는 날은?', opts: ['삼일절', '개천절', '한글날', '광복절'], a: 1, ex: '10월 3일 개천절이에요.' },
    ],
  },
];

/* 산책길 11곳 (경복궁 고정 배경) */
const WALK_STOPS = [
  { name: '경복궁 정문', emoji: '🚪', msg: '산책 출발! 모찌가 신나서 폴짝!', reward: { coin: 5 } },
  { name: '연못가', emoji: '🪷', msg: '연못에 비친 하늘을 봤어요.', reward: { coin: 10 } },
  { name: '꽃길', emoji: '🌸', msg: '꽃 향기를 맡고 기분이 좋아졌어요.', reward: { stamp: 1, happy: 5 } },
  { name: '근정전', emoji: '🏯', msg: '근정전 앞에서 오늘의 목표를 세워요!', reward: { xp: 8 } },
  { name: '간식 가판대', emoji: '🍡', msg: '맛있는 간식을 하나 주웠어요!', reward: { snack: 1 } },
  { name: '정원', emoji: '🌳', msg: '그늘에서 잠깐 쉬어 가요.', reward: { coin: 10, energy: 5 } },
  { name: '대나무숲', emoji: '🎋', msg: '바람 소리가 시원해요.', reward: { stamp: 1 } },
  { name: '분수대', emoji: '⛲', msg: '동전을 던지며 소원을 빌었어요.', reward: { xp: 8, coin: 5 } },
  { name: '연못 다리', emoji: '🌉', msg: '물속 물고기에게 인사했어요.', reward: { coin: 10, happy: 5 } },
  { name: '달빛 길', emoji: '🌙', msg: '노을이 예뻐서 사진을 찍었어요.', reward: { stamp: 1 } },
  { name: '다시 정문', emoji: '🏁', msg: '산책 완주! 모찌가 기뻐하고 있어요.', reward: { coin: 30, snack: 2, xp: 5 } },
];

/* 4컷 만화 템플릿 7종 중 4종 + 테마 4종 */
const COMIC_THEMES = {
  pastel: { name: '파스텔', emoji: '🌸', bg: '#FFF1F6', panel: '#FFFFFF', accent: '#FF9DBB', text: '#5B3B4A', bubble: '#FFE4EC' },
  hanji: { name: '역사 한지', emoji: '📜', bg: '#F3E5C7', panel: '#FFFBF0', accent: '#B07A3B', text: '#4A3520', bubble: '#F7E7C6' },
  mint: { name: '민트 과학', emoji: '🧪', bg: '#E4F7EF', panel: '#FFFFFF', accent: '#3BAE8A', text: '#1F4A3D', bubble: '#D5F3E7' },
  sunset: { name: '노을 학원', emoji: '🌇', bg: '#FFE3D0', panel: '#FFF8F2', accent: '#E2704B', text: '#4B2A1C', bubble: '#FFD9C4' },
};
const COMIC_TEMPLATES = {
  gojoseon: {
    emoji: '🏯', title: '고조선의 건국',
    panels: [
      { icon: '🌾', cap: '환웅이 하늘에서 내려왔어요', say: '세상을 다스릴 거야!' },
      { icon: '🐻', cap: '곰과 호랑이가 사람이 되고 싶어 했어요', say: '쑥과 마늘만 먹으면 돼!' },
      { icon: '👩', cap: '웅녀가 사람이 되었어요', say: '드디어 사람이 됐어!' },
      { icon: '🏯', cap: '단군왕검이 고조선을 세웠어요', say: '고조선! 개천절 10월 3일!' },
    ],
  },
  fraction: {
    emoji: '🍕', title: '분수 덧셈',
    panels: [
      { icon: '🍕', cap: '피자 1/2을 먹었어요', say: '반만 먹었지!' },
      { icon: '🍕', cap: '피자 1/4을 더 먹었어요', say: '한 조각 더!' },
      { icon: '🧮', cap: '분모를 같게! 1/2 = 2/4', say: '통분했어!' },
      { icon: '✨', cap: '2/4 + 1/4 = 3/4', say: '답은 3/4!' },
    ],
  },
  water: {
    emoji: '💧', title: '물의 순환',
    panels: [
      { icon: '☀️', cap: '해가 바다를 데워요', say: '따뜻해졌다!' },
      { icon: '💨', cap: '물이 수증기로 변해 올라가요', say: '기화! 수증기!' },
      { icon: '☁️', cap: '구름이 되고 뭉쳐요', say: '구름이 만들어졌어' },
      { icon: '🌧️', cap: '비가 되어 다시 내려와요', say: '다시 바다로!' },
    ],
  },
  hello: {
    emoji: '🙋', title: '영어 인사',
    panels: [
      { icon: '🙋', cap: '아침 인사는 Good morning!', say: 'Good morning!' },
      { icon: '👋', cap: '만날 때는 Hello!', say: 'Hello!' },
      { icon: '🤝', cap: '처음 만남은 Nice to meet you!', say: 'Nice to meet you!' },
      { icon: '🌙', cap: '헤어질 때는 Goodbye!', say: 'See you later!' },
    ],
  },
};

const MOODS = ['😊 신나요', '🥰 행복해', '🤔 생각중', '😌 차분해', '🌈 무드업'];

/* ------------------------------------------------------------------ *
 * 2. 저장 키 & 상태 도우미
 * ------------------------------------------------------------------ */
const K = {
  xp: 'mozzi_pet_xp', snacks: 'mozzi_pet_snacks', stamps: 'mozzi_pet_stamps', coins: 'mozzi_pet_coins',
  milestones: 'mozzi_pet_milestones', milestonesV: 'mozzi_pet_milestones_v', unlocked: 'mozzi_pet_unlocked', equip: 'mozzi_pet_equip',
  checkin: 'mozzi_pet_checkin', streak: 'mozzi_pet_streak', streakLast: 'mozzi_pet_streak_last',
  bestStreak: 'mozzi_pet_best_streak', streakLost: 'mozzi_pet_streak_lost', streakLostLast: 'mozzi_pet_streak_lost_last',
  medals: 'mozzi_pet_medals', once: 'mozzi_pet_once', pets: 'mozzi_pet_pets', activePet: 'mozzi_pet_active_pet',
  tama: 'mw_tama', visitWorld: 'mw_visit_world', avatar: 'mw_profile_avatar', voice: 'mozzi_voice_on',
  coasterStats: 'mw_coaster_stats', coasterSel: 'mw_coaster_sel', levelTestDone: 'mw_level_test_done', levelTestResult: 'mw_level_test_result',
  progress: 'mw_progress', wrongNotes: 'mw_wrong_notes', posts: 'mw_posts', walk: 'mw_walk',
};
const DEFAULT_COINS = 120;
const DEFAULT_SNACKS = 5;

const st = {
  xp: () => Math.max(0, num(K.xp, 0)), setXp: (v) => lsSet(K.xp, Math.max(0, Math.round(v))),
  coins: () => Math.max(0, num(K.coins, DEFAULT_COINS)), setCoins: (v) => lsSet(K.coins, Math.max(0, Math.round(v))),
  snacks: () => Math.max(0, num(K.snacks, DEFAULT_SNACKS)), setSnacks: (v) => lsSet(K.snacks, Math.max(0, Math.round(v))),
  stamps: () => clamp(num(K.stamps, 0), 0, 100), setStamps: (v) => lsSet(K.stamps, clamp(Math.round(v), 0, 100)),
  unlocked: () => Object.assign({ sprout: true, season: true, none: true, cream: true }, lsGet(K.unlocked, {})),
  equip: () => { const e = Object.assign({ head: 'sprout', wear: 'season', prop: 'none', color: 'cream', bg: [] }, lsGet(K.equip, {})); if (!Array.isArray(e.bg)) e.bg = []; return e; },
};

function levelInfo(xp) {
  const info = petLevelInfo(xp);
  const h = petHouseInfo(info.lv);
  const nx = info.nextLv ? petHouseInfo(info.nextLv) : null;
  return {
    lv: info.lv, name: info.name, emoji: info.emoji, desc: info.desc,
    house: h.name, houseEmoji: h.emoji, cur: info.min,
    next: info.next, need: info.toNext, pct: info.pct,
    nextHouse: nx ? nx.name : null, nextHouseEmoji: nx ? nx.emoji : null, nextName: info.nextName,
  };
}

/* ------------------------------------------------------------------ *
 * 3. 모찌 목소리 (미리 녹음한 안내 음성 13종)
 * ------------------------------------------------------------------ */
let curAudio = null;
const audioCache = {};     // name -> HTMLAudioElement
const voiceUrls = {};      // name -> blob: URL (전체 파일을 받아 온 뒤 재생 → 중간에 끊기는 요청 없음)
function voiceOn() { return lsGet(K.voice, '1') !== '0'; }
function setVoiceOn(on) { lsSet(K.voice, on ? '1' : '0'); }
function loadVoiceUrl(name) {
  if (voiceUrls[name]) return Promise.resolve(voiceUrls[name]);
  return fetch('assets/voice/voice_' + name + '.mp3')
    .then((r) => { if (!r.ok) throw new Error('voice ' + r.status); return r.arrayBuffer(); })
    .then((buf) => { const url = URL.createObjectURL(new Blob([buf], { type: 'audio/mpeg' })); voiceUrls[name] = url; return url; });
}
function playVoice(name) {
  if (!voiceOn()) return false;
  try {
    let a = audioCache[name];
    if (!a) {
      a = new Audio();
      a.preload = 'auto';
      a.volume = 0.92;
      audioCache[name] = a;
      loadVoiceUrl(name).then((url) => {
        a.src = url;
        try { a.load(); } catch (e) { /* noop */ }
        if (curAudio === a && voiceOn()) { const p = a.play(); if (p && p.catch) p.catch(() => {}); }
      }).catch(() => {});
    }
    if (curAudio && curAudio !== a) { try { curAudio.pause(); } catch (e) { /* noop */ } }
    curAudio = a;
    a.volume = 0.92;
    if (a.src) {
      try { a.currentTime = 0; } catch (e) { /* noop */ }
      const pr = a.play();
      if (pr && pr.catch) pr.catch(() => {});
    }
    return true;
  } catch (e) { return false; }
}

/* ------------------------------------------------------------------ *
 * 4. 토스트 · 색종이 · 시트(모달)
 * ------------------------------------------------------------------ */
let toastTimer = null;
function toast(msg, ms) {
  if (typeof ms !== 'number') ms = 2300;
  const t = $('#toast'); if (!t) return;
  t.textContent = msg; t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), ms || 2300);
}
function confetti(n) {
  const root = $('#confettiRoot'); if (!root) return;
  const colors = ['#FF8FB1', '#FFD36E', '#8FE3C0', '#8FD3FF', '#C5B4FF', '#FFB36B'];
  for (let i = 0; i < (n || 16); i++) {
    const s = document.createElement('span'); s.className = 'cf';
    s.style.left = (14 + Math.random() * 72) + '%';
    s.style.top = (34 + Math.random() * 22) + '%';
    s.style.background = colors[i % colors.length];
    s.style.setProperty('--dx', (Math.random() * 220 - 110) + 'px');
    s.style.setProperty('--dy', (-(70 + Math.random() * 180)) + 'px');
    s.style.setProperty('--rot', (Math.random() * 720 - 360) + 'deg');
    root.appendChild(s);
    setTimeout(() => s.remove(), 1350);
  }
}

let sheetOpen = false;
function isSheetOpen() { return sheetOpen; }
function openSheet(opts) {
  const root = $('#sheetRoot');
  root.innerHTML =
    '<div class="sheet-backdrop" data-sheet-close></div>' +
    '<section class="sheet-wrap' + (opts.full ? ' full' : '') + '" role="dialog" aria-modal="true" aria-label="' + esc(opts.title || '안내') + '">' +
      '<div class="sheet' + (opts.cls ? ' ' + opts.cls : '') + '">' +
        '<div class="sheet-head">' +
          '<div><div class="sheet-kicker">' + esc(opts.kicker || '') + '</div><h2>' + (opts.title || '') + '</h2></div>' +
          '<button class="sheet-x" type="button" aria-label="닫기" data-sheet-close>✕</button>' +
        '</div>' +
        '<div class="sheet-body" id="sheetBody">' + (opts.body || '') + '</div>' +
        (opts.foot !== undefined ? '<div class="sheet-foot">' + opts.foot + '</div>' : '') +
      '</div>' +
    '</section>';
  sheetOpen = true;
  const tt = document.getElementById('toast'); if (tt) tt.classList.remove('show');
  const wrap = root.querySelector('.sheet-wrap');
  requestAnimationFrame(() => { if (wrap) wrap.classList.add('open'); });
}
function closeSheet() {
  const root = $('#sheetRoot');
  root.innerHTML = '';
  sheetOpen = false;
}

/* ------------------------------------------------------------------ *
 * 5. 보상 · 연승 · 레벨업 · 도장 · 보물상자
 * ------------------------------------------------------------------ */
let pendingLevelUp = null; // 시트 안에서 레벨업 했을 때 결과 화면에 보여 주려고 보관

function addStamps(n) {
  if (!n) return;
  const before = st.stamps();
  const after = clamp(before + n, 0, 100);
  st.setStamps(after);
}

function onLevelUp(prev, info) {
  playVoice('levelup');
  if (isSheetOpen()) { pendingLevelUp = info; return; }
  /* 롤러코스터 코스 진행 중에는 레벨업 시트를 나중으로 미루고, 코스를 닫을 때 보여 준다 */
  if (window.MozziCoaster && window.MozziCoaster.isOpen && window.MozziCoaster.isOpen()) { window.__mozziCoasterLevelUp = info; return; }
  showLevelUpSheet(info);
}

function addXpOnly(n) {
  const before = st.xp(); const after = before + n; st.setXp(after);
  const prev = levelInfo(before), now = levelInfo(after);
  if (now.lv > prev.lv) onLevelUp(prev, now);
  return { leveled: now.lv > prev.lv, newLv: now.lv, newName: now.name };
}

function applyReward(type) {
  const r = ACT_REWARD[type]; if (!r) return null;
  const xr = r.xp ? addXpOnly(r.xp) : { leveled: false, newLv: levelInfo(st.xp()).lv, newName: levelInfo(st.xp()).name };
  if (r.snack) st.setSnacks(st.snacks() + r.snack);
  if (r.coin) st.setCoins(st.coins() + r.coin);
  if (r.stamp) addStamps(r.stamp);
  return { xp: r.xp || 0, snack: r.snack || 0, coin: r.coin || 0, stamp: r.stamp || 0, leveled: xr.leveled, newLv: xr.newLv, newName: xr.newName };
}

function streakDisplay() {
  const s = petStreakStatus();
  if (s.broken) return { text: '💔 연승 끊김', raw: 'lost' };
  if (s.done) return { text: '🔥 ' + Math.max(1, s.streak) + '일 연속', raw: 'on' };
  if (s.streak > 0) return { text: '🔥 오늘 하면 ' + s.next + '일째', raw: 'today' };
  return { text: '🔥 오늘 시작해 볼까요?', raw: 'none' };
}
function recordActivityDay() {
  const today = ymd();
  const streak = num(K.streak, 0); const last = lsGet(K.streakLast, '');
  if (last === today) return { streak, bonus: 0, newDay: false };
  let ns = 1;
  if (last && daysBetween(last, today) === 1) ns = streak + 1;
  let bonus = 0;
  if (STREAK_BONUS[ns]) { bonus = STREAK_BONUS[ns]; st.setCoins(st.coins() + bonus); }
  lsSet(K.streak, ns); lsSet(K.streakLast, today);
  lsSet(K.bestStreak, Math.max(num(K.bestStreak, 0), ns));
  return { streak: ns, bonus, newDay: true };
}
function restoreStreak() {
  const lost = num(K.streakLost, 0);
  if (!lost) return false;
  if (st.coins() < 300) { toast('🩹 연승 복구에는 300코인이 필요해요 (지금 ' + st.coins() + '코인)'); return false; }
  st.setCoins(st.coins() - 300);
  lsSet(K.streak, lost); lsSet(K.streakLast, ymdOffset(-1));
  lsSet(K.streakLost, 0); lsSet(K.streakLostLast, '');
  playVoice('streak_ok');
  toast('🩹 연승 복구 완료! 오늘 활동하면 ' + (lost + 1) + '일째!');
  return true;
}

/* ------------------------------------------------------------------ *
 * 6. 다마고치 (mw_tama) — 돌봄 행동을 할 때만 저장
 * ------------------------------------------------------------------ */
function tamaRaw() {
  const t = lsGet(K.tama, null);
  const base = { hunger: 86, happy: 82, clean: 90, energy: 88, sleeping: false, sleepAt: 0, ts: Date.now(), lastRewardDay: '', careCount: 0 };
  if (!t || typeof t !== 'object') return base;
  return Object.assign(base, t);
}
function tamaNow() {
  const t = tamaRaw(); const now = Date.now();
  const hrs = Math.max(0, (now - (t.ts || now)) / 3600000);
  const hunger = Math.max(8, t.hunger - TAMA_DECAY.hunger * hrs);
  const happy = Math.max(8, t.happy - TAMA_DECAY.happy * hrs);
  const clean = Math.max(8, t.clean - TAMA_DECAY.clean * hrs);
  let energy = t.energy;
  if (!t.sleeping) energy = Math.max(8, t.energy - TAMA_DECAY.energy * hrs);
  return {
    hunger: Math.round(hunger), happy: Math.round(happy), clean: Math.round(clean), energy: Math.round(energy),
    sleeping: !!t.sleeping, sleepAt: t.sleepAt || 0, ts: now, lastRewardDay: t.lastRewardDay || '', careCount: t.careCount || 0,
  };
}
function tamaSave(t) { t.ts = Date.now(); lsSet(K.tama, t); }
function firstCareBonus(t) {
  const today = ymd();
  if (t.lastRewardDay !== today) {
    t.lastRewardDay = today;
    addXpOnly(5); st.setCoins(st.coins() + 3);
    return true;
  }
  return false;
}

/* ------------------------------------------------------------------ *
 * 7. 유은이 원본 모찌월드 렌더링 (「테스트 용 🌀💓 2」 02_svg.js · 10_pet_ui.js 원문)
 * ------------------------------------------------------------------ */
/* ---- PET 상태 어댑터: 저장은 기존 mozzi_pet_* 키(st.*)를 그대로 쓴다 ---- */
const PET = {
  get xp() { return st.xp(); }, set xp(v) { st.setXp(v); },
  get coins() { return st.coins(); }, set coins(v) { st.setCoins(v); },
  get snacks() { return st.snacks(); }, set snacks(v) { st.setSnacks(v); },
  get stamps() { return st.stamps(); }, set stamps(v) { st.setStamps(v); },
  get milestones() { return lsGet(K.milestones, {}); }, set milestones(v) { lsSet(K.milestones, v || {}); },
  get unlocked() { return st.unlocked(); }, set unlocked(v) { lsSet(K.unlocked, v || {}); },
  get equip() { return st.equip(); }, set equip(v) { lsSet(K.equip, v); },
  get checkin() { return lsGet(K.checkin, ''); }, set checkin(v) { lsSet(K.checkin, v || ''); },
  get streak() { return num(K.streak, 0); }, set streak(v) { lsSet(K.streak, Math.max(0, Math.round(+v || 0))); },
  get streakLast() { return lsGet(K.streakLast, ''); }, set streakLast(v) { lsSet(K.streakLast, v || ''); },
  get best() { return num(K.bestStreak, 0); }, set best(v) { lsSet(K.bestStreak, Math.max(0, Math.round(+v || 0))); },
  get lostStreak() { return num(K.streakLost, 0); }, set lostStreak(v) { lsSet(K.streakLost, Math.max(0, Math.round(+v || 0))); },
  get lostLast() { return lsGet(K.streakLostLast, ''); }, set lostLast(v) { lsSet(K.streakLostLast, v || ''); },
  get medals() { return lsGet(K.medals, []); }, set medals(v) { lsSet(K.medals, v || []); },
  get pets() { return lsGet(K.pets, []); }, set pets(v) { lsSet(K.pets, Array.isArray(v) ? v : []); },
  get activePet() { return lsGet(K.activePet, null); }, set activePet(v) { lsSet(K.activePet, v || null); },
  get visitWorld() { return lsGet(K.visitWorld, ''); }, set visitWorld(v) { lsSet(K.visitWorld, v || ''); },
  reaction: null
};

/* ---- 날씨 · 계절 · 시간대 (원본 wx* 대체 — 기기 시계 기준, window.__wxOverride로 테스트 가능) ---- */
const WX_SEASON_KO = { spring: '봄', summer: '여름', autumn: '가을', winter: '겨울' };
const WX_PERIOD_KO = { morning: '아침', noon: '오후', night: '밤' };
const WX_WEATHER_KO = { Clear: '맑음', Cloudy: '구름', Rain: '비', Snow: '눈' };
const WX = { season: 'winter', period: 'noon', weather: 'Clear' };
function wxCompute() {
  const d = new Date(); const h = d.getHours(); const m = d.getMonth() + 1;
  let period = h >= 5 && h < 12 ? 'morning' : h >= 12 && h < 18 ? 'noon' : 'night';
  let season = m >= 3 && m <= 5 ? 'spring' : m >= 6 && m <= 8 ? 'summer' : m >= 9 && m <= 11 ? 'autumn' : 'winter';
  let weather = 'Clear';
  const o = (typeof window !== 'undefined' && window.__wxOverride) || null;
  if (o) { if (o.period) period = o.period; if (o.season) season = o.season; if (o.weather) weather = o.weather; }
  WX.period = period; WX.season = season; WX.weather = weather;
  return WX;
}
function wxOutfit() { wxCompute(); return { season: WX.season, period: WX.period }; }
function wxIconSVG(weather, night) {
  const o = '<svg viewBox="0 0 24 24" width="12" height="12" aria-hidden="true" style="display:inline-block;vertical-align:-2px">';
  if (weather === 'Rain') return o + '<path d="M7 14a4.2 4.2 0 0 1 .6-8.3A5.4 5.4 0 0 1 18 8a3.4 3.4 0 0 1-.4 6.8H7Z" fill="#DCE7F8" stroke="#9FB6D8" stroke-width="1.5"/><path d="M8.4 17l-1 3M12.4 17l-1 3M16.4 17l-1 3" stroke="#5B9BEF" stroke-width="1.8" stroke-linecap="round"/></svg>';
  if (weather === 'Snow') return o + '<path d="M7 14a4.2 4.2 0 0 1 .6-8.3A5.4 5.4 0 0 1 18 8a3.4 3.4 0 0 1-.4 6.8H7Z" fill="#EEF3FC" stroke="#B5C4DE" stroke-width="1.5"/><circle cx="8.6" cy="18.4" r="1.3" fill="#8FC3F5"/><circle cx="13" cy="19.6" r="1.3" fill="#8FC3F5"/><circle cx="16.8" cy="17.8" r="1.3" fill="#8FC3F5"/></svg>';
  if (weather === 'Cloudy') return o + '<path d="M7 15.4a4.4 4.4 0 0 1 .5-8.6A5.6 5.6 0 0 1 18.4 8.6a3.5 3.5 0 0 1-.5 6.8H7Z" fill="#E8EEF9" stroke="#B4C3DC" stroke-width="1.5"/></svg>';
  if (night) return o + '<path d="M20 14.6A8.6 8.6 0 0 1 9.4 4 8.6 8.6 0 1 0 20 14.6Z" fill="#FFE58A" stroke="#E0B84A" stroke-width="1.4" stroke-linejoin="round"/></svg>';
  return o + '<circle cx="12" cy="12" r="4.4" fill="#FFD65C" stroke="#E0A82E" stroke-width="1.4"/><path d="M12 2.6v2.4M12 19v2.4M2.6 12h2.4M19 12h2.4M5.4 5.4l1.7 1.7M16.9 16.9l1.7 1.7M18.6 5.4l-1.7 1.7M7.1 16.9l-1.7 1.7" stroke="#E0A82E" stroke-width="1.7" stroke-linecap="round"/></svg>';
}
function wxFxHTML(weather) { return ''; }

/* ---- 다마고치 무대 오버레이 (원본 tama* 대체 — 우리 mw_tama 상태를 그대로 사용) ---- */
function tamaIsSleeping() { try { return !!tamaNow().sleeping; } catch (e) { return false; } }
function tamaPoopHTML() {
  const t = tamaNow(); if (t.sleeping) return '';
  const n = t.clean <= 40 ? 2 : t.clean <= 65 ? 1 : 0;
  if (!n) return '';
  let s = '<div class="tama-poop-wrap">';
  for (let i = 1; i <= n; i++) s += '<button type="button" class="tama-poop p' + i + '" data-act="poop" aria-label="응가·먼지 치우기"><span class="tp-ring"></span><span class="tp-emo">💩</span></button>';
  return s + '</div>';
}
function tamaPanelHTML() {
  const t = tamaNow();
  const g = [['hunger', '🍚', '배고픔', t.hunger], ['happy', '💖', '기분', t.happy], ['clean', '🧼', '청결', t.clean], ['energy', '💤', '체력', t.energy]];
  const low = g.filter(function (x) { return x[3] <= 30; });
  let moodCls = 'good', moodEmo = '💖', moodTx = '기분 최고야! 신나!', moodSub = '모찌를 쓰다듬어 보세요';
  if (t.sleeping) { moodCls = 'sleep'; moodEmo = '😴'; moodTx = '꿈나라 여행 중'; moodSub = '자는 동안 체력이 회복돼요'; }
  else if (low.length) {
    moodCls = 'need'; moodEmo = '🥺';
    const k = low[0][0];
    moodTx = low[0][2] + '이(가) 부족해요!';
    moodSub = k === 'hunger' ? '밥을 주세요' : k === 'clean' ? '씻겨 주세요' : k === 'energy' ? '재워 주세요' : '놀아 주세요';
  } else if (t.happy < 55) { moodCls = ''; moodEmo = '😊'; moodTx = '기분 좋아요'; moodSub = '모찌를 쓰다듬어 보세요'; }
  const gauges = g.map(function (x) {
    return '<div class="tama-g' + (x[3] <= 30 ? ' low' : '') + '" data-g="' + x[0] + '">' +
      '<div class="tg-head"><span class="tg-lb">' + x[1] + ' ' + x[2] + '</span><span class="tg-val">' + x[3] + '</span></div>' +
      '<div class="tg-bar"><i style="width:' + x[3] + '%"></i></div></div>';
  }).join('');
  return '<div class="tama-panel">' +
    '<div class="tama-mood ' + moodCls + '"><span class="tm-emo">' + moodEmo + '</span><span class="tm-tx"><b>' + moodTx + '</b></span><span class="tm-sub">' + moodSub + '</span></div>' +
    '<div class="tama-gauges">' + gauges + '</div>' +
    '<div class="tama-acts">' +
      '<button type="button" class="tama-btn b-feed" data-act="feed"><span class="tb-emo">🍚</span><span class="tb-lb">밥 주기</span></button>' +
      '<button type="button" class="tama-btn b-play" data-act="play"><span class="tb-emo">🎾</span><span class="tb-lb">놀아 주기</span></button>' +
      '<button type="button" class="tama-btn b-wash" data-act="wash"><span class="tb-emo">🫧</span><span class="tb-lb">씻겨 주기</span></button>' +
      '<button type="button" class="tama-btn b-sleep' + (t.sleeping ? ' on-sleep' : '') + '" data-act="sleep"><span class="tb-emo">' + (t.sleeping ? '☀️' : '🌙') + '</span><span class="tb-lb">' + (t.sleeping ? '깨우기' : '재우기') + '</span></button>' +
    '</div>' +
  '</div>';
}

function petEquipForSVG() { return { head: PET.equip.head, wear: PET.equip.wear, prop: PET.equip.prop, color: PET.equip.color }; }
function petEquipKey() { return [PET.equip.head, PET.equip.wear, PET.equip.prop, PET.equip.color].join(','); }

/* ---- 세계 배경 호환 헬퍼 (원본 petWorld* 사용) ---- */
function currentWorld() { return petWorldEffective(); }
function worldByKey(key) { return petWorldByKey(key); }
function chooseWorld(key) { return petWorldSet(key); }

/* ---- 원본 openModal → 우리 openSheet 로 연결 ---- */
function openModal(html, opt) {
  let inner = String(html || ''); let title = '';
  const m = inner.match(/<div class="modal-title">([\s\S]*?)<\/div>/);
  if (m) { title = m[1]; inner = inner.replace(m[0], ''); }
  openSheet({ kicker: '', title: title || '안내', body: '<div class="mw-orig">' + inner + '</div>' });
  if (opt && typeof opt.after === 'function') requestAnimationFrame(function () { try { opt.after(document.getElementById('sheetRoot')); } catch (e) { /* noop */ } });
}
function petRefreshUI() { render(); }
function openHouseTiers() { petShowHouseTiers(); }
function openTravelPicker() { petShowTravelPicker(); }

/* ================= 원본 코드 시작 (02_svg.js 1~665행) ================= */
/* =========================================================
   SVG characters: Mozzi (sprout mozzi) + detailed pastel globe + filter characters
   ========================================================= */
let SVG_UID = 0;
function nextUid(p) { SVG_UID += 1; return (p || 'u') + SVG_UID; }

/* Standalone sprout Mozzi — viewBox 0 0 100 112
   3D 입체 쉐이딩: radial-gradient 몸통 + 하이라이트 광택 + 부드러운 그림자 + 입체 새싹잎 */
function mozziSVG(opt) {
  opt = opt || {};
  const bodyCls = (opt.bodyCls || '') + ' mz-body';
  const armCls = (opt.armCls || '') + ' mz-arm';
  const sproutCls = (opt.sproutCls || '') + ' mz-sprout';
  const eyeCls = (opt.eyeCls || '') + ' mz-eye';
  const outfit = opt.outfit || null;
  const season = outfit ? (outfit.season || '') : '';
  const period = outfit ? (outfit.period || '') : '';
  /* 꾸미기(모찌 꾸미기) 착용 상태: 머리·옷·소품·컬러. 없으면 기존 모찌 그대로 */
  const pet = opt.pet || null;
  const pal = mzPetPal(pet && pet.color);
  const petHead = pet && pet.head ? pet.head : '';
  const petWear = pet && pet.wear ? pet.wear : '';
  const petProp = pet && pet.prop ? pet.prop : '';
  const customWear = !!(petWear && petWear !== 'season');
  const customHead = !!(petHead && petHead !== 'sprout');
  const faceProp = (petProp === 'glasses' || petProp === 'heartglasses');
  const outfitBody = outfit ? (((customWear ? '' : mzSeasonLayer(season)) + (period === 'night' && !customWear ? mzEveningLayer() : ''))) : '';
  const outfitTop = outfit ? (((period === 'morning' && !faceProp ? mzSunglassLayer() : '') + (period === 'noon' && !customHead ? mzHatLayer() : ''))) : '';
  const backLayer = pet ? mzPetPropBackLayer(petProp) : '';
  const wearLayer = customWear ? mzPetWearLayer(petWear) : '';
  const headLayer = pet ? mzPetHeadLayer(petHead) : '';
  const propLayer = pet ? mzPetPropLayer(petProp) : '';
  return '<svg viewBox="0 0 100 112" class="mz3d ' + (opt.cls || '') + '" aria-hidden="true">' +
    /* soft ground shadow */
    '<ellipse cx="50" cy="103.5" rx="31" ry="6.5" fill="url(#gGroundShadow)"/>' +
    '<g class="' + bodyCls + '">' +
      /* 3D sprout: glossy leaves with vein + shading */
      '<g class="' + sproutCls + '">' +
        '<path d="M50 31 C50 25 50 19 50.6 14" stroke="#4E9944" stroke-width="4.2" fill="none" stroke-linecap="round"/>' +
        '<path d="M48.6 30 C48.6 25 48.6 20 49.2 15" stroke="#9BE076" stroke-width="1.4" fill="none" stroke-linecap="round" opacity=".85"/>' +
        '<path d="M50.6 14.5 C45 4.5 34 4.2 29.5 9.8 C35 17.2 44.5 19.6 50.6 14.5 Z" fill="url(#gLeafL)" stroke="#4C8F44" stroke-width="2" stroke-linejoin="round"/>' +
        '<path d="M50.6 14.5 C56.2 4.5 67.2 4.2 71.7 9.8 C66.2 17.2 56.7 19.6 50.6 14.5 Z" fill="url(#gLeafR)" stroke="#4C8F44" stroke-width="2" stroke-linejoin="round"/>' +
        '<path d="M47.5 13.2 C42.5 10.8 38 10 34.5 10.6" stroke="#4C8F44" stroke-width="1.3" fill="none" stroke-linecap="round" opacity=".55"/>' +
        '<path d="M53.6 13.2 C58.6 10.8 63.1 10 66.6 10.6" stroke="#4C8F44" stroke-width="1.3" fill="none" stroke-linecap="round" opacity=".55"/>' +
        '<ellipse cx="37" cy="9.4" rx="5" ry="2" fill="#FFFFFF" opacity=".55" transform="rotate(-18 37 9.4)"/>' +
        '<ellipse cx="63.5" cy="9.4" rx="5" ry="2" fill="#FFFFFF" opacity=".5" transform="rotate(18 63.5 9.4)"/>' +
      '</g>' +
      /* 미니 백팩(몸 뒤쪽) */
      backLayer +
      /* chubby little feet */
      '<ellipse class="mz-leg-l" cx="39.5" cy="91.5" rx="10" ry="6.6" fill="' + pal.lim + '" stroke="' + pal.limStroke + '" stroke-width="2.2"/>' +
      '<ellipse class="mz-leg-r" cx="60.5" cy="91.5" rx="10" ry="6.6" fill="' + pal.lim + '" stroke="' + pal.limStroke + '" stroke-width="2.2"/>' +
      /* round little arms behind body */
      '<g class="' + armCls + '"><ellipse cx="82.5" cy="63" rx="6.8" ry="9.6" fill="' + pal.lim + '" stroke="' + pal.limStroke + '" stroke-width="2.1" transform="rotate(18 82.5 63)"/><ellipse cx="84" cy="58.5" rx="2.6" ry="3.4" fill="#fff" opacity=".75" transform="rotate(18 84 58.5)"/></g>' +
      '<ellipse cx="17.5" cy="63" rx="6.8" ry="9.6" fill="' + pal.lim + '" stroke="' + pal.limStroke + '" stroke-width="2.1" transform="rotate(-18 17.5 63)"/>' +
      /* 3D mochi body: top-left gloss, bottom-right lavender shade, pink blush */
      '<ellipse cx="50" cy="58" rx="35" ry="32" fill="' + pal.skin + '"/>' +
      '<g clip-path="url(#mzBodyClip)">' +
        '<ellipse cx="76" cy="90" rx="34" ry="26" fill="' + pal.shade + '" opacity=".26"/>' +
        '<ellipse cx="26" cy="86" rx="20" ry="12" fill="' + pal.shade2 + '" opacity=".16"/>' +
        '<ellipse cx="33" cy="35" rx="17" ry="9" fill="#FFFFFF" opacity=".7" transform="rotate(-22 33 35)"/>' +
        '<ellipse cx="47" cy="36.5" rx="4.5" ry="2.2" fill="#FFFFFF" opacity=".65" transform="rotate(-10 47 36.5)"/>' +
        '<ellipse cx="29.5" cy="67" rx="8.4" ry="5" fill="url(#gBlush)"/>' +
        '<ellipse cx="70.5" cy="67" rx="8.4" ry="5" fill="url(#gBlush)"/>' +
      '</g>' +
      '<ellipse cx="50" cy="58" rx="35" ry="32" fill="none" stroke="' + pal.stroke + '" stroke-width="2.3"/>' +
      /* 계절 의상 + 저녁 겉옷 레이어 (또는 꾸미기 옷) */
      outfitBody +
      wearLayer +
      /* 머리 장식 레이어 */
      headLayer +
      /* face: clear glossy eyes + warm smile */
      '<g class="' + eyeCls + '">' +
        '<ellipse cx="38" cy="56.5" rx="4.2" ry="4.6" fill="#4A3A3D"/>' +
        '<ellipse cx="62" cy="56.5" rx="4.2" ry="4.6" fill="#4A3A3D"/>' +
        '<circle cx="39.6" cy="54.6" r="1.5" fill="#fff"/>' +
        '<circle cx="63.6" cy="54.6" r="1.5" fill="#fff"/>' +
        '<circle cx="36.8" cy="58.4" r=".75" fill="#fff" opacity=".75"/>' +
        '<circle cx="60.8" cy="58.4" r=".75" fill="#fff" opacity=".75"/>' +
      '</g>' +
      '<path class="mz-mouth" d="M45 65 Q50 70.4 55 65" stroke="#4A3A3D" stroke-width="2.4" fill="none" stroke-linecap="round"/>' +
      /* 아침 선글라스 · 오후 모자 레이어 + 꾸미기 소품 */
      outfitTop +
      propLayer +
    '</g>' +
  '</svg>';
}

/* =========================================================
   꾸미기(모찌 꾸미기) 레이어: 컬러 팔레트 · 머리 장식 · 옷 · 소품
   ========================================================= */
function mzPetPal(color) {
  switch (color) {
    case 'pink': return { skin: 'url(#gPetSkinPink)', lim: 'url(#gPetLimPink)', limStroke: '#F2A2C4', stroke: '#F09EBF', shade: '#E2709C', shade2: '#F3A8C4' };
    case 'mint': return { skin: 'url(#gPetSkinMint)', lim: 'url(#gPetLimMint)', limStroke: '#8AD8BE', stroke: '#7FD3B4', shade: '#3FA98B', shade2: '#84D6BA' };
    case 'lavender': return { skin: 'url(#gPetSkinLav)', lim: 'url(#gPetLimLav)', limStroke: '#AE9CE2', stroke: '#A793DD', shade: '#7B63C4', shade2: '#A28DDC' };
    case 'lemon': return { skin: 'url(#gPetSkinLemon)', lim: 'url(#gPetLimLemon)', limStroke: '#EDD27F', stroke: '#E5C566', shade: '#D6A93A', shade2: '#EFCF7E' };
    case 'peach': return { skin: 'url(#gPetSkinPeach)', lim: 'url(#gPetLimPeach)', limStroke: '#F3B598', stroke: '#F0A987', shade: '#E2805B', shade2: '#F4B598' };
    case 'galaxy': return { skin: 'url(#gPetSkinGalaxy)', lim: 'url(#gPetLimGalaxy)', limStroke: '#9C8CE2', stroke: '#8C7BD9', shade: '#4E3E9E', shade2: '#8E7CE0' };
    case 'matcha': return { skin: 'url(#gPetSkinMatcha)', lim: 'url(#gPetLimMatcha)', limStroke: '#BEDC9A', stroke: '#B4D68E', shade: '#8CBC62', shade2: '#CBE4A8' };
    case 'blueberry': return { skin: 'url(#gPetSkinBlueberry)', lim: 'url(#gPetLimBlueberry)', limStroke: '#9FAEE8', stroke: '#94A4E0', shade: '#6C7CC8', shade2: '#AAB8F0' };
    case 'cottoncandy': return { skin: 'url(#gPetSkinCotton)', lim: 'url(#gPetLimCotton)', limStroke: '#E2BCE0', stroke: '#DAB4DC', shade: '#C08CD4', shade2: '#EFC8EE' };
    case 'aurora': return { skin: 'url(#gPetSkinAurora)', lim: 'url(#gPetLimAurora)', limStroke: '#A8E0D8', stroke: '#9CD8D0', shade: '#7CB8C8', shade2: '#B8E8E0' };
    default: return { skin: 'url(#gMozziSkin)', lim: 'url(#gMozziLim)', limStroke: '#BCAADB', stroke: '#B9A7DA', shade: '#9B86D6', shade2: '#B7A4E6' };
  }
}
function petStarPath(cx, cy, R, ratio) {
  const r = R * (ratio || 0.46); let d = '';
  for (let i = 0; i < 10; i++) {
    const a = (-90 + i * 36) * Math.PI / 180; const rr = (i % 2 === 0) ? R : r;
    d += (i === 0 ? 'M' : 'L') + (cx + Math.cos(a) * rr).toFixed(2) + ' ' + (cy + Math.sin(a) * rr).toFixed(2) + ' ';
  }
  return d + 'Z';
}
function mzPetStar(cx, cy, R, fill, stroke, sw) {
  return '<path d="' + petStarPath(cx, cy, R, .47) + '" fill="' + fill + '" stroke="' + stroke + '" stroke-width="' + (sw || 1.3) + '" stroke-linejoin="round"/>';
}
function mzPetHeadLayer(head) {
  if (!head || head === 'sprout') return '';
  if (head === 'ribbon') {
    return '<g class="mz-pet-head mz-pet-ribbon">' +
      '<path d="M48.5 27.5 C42 21 34 21.5 34.5 27.5 C35 33.5 42.5 32.5 48.5 28.5 Z" fill="#FF9BC0" stroke="#E4689B" stroke-width="1.6" stroke-linejoin="round"/>' +
      '<path d="M51.5 27.5 C58 21 66 21.5 65.5 27.5 C65 33.5 57.5 32.5 51.5 28.5 Z" fill="#FF9BC0" stroke="#E4689B" stroke-width="1.6" stroke-linejoin="round"/>' +
      '<path d="M39 25.5 Q42 25 44 26.5 M61 25.5 Q58 25 56 26.5" stroke="#FFD3E4" stroke-width="1.3" fill="none" stroke-linecap="round"/>' +
      '<circle cx="50" cy="28" r="3.6" fill="#FF6FA5" stroke="#D94F88" stroke-width="1.4"/>' +
      '<circle cx="49" cy="27" r="1.1" fill="#fff" opacity=".85"/>' +
    '</g>';
  }
  if (head === 'bloom') {
    return '<g class="mz-pet-head mz-pet-bloom">' +
      '<path d="M50 2 C43 7 42 16 50 22 C58 16 57 7 50 2 Z" fill="#FF9CC4" stroke="#E4689B" stroke-width="1.6" stroke-linejoin="round"/>' +
      '<path d="M49 22 C40 20 36 13 39 7 C45 9 49 14 50 21 Z" fill="#FFB7D4" stroke="#E4689B" stroke-width="1.5" stroke-linejoin="round"/>' +
      '<path d="M51 22 C60 20 64 13 61 7 C55 9 51 14 50 21 Z" fill="#FFB7D4" stroke="#E4689B" stroke-width="1.5" stroke-linejoin="round"/>' +
      '<path d="M42.5 21.5 Q50 26.5 57.5 21.5 Q50 31.5 42.5 21.5 Z" fill="#8CD07A" stroke="#5FA852" stroke-width="1.3" stroke-linejoin="round"/>' +
      '<circle cx="50" cy="12" r="1.9" fill="#FFE27A"/>' +
    '</g>';
  }
  if (head === 'clip') {
    return '<g class="mz-pet-head mz-pet-clip">' +
      mzPetStar(32.5, 30.5, 5.2, '#FFE27A', '#E0A82E', 1.2) +
      mzPetStar(41, 34.5, 3.4, '#FFC2DA', '#E4689B', 1) +
      '<circle cx="26" cy="36" r="1.4" fill="#FFFFFF"/><circle cx="37.5" cy="24.5" r="1.2" fill="#FFF7C2"/>' +
    '</g>';
  }
  if (head === 'beret') {
    return '<g class="mz-pet-head mz-pet-beret">' +
      '<ellipse cx="42" cy="27" rx="23" ry="8.5" fill="url(#gPetBeret)" stroke="#B44B74" stroke-width="1.8" transform="rotate(-13 42 27)"/>' +
      '<ellipse cx="40" cy="24" rx="13" ry="4.6" fill="#FFD0E1" opacity=".5" transform="rotate(-13 40 24)"/>' +
      '<path d="M47 18.5 Q49.5 13.5 54 13.5" stroke="#B44B74" stroke-width="2.6" fill="none" stroke-linecap="round"/>' +
      '<circle cx="42.5" cy="32.5" r="2.2" fill="#FFE27A" stroke="#E0A82E" stroke-width=".9"/>' +
    '</g>';
  }
  if (head === 'starpin') {
    return '<g class="mz-pet-head mz-pet-starpin">' +
      mzPetStar(32, 32.5, 7.2, '#FFD65C', '#E0A82E', 1.4) +
      mzPetStar(24.5, 27.5, 3.1, '#FFF2A8', '#E0A82E', .9) +
      '<circle cx="42.5" cy="28" r="1.5" fill="#FFF7C2"/><circle cx="25.5" cy="37.5" r="1.2" fill="#FFFFFF"/>' +
    '</g>';
  }
  if (head === 'bunny') {
    return '<g class="mz-pet-head mz-pet-bunny">' +
      '<g transform="rotate(-15 36 24)"><ellipse cx="36" cy="15" rx="7" ry="13.5" fill="#FFFFFF" stroke="#D9CCEF" stroke-width="1.8"/><ellipse cx="36" cy="16" rx="3.4" ry="9.6" fill="#FFB7D0"/></g>' +
      '<g transform="rotate(15 64 24)"><ellipse cx="64" cy="15" rx="7" ry="13.5" fill="#FFFFFF" stroke="#D9CCEF" stroke-width="1.8"/><ellipse cx="64" cy="16" rx="3.4" ry="9.6" fill="#FFB7D0"/></g>' +
    '</g>';
  }
  if (head === 'tiara') {
    return '<g class="mz-pet-head mz-pet-tiara">' +
      '<path d="M37 29.5 L35 17 L42 22 L50 13 L58 22 L65 17 L63 29.5 Z" fill="url(#gPetTiara)" stroke="#B48BD6" stroke-width="1.4" stroke-linejoin="round"/>' +
      '<rect x="37" y="26.5" width="26" height="3.6" rx="1.8" fill="#FFE9F4" stroke="#B48BD6" stroke-width="1"/>' +
      '<circle cx="50" cy="24.5" r="2.1" fill="#FF7EA8" stroke="#D94F88" stroke-width=".7"/>' +
      '<circle cx="41.5" cy="27" r="1.4" fill="#7FD3FF"/><circle cx="58.5" cy="27" r="1.4" fill="#7FD3FF"/>' +
      '<circle cx="50" cy="13" r="1.6" fill="#FFF7C2" stroke="#E0A82E" stroke-width=".7"/>' +
    '</g>';
  }
  if (head === 'crown') {
    return '<g class="mz-pet-head mz-pet-crown">' +
      '<path d="M35 30 L32.5 14 L41 20.5 L50 8.5 L59 20.5 L67.5 14 L65 30 Z" fill="url(#gPetCrown)" stroke="#C98A14" stroke-width="1.7" stroke-linejoin="round"/>' +
      '<rect x="35" y="27.5" width="30" height="5.2" rx="2.6" fill="#FFE27A" stroke="#C98A14" stroke-width="1.3"/>' +
      '<circle cx="50" cy="30.1" r="1.9" fill="#FF7EA8"/><circle cx="41" cy="30.1" r="1.5" fill="#7FD3FF"/><circle cx="59" cy="30.1" r="1.5" fill="#7FD3FF"/>' +
      '<circle cx="50" cy="8.5" r="2" fill="#FFF2A8" stroke="#C98A14" stroke-width=".9"/>' +
      '<circle cx="32.5" cy="14" r="1.8" fill="#FFF2A8" stroke="#C98A14" stroke-width=".9"/>' +
      '<circle cx="67.5" cy="14" r="1.8" fill="#FFF2A8" stroke="#C98A14" stroke-width=".9"/>' +
      '<path d="M39 17.5 l1.4 3" stroke="#FFFFFF" stroke-width="1.2" opacity=".85" stroke-linecap="round"/>' +
    '</g>';
  }
  if (head === 'bearears') {
    return '<g class="mz-pet-head mz-pet-bearears">' +
      '<circle cx="28" cy="25" r="11.5" fill="#B98158" stroke="#8A5A3A" stroke-width="2"/>' +
      '<circle cx="72" cy="25" r="11.5" fill="#B98158" stroke="#8A5A3A" stroke-width="2"/>' +
      '<circle cx="28" cy="26.5" r="5.6" fill="#F5C9A8"/>' +
      '<circle cx="72" cy="26.5" r="5.6" fill="#F5C9A8"/>' +
    '</g>';
  }
  if (head === 'catears') {
    return '<g class="mz-pet-head mz-pet-catears">' +
      '<path d="M26 34 L22 10 L44 25 Z" fill="#FFF3E6" stroke="#D9A86C" stroke-width="2" stroke-linejoin="round"/>' +
      '<path d="M74 34 L78 10 L56 25 Z" fill="#FFF3E6" stroke="#D9A86C" stroke-width="2" stroke-linejoin="round"/>' +
      '<path d="M29.5 28 L27 17 L38 24.5 Z" fill="#FFB7C8"/>' +
      '<path d="M70.5 28 L73 17 L62 24.5 Z" fill="#FFB7C8"/>' +
    '</g>';
  }
  if (head === 'flowercrown') {
    const fl = function (x, y, c, c2) { return '<circle cx="' + x + '" cy="' + y + '" r="4.4" fill="' + c + '" stroke="' + c2 + '" stroke-width="1.1"/><circle cx="' + x + '" cy="' + y + '" r="1.6" fill="#FFE27A"/>'; };
    return '<g class="mz-pet-head mz-pet-flowercrown">' +
      '<path d="M22 35 Q50 20 78 35" stroke="#7CC46A" stroke-width="3.2" fill="none" stroke-linecap="round"/>' +
      fl(26, 33, '#FFFFFF', '#E0B8D0') + fl(37, 27, '#FFF4A8', '#E0B94E') + fl(50, 24, '#FFFFFF', '#E0B8D0') + fl(63, 27, '#FFF4A8', '#E0B94E') + fl(74, 33, '#FFFFFF', '#E0B8D0') +
      '<path d="M30 29 q3 -5 7 -2 M70 29 q-3 -5 -7 -2" stroke="#5FA852" stroke-width="1.8" fill="none" stroke-linecap="round"/>' +
    '</g>';
  }
  if (head === 'santahat') {
    return '<g class="mz-pet-head mz-pet-santahat">' +
      '<path d="M27 30 Q34 4 63 2 Q58 16 68 24 L68 30 Z" fill="#E2574C" stroke="#B23A32" stroke-width="2" stroke-linejoin="round"/>' +
      '<path d="M63 2 Q74 8 70 18" stroke="#E2574C" stroke-width="4" fill="none" stroke-linecap="round"/>' +
      '<circle cx="71" cy="20" r="4.6" fill="#FFFFFF" stroke="#D7DCEA" stroke-width="1.4"/>' +
      '<path d="M25 30 Q48 22 70 30 L69 35 Q48 27 26 35 Z" fill="#FFFFFF" stroke="#D7DCEA" stroke-width="1.6"/>' +
    '</g>';
  }
  if (head === 'partyhat') {
    return '<g class="mz-pet-head mz-pet-partyhat">' +
      '<path d="M50 3 L68 32 Q50 27 32 32 Z" fill="#FF9CC4" stroke="#E4689B" stroke-width="1.8" stroke-linejoin="round"/>' +
      '<path d="M43 22 L57 22 M46 14 L54 14" stroke="#FFE27A" stroke-width="3" stroke-linecap="round"/>' +
      '<circle cx="50" cy="3" r="3.6" fill="#7FD3FF" stroke="#49A8D8" stroke-width="1.2"/>' +
      '<path d="M50 3 Q54 7 58 9" stroke="#7FD3FF" stroke-width="1.4" fill="none" stroke-linecap="round"/>' +
    '</g>';
  }
  if (head === 'wizhat') {
    return '<g class="mz-pet-head mz-pet-wizhat">' +
      '<path d="M50 0 Q58 18 70 32 Q50 26 30 32 Q42 18 50 0 Z" fill="url(#gPetWizardHat)" stroke="#4B3A9C" stroke-width="1.8" stroke-linejoin="round"/>' +
      '<path d="M28 32 Q50 24 72 32 L72 37 Q50 29 28 37 Z" fill="#FFE27A" stroke="#C98A14" stroke-width="1.5"/>' +
      '<path d="' + petStarPath(48, 20, 4.2) + '" fill="#FFF2A8"/>' +
      '<path d="' + petStarPath(58, 28, 2.8) + '" fill="#FFF2A8"/>' +
      '<circle cx="40" cy="27" r="1.4" fill="#FFF7C2"/>' +
    '</g>';
  }
  if (head === 'chefhat') {
    return '<g class="mz-pet-head mz-pet-chefhat">' +
      '<path d="M30 30 Q22 30 22 22 Q22 14 31 13 Q32 4 42 4 Q46 0 52 3 Q60 0 64 6 Q74 6 75 16 Q81 19 78 27 Q76 31 70 30 Z" fill="#FFFFFF" stroke="#CDD3E6" stroke-width="2" stroke-linejoin="round"/>' +
      '<rect x="31" y="27" width="38" height="8" rx="3" fill="#F3F5FC" stroke="#CDD3E6" stroke-width="1.8"/>' +
      '<path d="M36 31 h28" stroke="#DDE2F2" stroke-width="1.6" stroke-linecap="round"/>' +
    '</g>';
  }
  if (head === 'frog') {
    return '<g class="mz-pet-head mz-pet-frog">' +
      '<path d="M24 30 Q24 12 50 12 Q76 12 76 30 Q50 25 24 30 Z" fill="#8CD86C" stroke="#4F9A3E" stroke-width="2" stroke-linejoin="round"/>' +
      '<circle cx="34" cy="13" r="7.6" fill="#FFFFFF" stroke="#4F9A3E" stroke-width="1.8"/>' +
      '<circle cx="66" cy="13" r="7.6" fill="#FFFFFF" stroke="#4F9A3E" stroke-width="1.8"/>' +
      '<circle cx="35.5" cy="14.4" r="2.8" fill="#2E4D2A"/><circle cx="64.5" cy="14.4" r="2.8" fill="#2E4D2A"/>' +
      '<path d="M40 24 Q50 29 60 24" stroke="#4F9A3E" stroke-width="1.8" fill="none" stroke-linecap="round"/>' +
    '</g>';
  }
  return '';
}
function mzPetPropBackLayer(prop) {
  if (prop === 'backpack') {
    return '<g class="mz-pet-prop mz-pet-backpack-back">' +
      '<rect x="8" y="45" width="24" height="34" rx="11" fill="#FFB26B" stroke="#D9853C" stroke-width="2"/>' +
      '<rect x="11" y="60" width="18" height="14" rx="6" fill="#FFD3A3" stroke="#D9853C" stroke-width="1.4"/>' +
      '<path d="M13 45 Q20 38.5 28 45" stroke="#D9853C" stroke-width="2" fill="none" stroke-linecap="round"/>' +
      '<circle cx="20" cy="52" r="1.8" fill="#FFE27A" stroke="#D9853C" stroke-width=".8"/>' +
    '</g>';
  }
  if (prop === 'fairywings') {
    return '<g class="mz-pet-prop mz-pet-fairywings">' +
      '<path d="M28 52 C6 30 -4 46 8 62 C0 76 14 90 30 74 Z" fill="#D8F2FF" stroke="#8FCBEA" stroke-width="1.8" opacity=".9"/>' +
      '<path d="M72 52 C94 30 104 46 92 62 C100 76 86 90 70 74 Z" fill="#D8F2FF" stroke="#8FCBEA" stroke-width="1.8" opacity=".9"/>' +
      '<path d="M20 50 C10 42 4 48 10 58 M80 50 C90 42 96 48 90 58" stroke="#FFFFFF" stroke-width="1.6" fill="none" stroke-linecap="round"/>' +
      '<circle cx="14" cy="72" r="2" fill="#FFE27A"/><circle cx="86" cy="72" r="2" fill="#FFE27A"/>' +
    '</g>';
  }
  return '';
}
function mzPetPropLayer(prop) {
  if (!prop || prop === 'none') return '';
  if (prop === 'glasses') {
    return '<g class="mz-pet-prop mz-pet-glasses">' +
      '<circle cx="38" cy="56.5" r="9.5" fill="rgba(255,255,255,.28)" stroke="#5B4A8C" stroke-width="2.2"/>' +
      '<circle cx="62" cy="56.5" r="9.5" fill="rgba(255,255,255,.28)" stroke="#5B4A8C" stroke-width="2.2"/>' +
      '<path d="M47.5 56 Q50 53.4 52.5 56" stroke="#5B4A8C" stroke-width="2" fill="none" stroke-linecap="round"/>' +
      '<path d="M28.5 55 L21 52.5 M71.5 55 L79 52.5" stroke="#5B4A8C" stroke-width="2" stroke-linecap="round"/>' +
      '<path d="M32.5 53.5 Q34.5 51 37.5 51 M56.5 53.5 Q58.5 51 61.5 51" stroke="#FFFFFF" stroke-width="1.6" fill="none" opacity=".8" stroke-linecap="round"/>' +
    '</g>';
  }
  if (prop === 'heartglasses') {
    return '<g class="mz-pet-prop mz-pet-heartglasses">' +
      '<path d="M38 63.5 C30.5 58 30 51.5 34.5 49.6 C36.8 48.7 38 50.4 38 51.8 C38 50.4 39.2 48.7 41.5 49.6 C46 51.5 45.5 58 38 63.5 Z" fill="#FF5C9A" stroke="#C8346F" stroke-width="1.6" opacity=".92"/>' +
      '<path d="M62 63.5 C54.5 58 54 51.5 58.5 49.6 C60.8 48.7 62 50.4 62 51.8 C62 50.4 63.2 48.7 65.5 49.6 C70 51.5 69.5 58 62 63.5 Z" fill="#FF5C9A" stroke="#C8346F" stroke-width="1.6" opacity=".92"/>' +
      '<path d="M45.5 55 Q50 52.5 54.5 55" stroke="#C8346F" stroke-width="2" fill="none" stroke-linecap="round"/>' +
      '<path d="M28.5 54.5 L20.5 52 M71.5 54.5 L79.5 52" stroke="#C8346F" stroke-width="2" stroke-linecap="round"/>' +
      '<path d="M34.4 53.2 Q36 51.4 38.2 52 M58.4 53.2 Q60 51.4 62.2 52" stroke="#FFD3E4" stroke-width="1.6" fill="none" opacity=".85" stroke-linecap="round"/>' +
    '</g>';
  }
  if (prop === 'wand') {
    return '<g class="mz-pet-prop mz-pet-wand">' +
      '<path d="M79 67 L88.5 40" stroke="#B98548" stroke-width="3.4" stroke-linecap="round"/>' +
      '<path d="M79 67 L88.5 40" stroke="#F3D9A8" stroke-width="1.2" stroke-linecap="round"/>' +
      mzPetStar(90.5, 32.5, 8.6, '#FFE066', '#D99A1F', 1.5) +
      '<circle cx="80" cy="27" r="1.8" fill="#FFD3E4"/><circle cx="96" cy="46" r="1.5" fill="#FFF2A8"/><circle cx="83.5" cy="47" r="1.2" fill="#C9B6FF"/>' +
      mzPetStar(74.5, 31, 3, '#FFC2DA', '#E4689B', .8) +
    '</g>';
  }
  if (prop === 'backpack') {
    return '<g class="mz-pet-prop mz-pet-backpack">' +
      '<path d="M33 44 Q26 58 28.5 78" stroke="#E0944A" stroke-width="4.2" fill="none" stroke-linecap="round"/>' +
      '<path d="M67 44 Q74 58 71.5 78" stroke="#E0944A" stroke-width="4.2" fill="none" stroke-linecap="round"/>' +
      '<path d="M33 44 Q26 58 28.5 78 M67 44 Q74 58 71.5 78" stroke="#FFD3A3" stroke-width="1.4" fill="none" stroke-linecap="round"/>' +
    '</g>';
  }
  if (prop === 'headphones') {
    return '<g class="mz-pet-prop mz-pet-headphones">' +
      '<path d="M17 58 C17 20 83 20 83 58" stroke="#6C5CE0" stroke-width="5.2" fill="none" stroke-linecap="round"/>' +
      '<path d="M20 52 C24 26 76 26 80 52" stroke="#A99BFF" stroke-width="1.6" fill="none" stroke-linecap="round" opacity=".8"/>' +
      '<rect x="9.5" y="50" width="15" height="19" rx="7" fill="#7C6CF0" stroke="#5B4FD6" stroke-width="1.8"/>' +
      '<rect x="75.5" y="50" width="15" height="19" rx="7" fill="#7C6CF0" stroke="#5B4FD6" stroke-width="1.8"/>' +
      '<rect x="12.5" y="54" width="4" height="11" rx="2" fill="#D8D0FF" opacity=".8"/>' +
      '<rect x="78.5" y="54" width="4" height="11" rx="2" fill="#D8D0FF" opacity=".8"/>' +
    '</g>';
  }
  if (prop === 'halo') {
    return '<g class="mz-pet-prop mz-pet-halo">' +
      '<ellipse cx="50" cy="7" rx="17" ry="4.6" fill="none" stroke="#FFE066" stroke-width="4" opacity=".55"/>' +
      '<ellipse cx="50" cy="7" rx="17" ry="4.6" fill="none" stroke="#FFF2A8" stroke-width="2.6"/>' +
      '<ellipse cx="50" cy="7" rx="17" ry="4.6" fill="none" stroke="#E0A82E" stroke-width=".9" opacity=".7"/>' +
    '</g>';
  }
  if (prop === 'starface') {
    return '<g class="mz-pet-prop mz-pet-starface">' +
      '<path d="' + petStarPath(28, 64, 4.2) + '" fill="#FFD65C" stroke="#E0A82E" stroke-width=".9"/>' +
      '<path d="' + petStarPath(72, 64, 4.2) + '" fill="#FFD65C" stroke="#E0A82E" stroke-width=".9"/>' +
      '<path d="' + petStarPath(50, 42, 3.4) + '" fill="#FF9CC4" stroke="#E4689B" stroke-width=".7"/>' +
      '<circle cx="22" cy="55" r="1.3" fill="#FFF7C2"/><circle cx="78" cy="55" r="1.3" fill="#FFF7C2"/>' +
    '</g>';
  }
  if (prop === 'starmask') {
    return '<g class="mz-pet-prop mz-pet-starmask">' +
      '<path d="M22 53 Q30 46 41 51 Q50 54 59 51 Q70 46 78 53 Q76 64 63 65 Q52 65 50 60 Q48 65 37 65 Q24 64 22 53 Z" fill="#7C5CD6" stroke="#4B3A9C" stroke-width="1.8" stroke-linejoin="round" opacity=".92"/>' +
      '<path d="M28 54 Q34 50 41 53" stroke="#C9B6FF" stroke-width="1.6" fill="none" stroke-linecap="round"/>' +
      '<path d="M59 53 Q66 50 72 54" stroke="#C9B6FF" stroke-width="1.6" fill="none" stroke-linecap="round"/>' +
      '<path d="' + petStarPath(50, 54, 3) + '" fill="#FFE27A"/>' +
      '<circle cx="26" cy="56" r="1.4" fill="#FFE27A"/><circle cx="74" cy="56" r="1.4" fill="#FFE27A"/>' +
    '</g>';
  }
  if (prop === 'mustache') {
    return '<g class="mz-pet-prop mz-pet-mustache">' +
      '<path d="M50 67 Q42 62.5 35 65 Q31 67.5 34 70.5 Q42 70 50 68.5 Q58 70 66 70.5 Q69 67.5 65 65 Q58 62.5 50 67 Z" fill="#5B4636" stroke="#3E2F24" stroke-width="1.2" stroke-linejoin="round"/>' +
    '</g>';
  }
  if (prop === 'balloon') {
    return '<g class="mz-pet-prop mz-pet-balloon">' +
      '<path d="M80 58 Q84 70 78 82" stroke="#B8B0D8" stroke-width="1.4" fill="none"/>' +
      '<ellipse cx="82" cy="34" rx="11" ry="13.5" fill="#FF7F9E" stroke="#D94F88" stroke-width="1.8"/>' +
      '<ellipse cx="78" cy="29" rx="3.4" ry="4.6" fill="#FFFFFF" opacity=".65" transform="rotate(-20 78 29)"/>' +
      '<path d="M82 47.5 L79 52 L85 52 Z" fill="#D94F88"/>' +
    '</g>';
  }
  if (prop === 'icecream') {
    return '<g class="mz-pet-prop mz-pet-icecream">' +
      '<path d="M76 62 L90 62 L83 86 Z" fill="#F2C27A" stroke="#C9924A" stroke-width="1.6" stroke-linejoin="round"/>' +
      '<path d="M78 66 l8 6 M82 64 l6 5" stroke="#C9924A" stroke-width="1" opacity=".7"/>' +
      '<circle cx="83" cy="57" r="8.4" fill="#FFC2DA" stroke="#E4689B" stroke-width="1.6"/>' +
      '<circle cx="78.5" cy="51" r="5.2" fill="#FFF0C2" stroke="#E0B94E" stroke-width="1.3"/>' +
      '<circle cx="83" cy="48.5" r="3" fill="#FF7F9E"/>' +
    '</g>';
  }
  if (prop === 'camera') {
    return '<g class="mz-pet-prop mz-pet-camera">' +
      '<path d="M77 46 Q80 62 76 74" stroke="#8A6A9C" stroke-width="2.2" fill="none" stroke-linecap="round"/>' +
      '<rect x="66" y="70" width="26" height="18" rx="4.5" fill="#6B5AA8" stroke="#42357A" stroke-width="1.8"/>' +
      '<rect x="72" y="66" width="9" height="5" rx="1.6" fill="#8A78C8" stroke="#42357A" stroke-width="1.4"/>' +
      '<circle cx="79" cy="79" r="5.8" fill="#DCE6FF" stroke="#42357A" stroke-width="1.8"/>' +
      '<circle cx="79" cy="79" r="2.8" fill="#7FD3FF"/>' +
      '<circle cx="88" cy="73.5" r="1.4" fill="#FFE27A"/>' +
    '</g>';
  }
  if (prop === 'guitar') {
    return '<g class="mz-pet-prop mz-pet-guitar">' +
      '<path d="M74 66 L88 42" stroke="#B98548" stroke-width="4" stroke-linecap="round"/>' +
      '<path d="M86 45 L91 36 L94 38 L89 47 Z" fill="#8A5A2B"/>' +
      '<ellipse cx="68" cy="77" rx="10.5" ry="12" fill="#F0A860" stroke="#B0712E" stroke-width="1.8" transform="rotate(-28 68 77)"/>' +
      '<circle cx="68" cy="77" r="3.4" fill="#5B3A1E"/>' +
      '<path d="M70 62 L84 50" stroke="#FFF2D8" stroke-width="1.1"/>' +
      '<circle cx="64" cy="72" r="1.4" fill="#FFF7C2"/><circle cx="72" cy="82" r="1.4" fill="#FFF7C2"/>' +
    '</g>';
  }
  return '';
}
function mzPetWearLayer(wear) {
  if (!wear || wear === 'season') return '';
  if (wear === 'check') {
    return '<g class="mz-pet-wear mz-pet-check">' +
      '<g clip-path="url(#mzBodyClip)">' +
        '<path d="M9 83 Q50 74.5 91 83 L91 99 L9 99 Z" fill="#FFF9F0" stroke="#E6D6C2" stroke-width="1.3"/>' +
        '<path d="M9 83 Q50 74.5 91 83 L91 87 Q50 78.5 9 87 Z" fill="#FFD3E4"/>' +
        '<path d="M33 78 L67 78 L71 99 L29 99 Z" fill="#FFB7D2" stroke="#E4689B" stroke-width="1.3"/>' +
        '<path d="M36 78 L34 70 L39 70 L41.5 78 Z" fill="#FFB7D2" stroke="#E4689B" stroke-width="1.1"/>' +
        '<path d="M64 78 L66 70 L61 70 L58.5 78 Z" fill="#FFB7D2" stroke="#E4689B" stroke-width="1.1"/>' +
        '<g fill="#FFFFFF" opacity=".65"><rect x="34" y="82" width="5" height="5"/><rect x="44" y="82" width="5" height="5"/><rect x="54" y="82" width="5" height="5"/><rect x="64" y="82" width="5" height="5"/><rect x="39" y="89" width="5" height="5"/><rect x="49" y="89" width="5" height="5"/><rect x="59" y="89" width="5" height="5"/><rect x="34" y="94" width="5" height="4"/><rect x="44" y="94" width="5" height="4"/><rect x="54" y="94" width="5" height="4"/><rect x="64" y="94" width="5" height="4"/></g>' +
        '<circle cx="43" cy="80.5" r="1.7" fill="#FFE27A" stroke="#D99A1F" stroke-width=".7"/><circle cx="57" cy="80.5" r="1.7" fill="#FFE27A" stroke="#D99A1F" stroke-width=".7"/>' +
      '</g>' +
    '</g>';
  }
  if (wear === 'hoodie') {
    return '<g class="mz-pet-wear mz-pet-hoodie">' +
      '<g clip-path="url(#mzBodyClip)">' +
        '<path d="M7 84 Q50 75 93 84 L93 99 L7 99 Z" fill="#FFB877" stroke="#E08F49" stroke-width="1.6"/>' +
        '<path d="M7 84 Q50 75 93 84" stroke="#FFF1DC" stroke-width="2.4" fill="none"/>' +
        '<path d="M31 80 Q50 94 69 80 Q50 86 31 80 Z" fill="#FFD3A3" stroke="#E08F49" stroke-width="1.2"/>' +
        '<path d="M35 89 Q50 95 65 89 L63 97 Q50 100 37 97 Z" fill="#F5A55E" stroke="#E08F49" stroke-width="1.2"/>' +
        '<path d="M45 81 L45 88 M55 81 L55 88" stroke="#FFFFFF" stroke-width="1.8" stroke-linecap="round"/>' +
        '<circle cx="45" cy="88.6" r="1.3" fill="#fff"/><circle cx="55" cy="88.6" r="1.3" fill="#fff"/>' +
      '</g>' +
    '</g>';
  }
  if (wear === 'dress') {
    return '<g class="mz-pet-wear mz-pet-dress">' +
      '<g clip-path="url(#mzBodyClip)">' +
        '<path d="M14 82 Q50 75 86 82 L95 99 L5 99 Z" fill="#FFE9A8" stroke="#E0B94E" stroke-width="1.6"/>' +
        '<path d="M14 82 Q50 75 86 82" stroke="#FFFFFF" stroke-width="1.8" fill="none" opacity=".9"/>' +
        '<path d="M50 79 L41 83 Q45 89 50 88 Z" fill="#FFFFFF" stroke="#E0B94E" stroke-width="1.1"/>' +
        '<path d="M50 79 L59 83 Q55 89 50 88 Z" fill="#FFFFFF" stroke="#E0B94E" stroke-width="1.1"/>' +
        '<g transform="translate(25,91) scale(.9)">' + mzFlowerSVG() + '</g>' +
        '<g transform="translate(40,95) scale(.9)">' + mzFlowerSVG() + '</g>' +
        '<g transform="translate(58,94) scale(.9)">' + mzFlowerSVG() + '</g>' +
        '<g transform="translate(72,91) scale(.9)">' + mzFlowerSVG() + '</g>' +
      '</g>' +
    '</g>';
  }
  if (wear === 'blazer') {
    return '<g class="mz-pet-wear mz-pet-blazer">' +
      '<g clip-path="url(#mzBodyClip)">' +
        '<path d="M8 84 Q50 75 92 84 L92 99 L8 99 Z" fill="#3B4A7A" stroke="#2A355C" stroke-width="1.6"/>' +
        '<path d="M8 84 Q50 75 92 84" stroke="#5B6DA8" stroke-width="1.6" fill="none"/>' +
        '<path d="M39 78 L50 88 L61 78 L56 76 L50 82 L44 76 Z" fill="#FFFFFF"/>' +
        '<path d="M50 82 L46.5 86 L50 91 L53.5 86 Z" fill="#E2574C"/>' +
        '<path d="M39 78 L33 92 M61 78 L67 92" stroke="#2A355C" stroke-width="1.5" fill="none"/>' +
        '<circle cx="50" cy="93" r="1.5" fill="#FFE27A"/>' +
      '</g>' +
    '</g>';
  }
  if (wear === 'wizard') {
    return '<g class="mz-pet-wear mz-pet-wizard">' +
      '<g clip-path="url(#mzBodyClip)">' +
        '<path d="M-2 42 C10 42 22 47 30 54 C22 64 20 80 32 99 L-2 99 Z" fill="url(#gPetWizardCloak)"/>' +
        '<path d="M102 42 C90 42 78 47 70 54 C78 64 80 80 68 99 L102 99 Z" fill="url(#gPetWizardCloak)"/>' +
        '<path d="M-2 42 C10 42 22 47 30 54" stroke="#FFE27A" stroke-width="2.4" fill="none"/>' +
        '<path d="M102 42 C90 42 78 47 70 54" stroke="#FFE27A" stroke-width="2.4" fill="none"/>' +
        '<path d="' + petStarPath(7, 64, 5.4) + '" fill="#FFE27A"/>' +
        '<path d="' + petStarPath(92, 66, 5.2) + '" fill="#FFE27A"/>' +
        '<path d="' + petStarPath(9, 82, 3.6) + '" fill="#FFF2A8"/>' +
        '<path d="' + petStarPath(90, 86, 3.6) + '" fill="#FFF2A8"/>' +
        '<path d="M40 79 L50 89 L60 79 L55 77 L50 83 L45 77 Z" fill="#7C5CD6" stroke="#FFE27A" stroke-width="1.2"/>' +
      '</g>' +
    '</g>';
  }
  if (wear === 'space') {
    return '<g class="mz-pet-wear mz-pet-space">' +
      '<g clip-path="url(#mzBodyClip)">' +
        '<path d="M8 83 Q50 75 92 83 L92 99 L8 99 Z" fill="#F4F7FF" stroke="#B8C3E0" stroke-width="1.6"/>' +
        '<path d="M8 88 Q50 80 92 88" stroke="#FF8A4C" stroke-width="2.6" fill="none"/>' +
        '<path d="M8 94 Q50 86 92 94" stroke="#5B8FF0" stroke-width="2" fill="none" opacity=".8"/>' +
        '<rect x="39" y="83" width="22" height="12" rx="4" fill="#DCE6FF" stroke="#8FA3D6" stroke-width="1.3"/>' +
        '<circle cx="45" cy="89" r="2" fill="#FF6B6B"/><circle cx="51" cy="89" r="2" fill="#FFD65C"/><rect x="55" y="87" width="4" height="4" rx="1" fill="#5B8FF0"/>' +
        '<path d="M33 78 L40 83 M67 78 L60 83" stroke="#B8C3E0" stroke-width="2.4" fill="none"/>' +
        '<circle cx="50" cy="60" r="17" fill="none" stroke="#C9D6F2" stroke-width="2.6" opacity=".6"/>' +
      '</g>' +
    '</g>';
  }
  if (wear === 'royal') {
    return '<g class="mz-pet-wear mz-pet-royal">' +
      '<g clip-path="url(#mzBodyClip)">' +
        '<path d="M-2 42 C10 42 22 47 30 54 C22 64 20 80 32 99 L-2 99 Z" fill="url(#gPetRoyalCloak)"/>' +
        '<path d="M102 42 C90 42 78 47 70 54 C78 64 80 80 68 99 L102 99 Z" fill="url(#gPetRoyalCloak)"/>' +
        '<path d="M-2 42 C10 42 22 47 30 54" stroke="#FFFFFF" stroke-width="5" fill="none" stroke-linecap="round"/>' +
        '<path d="M102 42 C90 42 78 47 70 54" stroke="#FFFFFF" stroke-width="5" fill="none" stroke-linecap="round"/>' +
        '<path d="M30 54 C22 64 20 80 32 99" stroke="#FFFFFF" stroke-width="4.4" fill="none" stroke-linecap="round"/>' +
        '<path d="M70 54 C78 64 80 80 68 99" stroke="#FFFFFF" stroke-width="4.4" fill="none" stroke-linecap="round"/>' +
        '<path d="' + petStarPath(8, 65, 5.4) + '" fill="#B3223A"/>' +
        '<path d="' + petStarPath(91, 69, 5.2) + '" fill="#B3223A"/>' +
      '</g>' +
    '</g>';
  }
  if (wear === 'knit') {
    return '<g class="mz-pet-wear mz-pet-knit">' +
      '<g clip-path="url(#mzBodyClip)">' +
        '<path d="M8 82 Q50 73 92 82 L92 99 L8 99 Z" fill="#CDEBFF" stroke="#8FBDE6" stroke-width="1.6"/>' +
        '<path d="M8 82 Q50 73 92 82" stroke="#FFFFFF" stroke-width="2.2" fill="none"/>' +
        '<path d="M15 86 l3 5 3 -5 M25 85 l3 5 3 -5 M35 84 l3 5 3 -5 M45 83.5 l3 5 3 -5 M55 83.5 l3 5 3 -5 M65 84 l3 5 3 -5 M75 85 l3 5 3 -5 M85 86 l3 5 3 -5" stroke="#8FBDE6" stroke-width="1.6" fill="none" stroke-linecap="round"/>' +
        '<path d="M30 79 Q50 92 70 79 Q50 85 30 79 Z" fill="#E4F3FF" stroke="#8FBDE6" stroke-width="1.2"/>' +
      '</g>' +
    '</g>';
  }
  if (wear === 'sport') {
    return '<g class="mz-pet-wear mz-pet-sport">' +
      '<g clip-path="url(#mzBodyClip)">' +
        '<path d="M8 84 Q50 75 92 84 L92 99 L8 99 Z" fill="#FFFFFF" stroke="#B8C3E0" stroke-width="1.6"/>' +
        '<path d="M8 86 Q50 77 92 86" stroke="#FF8A4C" stroke-width="2.4" fill="none"/>' +
        '<path d="M8 93 Q50 84 92 93" stroke="#5B8FF0" stroke-width="2.2" fill="none"/>' +
        '<text x="50" y="92.5" text-anchor="middle" font-size="11" font-weight="800" fill="#3B4A7A" font-family="Arial, sans-serif">7</text>' +
        '<path d="M33 78 L43 84 L38 86 Z M67 78 L57 84 L62 86 Z" fill="#FF8A4C"/>' +
      '</g>' +
    '</g>';
  }
  if (wear === 'raincoat') {
    return '<g class="mz-pet-wear mz-pet-raincoat">' +
      '<g clip-path="url(#mzBodyClip)">' +
        '<path d="M6 80 Q50 70 94 80 L94 99 L6 99 Z" fill="#FFD65C" stroke="#D9A82E" stroke-width="1.7"/>' +
        '<path d="M50 74 L42 82 Q46 87 50 86 Z M50 74 L58 82 Q54 87 50 86 Z" fill="#FFE99A" stroke="#D9A82E" stroke-width="1.1"/>' +
        '<path d="M44 86 v3 M50 86 v3 M56 86 v3" stroke="#B8861B" stroke-width="2.2" stroke-linecap="round"/>' +
        '<path d="M12 84 Q50 76 88 84" stroke="#FFEA9C" stroke-width="1.6" fill="none" stroke-dasharray="3 3"/>' +
      '</g>' +
    '</g>';
  }
  if (wear === 'pajama') {
    return '<g class="mz-pet-wear mz-pet-pajama">' +
      '<g clip-path="url(#mzBodyClip)">' +
        '<path d="M8 83 Q50 74 92 83 L92 99 L8 99 Z" fill="#4B4F9E" stroke="#34387A" stroke-width="1.6"/>' +
        '<path d="M8 83 Q50 74 92 83" stroke="#FFF2A8" stroke-width="2" fill="none"/>' +
        '<path d="' + petStarPath(20, 90, 3.4) + '" fill="#FFE27A"/>' +
        '<path d="' + petStarPath(36, 86, 2.6) + '" fill="#FFF2A8"/>' +
        '<path d="' + petStarPath(52, 93, 3.2) + '" fill="#FFE27A"/>' +
        '<path d="' + petStarPath(68, 87, 2.6) + '" fill="#FFF2A8"/>' +
        '<path d="' + petStarPath(82, 92, 3.4) + '" fill="#FFE27A"/>' +
        '<path d="M44 84 v3 M56 84 v3" stroke="#FFE27A" stroke-width="1.6" stroke-linecap="round"/>' +
      '</g>' +
    '</g>';
  }
  if (wear === 'stripe') {
    return '<g class="mz-pet-wear mz-pet-stripe">' +
      '<g clip-path="url(#mzBodyClip)">' +
        '<path d="M8 82 Q50 73 92 82 L92 99 L8 99 Z" fill="#FFFFFF" stroke="#C9D0E8" stroke-width="1.5"/>' +
        '<path d="M8 85 Q50 76 92 85 M8 91 Q50 82 92 91 M8 97 Q50 88 92 97" stroke="#FF7F9E" stroke-width="2.6" fill="none"/>' +
        '<path d="M38 78 Q50 85 62 78" stroke="#C9D0E8" stroke-width="2" fill="none"/>' +
      '</g>' +
    '</g>';
  }
  if (wear === 'explorer') {
    return '<g class="mz-pet-wear mz-pet-explorer">' +
      '<g clip-path="url(#mzBodyClip)">' +
        '<path d="M12 82 Q50 74 88 82 L88 96 Q50 102 12 96 Z" fill="#C9A46B" stroke="#8F6A3A" stroke-width="1.7"/>' +
        '<path d="M50 77 L50 98" stroke="#8F6A3A" stroke-width="1.5"/>' +
        '<rect x="24" y="86" width="14" height="9" rx="2" fill="#E4C98F" stroke="#8F6A3A" stroke-width="1.1"/>' +
        '<rect x="62" y="86" width="14" height="9" rx="2" fill="#E4C98F" stroke="#8F6A3A" stroke-width="1.1"/>' +
        '<circle cx="50" cy="86" r="1.6" fill="#FFE27A"/><circle cx="50" cy="92" r="1.6" fill="#FFE27A"/>' +
      '</g>' +
    '</g>';
  }
  if (wear === 'princess') {
    return '<g class="mz-pet-wear mz-pet-princess">' +
      '<g clip-path="url(#mzBodyClip)">' +
        '<path d="M16 80 Q50 73 84 80 L97 99 L3 99 Z" fill="#FFC2E2" stroke="#E4689B" stroke-width="1.7"/>' +
        '<path d="M16 80 Q50 73 84 80" stroke="#FFFFFF" stroke-width="2.2" fill="none"/>' +
        '<path d="M50 80 L42 84 Q46 92 50 91 Z M50 80 L58 84 Q54 92 50 91 Z" fill="#FFFFFF" stroke="#E4689B" stroke-width="1.1"/>' +
        '<path d="M20 88 Q50 82 80 88" stroke="#FFF0F8" stroke-width="1.8" fill="none" stroke-dasharray="4 3"/>' +
        '<path d="' + petStarPath(26, 94, 3.2) + '" fill="#FFE27A"/>' +
        '<path d="' + petStarPath(74, 94, 3.2) + '" fill="#FFE27A"/>' +
        '<circle cx="50" cy="85" r="2.6" fill="#FF7EA8" stroke="#D94F88" stroke-width=".9"/>' +
      '</g>' +
    '</g>';
  }
  return '';
}

/* =========================================================
   산책길 모찌 계절 의상 · 시간대 소품 레이어 (viewBox 0 0 100 112)
   ========================================================= */
function mzFlowerSVG() {
  let p = '';
  for (let i = 0; i < 5; i++) {
    const a = (-90 + i * 72) * Math.PI / 180;
    const px = (Math.cos(a) * 2.9).toFixed(2), py = (Math.sin(a) * 2.9).toFixed(2);
    p += '<ellipse cx="' + px + '" cy="' + py + '" rx="2.5" ry="1.9" fill="#FFB1D0" stroke="#EE7FAD" stroke-width=".7" transform="rotate(' + (i * 72) + ' ' + px + ' ' + py + ')"/>';
  }
  return p + '<circle cx="0" cy="0" r="1.9" fill="#FFE27A" stroke="#E3A93A" stroke-width=".7"/>';
}
function mzSeasonLayer(season) {
  if (season === 'spring') {
    return '<g class="mz-outfit mz-season-spring">' +
      '<g clip-path="url(#mzBodyClip)">' +
        '<path d="M11 83 Q50 74.5 89 83 L89 97 L11 97 Z" fill="url(#gSpringShirt)"/>' +
        '<path d="M11 84 Q50 75.5 89 84" stroke="#FFFFFF" stroke-width="1.5" fill="none" opacity=".85"/>' +
        '<path d="M50 77 L37 82.5 Q42.5 89.5 50 87.5 Z" fill="#FFFFFF" stroke="#EFB6D0" stroke-width="1.4" stroke-linejoin="round"/>' +
        '<path d="M50 77 L63 82.5 Q57.5 89.5 50 87.5 Z" fill="#FFFFFF" stroke="#EFB6D0" stroke-width="1.4" stroke-linejoin="round"/>' +
        '<circle cx="50" cy="84.2" r="1.8" fill="#FFD66B" stroke="#E3A93A" stroke-width=".8"/>' +
      '</g>' +
      '<g class="mz-flower" transform="translate(24.5,40.5)">' + mzFlowerSVG() + '</g>' +
    '</g>';
  }
  if (season === 'summer') {
    return '<g class="mz-outfit mz-season-summer">' +
      '<g clip-path="url(#mzBodyClip)">' +
        '<path d="M10 83 Q50 74.5 90 83 L90 97 L10 97 Z" fill="url(#gSummerShirt)"/>' +
        '<path d="M10 86.5 Q50 78 90 86.5" stroke="#FFFFFF" stroke-width="2.8" fill="none" opacity=".9"/>' +
        '<path d="M10 91 Q50 82.5 90 91" stroke="#FFFFFF" stroke-width="2.8" fill="none" opacity=".9"/>' +
        '<path d="M38 80 Q50 87 62 80" stroke="#FFFFFF" stroke-width="2.4" fill="none" stroke-linecap="round"/>' +
      '</g>' +
    '</g>';
  }
  if (season === 'autumn') {
    return '<g class="mz-outfit mz-season-autumn">' +
      '<g clip-path="url(#mzBodyClip)">' +
        '<path d="M11 83 Q50 75 89 83 L89 97 L11 97 Z" fill="url(#gAutumnKnit)"/>' +
        '<g stroke="#8F6238" stroke-width="1.1" opacity=".36" stroke-linecap="round">' +
          '<path d="M19 81.6 L18 95"/><path d="M26 80.2 L25.5 95"/><path d="M33 79.2 L33 95"/><path d="M40 78.6 L40 95"/><path d="M50 78.2 L50 95"/><path d="M60 78.6 L60 95"/><path d="M67 79.2 L67 95"/><path d="M74 80.2 L74.5 95"/><path d="M81 81.6 L82 95"/>' +
        '</g>' +
        '<path d="M40 79.5 L50 88.5 L60 79.5" stroke="#F7DFB8" stroke-width="2.2" fill="none" stroke-linejoin="round" stroke-linecap="round"/>' +
        '<path d="M11 83.6 Q50 75.6 89 83.6" stroke="#F7DFB8" stroke-width="1.8" fill="none" opacity=".9"/>' +
      '</g>' +
    '</g>';
  }
  if (season === 'winter') {
    return '<g class="mz-outfit mz-season-winter">' +
      '<g clip-path="url(#mzBodyClip)">' +
        '<path d="M9 84 Q50 77 91 84 L91 98 L9 98 Z" fill="url(#gWinterCoat)"/>' +
        '<path d="M9 84.6 Q50 77.6 91 84.6" stroke="#FFFFFF" stroke-width="2.6" fill="none" opacity=".95" stroke-linecap="round"/>' +
        '<path d="M45 87 L45 95" stroke="#5C7FC0" stroke-width="1.2" opacity=".55"/>' +
        '<path d="M13 80 Q50 72.8 87 80 L87 89 Q50 81.8 13 89 Z" fill="url(#gScarf)" stroke="#C24444" stroke-width="1.2" stroke-linejoin="round"/>' +
        '<g clip-path="url(#mzScarfClip)" stroke="#FFF3DE" stroke-width="3.2" opacity=".94"><path d="M27.5 74 L27.5 92"/><path d="M50 72 L50 90"/><path d="M72.5 74 L72.5 92"/></g>' +
        '<path d="M13 80 Q50 72.8 87 80" stroke="#B33C3C" stroke-width="1.1" fill="none" opacity=".5"/>' +
        '<path d="M13 89 Q50 81.8 87 89" stroke="#B33C3C" stroke-width="1.1" fill="none" opacity=".5"/>' +
      '</g>' +
      '<path d="M63 79 C71 81 75 87 73.5 93 L65.5 92 C67 87.5 66 83.5 60.5 81 Z" fill="url(#gScarf)" stroke="#C24444" stroke-width="1.3" stroke-linejoin="round"/>' +
      '<path d="M65.5 88 L72.5 89" stroke="#FFF3DE" stroke-width="1.8" opacity=".9" stroke-linecap="round"/>' +
      '<g stroke="#D25656" stroke-width="1.3" stroke-linecap="round"><path d="M66 92.6 L65.6 96"/><path d="M69 92.8 L69 96.2"/><path d="M72 93 L72.6 96.2"/></g>' +
    '</g>';
  }
  return '';
}
/* 저녁/밤: 따뜻한 겉옷(가디건·망토)을 양옆에 둘러입음 */
function mzEveningLayer() {
  return '<g class="mz-outfit mz-evening-cloak">' +
    '<g clip-path="url(#mzBodyClip)">' +
      '<path d="M-2 42 C10 42 22 47 30 54 C22 64 20 80 32 99 L-2 99 Z" fill="url(#gNightCloak)"/>' +
      '<path d="M102 42 C90 42 78 47 70 54 C78 64 80 80 68 99 L102 99 Z" fill="url(#gNightCloak)"/>' +
      '<path d="M-2 42 C10 42 22 47 30 54" stroke="#FFE7C6" stroke-width="2.4" fill="none" opacity=".85"/>' +
      '<path d="M102 42 C90 42 78 47 70 54" stroke="#FFE7C6" stroke-width="2.4" fill="none" opacity=".85"/>' +
      '<path d="M30 54 C22 64 20 80 32 99" stroke="#FFF3E2" stroke-width="3.2" fill="none" stroke-linecap="round"/>' +
      '<path d="M70 54 C78 64 80 80 68 99" stroke="#FFF3E2" stroke-width="3.2" fill="none" stroke-linecap="round"/>' +
      '<g stroke="#B8533A" stroke-width="1" opacity=".28"><path d="M10 58 L8 96"/><path d="M17 60 L15 96"/><path d="M90 58 L92 96"/><path d="M83 60 L85 96"/></g>' +
    '</g>' +
  '</g>';
}
/* 아침: 선글라스 */
function mzSunglassLayer() {
  return '<g class="mz-outfit mz-sunglass">' +
    '<path d="M28.5 54 L18 51.5" stroke="#2B2547" stroke-width="2.2" stroke-linecap="round"/>' +
    '<path d="M71.5 54 L82 51.5" stroke="#2B2547" stroke-width="2.2" stroke-linecap="round"/>' +
    '<rect x="28.5" y="50.5" width="19" height="13" rx="6" fill="url(#gSunglass)" stroke="#2B2547" stroke-width="1.8"/>' +
    '<rect x="52.5" y="50.5" width="19" height="13" rx="6" fill="url(#gSunglass)" stroke="#2B2547" stroke-width="1.8"/>' +
    '<path d="M47.5 54.5 Q50 52.6 52.5 54.5" stroke="#2B2547" stroke-width="2" fill="none" stroke-linecap="round"/>' +
    '<path d="M32.5 55.5 L37 52.8" stroke="#FFFFFF" stroke-width="1.7" opacity=".7" stroke-linecap="round"/>' +
    '<path d="M56.5 55.5 L61 52.8" stroke="#FFFFFF" stroke-width="1.7" opacity=".7" stroke-linecap="round"/>' +
  '</g>';
}
/* 점심/오후: 챙 넓은 모자 */
function mzHatLayer() {
  return '<g class="mz-outfit mz-hat">' +
    '<ellipse cx="50" cy="38" rx="28" ry="4.5" fill="#5B3E8C" opacity=".14"/>' +
    '<ellipse cx="50" cy="34" rx="37" ry="7" fill="url(#gHatBrim)" stroke="#D9A85A" stroke-width="1.4"/>' +
    '<path d="M22 34.5 Q50 42.5 78 34.5" stroke="#FFF7DC" stroke-width="1.4" fill="none" opacity=".7" stroke-linecap="round"/>' +
    '<path d="M26 34 C26 25 34 19.5 50 19.5 C66 19.5 74 25 74 34 Z" fill="url(#gHatCrown)" stroke="#D9A85A" stroke-width="1.4" stroke-linejoin="round"/>' +
    '<path d="M27.3 34 L27.3 30.4 Q50 28.2 72.7 30.4 L72.7 34 Z" fill="#E8748E"/>' +
    '<ellipse cx="67.5" cy="31.6" rx="3.2" ry="2.2" fill="#FF9DB3" stroke="#D95E7B" stroke-width=".8" transform="rotate(-18 67.5 31.6)"/>' +
    '<ellipse cx="76.5" cy="31.6" rx="3.2" ry="2.2" fill="#FF9DB3" stroke="#D95E7B" stroke-width=".8" transform="rotate(18 76.5 31.6)"/>' +
    '<circle cx="72" cy="31.6" r="1.9" fill="#FFC0CE" stroke="#D95E7B" stroke-width=".8"/>' +
  '</g>';
}

function miniMozzi(cls) {
  return mozziSVG({ cls: cls || 'mini-mozzi', armCls: 'mz-arm-static', sproutCls: 'mz-sprout-soft' });
}

function petReactFresh() { return !!(PET.reaction && (Date.now() - PET.reaction.at) < 1600); }

function petBgArtHTML(id) {
  if (id === 'tent') return '<svg viewBox="0 0 80 60" aria-hidden="true"><path d="M8 56 L40 8 L72 56 Z" fill="#FFB27A" stroke="#D98545" stroke-width="2.5" stroke-linejoin="round"/><path d="M40 8 L72 56 L40 56 Z" fill="#FFC99B"/><path d="M30 56 L40 36 L50 56 Z" fill="#B4572C"/><path d="M40 8 L40 2" stroke="#8A6B4A" stroke-width="2.5"/><path d="M40 2 L50 5 L40 8 Z" fill="#FF6F91"/></svg>';
  if (id === 'house') return '<svg viewBox="0 0 80 84" aria-hidden="true"><rect x="12" y="34" width="56" height="46" rx="4" fill="#F2D3B4" stroke="#B98C63" stroke-width="2.5"/><path d="M6 38 L40 8 L74 38 Z" fill="#E8836B" stroke="#B4533D" stroke-width="2.5" stroke-linejoin="round"/><rect x="20" y="46" width="14" height="14" rx="2" fill="#9ED4F5" stroke="#5C9BC7" stroke-width="1.8"/><rect x="46" y="46" width="14" height="14" rx="2" fill="#9ED4F5" stroke="#5C9BC7" stroke-width="1.8"/><rect x="34" y="60" width="14" height="20" rx="2" fill="#C98A5A" stroke="#8B5C36" stroke-width="1.8"/><rect x="52" y="16" width="9" height="16" rx="2" fill="#C9856A" stroke="#9A5A45" stroke-width="1.8"/></svg>';
  if (id === 'bike') return '<svg viewBox="0 0 80 54" aria-hidden="true"><circle cx="18" cy="36" r="13" fill="none" stroke="#5B4FD6" stroke-width="3.4"/><circle cx="62" cy="36" r="13" fill="none" stroke="#5B4FD6" stroke-width="3.4"/><path d="M18 36 L34 16 L56 16 L62 36 M34 16 L44 36 L18 36 M56 16 L50 8 L58 8" stroke="#FF7FA8" stroke-width="3.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/><circle cx="44" cy="36" r="4" fill="#FFD65C"/></svg>';
  if (id === 'lamp') return '<svg viewBox="0 0 44 92" aria-hidden="true"><circle cx="22" cy="18" r="17" fill="#FFE27A" opacity=".3"/><rect x="19" y="26" width="6" height="62" rx="3" fill="#7A6AA8"/><path d="M8 90 H36" stroke="#7A6AA8" stroke-width="5" stroke-linecap="round"/><path d="M10 26 H34 L38 10 H6 Z" fill="#FFF2A8" stroke="#E0A82E" stroke-width="2.2" stroke-linejoin="round"/><path d="M6 10 H38" stroke="#E0A82E" stroke-width="3" stroke-linecap="round"/></svg>';
  if (id === 'cat') return '<svg viewBox="0 0 48 44" aria-hidden="true"><ellipse cx="24" cy="28" rx="16" ry="13" fill="#FFF3E2" stroke="#D9B48A" stroke-width="2.2"/><path d="M10 19 L8 7 L18 14 Z" fill="#FFF3E2" stroke="#D9B48A" stroke-width="2.2" stroke-linejoin="round"/><path d="M38 19 L40 7 L30 14 Z" fill="#FFF3E2" stroke="#D9B48A" stroke-width="2.2" stroke-linejoin="round"/><circle cx="18" cy="26" r="2" fill="#4A3A3D"/><circle cx="30" cy="26" r="2" fill="#4A3A3D"/><path d="M21 31 Q24 33.4 27 31" stroke="#4A3A3D" stroke-width="1.8" fill="none" stroke-linecap="round"/><ellipse cx="13" cy="30" rx="2.6" ry="1.6" fill="#FFB1C8" opacity=".8"/><ellipse cx="35" cy="30" rx="2.6" ry="1.6" fill="#FFB1C8" opacity=".8"/></svg>';
  if (id === 'sakura') return '<svg viewBox="0 0 80 90" aria-hidden="true"><path d="M36 88 Q38 62 40 48 L44 48 Q46 66 48 88 Z" fill="#9A6B4A" stroke="#6F4A30" stroke-width="2"/><path d="M40 52 L24 38 M42 50 L58 38" stroke="#6F4A30" stroke-width="3.4" stroke-linecap="round"/><circle cx="26" cy="34" r="15" fill="#FFC2DA" stroke="#F08FB8" stroke-width="2"/><circle cx="54" cy="32" r="16" fill="#FFD0E4" stroke="#F08FB8" stroke-width="2"/><circle cx="40" cy="22" r="15" fill="#FFB7D4" stroke="#F08FB8" stroke-width="2"/><circle cx="30" cy="30" r="1.8" fill="#fff"/><circle cx="50" cy="24" r="1.8" fill="#fff"/><circle cx="44" cy="38" r="1.6" fill="#fff"/></svg>';
  if (id === 'rainbow') return '<svg viewBox="0 0 96 56" aria-hidden="true"><path d="M8 54 A40 40 0 0 1 88 54" fill="none" stroke="#FF8A8A" stroke-width="6"/><path d="M14 54 A34 34 0 0 1 82 54" fill="none" stroke="#FFC46B" stroke-width="6"/><path d="M20 54 A28 28 0 0 1 76 54" fill="none" stroke="#FFE27A" stroke-width="6"/><path d="M26 54 A22 22 0 0 1 70 54" fill="none" stroke="#8CD8A8" stroke-width="6"/><path d="M32 54 A16 16 0 0 1 64 54" fill="none" stroke="#8FCBFF" stroke-width="6"/><path d="M38 54 A10 10 0 0 1 58 54" fill="none" stroke="#B8A4F0" stroke-width="6"/></svg>';
  if (id === 'campfire') return '<svg viewBox="0 0 60 60" aria-hidden="true"><path d="M14 50 L46 56 M46 50 L14 56" stroke="#8A5A2B" stroke-width="5" stroke-linecap="round"/><path d="M30 8 Q42 22 38 34 Q42 44 30 48 Q18 44 22 34 Q18 22 30 8 Z" fill="#FF8A4C" stroke="#E05A1E" stroke-width="2"/><path d="M30 22 Q36 32 34 38 Q34 44 30 46 Q24 44 26 38 Q26 30 30 22 Z" fill="#FFE27A"/><circle cx="18" cy="20" r="1.8" fill="#FFD65C"/><circle cx="44" cy="14" r="1.6" fill="#FFD65C"/></svg>';
  if (id === 'picnic') return '<svg viewBox="0 0 96 40" aria-hidden="true"><path d="M6 30 L30 12 L90 12 L66 30 Z" fill="#FFE0E8" stroke="#E8A0B8" stroke-width="2" stroke-linejoin="round"/><path d="M18 30 L42 12 M32 30 L56 12 M46 30 L70 12 M60 30 L84 12" stroke="#FFFFFF" stroke-width="2" opacity=".85"/><path d="M22 30 L8 38 L84 38 L90 30 Z" fill="#FFC2D4" stroke="#E8A0B8" stroke-width="2" stroke-linejoin="round"/><rect x="48" y="6" width="16" height="11" rx="3" fill="#E0A860" stroke="#A8791B" stroke-width="1.8"/><path d="M48 10 h16" stroke="#A8791B" stroke-width="1.6"/></svg>';
  if (id === 'snowman') return '<svg viewBox="0 0 50 76" aria-hidden="true"><ellipse cx="25" cy="58" rx="17" ry="15" fill="#FFFFFF" stroke="#B8CBE8" stroke-width="2"/><circle cx="25" cy="30" r="12.5" fill="#FFFFFF" stroke="#B8CBE8" stroke-width="2"/><path d="M12 24 L25 6 L38 24 Z" fill="#5B8FF0" stroke="#3B6AD0" stroke-width="1.8" stroke-linejoin="round"/><circle cx="20.5" cy="29" r="1.6" fill="#3B4A7A"/><circle cx="29.5" cy="29" r="1.6" fill="#3B4A7A"/><path d="M25 32 L31 35 L25 36 Z" fill="#FF8A4C"/><circle cx="25" cy="52" r="1.8" fill="#3B4A7A"/><circle cx="25" cy="60" r="1.8" fill="#3B4A7A"/><path d="M8 40 L24 44" stroke="#8A6A4A" stroke-width="2.4" stroke-linecap="round"/><path d="M42 40 L26 44" stroke="#8A6A4A" stroke-width="2.4" stroke-linecap="round"/><path d="M18 22 h14" stroke="#E2574C" stroke-width="3" stroke-linecap="round"/></svg>';
  return '';
}

/* ---------- 비밀 보물상자 (열기 전엔 내용 비밀 · 열면 짜잔! 공개 모달) ---------- */

function petFriendSVG(id, cls) {
  const o = '<svg viewBox="0 0 64 64" class="pp-svg' + (cls ? ' ' + cls : '') + '" aria-hidden="true" focusable="false">';
  if (id === 'shiba') return o +
    '<ellipse cx="32" cy="59" rx="15" ry="3.2" fill="#3A2A24" opacity=".14"/>' +
    '<path d="M45 49 q10 2 12 -6 q1.6 -6 -4.5 -7 q-5 -.8 -6 4 q-.8 3.2 2.6 3.6" fill="none" stroke="#E0964E" stroke-width="6" stroke-linecap="round"/>' +
    '<path d="M45.6 49 q10 2 11.6 -6 q1.4 -5.4 -4 -6.4" fill="none" stroke="#F6C384" stroke-width="2.2" stroke-linecap="round" opacity=".85"/>' +
    '<ellipse cx="32" cy="48" rx="14" ry="11.5" fill="#EDA75F"/>' +
    '<ellipse cx="32" cy="50.5" rx="8" ry="7.5" fill="#FFF4E3"/>' +
    '<ellipse cx="25.5" cy="56.6" rx="4.6" ry="3" fill="#FFF4E3" stroke="#E5B78D" stroke-width=".8"/>' +
    '<ellipse cx="38.5" cy="56.6" rx="4.6" ry="3" fill="#FFF4E3" stroke="#E5B78D" stroke-width=".8"/>' +
    '<path d="M17.5 24 L14.6 8.4 Q14.2 6.4 16.2 7.2 L29 14.2 Z" fill="#E79E55" stroke="#C9803B" stroke-width="1.5" stroke-linejoin="round"/>' +
    '<path d="M46.5 24 L49.4 8.4 Q49.8 6.4 47.8 7.2 L35 14.2 Z" fill="#E79E55" stroke="#C9803B" stroke-width="1.5" stroke-linejoin="round"/>' +
    '<path d="M19 20 L18 11.8 L25.6 15.6 Z" fill="#FFD7D9"/><path d="M45 20 L46 11.8 L38.4 15.6 Z" fill="#FFD7D9"/>' +
    '<circle cx="32" cy="31" r="16" fill="#F2AF66"/>' +
    '<path d="M17 33 Q22 31 25 34.5 Q27 39 22.5 41.6 Q17.6 41 16.6 36.4 Z" fill="#FFF4E3"/>' +
    '<path d="M47 33 Q42 31 39 34.5 Q37 39 41.5 41.6 Q46.4 41 47.4 36.4 Z" fill="#FFF4E3"/>' +
    '<ellipse cx="32" cy="36.6" rx="8.6" ry="6.8" fill="#FFF4E3"/>' +
    '<ellipse cx="25.6" cy="24.4" rx="2.5" ry="1.7" fill="#FFF1DC"/><ellipse cx="38.4" cy="24.4" rx="2.5" ry="1.7" fill="#FFF1DC"/>' +
    '<circle cx="25.6" cy="30.4" r="2.7" fill="#3A2A24"/><circle cx="26.5" cy="29.4" r=".95" fill="#fff"/>' +
    '<circle cx="38.4" cy="30.4" r="2.7" fill="#3A2A24"/><circle cx="39.3" cy="29.4" r=".95" fill="#fff"/>' +
    '<ellipse cx="32" cy="34.8" rx="2.3" ry="1.7" fill="#3A2A24"/>' +
    '<path d="M32 36.6 q-2.6 2.6 -5 .2 M32 36.6 q2.6 2.6 5 .2" fill="none" stroke="#3A2A24" stroke-width="1.35" stroke-linecap="round"/>' +
    '<ellipse cx="20.2" cy="35.6" rx="3" ry="1.9" fill="#FF9DB5" opacity=".62"/><ellipse cx="43.8" cy="35.6" rx="3" ry="1.9" fill="#FF9DB5" opacity=".62"/>' +
  '</svg>';
  if (id === 'cat') return o +
    '<ellipse cx="32" cy="59" rx="15" ry="3.2" fill="#3A2A24" opacity=".12"/>' +
    '<path d="M45 50 q11 1.5 11.4 -7.5 q.2 -5.4 -4.6 -5.6" fill="none" stroke="#F3B04E" stroke-width="5.6" stroke-linecap="round"/>' +
    '<path d="M51.5 43.5 l3.6 1.6 M52.6 38.2 l3.4 .4" stroke="#D98A2B" stroke-width="2.2" stroke-linecap="round"/>' +
    '<ellipse cx="32" cy="48" rx="13.4" ry="11.4" fill="#F7B954"/>' +
    '<ellipse cx="32" cy="50.6" rx="7.6" ry="7.2" fill="#FFF7E6"/>' +
    '<ellipse cx="25.8" cy="56.5" rx="4.4" ry="3" fill="#FFF7E6" stroke="#E8C79A" stroke-width=".8"/>' +
    '<ellipse cx="38.2" cy="56.5" rx="4.4" ry="3" fill="#FFF7E6" stroke="#E8C79A" stroke-width=".8"/>' +
    '<path d="M17.4 24 L13.8 9.4 Q13.4 7.2 15.4 8 L28.6 14.6 Z" fill="#F5B24C" stroke="#D18B2E" stroke-width="1.5" stroke-linejoin="round"/>' +
    '<path d="M46.6 24 L50.2 9.4 Q50.6 7.2 48.6 8 L35.4 14.6 Z" fill="#F5B24C" stroke="#D18B2E" stroke-width="1.5" stroke-linejoin="round"/>' +
    '<path d="M18.8 19.6 L17.8 12.4 L25.2 15.8 Z" fill="#FFD2D8"/><path d="M45.2 19.6 L46.2 12.4 L38.8 15.8 Z" fill="#FFD2D8"/>' +
    '<circle cx="32" cy="31" r="16" fill="#F8BC5B"/>' +
    '<path d="M28.2 18.6 l.7 4.6 M32 16.8 l0 5.4 M35.8 18.6 l-.7 4.6" stroke="#D98A2B" stroke-width="2.1" stroke-linecap="round"/>' +
    '<path d="M16.6 30.4 l3.8 .4 M17.4 34.4 l3.6 .9 M47.4 30.4 l-3.8 .4 M46.6 34.4 l-3.6 .9" stroke="#D98A2B" stroke-width="1.8" stroke-linecap="round"/>' +
    '<ellipse cx="32" cy="37" rx="8.4" ry="6.4" fill="#FFF7E6"/>' +
    '<circle cx="25.4" cy="30.4" r="2.8" fill="#3A2A24"/><circle cx="26.3" cy="29.3" r="1" fill="#fff"/>' +
    '<circle cx="38.6" cy="30.4" r="2.8" fill="#3A2A24"/><circle cx="39.5" cy="29.3" r="1" fill="#fff"/>' +
    '<path d="M30.2 34.6 L33.8 34.6 L32 36.7 Z" fill="#FF8FA8" stroke="#E56E8C" stroke-width=".7" stroke-linejoin="round"/>' +
    '<path d="M32 36.8 q-2.4 2.4 -4.6 .4 M32 36.8 q2.4 2.4 4.6 .4" fill="none" stroke="#3A2A24" stroke-width="1.3" stroke-linecap="round"/>' +
    '<path d="M10.6 32.6 L17 34 M10.4 37.2 L16.8 36.6 M53.4 32.6 L47 34 M53.6 37.2 L47.2 36.6" stroke="#FFF7E6" stroke-width="1.5" stroke-linecap="round" opacity=".95"/>' +
    '<ellipse cx="21.4" cy="36.2" rx="2.8" ry="1.8" fill="#FF9DB5" opacity=".6"/><ellipse cx="42.6" cy="36.2" rx="2.8" ry="1.8" fill="#FF9DB5" opacity=".6"/>' +
  '</svg>';
  if (id === 'hamster') return o +
    '<ellipse cx="32" cy="59" rx="16" ry="3.2" fill="#3A2A24" opacity=".14"/>' +
    '<circle cx="16.6" cy="19.4" r="5.6" fill="#EBB867" stroke="#C89443" stroke-width="1.5"/><circle cx="47.4" cy="19.4" r="5.6" fill="#EBB867" stroke="#C89443" stroke-width="1.5"/>' +
    '<circle cx="16.6" cy="19.4" r="2.8" fill="#FFD0D2"/><circle cx="47.4" cy="19.4" r="2.8" fill="#FFD0D2"/>' +
    '<ellipse cx="32" cy="38.5" rx="20.5" ry="18.5" fill="#F6CE82"/>' +
    '<ellipse cx="32" cy="43" rx="14.5" ry="12.6" fill="#FFF6E2"/>' +
    '<circle cx="16.6" cy="40.4" r="7.6" fill="#FBE1A8" stroke="#E9C078" stroke-width="1.2"/><circle cx="47.4" cy="40.4" r="7.6" fill="#FBE1A8" stroke="#E9C078" stroke-width="1.2"/>' +
    '<circle cx="25" cy="34" r="2.9" fill="#3A2A24"/><circle cx="26" cy="32.8" r="1.05" fill="#fff"/>' +
    '<circle cx="39" cy="34" r="2.9" fill="#3A2A24"/><circle cx="40" cy="32.8" r="1.05" fill="#fff"/>' +
    '<ellipse cx="32" cy="38.2" rx="2" ry="1.5" fill="#FF8FA8"/>' +
    '<path d="M32 39.8 q-2.2 2.2 -4.2 .4 M32 39.8 q2.2 2.2 4.2 .4" fill="none" stroke="#3A2A24" stroke-width="1.3" stroke-linecap="round"/>' +
    '<ellipse cx="18.4" cy="38.6" rx="3" ry="2" fill="#FF9DB5" opacity=".6"/><ellipse cx="45.6" cy="38.6" rx="3" ry="2" fill="#FF9DB5" opacity=".6"/>' +
    '<ellipse cx="24.6" cy="48.6" rx="4" ry="3.2" fill="#FBE1A8" stroke="#E9C078" stroke-width="1"/><ellipse cx="39.4" cy="48.6" rx="4" ry="3.2" fill="#FBE1A8" stroke="#E9C078" stroke-width="1"/>' +
    '<g transform="rotate(-18 32 47.6)"><ellipse cx="32" cy="47.6" rx="4.4" ry="6.2" fill="#6E4A2C"/><path d="M32 42.6 v10 M28.4 47.6 h7.2" stroke="#F1DEC2" stroke-width="1.5" stroke-linecap="round" opacity=".9"/></g>' +
    '<ellipse cx="25.4" cy="57.4" rx="4.4" ry="2.6" fill="#FBE1A8" stroke="#E9C078" stroke-width=".9"/><ellipse cx="38.6" cy="57.4" rx="4.4" ry="2.6" fill="#FBE1A8" stroke="#E9C078" stroke-width=".9"/>' +
  '</svg>';
  if (id === 'bunny') return o +
    '<ellipse cx="32" cy="59" rx="14.4" ry="3.2" fill="#3A2A24" opacity=".1"/>' +
    '<g transform="rotate(-12 18.6 20)"><ellipse cx="18.6" cy="20" rx="6" ry="15.4" fill="#FFFFFF" stroke="#C9D4E8" stroke-width="1.6"/><ellipse cx="18.6" cy="21.4" rx="2.9" ry="10.6" fill="#FFC9D9"/></g>' +
    '<g transform="rotate(14 45.4 20.6)"><ellipse cx="45.4" cy="20.6" rx="6" ry="15" fill="#FFFFFF" stroke="#C9D4E8" stroke-width="1.6"/><ellipse cx="45.4" cy="22" rx="2.9" ry="10.2" fill="#FFC9D9"/></g>' +
    '<circle cx="18.4" cy="50" r="4.6" fill="#FFFFFF" stroke="#C9D4E8" stroke-width="1.4"/>' +
    '<ellipse cx="32" cy="48" rx="13.6" ry="11.6" fill="#FFFFFF" stroke="#C9D4E8" stroke-width="1.6"/>' +
    '<ellipse cx="32" cy="50" rx="7.4" ry="6.6" fill="#FFF3F7"/>' +
    '<ellipse cx="25.6" cy="56.4" rx="4.6" ry="3.1" fill="#FFFFFF" stroke="#C9D4E8" stroke-width="1.3"/><ellipse cx="38.4" cy="56.4" rx="4.6" ry="3.1" fill="#FFFFFF" stroke="#C9D4E8" stroke-width="1.3"/>' +
    '<circle cx="32" cy="32" r="16.4" fill="#FFFFFF" stroke="#C9D4E8" stroke-width="1.6"/>' +
    '<circle cx="25.2" cy="32.4" r="2.8" fill="#3A3040"/><circle cx="26.2" cy="31.2" r="1" fill="#fff"/>' +
    '<circle cx="38.8" cy="32.4" r="2.8" fill="#3A3040"/><circle cx="39.8" cy="31.2" r="1" fill="#fff"/>' +
    '<path d="M30.4 36.2 Q32 34.8 33.6 36.2 Q33.2 38 32 38.6 Q30.8 38 30.4 36.2 Z" fill="#FF8FA8"/>' +
    '<path d="M32 38.6 q-2.4 2.4 -4.4 .4 M32 38.6 q2.4 2.4 4.4 .4" fill="none" stroke="#5A4A5E" stroke-width="1.25" stroke-linecap="round"/>' +
    '<ellipse cx="20.4" cy="37" rx="3" ry="1.9" fill="#FFB3C7" opacity=".72"/><ellipse cx="43.6" cy="37" rx="3" ry="1.9" fill="#FFB3C7" opacity=".72"/>' +
  '</svg>';
  if (id === 'raccoon') return o +
    '<ellipse cx="32" cy="59" rx="15" ry="3.2" fill="#3A2A24" opacity=".14"/>' +
    '<path d="M44.6 50 q11.6 .6 11.6 -8 q0 -6 -5.6 -5.8" fill="none" stroke="#98A3B5" stroke-width="6.4" stroke-linecap="round"/>' +
    '<path d="M44.6 50 q11.6 .6 11.6 -8 q0 -6 -5.6 -5.8" fill="none" stroke="#4B5568" stroke-width="6.4" stroke-linecap="butt" stroke-dasharray="3.4 4.6" stroke-dashoffset="1.4"/>' +
    '<ellipse cx="32" cy="48" rx="14" ry="11.6" fill="#8E99AB"/>' +
    '<ellipse cx="32" cy="50.4" rx="7.8" ry="7.2" fill="#D5DCE7"/>' +
    '<ellipse cx="25.6" cy="56.5" rx="4.5" ry="3" fill="#D5DCE7" stroke="#98A3B5" stroke-width=".8"/><ellipse cx="38.4" cy="56.5" rx="4.5" ry="3" fill="#D5DCE7" stroke="#98A3B5" stroke-width=".8"/>' +
    '<path d="M17.6 24 L15 10 Q14.8 8 16.6 8.8 L28.4 14.8 Z" fill="#8E99AB" stroke="#5F6A7C" stroke-width="1.5" stroke-linejoin="round"/>' +
    '<path d="M46.4 24 L49 10 Q49.2 8 47.4 8.8 L35.6 14.8 Z" fill="#8E99AB" stroke="#5F6A7C" stroke-width="1.5" stroke-linejoin="round"/>' +
    '<path d="M18.8 19.6 L17.8 12.4 L24.4 15.4 Z" fill="#E7EBF2"/><path d="M45.2 19.6 L46.2 12.4 L39.6 15.4 Z" fill="#E7EBF2"/>' +
    '<circle cx="32" cy="31.6" r="16.2" fill="#9BA6B8"/>' +
    '<path d="M18 24.4 Q23 19 29.4 23 Q24.4 24.4 18 24.4 Z" fill="#F2F5FA"/><path d="M46 24.4 Q41 19 34.6 23 Q39.6 24.4 46 24.4 Z" fill="#F2F5FA"/>' +
    '<path d="M15.2 30.4 Q20 24.6 27.6 27.6 Q32 29.6 36.4 27.6 Q44 24.6 48.8 30.4 Q46.8 38 39.6 38.4 Q34.4 38.4 32 35.2 Q29.6 38.4 24.4 38.4 Q17.2 38 15.2 30.4 Z" fill="#3E4758"/>' +
    '<ellipse cx="32" cy="40.4" rx="8.6" ry="6.2" fill="#F2F5FA"/>' +
    '<circle cx="24.8" cy="31.6" r="2.5" fill="#F2F5FA"/><circle cx="25.4" cy="31.8" r="1.5" fill="#20242E"/><circle cx="25.9" cy="31.1" r=".5" fill="#fff"/>' +
    '<circle cx="39.2" cy="31.6" r="2.5" fill="#F2F5FA"/><circle cx="39.8" cy="31.8" r="1.5" fill="#20242E"/><circle cx="40.3" cy="31.1" r=".5" fill="#fff"/>' +
    '<ellipse cx="32" cy="38.8" rx="2.3" ry="1.7" fill="#2A2F3A"/>' +
    '<path d="M32 40.6 q-2.4 2.4 -4.4 .4 M32 40.6 q2.4 2.4 4.4 .4" fill="none" stroke="#2A2F3A" stroke-width="1.3" stroke-linecap="round"/>' +
    '<ellipse cx="18.6" cy="39" rx="2.8" ry="1.7" fill="#FF9DB5" opacity=".55"/><ellipse cx="45.4" cy="39" rx="2.8" ry="1.7" fill="#FF9DB5" opacity=".55"/>' +
  '</svg>';
  if (id === 'fennec') return o +
    '<ellipse cx="32" cy="59" rx="13.6" ry="3.1" fill="#3A2A24" opacity=".12"/>' +
    '<path d="M44.6 52 Q58 50 56.4 39.4 Q55.4 33.6 50 35.4 Q46.4 37 48.6 42 Q49.4 45 46.4 46.4 Z" fill="#F6D6A2" stroke="#DDB67C" stroke-width="1.4" stroke-linejoin="round"/>' +
    '<path d="M56.4 39.4 Q55.4 33.6 50 35.4 Q47.4 36.6 47.8 40" fill="none" stroke="#FFFBF2" stroke-width="3.2" stroke-linecap="round"/>' +
    '<path d="M21.4 23 L5 4.6 Q3.2 3 3.6 6 Q4.6 17.6 13.4 27.4 Z" fill="#F8DBA9" stroke="#D8B27B" stroke-width="1.6" stroke-linejoin="round"/>' +
    '<path d="M42.6 23 L59 4.6 Q60.8 3 60.4 6 Q59.4 17.6 50.6 27.4 Z" fill="#F8DBA9" stroke="#D8B27B" stroke-width="1.6" stroke-linejoin="round"/>' +
    '<path d="M19.4 21.4 L8.4 8.6 Q8.2 15.6 14 22.6 Z" fill="#FFD4CC"/><path d="M44.6 21.4 L55.6 8.6 Q55.8 15.6 50 22.6 Z" fill="#FFD4CC"/>' +
    '<ellipse cx="32" cy="49" rx="11.6" ry="9.8" fill="#F4D0A0"/>' +
    '<ellipse cx="32" cy="51" rx="6.2" ry="5.8" fill="#FFFBF2"/>' +
    '<ellipse cx="26.4" cy="56.8" rx="4.2" ry="2.8" fill="#FFFBF2" stroke="#E0C090" stroke-width=".8"/><ellipse cx="37.6" cy="56.8" rx="4.2" ry="2.8" fill="#FFFBF2" stroke="#E0C090" stroke-width=".8"/>' +
    '<circle cx="32" cy="32.4" r="14.6" fill="#F9DEB0"/>' +
    '<path d="M32 24.4 Q44.4 28.6 44.6 36.6 Q42.6 44.6 32 44.2 Q21.4 44.6 19.4 36.6 Q19.6 28.6 32 24.4 Z" fill="#FFFBF2"/>' +
    '<circle cx="25.4" cy="32.6" r="2.8" fill="#3C2C26"/><circle cx="26.3" cy="31.5" r="1" fill="#fff"/>' +
    '<circle cx="38.6" cy="32.6" r="2.8" fill="#3C2C26"/><circle cx="39.5" cy="31.5" r="1" fill="#fff"/>' +
    '<ellipse cx="32" cy="37" rx="2.2" ry="1.6" fill="#3C2C26"/>' +
    '<path d="M32 38.8 q-2.3 2.3 -4.3 .3 M32 38.8 q2.3 2.3 4.3 .3" fill="none" stroke="#3C2C26" stroke-width="1.3" stroke-linecap="round"/>' +
    '<ellipse cx="21" cy="38.4" rx="2.8" ry="1.8" fill="#FF9DB5" opacity=".6"/><ellipse cx="43" cy="38.4" rx="2.8" ry="1.8" fill="#FF9DB5" opacity=".6"/>' +
    '<path d="M29 19.6 q3 -3 6 0 q-3 -1.4 -6 0 Z" fill="#FFFBF2"/>' +
  '</svg>';
  if (id === 'penguin') return o +
    '<ellipse cx="32" cy="59.4" rx="14.6" ry="3.1" fill="#3A2A24" opacity=".14"/>' +
    '<ellipse cx="13.4" cy="43" rx="4.6" ry="9.6" transform="rotate(22 13.4 43)" fill="#2D3B61"/>' +
    '<ellipse cx="50.6" cy="43" rx="4.6" ry="9.6" transform="rotate(-22 50.6 43)" fill="#2D3B61"/>' +
    '<ellipse cx="25.4" cy="58.2" rx="5" ry="2.8" fill="#FFA24A" stroke="#E07B1E" stroke-width=".9"/><ellipse cx="38.6" cy="58.2" rx="5" ry="2.8" fill="#FFA24A" stroke="#E07B1E" stroke-width=".9"/>' +
    '<ellipse cx="32" cy="39.6" rx="17.4" ry="20.4" fill="#2E3C63"/>' +
    '<ellipse cx="32" cy="44.4" rx="11.8" ry="14.6" fill="#FFFFFF"/>' +
    '<path d="M32 20.6 Q41.6 21.6 42 31.6 Q41.6 38.4 32 38.6 Q22.4 38.4 22 31.6 Q22.4 21.6 32 20.6 Z" fill="#FFFFFF"/>' +
    '<circle cx="26.6" cy="30.4" r="2.5" fill="#2A2F3F"/><circle cx="27.4" cy="29.4" r=".9" fill="#fff"/>' +
    '<circle cx="37.4" cy="30.4" r="2.5" fill="#2A2F3F"/><circle cx="38.2" cy="29.4" r=".9" fill="#fff"/>' +
    '<path d="M27.6 33.8 L36.4 33.8 L32 39.4 Z" fill="#FFA24A" stroke="#E07B1E" stroke-width="1.1" stroke-linejoin="round"/>' +
    '<ellipse cx="22.6" cy="35.6" rx="2.6" ry="1.7" fill="#FF9DB5" opacity=".68"/><ellipse cx="41.4" cy="35.6" rx="2.6" ry="1.7" fill="#FF9DB5" opacity=".68"/>' +
    '<path d="M17.6 41.4 Q32 47.6 46.4 41.4 L46.2 46.2 Q32 52.6 17.8 46.2 Z" fill="#FF6B6B" stroke="#E04B4B" stroke-width="1.2" stroke-linejoin="round"/>' +
    '<path d="M29.4 46.8 l.6 4 M35 46.6 l-.4 4" stroke="#FFE27A" stroke-width="2" stroke-linecap="round" opacity=".95"/>' +
    '<path d="M39.4 46 Q44.4 45.6 45.4 47.4 L47.6 55.4 Q46.6 57.6 44.4 56.6 L40.4 47.6 Z" fill="#FF6B6B" stroke="#E04B4B" stroke-width="1.1" stroke-linejoin="round"/>' +
    '<path d="M42.4 50.4 l3.4 -.8" stroke="#FFE27A" stroke-width="1.8" stroke-linecap="round"/>' +
    '<path d="M31 19.6 q1 -3.4 3.4 -4.4 q-.6 2.4 .8 4.2" fill="#2E3C63"/>' +
  '</svg>';
  if (id === 'momonga') return o +
    '<ellipse cx="32" cy="59.4" rx="14" ry="3" fill="#3A2A24" opacity=".12"/>' +
    '<path d="M18.4 41.4 Q6.4 43.6 6.6 51.4 Q13.4 52.6 19.6 48.6 Z" fill="#E9E1FF" stroke="#C9BBF2" stroke-width="1.2" stroke-linejoin="round"/>' +
    '<path d="M45.6 41.4 Q57.6 43.6 57.4 51.4 Q50.6 52.6 44.4 48.6 Z" fill="#E9E1FF" stroke="#C9BBF2" stroke-width="1.2" stroke-linejoin="round"/>' +
    '<path d="M44.6 49 Q58.4 52.6 57.4 40.6 Q56.6 30.4 48 32.6 Q43.4 34.2 45.4 39 Q47 42.4 50.4 41" fill="none" stroke="#EFE9FA" stroke-width="7.6" stroke-linecap="round"/>' +
    '<path d="M44.6 49 Q58.4 52.6 57.4 40.6 Q56.6 30.4 48 32.6" fill="none" stroke="#B9AAE0" stroke-width="2" stroke-linecap="round" opacity=".65"/>' +
    '<ellipse cx="32" cy="47" rx="13" ry="11" fill="#FFFDF8" stroke="#E2D9EC" stroke-width="1.5"/>' +
    '<ellipse cx="32" cy="49.6" rx="7.2" ry="6.8" fill="#FFF5EA"/>' +
    '<ellipse cx="25.8" cy="56.2" rx="4.4" ry="2.9" fill="#FFFDF8" stroke="#E2D9EC" stroke-width="1.1"/><ellipse cx="38.2" cy="56.2" rx="4.4" ry="2.9" fill="#FFFDF8" stroke="#E2D9EC" stroke-width="1.1"/>' +
    '<path d="M17.8 23.4 Q12.6 12.4 16.6 8.4 Q23.4 9 27.4 16.4 Z" fill="#FFFDF8" stroke="#E2D9EC" stroke-width="1.5" stroke-linejoin="round"/>' +
    '<path d="M46.2 23.4 Q51.4 12.4 47.4 8.4 Q40.6 9 36.6 16.4 Z" fill="#FFFDF8" stroke="#E2D9EC" stroke-width="1.5" stroke-linejoin="round"/>' +
    '<ellipse cx="19.6" cy="14.6" rx="2.6" ry="3" fill="#FFD2DC"/><ellipse cx="44.4" cy="14.6" rx="2.6" ry="3" fill="#FFD2DC"/>' +
    '<circle cx="32" cy="31.4" r="16" fill="#FFFDF8" stroke="#E2D9EC" stroke-width="1.5"/>' +
    '<circle cx="25.2" cy="31.2" r="4.4" fill="#332C44"/><circle cx="26.6" cy="29.4" r="1.75" fill="#fff"/><circle cx="24" cy="32.6" r=".8" fill="#fff"/>' +
    '<circle cx="38.8" cy="31.2" r="4.4" fill="#332C44"/><circle cx="40.2" cy="29.4" r="1.75" fill="#fff"/><circle cx="37.6" cy="32.6" r=".8" fill="#fff"/>' +
    '<path d="M30.6 36.4 Q32 35.2 33.4 36.4 Q33 38 32 38.4 Q31 38 30.6 36.4 Z" fill="#FF8FA8"/>' +
    '<path d="M32 38.4 q-2.1 2.2 -4 .4 M32 38.4 q2.1 2.2 4 .4" fill="none" stroke="#5A4A5E" stroke-width="1.25" stroke-linecap="round"/>' +
    '<ellipse cx="19.6" cy="36.4" rx="3.1" ry="2" fill="#FFB3C7" opacity=".68"/><ellipse cx="44.4" cy="36.4" rx="3.1" ry="2" fill="#FFB3C7" opacity=".68"/>' +
    '<path d="M51.4 17.6 l1 2.6 l2.6 1 l-2.6 1 l-1 2.6 l-1 -2.6 l-2.6 -1 l2.6 -1 Z" fill="#FFE27A"/>' +
  '</svg>';
  return '';
}

function petPalNameHTML() {
  const pal = (typeof petActiveFriend === 'function') ? petActiveFriend() : null;
  return pal ? '<span class="mhd-pal">🐾 ' + esc(pal.name) + '</span>' : '';
}

/* ---------- 모찌의 집: 레벨별 진화하는 5채의 집 (인라인 SVG) ---------- */
function petHouseSVG(lv) {
  lv = Math.max(1, Math.min(10, Math.round(+lv || 1)));
  const o = '<svg viewBox="0 0 120 132" class="dec-house-svg" aria-hidden="true" focusable="false">';
  if (lv === 1) return o +
    /* Lv.1 낡은 오두막 — 기운 판자벽 · 테이프 패치 · 울퉁불퉁 양철지붕 · 희미한 등불 */
    '<ellipse cx="60" cy="124" rx="47" ry="7" fill="#07061A" opacity=".45"/>' +
    '<g transform="rotate(-2 60 96)">' +
      '<path d="M25 122 L23 68 L97 63 L99 122 Z" fill="#7E6049" stroke="#2E2018" stroke-width="2.6" stroke-linejoin="round"/>' +
      '<path d="M25 82 L97 77 M25 98 L98 93 M25 112 L98 107" stroke="#5C4332" stroke-width="1.7" opacity=".85"/>' +
      '<rect x="36" y="84" width="19" height="14" rx="2" fill="#A47D5A" stroke="#4B3526" stroke-width="1.7" transform="rotate(-4 45 91)"/>' +
      '<rect x="60" y="109" width="16" height="11" rx="2" fill="#93704F" stroke="#4B3526" stroke-width="1.5" transform="rotate(-3 68 114)"/>' +
      '<path d="M55 85 L66 82" stroke="#EFE5CC" stroke-width="4.5" stroke-linecap="round" opacity=".92"/>' +
      '<path d="M59 90 l3 5 l-2 4 l3 4" stroke="#2E2018" stroke-width="1.5" fill="none" stroke-linecap="round"/>' +
      '<path d="M11 69 L28 38 L101 32 L110 65 L99 67 L25 72 Z" fill="#76829F" stroke="#31395C" stroke-width="2.6" stroke-linejoin="round"/>' +
      '<path d="M33 45 L100 39 M28 55 L104 49 M24 64 L107 58" stroke="#59658A" stroke-width="1.8"/>' +
      '<rect x="56" y="43" width="17" height="13" rx="2" fill="#A25C3E" stroke="#3F2A1E" stroke-width="1.5" transform="rotate(-5 64 49)"/>' +
      '<circle cx="88" cy="44" r="2.4" fill="#8A5B3A" opacity=".8"/><circle cx="41" cy="60" r="2" fill="#8A5B3A" opacity=".7"/>' +
      '<path d="M84 37 L86 21 L94 19 L93 35" fill="#66728F" stroke="#31395C" stroke-width="2.2" stroke-linejoin="round"/>' +
      '<rect x="33" y="92" width="22" height="19" rx="3" fill="#241F38" stroke="#2E2018" stroke-width="2.4"/>' +
      '<rect x="35.6" y="94.6" width="16.8" height="13.8" rx="1.8" fill="#D8A858" opacity=".74"/>' +
      '<path d="M44 94.6 v13.8 M35.6 101.5 h16.8" stroke="#2E2018" stroke-width="1.8"/>' +
      '<path d="M68 122 L67 96 Q79 90 91 95 L92 122 Z" fill="#65503E" stroke="#2E2018" stroke-width="2.4" stroke-linejoin="round"/>' +
      '<path d="M68 107 L91 103" stroke="#2E2018" stroke-width="1.8"/>' +
      '<circle cx="86" cy="109" r="2.2" fill="#E2BA6C"/>' +
      '<path d="M70 99 L79 106 M79 99 L71 105" stroke="#EFE5CC" stroke-width="2.6" stroke-linecap="round" opacity=".9"/>' +
    '</g>' +
    '<path d="M104 122 L105 86" stroke="#2E2018" stroke-width="3.2" stroke-linecap="round"/>' +
    '<circle cx="105" cy="83" r="12" fill="#FFC56A" opacity=".2"/>' +
    '<path d="M99 78 h12 l2 9 h-16 z" fill="#E3A64F" stroke="#3A2A1E" stroke-width="1.8" stroke-linejoin="round"/>' +
    '<path d="M100 78 h10" stroke="#3A2A1E" stroke-width="2.4" stroke-linecap="round"/>' +
    '<path d="M15 122 q2 -6 5 -8 M20 122 q1 -5 4 -7 M108 122 q2 -5 4 -7" stroke="#5D7C5C" stroke-width="2" fill="none" stroke-linecap="round"/>' +
  '</svg>';
  if (lv === 2) return o +
    /* Lv.2 따뜻한 나무집 — 통나무 벽 · 기와지붕 · 돌굴뚝과 모닥 연기 · 노란 창문 */
    '<ellipse cx="60" cy="124" rx="48" ry="7" fill="#07061A" opacity=".45"/>' +
    '<rect x="78" y="30" width="15" height="30" rx="2" fill="#8F8AA6" stroke="#3C3856" stroke-width="2.2"/>' +
    '<path d="M78 38 h15 M78 47 h15" stroke="#6B6684" stroke-width="1.6"/>' +
    '<rect x="76" y="27" width="19" height="6" rx="2" fill="#A7A2BC" stroke="#3C3856" stroke-width="2"/>' +
    '<circle cx="88" cy="20" r="6" fill="#FFF7EA" opacity=".38"/>' +
    '<circle cx="96" cy="12" r="8" fill="#FFF7EA" opacity=".28"/>' +
    '<circle cx="106" cy="6" r="5.5" fill="#FFF7EA" opacity=".2"/>' +
    '<rect x="24" y="66" width="72" height="56" rx="3" fill="#C98F58" stroke="#5B3A22" stroke-width="2.6"/>' +
    '<path d="M24 78 L96 78 M24 90 L96 90 M24 102 L96 102 M24 114 L96 114" stroke="#A46B3C" stroke-width="2"/>' +
    '<circle cx="24" cy="78" r="3" fill="#8A572E"/><circle cx="96" cy="78" r="3" fill="#8A572E"/><circle cx="24" cy="102" r="3" fill="#8A572E"/><circle cx="96" cy="102" r="3" fill="#8A572E"/>' +
    '<path d="M10 68 L60 26 L110 68 Q60 76 10 68 Z" fill="#B9573F" stroke="#5A2719" stroke-width="2.6" stroke-linejoin="round"/>' +
    '<path d="M22 61 Q60 67 98 61 M35 50 Q60 54 85 50 M48 39 Q60 42 72 39" stroke="#8E3E2A" stroke-width="2" fill="none"/>' +
    '<circle cx="42" cy="92" r="19" fill="#FFDD8A" opacity=".22"/>' +
    '<rect x="31" y="80" width="24" height="24" rx="2.5" fill="#FFE28A" stroke="#5B3A22" stroke-width="2.4"/>' +
    '<path d="M43 80 v24 M31 92 h24" stroke="#5B3A22" stroke-width="2"/>' +
    '<path d="M66 122 L66 94 Q77 87 88 94 L88 122 Z" fill="#8A5A33" stroke="#4A2E1B" stroke-width="2.4"/>' +
    '<circle cx="83" cy="108" r="2.2" fill="#FFD45C"/>' +
    '<rect x="62" y="120" width="30" height="5" rx="2" fill="#A39AB8" stroke="#5B5471" stroke-width="1.4"/>' +
    '<path d="M18 122 q2 -6 4 -8 M23 122 q2 -4 4 -6" stroke="#5D7C5C" stroke-width="2" fill="none" stroke-linecap="round"/>' +
  '</svg>';
  if (lv === 3) return o +
    /* Lv.3 벽돌 2층집 — 붉은 벽돌 · 청와 기와지붕 · 줄무늬 차양 · 꽃상자 */
    '<ellipse cx="60" cy="125" rx="52" ry="7" fill="#07061A" opacity=".45"/>' +
    '<rect x="24" y="30" width="13" height="26" rx="2" fill="#9A5546" stroke="#4E261E" stroke-width="2.2"/>' +
    '<rect x="22" y="27" width="17" height="5" rx="2" fill="#B96D5A" stroke="#4E261E" stroke-width="2"/>' +
    '<rect x="26" y="46" width="70" height="76" rx="3" fill="#C4614A" stroke="#5A2B21" stroke-width="2.6"/>' +
    '<path d="M26 58 h70 M26 70 h70 M26 82 h70 M26 94 h70 M26 106 h70" stroke="#9E4534" stroke-width="1.6"/>' +
    '<path d="M40 46 v12 M56 46 v12 M72 46 v12 M88 46 v12 M33 58 v12 M49 58 v12 M65 58 v12 M81 58 v12 M40 70 v12 M56 70 v12 M72 70 v12 M88 70 v12 M33 82 v12 M49 82 v12 M65 82 v12 M81 82 v12 M40 94 v12 M56 94 v12 M72 94 v12 M88 94 v12 M33 106 v16 M49 106 v16 M65 106 v16 M81 106 v16" stroke="#9E4534" stroke-width="1.1" opacity=".8"/>' +
    '<path d="M26 48 v72 M96 48 v72" stroke="#F6E9DC" stroke-width="3.2" stroke-linecap="round" opacity=".9"/>' +
    '<path d="M10 50 L61 16 L112 50 Z" fill="#4F5E92" stroke="#242D55" stroke-width="2.6" stroke-linejoin="round"/>' +
    '<path d="M24 43 Q61 37 98 43 M36 34 Q61 29 86 34" stroke="#3B4877" stroke-width="2" fill="none"/>' +
    '<path d="M10 50 H112" stroke="#F6E9DC" stroke-width="3.5" stroke-linecap="round"/>' +
    '<circle cx="42" cy="60" r="13" fill="#FFDE8A" opacity=".18"/>' +
    '<rect x="35" y="53" width="15" height="16" rx="2" fill="#FFE48C" stroke="#F6E9DC" stroke-width="2"/>' +
    '<path d="M42.5 53 v16 M35 61 h15" stroke="#5A2B21" stroke-width="1.3"/>' +
    '<rect x="72" y="53" width="15" height="16" rx="2" fill="#FFE48C" stroke="#F6E9DC" stroke-width="2"/>' +
    '<path d="M79.5 53 v16 M72 61 h15" stroke="#5A2B21" stroke-width="1.3"/>' +
    '<path d="M28 84 L96 84 L100 96 L24 96 Z" fill="#FFF3E6" stroke="#5A2B21" stroke-width="2" stroke-linejoin="round"/>' +
    '<path d="M36 84 L33 96 M48 84 L46 96 M60 84 L60 96 M72 84 L74 96 M84 84 L87 96 M93 84 L96 96" stroke="#FF7FA8" stroke-width="5"/>' +
    '<path d="M24 96 L100 96" stroke="#5A2B21" stroke-width="2.4" stroke-linecap="round"/>' +
    '<rect x="34" y="101" width="18" height="15" rx="2" fill="#FFE9A8" stroke="#5A2B21" stroke-width="2.2"/>' +
    '<path d="M43 101 v15 M34 108.5 h18" stroke="#5A2B21" stroke-width="1.4"/>' +
    '<rect x="32" y="116" width="22" height="6" rx="2" fill="#7A5236" stroke="#3E2717" stroke-width="1.6"/>' +
    '<circle cx="37" cy="114" r="3" fill="#FF8FAE"/><circle cx="43" cy="113" r="3" fill="#FFE27A"/><circle cx="49" cy="114" r="3" fill="#FF8FAE"/>' +
    '<path d="M68 122 L68 102 Q78 97 88 102 L88 122 Z" fill="#3F7A5C" stroke="#1F4A35" stroke-width="2.2"/>' +
    '<circle cx="83" cy="112" r="2" fill="#FFD45C"/>' +
    '<rect x="64" y="120" width="28" height="5" rx="2" fill="#A39AB8" stroke="#5B5471" stroke-width="1.4"/>' +
  '</svg>';
  if (lv === 4) return o +
    /* Lv.4 유리 테라스 빌라 — 큰 유리창 · 옥상 정원 나무 · 반짝 조명 · 발코니 난간 */
    '<ellipse cx="60" cy="125" rx="52" ry="7" fill="#07061A" opacity=".45"/>' +
    '<rect x="18" y="78" width="84" height="44" rx="3" fill="#EDE3D2" stroke="#6C6488" stroke-width="2.4"/>' +
    '<rect x="26" y="44" width="68" height="34" rx="3" fill="#F7EFE0" stroke="#6C6488" stroke-width="2.4"/>' +
    '<rect x="18" y="38" width="84" height="7" rx="2.5" fill="#5B5A86" stroke="#2C2B4A" stroke-width="2"/>' +
    '<rect x="34" y="32" width="26" height="7" rx="2" fill="#7C5A3F" stroke="#3A2718" stroke-width="1.6"/>' +
    '<path d="M41 32 v-8 M52 32 v-11" stroke="#5C4330" stroke-width="2.4" stroke-linecap="round"/>' +
    '<circle cx="41" cy="20" r="8" fill="#69B36B" stroke="#2F6B3B" stroke-width="1.8"/>' +
    '<circle cx="52" cy="15" r="9.5" fill="#7CC77A" stroke="#2F6B3B" stroke-width="1.8"/>' +
    '<circle cx="39" cy="19" r="1.6" fill="#FFF2B0"/><circle cx="54" cy="13" r="1.6" fill="#FFF2B0"/>' +
    '<path d="M66 38 v-9 M74 38 v-9 M82 38 v-9 M90 38 v-9 M98 38 v-9 M66 32 h32" stroke="#8F87C2" stroke-width="2" stroke-linecap="round"/>' +
    '<rect x="31" y="49" width="26" height="24" rx="2" fill="#FFE9A8" stroke="#6C6488" stroke-width="1.8"/>' +
    '<path d="M44 49 v24 M31 61 h26" stroke="#6C6488" stroke-width="1.5"/>' +
    '<rect x="63" y="49" width="26" height="24" rx="2" fill="#BFE6FF" fill-opacity=".9" stroke="#6C6488" stroke-width="1.8"/>' +
    '<path d="M76 49 v24 M63 61 h26" stroke="#6C6488" stroke-width="1.5"/>' +
    '<path d="M65 71 L72 49 L78 49 L71 71 Z" fill="#FFFFFF" opacity=".28"/>' +
    '<path d="M20 45 Q40 53 60 46 Q80 39 100 47" stroke="#3B3758" stroke-width="1.4" fill="none"/>' +
    '<circle cx="28" cy="49" r="3.6" fill="#FFF2A8" opacity=".25"/><circle cx="40" cy="51" r="3.6" fill="#FFC6DC" opacity=".25"/><circle cx="52" cy="49" r="3.6" fill="#FFF2A8" opacity=".25"/><circle cx="64" cy="46" r="3.6" fill="#B8F0D0" opacity=".25"/><circle cx="76" cy="44" r="3.6" fill="#FFF2A8" opacity=".25"/><circle cx="88" cy="45" r="3.6" fill="#FFC6DC" opacity=".25"/><circle cx="98" cy="47" r="3.6" fill="#FFF2A8" opacity=".25"/>' +
    '<circle cx="28" cy="49" r="2" fill="#FFF2A8"/><circle cx="40" cy="51" r="2" fill="#FFC6DC"/><circle cx="52" cy="49" r="2" fill="#FFF2A8"/><circle cx="64" cy="46" r="2" fill="#B8F0D0"/><circle cx="76" cy="44" r="2" fill="#FFF2A8"/><circle cx="88" cy="45" r="2" fill="#FFC6DC"/><circle cx="98" cy="47" r="2" fill="#FFF2A8"/>' +
    '<rect x="26" y="86" width="42" height="32" rx="2" fill="#FFE9A8" stroke="#6C6488" stroke-width="2"/>' +
    '<path d="M47 86 v32 M26 102 h42" stroke="#6C6488" stroke-width="1.6"/>' +
    '<path d="M29 116 L41 86 L48 86 L36 116 Z" fill="#FFFFFF" opacity=".26"/>' +
    '<rect x="76" y="88" width="16" height="30" rx="2" fill="#7A5A3C" stroke="#3E2C1C" stroke-width="2"/>' +
    '<circle cx="88" cy="104" r="1.8" fill="#FFD45C"/>' +
    '<rect x="72" y="116" width="24" height="5" rx="2" fill="#A39AB8" stroke="#5B5471" stroke-width="1.4"/>' +
    '<path d="M22 86 v-5 M34 86 v-5 M46 86 v-5 M58 86 v-5" stroke="#8F87C2" stroke-width="1.6" opacity=".9"/>' +
  '</svg>';
  if (lv === 5) return o +
    /* Lv.5 남산 뷰 드림 하우스 — 황금 지붕 · 보랏빛 탑(터렛) · 아치형 발코니 · 작은 분수 · 별 반짝임 */
    '<ellipse cx="60" cy="125" rx="54" ry="7" fill="#07061A" opacity=".5"/>' +
    '<rect x="12" y="70" width="26" height="52" rx="3" fill="#F1E1BE" stroke="#6A4A1E" stroke-width="2.4"/>' +
    '<rect x="82" y="70" width="26" height="52" rx="3" fill="#F1E1BE" stroke="#6A4A1E" stroke-width="2.4"/>' +
    '<path d="M8 72 L25 52 L42 72 Z" fill="#F3C452" stroke="#8A5A16" stroke-width="2.2" stroke-linejoin="round"/>' +
    '<path d="M78 72 L95 52 L112 72 Z" fill="#F3C452" stroke="#8A5A16" stroke-width="2.2" stroke-linejoin="round"/>' +
    '<rect x="34" y="58" width="52" height="64" rx="3" fill="#FBF0D6" stroke="#6A4A1E" stroke-width="2.6"/>' +
    '<rect x="32" y="56" width="56" height="7" rx="2.5" fill="#F3C452" stroke="#8A5A16" stroke-width="2"/>' +
    '<rect x="46" y="24" width="28" height="34" rx="3" fill="#FBF0D6" stroke="#6A4A1E" stroke-width="2.4"/>' +
    '<path d="M40 26 L60 4 L80 26 Z" fill="#7256D8" stroke="#33236E" stroke-width="2.4" stroke-linejoin="round"/>' +
    '<path d="M40 26 H80" stroke="#F3C452" stroke-width="3.5" stroke-linecap="round"/>' +
    '<path d="M60 4 v-2" stroke="#F3C452" stroke-width="2.2" stroke-linecap="round"/>' +
    '<path d="M60 0.4 l3.6 2.5 l-3.6 2.5 l-3.6 -2.5 z" fill="#FFE27A" stroke="#C8921E" stroke-width="1.2"/>' +
    '<circle cx="60" cy="40" r="11" fill="#FFE08A" opacity=".3"/>' +
    '<circle cx="60" cy="40" r="7" fill="#FFE9A8" stroke="#6A4A1E" stroke-width="2"/>' +
    '<path d="M60 33 v14 M53 40 h14" stroke="#6A4A1E" stroke-width="1.4"/>' +
    '<path d="M44 92 Q44 74 60 74 Q76 74 76 92 Z" fill="#FFE9A8" stroke="#6A4A1E" stroke-width="2.2"/>' +
    '<path d="M60 74 v18 M52 76 v16 M68 76 v16" stroke="#6A4A1E" stroke-width="1.2" opacity=".8"/>' +
    '<rect x="40" y="94" width="40" height="7" rx="2" fill="#F3C452" stroke="#8A5A16" stroke-width="1.8"/>' +
    '<path d="M46 94 v7 M52 94 v7 M58 94 v7 M64 94 v7 M70 94 v7 M76 94 v7" stroke="#8A5A16" stroke-width="1.2"/>' +
    '<rect x="18" y="80" width="14" height="20" rx="2" fill="#FFE48C" stroke="#6A4A1E" stroke-width="1.8"/>' +
    '<path d="M25 80 v20 M18 90 h14" stroke="#6A4A1E" stroke-width="1.2"/>' +
    '<rect x="88" y="80" width="14" height="20" rx="2" fill="#FFE48C" stroke="#6A4A1E" stroke-width="1.8"/>' +
    '<path d="M95 80 v20 M88 90 h14" stroke="#6A4A1E" stroke-width="1.2"/>' +
    '<path d="M51 122 L51 108 Q60 103 69 108 L69 122 Z" fill="#7256D8" stroke="#33236E" stroke-width="2.2"/>' +
    '<circle cx="65" cy="114" r="1.8" fill="#FFD45C"/>' +
    '<rect x="47" y="120" width="26" height="5" rx="2" fill="#D9C9A2" stroke="#8A5A16" stroke-width="1.4"/>' +
    '<ellipse cx="110" cy="124" rx="8" ry="3" fill="#8FCBFF" stroke="#3D7AB8" stroke-width="1.4"/>' +
    '<path d="M110 123 v-7 M110 116 q-4 3 -5 6 M110 116 q4 3 5 6" stroke="#BFE6FF" stroke-width="1.5" fill="none" stroke-linecap="round"/>' +
    '<path d="M22 30 l1.5 4 l4 1.5 l-4 1.5 l-1.5 4 l-1.5 -4 l-4 -1.5 l4 -1.5 z" fill="#FFF2A8"/>' +
    '<path d="M98 20 l1.3 3.4 l3.4 1.3 l-3.4 1.3 l-1.3 3.4 l-1.3 -3.4 l-3.4 -1.3 l3.4 -1.3 z" fill="#FFF2A8"/>' +
    '<path d="M104 44 l1 2.6 l2.6 1 l-2.6 1 l-1 2.6 l-1 -2.6 l-2.6 -1 l2.6 -1 z" fill="#FFE27A" opacity=".9"/>' +
    '<circle cx="12" cy="46" r="1.8" fill="#FFF2A8"/><circle cx="86" cy="10" r="1.7" fill="#FFF2A8"/><circle cx="32" cy="14" r="1.5" fill="#FFE27A"/>' +
  '</svg>';
  if (lv === 6) return o +
    /* Lv.6 한옥 정원채 — 곱게 굽은 기와 처마 · 나무 툇마루 · 창살문 · 소나무와 연못 정원 */
    '<ellipse cx="60" cy="125" rx="54" ry="7" fill="#07061A" opacity=".45"/>' +
    '<path d="M15 108 Q18 94 13 84" stroke="#6F4A30" stroke-width="3.6" fill="none" stroke-linecap="round"/>' +
    '<circle cx="10" cy="80" r="8" fill="#5FA867" stroke="#2F6B3B" stroke-width="1.8"/>' +
    '<circle cx="20" cy="73" r="9.5" fill="#70BE77" stroke="#2F6B3B" stroke-width="1.8"/>' +
    '<circle cx="9" cy="69" r="6" fill="#7CC77A" stroke="#2F6B3B" stroke-width="1.8"/>' +
    '<rect x="16" y="110" width="88" height="13" rx="2" fill="#D9D2C4" stroke="#6E6557" stroke-width="2.2"/>' +
    '<path d="M28 110 v13 M44 110 v13 M60 110 v13 M76 110 v13 M92 110 v13" stroke="#A79E8E" stroke-width="1.4"/>' +
    '<rect x="24" y="97" width="72" height="13" rx="2" fill="#C99A62" stroke="#6B4423" stroke-width="2.2"/>' +
    '<path d="M33 97 v13 M42 97 v13 M51 97 v13 M60 97 v13 M69 97 v13 M78 97 v13 M87 97 v13" stroke="#9A6B3B" stroke-width="1.2" opacity=".85"/>' +
    '<rect x="32" y="68" width="56" height="29" fill="#FBF1DF" stroke="#6B4423" stroke-width="2.4"/>' +
    '<path d="M32 68 v29 M46 68 v29 M74 68 v29 M88 68 v29" stroke="#9A6B3B" stroke-width="4.2"/>' +
    '<circle cx="60" cy="86" r="16" fill="#FFE08A" opacity=".22"/>' +
    '<rect x="49" y="73" width="22" height="24" rx="1.5" fill="#FFE9A8" stroke="#6B4423" stroke-width="2"/>' +
    '<path d="M60 73 v24 M49 80 h22 M49 87 h22 M49 94 h22" stroke="#8A5A2B" stroke-width="1.3"/>' +
    '<rect x="36" y="75" width="8" height="12" rx="1" fill="#FFE9A8" stroke="#6B4423" stroke-width="1.4"/>' +
    '<rect x="78" y="75" width="8" height="12" rx="1" fill="#FFE9A8" stroke="#6B4423" stroke-width="1.4"/>' +
    '<path d="M8 70 Q14 55 30 48 Q60 39 90 48 Q106 55 112 70 Q98 64 84 64 L36 64 Q22 64 8 70 Z" fill="#4F5E92" stroke="#242D55" stroke-width="2.6" stroke-linejoin="round"/>' +
    '<path d="M30 48 Q60 39 90 48" stroke="#2C3760" stroke-width="3" fill="none" stroke-linecap="round"/>' +
    '<path d="M22 60 Q60 50 98 60 M28 53 Q60 45 92 53" stroke="#3B4877" stroke-width="1.8" fill="none"/>' +
    '<path d="M13 67 Q60 59 107 67" stroke="#E8D9BC" stroke-width="3" fill="none" stroke-linecap="round"/>' +
    '<circle cx="26" cy="64" r="1.8" fill="#EADFC8"/><circle cx="42" cy="62" r="1.8" fill="#EADFC8"/><circle cx="60" cy="61" r="1.8" fill="#EADFC8"/><circle cx="78" cy="62" r="1.8" fill="#EADFC8"/><circle cx="94" cy="64" r="1.8" fill="#EADFC8"/>' +
    '<path d="M26 49 l-2 -5 l5 1 M94 49 l2 -5 l-5 1" stroke="#242D55" stroke-width="2.2" stroke-linejoin="round" fill="#4F5E92"/>' +
    '<rect x="51" y="56" width="18" height="7" rx="1.5" fill="#35426E" stroke="#F3C452" stroke-width="1.4"/>' +
    '<path d="M55 59.5 h10" stroke="#FFE27A" stroke-width="1.4" stroke-linecap="round"/>' +
    '<path d="M99 68 v3" stroke="#6B4423" stroke-width="1.6"/><circle cx="99" cy="76" r="5.4" fill="#FF9F5A" stroke="#C2601E" stroke-width="1.5"/><circle cx="99" cy="76" r="1.8" fill="#FFE27A"/>' +
    '<ellipse cx="103" cy="119" rx="11" ry="4.6" fill="#8FCBFF" stroke="#3D7AB8" stroke-width="1.6"/>' +
    '<ellipse cx="99" cy="118" rx="3.4" ry="1.6" fill="#5FBF7A"/><circle cx="106" cy="118" r="2" fill="#FF9DBF"/>' +
    '<path d="M45 123 q3 -5 7 -3 q4 -1 5 3 Z" fill="#69B36B" stroke="#2F6B3B" stroke-width="1.3"/>' +
    '<rect x="22" y="121" width="11" height="3" rx="1" fill="#CFC8B8" stroke="#6E6557" stroke-width="1.2"/><rect x="25.4" y="115" width="4.2" height="6" fill="#D9D2C4" stroke="#6E6557" stroke-width="1.1"/><rect x="22.6" y="109" width="9.8" height="6.4" rx="1.2" fill="#FFF2A8" stroke="#6E6557" stroke-width="1.2"/><path d="M20.4 109 L27.5 103.4 L34.6 109 Z" fill="#8F8878" stroke="#4E4A42" stroke-width="1.3"/>' +
  '</svg>';
  if (lv === 7) return o +
    /* Lv.7 별빛 온실 저택 — 별이 빛나는 유리 돔 · 아치 유리창 · 반딧불 조명 · 화분 가득 */
    '<ellipse cx="60" cy="125" rx="54" ry="7" fill="#07061A" opacity=".45"/>' +
    '<circle cx="60" cy="58" r="44" fill="#BFE6FF" opacity=".10"/>' +
    '<rect x="20" y="86" width="80" height="38" rx="3" fill="#EAF6EE" stroke="#4B6B5A" stroke-width="2.4"/>' +
    '<rect x="25" y="92" width="21" height="26" rx="3" fill="#BFE6FF" stroke="#4B6B5A" stroke-width="2"/>' +
    '<path d="M35.5 92 v26 M25 101 h21 M25 110 h21" stroke="#4B6B5A" stroke-width="1.3"/>' +
    '<rect x="74" y="92" width="21" height="26" rx="3" fill="#FFE9A8" stroke="#4B6B5A" stroke-width="2"/>' +
    '<path d="M84.5 92 v26 M74 101 h21 M74 110 h21" stroke="#4B6B5A" stroke-width="1.3"/>' +
    '<path d="M50 124 v-24 Q50 94 60 94 Q70 94 70 100 v24 Z" fill="#FFE48C" stroke="#4B6B5A" stroke-width="2.2"/>' +
    '<path d="M60 94 v30 M50 106 h20" stroke="#8A6A3A" stroke-width="1.3"/>' +
    '<circle cx="65" cy="114" r="1.6" fill="#8A5A16"/>' +
    '<path d="M28 86 Q28 40 60 30 Q92 40 92 86 Z" fill="#BFE6FF" fill-opacity=".92" stroke="#4B6B5A" stroke-width="2.6" stroke-linejoin="round"/>' +
    '<path d="M60 30 v56 M40 44 Q60 54 80 44 M34 62 Q60 72 86 62 M44 37 Q60 47 76 37" stroke="#6FA5C9" stroke-width="1.7" fill="none"/>' +
    '<path d="M42 58 Q48 42 62 35 L66 40 Q54 47 48 62 Z" fill="#FFFFFF" opacity=".42"/>' +
    '<circle cx="40" cy="80" r="5.5" fill="#69B36B" stroke="#2F6B3B" stroke-width="1.3"/><circle cx="47" cy="82" r="4.6" fill="#8CD8A8" stroke="#2F6B3B" stroke-width="1.2"/>' +
    '<circle cx="80" cy="80" r="5.5" fill="#69B36B" stroke="#2F6B3B" stroke-width="1.3"/><circle cx="73" cy="82" r="4.6" fill="#8CD8A8" stroke="#2F6B3B" stroke-width="1.2"/>' +
    '<circle cx="40" cy="77" r="1.8" fill="#FF9DBF"/><circle cx="80" cy="77" r="1.8" fill="#FFE27A"/><circle cx="76" cy="84" r="1.5" fill="#FF9DBF"/>' +
    '<path d="M60 30 v-8" stroke="#4B6B5A" stroke-width="2.4" stroke-linecap="round"/>' +
    '<path d="M60 8 l3.2 6.2 l6.8 1 l-4.9 4.8 l1.2 6.8 l-6.3 -3.3 l-6.3 3.3 l1.2 -6.8 l-4.9 -4.8 l6.8 -1 Z" fill="#FFE27A" stroke="#C8921E" stroke-width="1.5" stroke-linejoin="round"/>' +
    '<circle cx="40" cy="60" r="1.9" fill="#FFE27A"/><circle cx="80" cy="60" r="1.9" fill="#FFE27A"/><circle cx="52" cy="74" r="1.9" fill="#FFE27A"/><circle cx="68" cy="74" r="1.9" fill="#FFE27A"/><circle cx="60" cy="50" r="1.8" fill="#FFE27A"/>' +
    '<path d="M8 124 l1 -8 h12 l1 8 Z" fill="#D98545" stroke="#8A4E20" stroke-width="1.6" stroke-linejoin="round"/><circle cx="15" cy="111" r="5.4" fill="#5FA867" stroke="#2F6B3B" stroke-width="1.4"/><circle cx="10.6" cy="114" r="4" fill="#7CC77A" stroke="#2F6B3B" stroke-width="1.3"/><circle cx="15" cy="108" r="1.5" fill="#FF9DBF"/>' +
    '<path d="M100 124 l1 -8 h12 l1 8 Z" fill="#D98545" stroke="#8A4E20" stroke-width="1.6" stroke-linejoin="round"/><circle cx="107" cy="111" r="5.4" fill="#5FA867" stroke="#2F6B3B" stroke-width="1.4"/><circle cx="111.4" cy="114" r="4" fill="#7CC77A" stroke="#2F6B3B" stroke-width="1.3"/><circle cx="107" cy="108" r="1.5" fill="#FFE27A"/>' +
    '<path d="M14 22 l1.4 3.8 l3.8 1.4 l-3.8 1.4 l-1.4 3.8 l-1.4 -3.8 l-3.8 -1.4 l3.8 -1.4 Z" fill="#FFF2A8"/>' +
    '<path d="M106 18 l1.3 3.4 l3.4 1.3 l-3.4 1.3 l-1.3 3.4 l-1.3 -3.4 l-3.4 -1.3 l3.4 -1.3 Z" fill="#FFF2A8"/>' +
    '<circle cx="99" cy="44" r="1.8" fill="#FFF2A8"/><circle cx="20" cy="46" r="1.6" fill="#FFE27A"/><circle cx="30" cy="30" r="1.4" fill="#FFE27A"/>' +
  '</svg>';
  if (lv === 8) return o +
    /* Lv.8 구름 타워 하우스 — 구름 위 전망대 타워 · 파스텔 무지개 · 반짝 창문 */
    '<ellipse cx="60" cy="125" rx="54" ry="7" fill="#07061A" opacity=".45"/>' +
    '<path d="M10 96 A50 50 0 0 1 110 96" fill="none" stroke="#FF9AA8" stroke-width="5" opacity=".75"/>' +
    '<path d="M15 96 A45 45 0 0 1 105 96" fill="none" stroke="#FFD86B" stroke-width="5" opacity=".75"/>' +
    '<path d="M20 96 A40 40 0 0 1 100 96" fill="none" stroke="#8FD8F5" stroke-width="5" opacity=".75"/>' +
    '<ellipse cx="28" cy="118" rx="20" ry="9" fill="#FFFFFF" stroke="#C9D6EC" stroke-width="2"/>' +
    '<ellipse cx="92" cy="118" rx="22" ry="9.5" fill="#FFFFFF" stroke="#C9D6EC" stroke-width="2"/>' +
    '<ellipse cx="60" cy="123" rx="26" ry="7.5" fill="#FFFFFF" stroke="#C9D6EC" stroke-width="2"/>' +
    '<rect x="44" y="48" width="32" height="74" rx="4" fill="#EAF2FF" stroke="#4A5C8C" stroke-width="2.4"/>' +
    '<path d="M44 60 h32 M44 74 h32 M44 88 h32 M44 102 h32" stroke="#B9C8E8" stroke-width="1.4"/>' +
    '<rect x="49" y="64" width="9" height="9" rx="1.5" fill="#FFE48C" stroke="#4A5C8C" stroke-width="1.4"/>' +
    '<rect x="62" y="64" width="9" height="9" rx="1.5" fill="#BFE6FF" stroke="#4A5C8C" stroke-width="1.4"/>' +
    '<rect x="49" y="78" width="9" height="9" rx="1.5" fill="#BFE6FF" stroke="#4A5C8C" stroke-width="1.4"/>' +
    '<rect x="62" y="78" width="9" height="9" rx="1.5" fill="#FFE48C" stroke="#4A5C8C" stroke-width="1.4"/>' +
    '<rect x="49" y="92" width="9" height="9" rx="1.5" fill="#FFE48C" stroke="#4A5C8C" stroke-width="1.4"/>' +
    '<rect x="62" y="92" width="9" height="9" rx="1.5" fill="#FFE48C" stroke="#4A5C8C" stroke-width="1.4"/>' +
    '<path d="M56 122 v-12 Q56 104 60 104 Q64 104 64 110 v12 Z" fill="#8C9EFF" stroke="#4A5C8C" stroke-width="1.8"/>' +
    '<rect x="34" y="38" width="52" height="11" rx="4" fill="#BFE6FF" stroke="#3E54A8" stroke-width="2.2"/>' +
    '<path d="M42 38 v11 M50 38 v11 M58 38 v11 M66 38 v11 M74 38 v11" stroke="#3E54A8" stroke-width="1.3" opacity=".8"/>' +
    '<rect x="30" y="48" width="60" height="5" rx="2.5" fill="#A9B8E8" stroke="#3E54A8" stroke-width="1.8"/>' +
    '<path d="M38 38 Q42 20 60 10 Q78 20 82 38 Z" fill="#6C8CFF" stroke="#2C4BA8" stroke-width="2.4" stroke-linejoin="round"/>' +
    '<path d="M46 32 Q52 22 60 15 Q68 22 74 32" fill="none" stroke="#9FB8FF" stroke-width="2"/>' +
    '<path d="M60 10 v-7" stroke="#2C4BA8" stroke-width="2.4" stroke-linecap="round"/>' +
    '<circle cx="60" cy="4.4" r="3.2" fill="#FFE27A" stroke="#C8921E" stroke-width="1.3"/>' +
    '<ellipse cx="38" cy="106" rx="12" ry="4.4" fill="#FFFFFF" opacity=".95"/>' +
    '<ellipse cx="84" cy="100" rx="11" ry="4.2" fill="#FFFFFF" opacity=".95"/>' +
    '<path d="M16 30 l1.4 3.6 l3.6 1.4 l-3.6 1.4 l-1.4 3.6 l-1.4 -3.6 l-3.6 -1.4 l3.6 -1.4 Z" fill="#FFF2A8"/>' +
    '<path d="M104 24 l1.2 3.2 l3.2 1.2 l-3.2 1.2 l-1.2 3.2 l-1.2 -3.2 l-3.2 -1.2 l3.2 -1.2 Z" fill="#FFF2A8"/>' +
    '<path d="M88 36 q3 -3 6 0 M94 36 q3 -3 6 0" stroke="#DCE8FF" stroke-width="1.6" fill="none" stroke-linecap="round"/>' +
  '</svg>';
  if (lv === 9) return o +
    /* Lv.9 크리스탈 캐슬 — 얼음 결정 첨탑 · 보랏빛·하늘빛 크리스탈 · 반짝이는 창 */
    '<ellipse cx="60" cy="125" rx="54" ry="7" fill="#07061A" opacity=".45"/>' +
    '<circle cx="60" cy="60" r="46" fill="#BFE6FF" opacity=".10"/>' +
    '<path d="M12 125 L24 109 H96 L108 125 Z" fill="#DCEBFF" stroke="#6A83C9" stroke-width="2.2" stroke-linejoin="round"/>' +
    '<rect x="20" y="62" width="16" height="52" fill="#E8F2FF" stroke="#5A76C4" stroke-width="2.4"/>' +
    '<path d="M28 30 L39 60 H17 Z" fill="#C9B8FF" stroke="#6C56C4" stroke-width="2.2" stroke-linejoin="round"/>' +
    '<path d="M28 30 L28 60 L34 60 Z" fill="#B7A4F5" opacity=".7"/>' +
    '<rect x="84" y="62" width="16" height="52" fill="#E8F2FF" stroke="#5A76C4" stroke-width="2.4"/>' +
    '<path d="M92 30 L103 60 H81 Z" fill="#C9B8FF" stroke="#6C56C4" stroke-width="2.2" stroke-linejoin="round"/>' +
    '<path d="M92 30 L92 60 L98 60 Z" fill="#B7A4F5" opacity=".7"/>' +
    '<rect x="36" y="76" width="48" height="38" fill="#F1F7FF" stroke="#5A76C4" stroke-width="2.4"/>' +
    '<path d="M46 76 l-4 38 M58 76 l-2 38 M74 76 l4 38 M82 76 l-2 38" stroke="#B7CCF2" stroke-width="1.4"/>' +
    '<rect x="48" y="52" width="24" height="62" fill="#F7FBFF" stroke="#5A76C4" stroke-width="2.4"/>' +
    '<path d="M60 4 L76 34 L70 52 H50 L44 34 Z" fill="#B7E2FF" stroke="#4C7BC9" stroke-width="2.4" stroke-linejoin="round"/>' +
    '<path d="M60 4 L44 34 L60 50 Z" fill="#8FD0FF" opacity=".65"/>' +
    '<path d="M60 4 L76 34 L60 50 Z" fill="#FFFFFF" opacity=".45"/>' +
    '<path d="M60 4 L60 50 M44 34 H76" stroke="#4C7BC9" stroke-width="1.3" opacity=".75"/>' +
    '<circle cx="60" cy="4" r="2.6" fill="#FFFFFF" stroke="#4C7BC9" stroke-width="1.2"/>' +
    '<rect x="54" y="62" width="12" height="17" rx="6" fill="#FFE48C" stroke="#5A76C4" stroke-width="1.8"/>' +
    '<path d="M60 62 v17" stroke="#8A6A3A" stroke-width="1.1"/>' +
    '<path d="M24 78 q3.4 -5.4 6.8 0 v12 h-6.8 Z" fill="#FFE48C" stroke="#5A76C4" stroke-width="1.6"/>' +
    '<path d="M89.2 78 q3.4 -5.4 6.8 0 v12 h-6.8 Z" fill="#FFE48C" stroke="#5A76C4" stroke-width="1.6"/>' +
    '<path d="M52 114 v-14 Q52 94 60 94 Q68 94 68 100 v14 Z" fill="#8C6CFF" stroke="#4A34A8" stroke-width="2.1"/>' +
    '<path d="M60 94 v20" stroke="#C9B8FF" stroke-width="1.3"/>' +
    '<circle cx="65" cy="106" r="1.5" fill="#FFE27A"/>' +
    '<path d="M32 109 l6 16 M52 109 l3 16 M72 109 l-3 16 M88 109 l-6 16" stroke="#B7CCF2" stroke-width="1.4"/>' +
    '<path d="M14 38 l3.4 5 l-3.4 5 l-3.4 -5 Z" fill="#C9B8FF" stroke="#6C56C4" stroke-width="1.4"/>' +
    '<path d="M106 36 l3.2 4.6 l-3.2 4.6 l-3.2 -4.6 Z" fill="#BFE6FF" stroke="#4C7BC9" stroke-width="1.4"/>' +
    '<path d="M98 18 l1.4 3.8 l3.8 1.4 l-3.8 1.4 l-1.4 3.8 l-1.4 -3.8 l-3.8 -1.4 l3.8 -1.4 Z" fill="#FFFFFF"/>' +
    '<path d="M18 20 l1.3 3.4 l3.4 1.3 l-3.4 1.3 l-1.3 3.4 l-1.3 -3.4 l-3.4 -1.3 l3.4 -1.3 Z" fill="#FFF2A8"/>' +
    '<circle cx="24" cy="56" r="1.7" fill="#FFF2A8"/><circle cx="98" cy="56" r="1.7" fill="#FFF2A8"/><circle cx="40" cy="46" r="1.5" fill="#BFE6FF"/><circle cx="80" cy="46" r="1.5" fill="#BFE6FF"/>' +
  '</svg>';
  return o +
    /* Lv.10 남산 뷰 황금 궁전 — 황금 기와 이층 전각 · 왕관 지붕 · 홍등 · 황금 분수 · 별빛 축제 */
    '<ellipse cx="60" cy="125" rx="56" ry="7" fill="#07061A" opacity=".5"/>' +
    '<ellipse cx="60" cy="122" rx="50" ry="13" fill="#FFD45C" opacity=".28"/>' +
    '<path d="M6 122 V76" stroke="#8A5A16" stroke-width="2.2" stroke-linecap="round"/><path d="M6 77 L17 80.4 L6 84 Z" fill="#FF6B6B" stroke="#B53A3A" stroke-width="1.2" stroke-linejoin="round"/>' +
    '<path d="M114 122 V76" stroke="#8A5A16" stroke-width="2.2" stroke-linecap="round"/><path d="M114 77 L103 80.4 L114 84 Z" fill="#FF6B6B" stroke="#B53A3A" stroke-width="1.2" stroke-linejoin="round"/>' +
    '<rect x="12" y="112" width="96" height="11" rx="2" fill="#EEDFC0" stroke="#8A6A2A" stroke-width="2.2"/>' +
    '<path d="M12 116 h96" stroke="#C9A24A" stroke-width="1.6"/>' +
    '<rect x="22" y="107" width="76" height="6" rx="1.5" fill="#F7E8C4" stroke="#8A6A2A" stroke-width="1.6"/>' +
    '<rect x="14" y="86" width="15" height="24" fill="#FBF0D6" stroke="#7A4A18" stroke-width="2.2"/>' +
    '<path d="M9 88 L21.5 72 L34 88 Q21.5 84 9 88 Z" fill="#F3C452" stroke="#8A5A16" stroke-width="2.2" stroke-linejoin="round"/>' +
    '<rect x="91" y="86" width="15" height="24" fill="#FBF0D6" stroke="#7A4A18" stroke-width="2.2"/>' +
    '<path d="M86 88 L98.5 72 L111 88 Q98.5 84 86 88 Z" fill="#F3C452" stroke="#8A5A16" stroke-width="2.2" stroke-linejoin="round"/>' +
    '<rect x="24" y="84" width="72" height="27" fill="#FBF0D6" stroke="#7A4A18" stroke-width="2.6"/>' +
    '<path d="M30 84 v27 M44 84 v27 M60 84 v27 M76 84 v27 M90 84 v27" stroke="#B5523A" stroke-width="4"/>' +
    '<rect x="33" y="88" width="9" height="13" rx="1.5" fill="#FFE48C" stroke="#7A4A18" stroke-width="1.4"/>' +
    '<rect x="79" y="88" width="9" height="13" rx="1.5" fill="#FFE48C" stroke="#7A4A18" stroke-width="1.4"/>' +
    '<circle cx="60" cy="101" r="16" fill="#FFE08A" opacity=".24"/>' +
    '<path d="M50 111 v-17 Q50 91 60 91 Q70 91 70 97 v14 Z" fill="#FFE48C" stroke="#7A4A18" stroke-width="2.1"/>' +
    '<path d="M60 91 v20 M50 102 h20" stroke="#8A5A16" stroke-width="1.3"/>' +
    '<circle cx="65.6" cy="103.4" r="1.7" fill="#8A5A16"/>' +
    '<path d="M4 87 Q12 72 30 65 Q60 55 90 65 Q108 72 116 87 Q100 81 86 81 H34 Q20 81 4 87 Z" fill="#F3C452" stroke="#8A5A16" stroke-width="2.6" stroke-linejoin="round"/>' +
    '<path d="M22 76 Q60 65 98 76 M32 70 Q60 61 88 70" stroke="#D09A2A" stroke-width="1.8" fill="none"/>' +
    '<path d="M10 84 Q60 76 110 84" stroke="#FFE9A8" stroke-width="2.4" fill="none" stroke-linecap="round"/>' +
    '<path d="M19 82 v4 M101 82 v4" stroke="#7A4A18" stroke-width="1.6"/><circle cx="19" cy="90" r="4.4" fill="#FF6B6B" stroke="#B53A3A" stroke-width="1.5"/><circle cx="101" cy="90" r="4.4" fill="#FF6B6B" stroke="#B53A3A" stroke-width="1.5"/><circle cx="19" cy="90" r="1.4" fill="#FFE27A"/><circle cx="101" cy="90" r="1.4" fill="#FFE27A"/>' +
    '<rect x="40" y="54" width="40" height="22" fill="#FBF0D6" stroke="#7A4A18" stroke-width="2.4"/>' +
    '<path d="M46 54 v22 M60 54 v22 M74 54 v22" stroke="#B5523A" stroke-width="3.4"/>' +
    '<rect x="50" y="58" width="8" height="11" rx="1.5" fill="#FFE48C" stroke="#7A4A18" stroke-width="1.4"/>' +
    '<rect x="62" y="58" width="8" height="11" rx="1.5" fill="#FFE48C" stroke="#7A4A18" stroke-width="1.4"/>' +
    '<path d="M22 58 Q30 42 44 36 Q60 28 76 36 Q90 42 98 58 Q86 52 76 52 H44 Q34 52 22 58 Z" fill="#F7CE5C" stroke="#8A5A16" stroke-width="2.4" stroke-linejoin="round"/>' +
    '<path d="M44 36 Q60 28 76 36" stroke="#B8860B" stroke-width="3" fill="none" stroke-linecap="round"/>' +
    '<path d="M36 48 Q60 39 84 48" stroke="#D09A2A" stroke-width="1.7" fill="none"/>' +
    '<path d="M27 55 Q60 48 93 55" stroke="#FFE9A8" stroke-width="2.2" fill="none" stroke-linecap="round"/>' +
    '<path d="M46 34 L48 15 L55 26 L60 10 L65 26 L72 15 L74 34 Z" fill="#FFD65C" stroke="#A8791B" stroke-width="2.2" stroke-linejoin="round"/>' +
    '<rect x="46" y="32" width="28" height="6" rx="2.4" fill="#E8B333" stroke="#A8791B" stroke-width="1.8"/>' +
    '<circle cx="52" cy="27.6" r="2" fill="#FF8FA8"/><circle cx="60" cy="25.6" r="2.2" fill="#8FD8FF"/><circle cx="68" cy="27.6" r="2" fill="#FF8FA8"/>' +
    '<circle cx="60" cy="10" r="2.6" fill="#FFF6C8" stroke="#A8791B" stroke-width="1.2"/><circle cx="48" cy="15" r="1.9" fill="#FFF6C8" stroke="#A8791B" stroke-width="1.1"/><circle cx="72" cy="15" r="1.9" fill="#FFF6C8" stroke="#A8791B" stroke-width="1.1"/>' +
    '<ellipse cx="106" cy="122.6" rx="8.6" ry="3.4" fill="#FFE9A8" stroke="#A8791B" stroke-width="1.5"/>' +
    '<path d="M106 121.4 v-8.4 M106 113.6 q-4 2.8 -5.4 6 M106 113.6 q4 2.8 5.4 6" stroke="#FFE27A" stroke-width="1.5" fill="none" stroke-linecap="round"/>' +
    '<path d="M18 34 l1.6 4.2 l4.2 1.6 l-4.2 1.6 l-1.6 4.2 l-1.6 -4.2 l-4.2 -1.6 l4.2 -1.6 Z" fill="#FFF2A8"/>' +
    '<path d="M102 28 l1.5 4 l4 1.5 l-4 1.5 l-1.5 4 l-1.5 -4 l-4 -1.5 l4 -1.5 Z" fill="#FFF2A8"/>' +
    '<path d="M30 22 l1.1 3 l3 1.1 l-3 1.1 l-1.1 3 l-1.1 -3 l-3 -1.1 l3 -1.1 Z" fill="#FFE27A"/>' +
    '<circle cx="11" cy="54" r="1.8" fill="#FFF2A8"/><circle cx="109" cy="52" r="1.8" fill="#FFF2A8"/><circle cx="86" cy="12" r="1.7" fill="#FFF2A8"/><circle cx="36" cy="10" r="1.6" fill="#FFE27A"/>' +
    '<path d="M90 104 l1.6 -5 l1.6 5 Z M27 104 l1.6 -5 l1.6 5 Z" fill="#FFE9A8" stroke="#C8961E" stroke-width=".9"/>' +
  '</svg>';
}

/* ---------- 모찌의 집 진화 10단계 미리보기 모달 ---------- */
function petHouseTiersHTML() {
  const lvinfo = petLevelInfo(PET.xp);
  const cur = petHouseInfo(lvinfo.lv);
  const nextHouse = PET_HOUSES[cur.lv] || null;
  const rows = PET_HOUSES.map(function (h) {
    const state = h.lv < cur.lv ? 'done' : (h.lv === cur.lv ? 'now' : 'next');
    const tag = state === 'now' ? '<span class="ht-tag now">지금 우리 집</span>' : (state === 'done' ? '<span class="ht-tag done">✓ 완성</span>' : '<span class="ht-tag locked">Lv.' + h.lv + ' 달성</span>');
    const sb = petStageBg(h.lv);
    const sbNew = (h.lv === 1) ? ('📍 ' + sb.place + ' 배경') : (sb.key !== petStageBg(h.lv - 1).key ? sb.modal : (sb.loc.replace(/^[^ ]+ /, '') + ' 배경'));
    const unlock = '<div class="ht-unlock" data-world="' + sb.key + '">' + sbNew + '</div>';
    return '<div class="ht-row ' + state + '" role="listitem" data-house-lv="' + h.lv + '">' +
      '<div class="ht-art">' + petHouseSVG(h.lv) + '</div>' +
      '<div class="ht-info"><div class="ht-top"><b>Lv.' + h.lv + '</b><span class="ht-nm">' + h.emoji + ' ' + esc(h.name) + '</span>' + tag + '</div>' +
      '<div class="ht-desc">' + esc(h.desc) + '</div>' + unlock + '</div></div>';
  }).join('');
  const hint = nextHouse
    ? '모찌가 <b>Lv.' + lvinfo.nextLv + '</b>가 되면 집이 <b>' + esc(nextHouse.name) + '</b>(으)로 변신해요!' + (petStageBg(nextHouse.lv).key !== petStageBg(cur.lv).key ? ' ✈️ <b>' + esc(petStageBg(nextHouse.lv).place) + '</b> 배경도 열려요!' : '') + ' <b>' + nfmt(lvinfo.toNext) + ' XP</b>만 더 모으면 돼요.'
    : '최고 단계 달성! 남산이 내려다보이는 <b>황금 궁전</b> 완성 ✨';
  return '<div class="modal-title">🏠 모찌의 집 진화</div>' +
    '<p class="modal-desc">모찌가 자랄수록 집도 함께 좋아져요. 지금은 <b>Lv.' + cur.lv + ' ' + cur.emoji + ' ' + esc(cur.name) + '</b>이에요.<br>' + hint + '</p>' +
    '<div class="house-tiers" role="list" aria-label="모찌의 집 진화 10단계 (스크롤해서 모두 보기)">' + rows + '</div>' +
    '<div class="modal-btns"><button type="button" class="btn soft" data-act="pet-travel-picker">✈️ 여행지 고르기</button><button type="button" class="btn pri" data-act="close-modal">좋아요!</button></div>';
}
function petShowHouseTiers() {
  openModal(petHouseTiersHTML(), {
    after: function (root) {
      try {
        const list = root.querySelector('.house-tiers'); const now = root.querySelector('.ht-row.now');
        if (list && now) {
          const lr = list.getBoundingClientRect(), nr = now.getBoundingClientRect();
          list.scrollTop = Math.max(0, list.scrollTop + (nr.top - lr.top) - (list.clientHeight - nr.height) / 2);
        }
      } catch (e) { }
    }
  });
}

/* ---------- ✈️ 여행지 고르기 모달 (내 레벨 이하 배경·나라 자유 이동) ---------- */
function petTravelPickerHTML() {
  const lv = petLevelInfo(PET.xp).lv;
  const def = petDefaultWorld();
  const now = petWorldEffective();
  const rows = PET_STAGE_BGS.map(function (w, i) {
    const locked = w.minLv > def.minLv;
    const isNow = w.key === now.key;
    const isDef = w.key === def.key;
    const range = petWorldLvRange(i);
    let cls, tag, aria;
    if (locked) { cls = 'locked'; tag = '🔒 ' + range + ' 달성 시 열림'; aria = w.loc + ' · ' + range + ' · 아직 잠겨 있어요'; }
    else if (isNow) { cls = 'now'; tag = '✓ 현재 위치'; aria = w.loc + ' · 지금 여행 중인 곳'; }
    else if (isDef) { cls = 'open'; tag = '🏠 내 레벨 기본 ›'; aria = w.loc + ' · 내 레벨 기본 배경으로 여행하기'; }
    else { cls = 'open'; tag = '이동 가능 ›'; aria = w.loc + ' · 여기로 여행하기'; }
    const curAttr = isNow ? ' aria-current="true"' : '';
    return '<button type="button" class="tv-row ' + cls + '" data-act="pet-travel-go" data-world="' + w.key + '" data-lv="' + w.minLv + '"' + (locked ? ' disabled aria-disabled="true"' : '') + ' aria-label="' + esc(aria) + '"' + curAttr + '>' +
      '<span class="tv-thumb" style="background-image:url(' + w.img + ')" aria-hidden="true"></span>' +
      '<span class="tv-info">' +
        '<span class="tv-top"><b class="tv-range">' + range + '</b><span class="tv-name">' + esc(w.loc) + '</span><span class="tv-tag ' + cls + '">' + tag + '</span></span>' +
        '<span class="tv-sub">' + esc(w.place) + (isDef ? ' · 내 레벨 기본 배경' : (isNow ? ' · 지금 이곳에서 여행 중' : '')) + '</span>' +
      '</span>' +
    '</button>';
  }).join('');
  const canDefault = now.key !== def.key;
  return '<div class="modal-title">✈️ 여행지 고르기</div>' +
    '<p class="modal-desc">지금 <b>Lv.' + lv + '</b>라서 <b>' + esc(def.loc) + '</b> 이하 여행지는 어디든 갈 수 있어요!<br>여행해도 <b>레벨·XP·코인</b>은 그대로예요. 🔒 잠긴 여행지는 레벨이 오르면 열려요.</p>' +
    '<div class="travel-list" role="list" aria-label="여행지 7곳">' + rows + '</div>' +
    (canDefault
      ? '<button type="button" class="travel-home-btn" id="travelHomeBtn" data-act="pet-travel-default">🏠 내 레벨 기본 배경으로 <span>' + esc(def.loc) + '</span></button>'
      : '<div class="travel-home-note" id="travelHomeNote">🏠 지금 내 레벨 기본 배경에 있어요</div>') +
    '<div class="modal-btns"><button type="button" class="btn ghost" data-act="close-modal">닫기</button></div>';
}
function petShowTravelPicker() {
  openModal(petTravelPickerHTML());
}

/* ---------- 무대(스테이지) ---------- */
function petStageSceneHTML() {
  let period = 'morning', season = 'winter', weather = 'Clear';
  try {
    if (typeof wxCompute === 'function') wxCompute();
    period = WX.period || period; season = WX.season || season; weather = WX.weather || weather;
  } catch (e) { }
  const stars = [];
  for (let i = 0; i < 12; i++) stars.push('<i class="dec-star" style="left:' + ((i * 53 + 7) % 94) + '%;top:' + ((i * 29 + 6) % 46) + '%;animation-delay:' + ((i % 5) * 0.4).toFixed(1) + 's"></i>');
  const placed = (PET.equip.bg || []).map(function (id) {
    if (!petItem(id)) return '';
    return '<span class="dec-bgitem dec-bg-' + id + '">' + petBgArtHTML(id) + '</span>';
  }).join('');
  const opt = { cls: '', armCls: '', sproutCls: '', eyeCls: '', outfit: { season: season, period: period }, pet: petEquipForSVG() };
  const fresh = petReactFresh();
  /* 🥚 다마고치: 자는 중이면 밤 오버레이 + 눈 감음 + Zzz, 응가·먼지가 있으면 무대에 표시 */
  const sleepOn = (typeof tamaIsSleeping === 'function') && tamaIsSleeping();
  const house = petHouseInfo(petLevelInfo(PET.xp).lv);
  const pal = (typeof petActiveFriend === 'function') ? petActiveFriend() : null;
  const palHTML = pal ? '<button type="button" class="dec-pal" id="petStagePal" data-act="pet-pal-tap" data-pet="' + pal.id + '" aria-label="' + esc(pal.name) + '와(과) 놀기" title="' + esc(pal.name) + ' · 눌러서 놀아 주기">' + petFriendSVG(pal.id, 'pp-stage-svg') + '</button>' : '';
  let badge = '';
  try { badge = '<span class="dec-stage-badge">' + (typeof wxIconSVG === 'function' ? wxIconSVG(weather, period === 'night') : '') + esc(WX_SEASON_KO[season] + ' · ' + WX_PERIOD_KO[period] + ' · ' + WX_WEATHER_KO[weather]) + '</span>'; } catch (e) { badge = ''; }
  /* 🌍 레벨별 세계 배경: 내 레벨 기본 배경(Lv.1~3 서울 · Lv.4~5 일본 · Lv.6 싱가포르 · Lv.7 몰디브 · Lv.8 프랑스 · Lv.9 우주 · Lv.10 은하계)
     ✈️ 여행지로 내 레벨 이하의 나라를 골랐다면 그곳을 보여 준다 */
  const world = petWorldEffective();
  const defWorld = petDefaultWorld();
  const locAria = world.loc + ' · 눌러서 여행지 고르기' + (world.key !== defWorld.key ? ' (내 레벨 기본 배경: ' + defWorld.loc + ')' : '');
  const placeHtml = '<button type="button" class="dec-loc dec-loc-btn" id="petStageLoc" data-act="pet-travel-picker" data-world="' + world.key + '" title="눌러서 여행지 고르기" aria-label="' + esc(locAria) + '">' + world.loc + '<span class="dec-loc-chev" aria-hidden="true">▾</span></button>';
  return '<div class="dec-stage seoul-night world-' + world.key + (world.key !== defWorld.key ? ' visiting' : '') + (sleepOn ? ' tama-night-on' : '') + '" id="petStage" data-period="' + period + '" data-season="' + season + '" data-weather="' + weather + '" data-house-lv="' + house.lv + '" data-world="' + world.key + '" data-default-world="' + defWorld.key + '" data-place="' + world.key + '" data-tama-sleeping="' + (sleepOn ? '1' : '0') + '">' +
    '<div class="dec-sky"><div class="dec-seoul" aria-hidden="true"></div><span class="dec-celestial"></span>' + stars.join('') + '<div class="dec-hill"></div><div class="dec-ground"></div><div class="dec-road"></div><div class="wx-layer">' + (typeof wxFxHTML === 'function' ? wxFxHTML(weather) : '') + '</div></div>' +
    badge + placeHtml + placed +
    '<div class="dec-mozzi-halo" aria-hidden="true"></div>' +
    '<button type="button" class="dec-house dec-house-lv' + house.lv + '" id="petHouseBtn" data-act="pet-house-tiers" data-house-lv="' + house.lv + '" title="눌러서 집 진화 단계 보기" aria-label="모찌의 집 Lv.' + house.lv + ' ' + esc(house.name) + ' — 집 진화 단계 보기">' + petHouseSVG(house.lv) + '</button>' +
    '<button type="button" class="dec-house-badge" id="petHouseBadge" data-act="pet-house-tiers" title="눌러서 집 진화 단계 보기" aria-label="모찌의 집 진화 단계 보기"><span class="dhb-emo" aria-hidden="true">🏠</span> Lv.' + house.lv + ' ' + esc(house.name) + '</button>' +
    '<div class="dec-mozzi' + (fresh ? ' pet-react' : '') + (sleepOn ? ' tama-sleep' : '') + '" id="petStageMozzi">' + mozziSVG(opt) + '</div>' +
    palHTML +
    (sleepOn ? '<div class="tama-night" id="tamaNight" aria-hidden="true"></div><div class="tama-zzz" id="tamaZzz" aria-hidden="true"><i>Z</i><i>z</i><i>z</i></div>' : '') +
    (typeof tamaPoopHTML === 'function' ? tamaPoopHTML() : '') +
    (fresh ? '<div class="dec-line" id="petStageLine">' + esc(PET.reaction.line) + '</div>' : '') +
  '</div>';
}
function petStageAfter() {
  if (!petReactFresh()) return;
  const at = PET.reaction.at;
  setTimeout(function () {
    if (!PET.reaction || PET.reaction.at !== at) return;
    PET.reaction = null;
    document.querySelectorAll('.pet-react').forEach(function (el) { el.classList.remove('pet-react'); });
    const ln = document.getElementById('petStageLine'); if (ln && ln.parentNode) ln.parentNode.removeChild(ln);
  }, 1500);
}

/* ---------- 홈 요약 카드 ---------- */
function petStreakBadgeCls(st) { return 'pet-streak-badge' + (st.done ? ' done' : '') + (st.broken ? ' lost' : ''); }
function petRecoverBtnHTML(st, cls) {
  const ok = PET.coins >= STREAK_RECOVER_COST;
  return '<button type="button" class="btn ' + (ok ? 'pri' : 'ghost') + ' sm ' + (cls || '') + '" data-act="pet-recover-streak">🩹 300코인으로 연승 복구</button>';
}
function petRecoverNote(st) {
  if (PET.coins >= STREAK_RECOVER_COST) return '🪙 ' + nfmt(PET.coins) + ' 보유 — 300코인을 내면 ' + st.lost + '일 연속이 이어져요';
  return '🪙 ' + nfmt(PET.coins) + ' 보유 — 300코인까지 ' + nfmt(Math.max(0, STREAK_RECOVER_COST - PET.coins)) + '코인 더 필요해요';
}
function petHomeCardInner() {
  const lv = petLevelInfo(PET.xp);
  const st = petStreakStatus();
  const goal = petNextGoal();
  const nextMs = PET_MILESTONES.filter(function (ms) { return !petClaimed(ms.n); })[0];
  const nextLeft = nextMs ? Math.max(0, nextMs.n - PET.stamps) : 0;
  const goalSub = nextMs ? (nextLeft === 0 ? nextMs.n + '칸 보물상자 열 수 있어요!' : '다음 보물상자까지 ' + nextLeft + '칸') : (lv.toNext > 0 ? '다음 레벨까지 ' + lv.toNext + 'XP' : '최고 레벨 달성 ✨');
  const xpLeft = (lv.lv >= PET_MAX_LEVEL) ? '최고 레벨 ✨' : '다음 레벨까지 ' + lv.toNext + 'XP';
  const streakTxt = st.broken ? '연승 끊김' : (st.streak > 0 ? '🔥 ' + Math.max(1, st.streak) + '일 연속' : '🔥 오늘 하면 ' + st.next + '일째');
  const goalAttrs = ' data-act="' + goal.act + '"' + (goal.cat ? ' data-cat="' + esc(goal.cat) + '"' : '') + (goal.tab ? ' data-tab="' + esc(goal.tab) + '"' : '');
  return '<div class="mhd-top">' +
      '<div class="mhd-title">🌱 내 모찌 · <b>Lv.' + lv.lv + '</b> <span class="mhd-stage-name">' + esc(lv.name) + '</span></div>' +
      '<button type="button" class="mhd-info-btn" data-act="pet-go-profile" aria-label="내정보로 가기">내정보 <span aria-hidden="true">›</span></button>' +
    '</div>' +
    '<div class="mhd-meta"><span>🪙 보유 ' + nfmt(PET.coins) + '코인</span><span class="mhd-sep" aria-hidden="true">·</span><span>' + streakTxt + '</span><span class="mhd-sep" aria-hidden="true">·</span><span>✨ ' + esc(xpLeft) + '</span>' + (petActiveFriend() ? '<span class="mhd-sep" aria-hidden="true">·</span>' + petPalNameHTML() : '') + '</div>' +
    '<div class="mhd-stage has-seoul" id="mozziHomeStage">' + petStageSceneHTML() +
      '<button type="button" class="mhd-mz-tap" data-act="pet-tap" aria-label="모찌 쓰다듬기"></button>' +
    '</div>' +
    (typeof tamaPanelHTML === 'function' ? tamaPanelHTML() : '') +
    '<div class="mhd-grid">' +
      '<button type="button" class="mhd-tile" data-act="pet-go-decorate"><span class="mhd-tile-t">👕 모찌 꾸미기 <i aria-hidden="true">›</i></span><span class="mhd-tile-d">옷장 · 배경 · 소품</span></button>' +
      '<button type="button" class="mhd-tile pink" data-act="pet-go-learn"><span class="mhd-tile-t">⭐ 코인 모으기</span><span class="mhd-tile-d">공부 · 글 · 퀴즈 보상</span></button>' +
      '<button type="button" class="mhd-tile"' + goalAttrs + '><span class="mhd-tile-t">🎯 다음 목표 <i aria-hidden="true">›</i></span><span class="mhd-tile-d">' + esc(goalSub) + '</span></button>' +
      '<button type="button" class="mhd-tile" data-act="pet-snack-stamp"><span class="mhd-tile-t">🍡 간식 주기 / 도장판 <i aria-hidden="true">›</i></span><span class="mhd-tile-d">100칸 도장판 · ' + PET.stamps + '/100</span></button>' +
    '</div>' +
    (st.broken ? '<div class="phc-recover mhd-recover">' + petRecoverBtnHTML(st, 'phc-recover-btn') + '<div class="phc-recover-note">' + esc(petRecoverNote(st)) + '</div></div>' : '');
}

/* ---------- 꾸미기: 다음 목표 · 2×2 카드 ---------- */
function petNextGoal() {
  const claim = PET_MILESTONES.filter(function (ms) { return petClaimable(ms.n); })[0];
  if (claim) return { text: claim.n + '칸 비밀 보물상자 — 지금 열 수 있어요!', act: 'pet-go-stamps' };
  const afford = PET_ITEMS.filter(function (it) { return !petIsUnlocked(it) && it.price && it.price <= PET.coins; }).sort(function (a, b) { return b.price - a.price; })[0];
  if (afford) return { text: '지금 살 수 있어요: ' + afford.emoji + ' ' + afford.name + ' (🪙 ' + afford.price + ')', act: 'pet-go-shop', cat: afford.cat };
  const nextMs = PET_MILESTONES.filter(function (ms) { return !petClaimed(ms.n); })[0];
  if (nextMs) return { text: '다음 ' + nextMs.n + '칸 비밀 보물상자 · 도장 ' + Math.max(0, nextMs.n - PET.stamps) + '개 더 모으면 열 수 있어요!', act: 'pet-go-stamps' };
  return { text: '모든 보물상자를 열었어요! 꾸미기를 마음껏 즐겨 보세요 🎉', act: 'pet-tab', tab: 'shop' };
}

/* ---- mochiHTML 호환 래퍼 (퀴즈 · 산책 · 인트로 등에서 사용) ---- */
function mochiHTML(extraClass) {
  return mozziSVG({ cls: extraClass || '', outfit: wxOutfit(), pet: petEquipForSVG() });
}

/* ---- 무대 반응(쓰다듬기 등) + 하트 버스트 ---- */
function popStageHearts(n) {
  const stage = document.getElementById('petStage'); if (!stage) return;
  for (let i = 0; i < (n || 3); i++) {
    const h = document.createElement('span'); h.className = 'pet-heart';
    h.textContent = ['💖', '💕', '✨'][i % 3];
    h.style.left = (36 + Math.random() * 28) + '%';
    h.style.bottom = (40 + Math.random() * 18) + '%';
    h.style.animationDelay = (i * 0.08) + 's';
    stage.appendChild(h);
    setTimeout(function () { h.remove(); }, 1200);
  }
}
function stageReact(line, hearts) {
  PET.reaction = { at: Date.now(), line: line || '' };
  render();
  if (hearts) popStageHearts(hearts);
}
function stageTap() {
  const t = tamaNow();
  if (!t.sleeping) { t.happy = Math.min(100, t.happy + 2); tamaSave(t); }
  const lines = ['모찌가 기뻐해! 💖', '또 쓰다듬어 줘~', '오늘도 함께해요! ✨', '모찌가 방글방글 😊'];
  stageReact(lines[Math.floor(Math.random() * lines.length)], 4);
}

/* ------------------------------------------------------------------ *
 * 9. 메인 렌더 (탭)
 * ------------------------------------------------------------------ */
let activeTab = 'home';
let decoSeg = 'bg';
let shopCat = 'head';
let stampPage = 0;
const scrollPos = {};

const view = () => document.getElementById('view');

function renderTopbar() {
  const L = levelInfo(st.xp());
  const lvPill = $('#lvPill'); if (lvPill) lvPill.textContent = 'Lv.' + L.lv;
  const vb = $('#voiceBtn');
  if (vb) {
    const on = voiceOn();
    vb.innerHTML = on ? '🔊 ON' : '🔇 OFF';
    vb.classList.toggle('off', !on);
    vb.setAttribute('aria-pressed', on ? 'true' : 'false');
    vb.setAttribute('aria-label', on ? '모찌 목소리 끄기' : '모찌 목소리 켜기');
  }
  const ab = $('#avatarBtn');
  if (ab) {
    const n = clamp(num(K.avatar, 1), 1, 10);
    const av = AVATARS.find((a) => a.n === n) || AVATARS[0];
    ab.textContent = av.emoji;
  }
}

function renderTabbar() {
  const nav = $('#tabbar');
  nav.innerHTML = TABS.map((t) =>
    '<button class="tab' + (activeTab === t.id ? ' on' : '') + '" type="button" data-tab="' + t.id + '" aria-label="' + t.label + '"' + (activeTab === t.id ? ' aria-current="page"' : '') + '>' +
      '<span class="t-emoji">' + t.emoji + '</span><span class="t-label">' + t.label + '</span></button>'
  ).join('');
}

let captureScroll = true;
function setTab(id, opts) {
  opts = opts || {};
  if (!TABS.some((t) => t.id === id)) id = 'home';
  const prev = activeTab;
  if (prev && prev !== id) scrollPos[prev] = view().scrollTop;
  activeTab = id;
  if (opts.push !== false) { try { history.replaceState(null, '', '#' + id); } catch (e) { /* noop */ } }
  captureScroll = false;
  render();
  captureScroll = true;
  view().scrollTop = scrollPos[id] || 0;
  if (opts.voice !== false && TAB_VOICE[id] && prev !== id) playVoice(TAB_VOICE[id]);
}

function render() {
  const v = view(); if (!v) return;
  if (captureScroll) scrollPos[activeTab] = v.scrollTop;
  renderTopbar(); renderTabbar();
  let html = '';
  if (activeTab === 'home') html = renderHome();
  else if (activeTab === 'learn') html = renderLearn();
  else if (activeTab === 'decorate') html = renderDecorate();
  else if (activeTab === 'create') html = renderCreate();
  else if (activeTab === 'walk') html = renderWalk();
  else if (activeTab === 'stamps') html = renderStamps();
  v.innerHTML = '<section class="pane pane-' + activeTab + '" data-pane="' + activeTab + '">' + html + '</section>';
  v.scrollTop = scrollPos[activeTab] || 0;
  afterRender();
}

/* ---------- 홈 ---------- */
function renderHome() {
  const world = currentWorld();
  const checked = lsGet(K.checkin, '') === ymd();
  const lost = num(K.streakLost, 0);

  const petCard = '<div class="pet-home-card mw-orig" id="petHomeCard">' + petHomeCardInner() + '</div>';

  const checkin =
    '<div class="card checkin-card">' +
      '<div><div class="c-title">📅 오늘의 출석</div><div class="c-sub">' + (checked ? '오늘 출석 완료! 내일 또 만나요 ✨' : '출석하면 +10 XP · 🍡 간식 1 · 🪙 10 · 🔖 도장 1') + '</div></div>' +
      '<button class="btn ' + (checked ? '' : 'pink') + '" type="button" data-act="checkin"' + (checked ? ' disabled' : '') + '>' + (checked ? '✓ 출석 완료' : '출석하기') + '</button>' +
    '</div>';

  const worldStrip =
    '<div class="card">' +
      '<div class="sec-row"><b>🌍 세계 배경 빠른 이동</b><button class="link" type="button" data-go="decorate">전체 보기 ›</button></div>' +
      '<div class="world-strip">' + WORLDS.map((w) =>
        '<button class="w-mini' + (world.key === w.key ? ' on' : '') + '" type="button" data-world="' + w.key + '"><img src="' + w.file + '" alt="' + esc(w.name) + '" loading="eager"><span>' + w.emoji + ' ' + esc(w.name) + '</span></button>'
      ).join('') + '</div>' +
    '</div>';

  const welcome =
    '<button class="welcome-hero" type="button" data-act="intro">' +
      '<span class="welcome-logo">🌀💗</span>' +
      '<span class="welcome-txt"><b>모찌월드에 오신 걸 환영해요!</b><span>청소년이 만들고, 또래가 배우는 곳 · 눌러서 모찌 인사 듣기</span></span>' +
      '<span class="welcome-play">▶</span>' +
    '</button>';

  const note = '<p class="edition-note">ℹ️ 모찌월드 웹 에디션 — 유은이의 원본 「테스트 용 🌀💓 2」 캐릭터·집·무대 렌더링을 그대로 옮겼어요. 외부 서버·AI 호출 없이 이 브라우저에만 저장돼요. <button class="link" type="button" data-act="about">자세히</button></p>';

  return petCard + checkin + worldStrip + welcome + note;
}
function itemEmoji(id) { const it = ITEM_MAP[id]; return it ? it.emoji : ''; }

/* ---------- 학습 ---------- */
function renderLearn() {
  const stats = Object.assign({ rides: 0, totalCorrect: 0, totalQ: 0, bestScore: 0, bestTotal: 0, bestPct: 0, bestCombo: 0 }, lsGet(K.coasterStats, {}));
  const sel = Object.assign({ subject: 'mix' }, lsGet(K.coasterSel, {}));
  const ltr = lsGet(K.levelTestResult, null);
  const prog = Object.assign({ done: {}, stats: { correct: 0, total: 0 } }, lsGet(K.progress, {}));
  const wrong = lsGet(K.wrongNotes, []).filter((w) => !w.reviewDone);
  const doneCount = LESSONS.filter((l) => prog.done && prog.done[l.id]).length;
  const acc = prog.stats.total > 0 ? Math.round((prog.stats.correct / prog.stats.total) * 100) : 0;

  const hero =
    '<a id="lounge15Card" class="lounge-hero" href="lounge15/index.html" aria-label="라운지 15 · 3D 도서관 들어가기">' +
      '<img class="lh-bg" src="assets/lounge15-preview.jpg" alt="라운지 15 3D 도서관 미리보기">' +
      '<div class="lh-grad"></div>' +
      '<div class="lh-top"><span class="lh-badge">🏛️ 라운지 15 · 3D 도서관</span><span class="lh-pill">15분 집중 · 2분 힐링</span></div>' +
      '<div class="lh-body">' +
        '<div class="lh-kicker">LOUNGE 15 · 3D LIBRARY</div>' +
        '<div class="lh-title">🏛️ 라운지 15</div>' +
        '<div class="lh-sub">친구들과 같은 3D 도서관에서, 전 과목을 5~10분으로 압축해 배워요</div>' +
        '<span class="lh-cta">3D 도서관 들어가기 →</span>' +
      '</div>' +
    '</a>';

  const voiceCard =
    '<div class="card voice-card">' +
      '<div><b>🔊 모찌의 학습 안내</b><span>학습 탭을 열면 모찌가 오늘의 공부를 소개해요!</span></div>' +
      '<button class="btn ghost sm" type="button" data-act="voice-learn">다시 듣기</button>' +
    '</div>';

  /* 🎢 롤러코스터 퀴즈 코스 설정 카드 (rollercoaster.js 가 과목·단원·문항 수 선택 UI 를 만든다) */
  const coaster = (window.MozziCoaster && window.MozziCoaster.setupCardHTML)
    ? window.MozziCoaster.setupCardHTML(sel, stats)
    : '<div class="card coaster-card" id="coasterCard"><div class="cc-head"><div><div class="kicker">🎢 모찌 롤러코스터 퀴즈</div><div class="cc-title">코스를 달려 볼까요?</div></div><span class="cc-emoji">🎢</span></div>' +
      '<button class="btn primary wide" type="button" data-act="quiz-start">🎢 롤러코스터 출발!</button></div>';

  const lvTest =
    '<div class="card lvtest-card" id="levelTestCard">' +
      '<div class="lvtest-top"><div><div class="kicker">📊 첫 레벨 테스트</div><div class="cc-title">' + (ltr ? '내 레벨 테스트 결과' : '과목별 5문제 · 2분이면 내 레벨 확인') + '</div></div><span class="cc-emoji">📊</span></div>' +
      (ltr && Array.isArray(ltr.subjects) ? '<div class="lvtest-res">' + ltr.subjects.map((s) =>
        '<span class="lvres">' + (s.emoji || '') + ' ' + esc(s.label) + ' ' + (s.skipped ? '건너뜀' : 'Lv.' + s.level + ' ' + esc(s.levelName)) + '</span>'
      ).join('') + '</div>' : '') +
      '<button class="btn wide ghost" type="button" data-act="lvtest-start">📊 레벨 테스트 ' + (ltr ? '다시 하기' : '하기') + '</button>' +
    '</div>';

  const lessons =
    '<div class="section-head"><b>📖 이어서 학습하기</b><span>' + doneCount + ' / ' + LESSONS.length + ' 단원 완료</span></div>' +
    '<div class="lesson-list">' + LESSONS.map((L) => {
      const done = !!(prog.done && prog.done[L.id]);
      return '<button class="lesson-card' + (done ? ' done' : '') + '" type="button" data-act="lesson" data-lesson="' + L.id + '">' +
        '<span class="ls-emoji">' + L.emoji + '</span>' +
        '<span class="ls-txt"><b>' + esc(L.title) + '</b><span>' + esc(L.subject) + ' · ' + esc(L.grade) + '</span></span>' +
        '<span class="ls-go">' + (done ? '✓' : '▶') + '</span></button>';
    }).join('') + '</div>';

  const wrongCard =
    '<div class="card wrong-card">' +
      '<div class="sec-row"><b>🧰 오답노트</b><span class="muted">복습 대기 ' + wrong.length + '개 · 퀴즈 정답률 ' + acc + '%</span></div>' +
      (wrong.length ? wrong.slice(0, 3).map((w) =>
        '<div class="wrong-item">' +
          '<div class="wq">' + esc(w.q) + '</div>' +
          '<div class="wa">내 답: <b>' + esc(w.opts && w.opts[w.userAnswer] != null ? w.opts[w.userAnswer] : '-') + '</b> · 정답: <i>' + esc(w.opts && w.opts[w.answer] != null ? w.opts[w.answer] : '-') + '</i></div>' +
          '<div class="wex">💡 ' + esc(w.explain || '') + '</div>' +
          '<button class="wbtn" type="button" data-act="wrong-review" data-key="' + esc(w.key) + '">✓ 복습 완료</button>' +
        '</div>'
      ).join('') + (wrong.length > 3 ? '<p class="muted" style="margin:0">외 ' + (wrong.length - 3) + '개 더 있어요. 틀린 문제를 맞히면 오답노트에서 사라져요!</p>' : '')
        : '<p class="muted" style="margin:0">아직 틀린 문제가 없어요! 틀린 문제는 여기에 모여 복습할 수 있어요.</p>') +
    '</div>';

  return hero + voiceCard + coaster + lvTest + lessons + wrongCard;
}

/* ---------- 꾸미기 ---------- */
function decoStageHTML() {
  return '<div class="mhd-stage has-seoul deco-mw mw-orig" id="mozziHomeStage">' + petStageSceneHTML() +
    '<button type="button" class="mhd-mz-tap" data-act="pet-tap" aria-label="모찌 쓰다듬기"></button>' +
  '</div>';
}

function bgGridHTML() {
  const cur = currentWorld().key;
  const def = petDefaultWorld();
  return '<div class="bg-grid">' + PET_STAGE_BGS.map((w) => {
    const locked = w.minLv > def.minLv;
    const on = cur === w.key;
    const nm = w.loc.replace(/^[^ ]+ /, '');
    return '<button type="button" class="bg-card' + (on ? ' on' : '') + (locked ? ' locked' : '') + '" data-world="' + w.key + '" aria-label="' + esc(nm) + ' 배경으로 바꾸기"' + (locked ? ' aria-disabled="true"' : '') + '>' +
      '<img src="' + w.img + '" alt="' + esc(nm) + '" loading="eager">' +
      (on ? '<span class="bg-on">✓ 사용 중</span>' : (locked ? '<span class="bg-on lock">🔒 Lv.' + w.minLv + '</span>' : '')) +
      '<span class="bg-name">' + w.loc + '</span>' +
    '</button>';
  }).join('') + '</div>' +
  '<p class="muted" style="margin:8px 2px 0">🖼️ 세계 배경 7곳 — 내 레벨 이하 여행지는 자유롭게 바꿀 수 있고, 더 높은 곳은 레벨이 오르면 열려요. (경복궁은 산책길 전용 배경이에요)</p>';
}

function avatarRowHTML() {
  const cur = clamp(num(K.avatar, 1), 1, 10);
  return '<div class="avatar-row">' + AVATARS.map((a) =>
    '<button type="button" class="av-chip' + (cur === a.n ? ' on' : '') + '" data-act="avatar-set" data-n="' + a.n + '"><span class="av-e">' + a.emoji + '</span><b>' + a.name + '</b></button>'
  ).join('') + '</div>';
}

function itemCardHTML(it) {
  const unlocked = st.unlocked(); const eq = st.equip(); const lv = levelInfo(st.xp()).lv;
  const owned = !!unlocked[it.id];
  let equipped = false;
  if (owned) equipped = it.cat === 'bg' ? (eq.bg || []).includes(it.id) : eq[it.cat] === it.id;
  const lvLock = it.lv && lv < it.lv;
  let state;
  if (equipped) state = it.cat === 'bg' ? '✓ 놓여 있음' : '✓ 착용 중';
  else if (owned) state = it.cat === 'bg' ? '눌러서 놓기' : '눌러서 착용';
  else if (it.chest) state = '🔒 ' + it.chest + '칸 보물상자 한정';
  else if (lvLock) state = '🔒 Lv.' + it.lv + ' 필요';
  else state = '🪙 ' + it.price + ' 코인';
  const swatch = it.cat === 'color'
    ? '<span class="swatch" style="background:' + (it.hex || 'linear-gradient(135deg,#FFD3EA,#CDE7FF,#D6FFE9)') + '"></span>'
    : '<span class="it-emoji">' + it.emoji + '</span>';
  const cls = equipped ? ' equip' : owned ? ' owned' : (it.chest || lvLock) ? ' locked' : '';
  return '<button type="button" class="item-card' + cls + '" data-act="item" data-id="' + it.id + '">' + swatch +
    '<span class="it-txt"><b class="it-name">' + esc(it.name) + '</b><span class="it-state">' + state + '</span></span></button>';
}

function shopHTML() {
  const cats = ['head', 'wear', 'prop', 'color', 'bg'];
  if (!cats.includes(shopCat)) shopCat = 'head';
  const list = ITEMS.filter((i) => i.cat === shopCat);
  const ownedCount = Object.keys(st.unlocked()).filter((id) => ITEM_MAP[id] && !ITEM_MAP[id].free).length;
  return '<div class="shop-block">' +
    '<div class="cat-chips">' + cats.map((c) =>
      '<button type="button" class="cat-chip' + (shopCat === c ? ' on' : '') + '" data-act="shop-cat" data-cat="' + c + '">' + CAT_EMOJI[c] + ' ' + CAT_LABEL[c] + '</button>'
    ).join('') + '</div>' +
    '<div class="item-grid">' + list.map(itemCardHTML).join('') + '</div>' +
    '<p class="muted" style="margin:2px 2px 0">모은 아이템 ' + ownedCount + '종 · 🪙 ' + st.coins() + '코인 · 보물상자 한정 아이템은 <b>도장·보상</b> 탭의 비밀 보물상자에서 열려요.</p>' +
  '</div>';
}

function petGridHTML() {
  const owned = lsGet(K.pets, []); const active = lsGet(K.activePet, null);
  return '<div class="pet-grid">' + PET_FRIENDS.map((p) => {
    const has = owned.includes(p.id); const on = active === p.id;
    return '<button type="button" class="pet-card2' + (has ? ' owned' : '') + (on ? ' active' : '') + '" data-act="pet-pick" data-pet="' + p.id + '">' +
      '<span class="pe">' + petFriendSVG(p.id) + '</span><b>' + esc(p.name) + '</b>' +
      '<i>' + (on ? '✓ 함께 다니는 중' : has ? '🐾 눌러서 데리기' : '🪙 ' + PET_FRIEND_PRICE + '코인 입양') + '</i></button>';
  }).join('') + '</div>' +
  '<p class="muted" style="margin:8px 2px 0">펫 친구는 ' + PET_FRIEND_PRICE + '코인으로 입양할 수 있어요. 데리고 있으면 무대 오른쪽 아래와 산책길에서 함께 다녀요!</p>';
}

function houseListHTML() {
  return '<div class="mw-orig">' + petHouseTiersHTML() + '</div>';
}

function renderDecorate() {
  let body = '';
  if (decoSeg === 'bg') body = bgGridHTML();
  else if (decoSeg === 'shop') body = '<div class="sec-row" style="margin:0 2px 6px"><b>🎨 프로필 아바타</b><span class="muted">상단바 동그라미도 바뀌어요</span></div>' + avatarRowHTML() + '<div class="sec-row" style="margin:4px 2px 6px"><b>👕 옷장·상점</b><span class="muted">🪙 ' + st.coins() + '코인</span></div>' + shopHTML();
  else if (decoSeg === 'pets') body = petGridHTML();
  else if (decoSeg === 'house') body = houseListHTML();

  return decoStageHTML() +
    '<div class="card voice-card"><div><b>🔊 모찌 꾸미기 안내</b><span>꾸미기 탭을 열면 모찌가 꾸미는 법을 알려 줘요</span></div><button class="btn ghost sm" type="button" data-act="voice-decorate">다시 듣기</button></div>' +
    '<div class="seg-tabs" id="decoSeg">' +
      '<button type="button" data-act="deco-seg" data-seg="bg" class="' + (decoSeg === 'bg' ? 'on' : '') + '">🖼️ 배경</button>' +
      '<button type="button" data-act="deco-seg" data-seg="shop" class="' + (decoSeg === 'shop' ? 'on' : '') + '">👕 옷장·상점</button>' +
      '<button type="button" data-act="deco-seg" data-seg="pets" class="' + (decoSeg === 'pets' ? 'on' : '') + '">🐾 펫 친구</button>' +
      '<button type="button" data-act="deco-seg" data-seg="house" class="' + (decoSeg === 'house' ? 'on' : '') + '">🏠 집 단계</button>' +
    '</div>' +
    '<div id="decoBody">' + body + '</div>';
}

/* ---------- 만들기 ---------- */
const createState = {
  mode: 'diary', title: '', body: '', mood: MOODS[0], images: [],
  template: 'gojoseon', theme: 'pastel', comicTitle: '', panels: null, comicData: null,
};
function ensureComicState() {
  if (!createState.panels) {
    const tpl = COMIC_TEMPLATES[createState.template] || COMIC_TEMPLATES.gojoseon;
    createState.comicTitle = tpl.title;
    createState.panels = tpl.panels.map((p) => Object.assign({}, p));
  }
}
function thumbsHTML() {
  return createState.images.map((src, i) =>
    '<div class="thumb"><img src="' + src + '" alt="사진 ' + (i + 1) + '"><button type="button" data-act="photo-remove" data-i="' + i + '" aria-label="사진 빼기">✕</button></div>'
  ).join('');
}
function postsHTML() {
  const posts = lsGet(K.posts, []);
  if (!posts.length) return '<p class="muted" style="margin:2px 2px 6px">아직 만든 기록이 없어요. 오늘의 일기나 4컷 만화를 만들어 올려 보세요!</p>';
  return '<div class="post-list">' + posts.map((p) =>
    '<div class="post-card">' +
      '<div class="post-top"><span class="post-badge' + (p.type === 'comic' ? ' comic' : '') + '">' + (p.type === 'comic' ? '🎨 4컷 만화' : '📝 ' + esc(p.mood || '일기')) + '</span><span class="post-date">' + fmtDate(p.at) + '</span></div>' +
      '<div class="post-title">' + esc(p.title || '제목 없는 기록') + '</div>' +
      (p.body ? '<div class="post-body">' + esc(p.body) + '</div>' : '') +
      (p.images && p.images.length ? '<div class="post-imgs">' + p.images.slice(0, 4).map((src) => '<img src="' + src + '" alt="기록 사진">').join('') + '</div>' : '') +
      '<button class="post-del" type="button" data-act="post-del" data-id="' + esc(p.id) + '">삭제</button>' +
    '</div>'
  ).join('') + '</div>';
}

function renderCreate() {
  const c = createState;
  const seg = '<div class="seg-tabs" id="createSeg">' +
    '<button type="button" data-act="create-mode" data-mode="diary" class="' + (c.mode === 'diary' ? 'on' : '') + '">📝 일기·메모</button>' +
    '<button type="button" data-act="create-mode" data-mode="comic" class="' + (c.mode === 'comic' ? 'on' : '') + '">🎨 4컷 만화</button>' +
  '</div>';

  let form = '';
  if (c.mode === 'diary') {
    form = '<div class="card form-card">' +
      '<div class="field"><label for="diaryTitle">제목</label><input id="diaryTitle" class="text-input" type="text" maxlength="60" placeholder="오늘의 제목을 적어 보세요" value="' + esc(c.title) + '"></div>' +
      '<div class="field"><label>오늘 기분</label><div class="mood-row">' + MOODS.map((m) =>
        '<button type="button" class="mood-chip' + (c.mood === m ? ' on' : '') + '" data-act="mood" data-mood="' + esc(m) + '">' + esc(m) + '</button>'
      ).join('') + '</div></div>' +
      '<div class="field"><label for="diaryBody">내용</label><textarea id="diaryBody" class="text-input" maxlength="1200" placeholder="오늘 있었던 일, 배운 것, 만들고 싶은 것을 자유롭게 적어 보세요!">' + esc(c.body) + '</textarea></div>' +
      '<div class="field"><label>사진 올리기 <span class="muted">최대 4장 · 이 기기에만 저장</span></label>' +
        '<label class="file-btn">📷 사진 고르기<input id="diaryPhotoInput" type="file" accept="image/*" multiple></label>' +
        '<div class="thumbs" id="diaryThumbs">' + thumbsHTML() + '</div>' +
      '</div>' +
      '<button class="btn primary wide" type="button" data-act="diary-save">📮 올리기 (+25 XP · 🍡 간식 2 · 🪙 10 · 🔖 도장 1)</button>' +
    '</div>';
  } else {
    ensureComicState();
    const tpl = COMIC_TEMPLATES[c.template] || COMIC_TEMPLATES.gojoseon;
    form = '<div class="card form-card">' +
      '<div class="field"><label>주제 템플릿</label><div class="cat-chips">' + Object.keys(COMIC_TEMPLATES).map((k) =>
        '<button type="button" class="cat-chip' + (c.template === k ? ' on' : '') + '" data-act="comic-tpl" data-tpl="' + k + '">' + COMIC_TEMPLATES[k].emoji + ' ' + COMIC_TEMPLATES[k].title + '</button>'
      ).join('') + '</div></div>' +
      '<div class="field"><label for="comicTitle">만화 제목</label><input id="comicTitle" class="text-input" type="text" maxlength="30" value="' + esc(c.comicTitle || tpl.title) + '"></div>' +
      '<div class="comic-grid">' + c.panels.map((p, i) =>
        '<div class="comic-cell">' +
          '<div class="cc-head2">' + (i + 1) + '컷</div>' +
          '<input class="ci-icon" data-comic="icon" data-i="' + i + '" type="text" maxlength="4" value="' + esc(p.icon) + '" aria-label="' + (i + 1) + '컷 그림">' +
          '<input data-comic="cap" data-i="' + i + '" type="text" maxlength="40" value="' + esc(p.cap) + '" placeholder="설명" aria-label="' + (i + 1) + '컷 설명">' +
          '<input data-comic="say" data-i="' + i + '" type="text" maxlength="30" value="' + esc(p.say) + '" placeholder="말풍선" aria-label="' + (i + 1) + '컷 말풍선">' +
        '</div>'
      ).join('') + '</div>' +
      '<div class="field"><label>테마</label><div class="cat-chips">' + Object.keys(COMIC_THEMES).map((k) =>
        '<button type="button" class="cat-chip' + (c.theme === k ? ' on' : '') + '" data-act="comic-theme" data-theme="' + k + '">' + COMIC_THEMES[k].emoji + ' ' + COMIC_THEMES[k].name + '</button>'
      ).join('') + '</div></div>' +
      '<canvas id="comicCanvas" width="720" height="732" aria-label="4컷 만화 미리보기"></canvas>' +
      '<button class="btn primary wide" type="button" data-act="comic-make">🖼️ 4컷 만화 완성!</button>' +
      '<div id="comicPreviewWrap" class="' + (c.comicData ? '' : 'hidden') + '">' + (c.comicData ? '<img class="comic-preview-img" src="' + c.comicData + '" alt="완성된 4컷 만화">' : '') + '</div>' +
      '<button class="btn mint wide" type="button" data-act="comic-save">💾 만화 저장하기 (+25 XP · 🍡 간식 2 · 🪙 10 · 🔖 도장 1)</button>' +
    '</div>';
  }

  return seg + form +
    '<div class="section-head"><b>📒 내가 만든 기록</b><span>' + lsGet(K.posts, []).length + '개</span></div>' +
    '<div id="postListWrap">' + postsHTML() + '</div>' +
    '<p class="edition-note">✏️ 만들기 — 일기는 이 기기에만 저장되고(사진은 최대 4장, 긴 변 900px로 줄여 저장), 4컷 만화는 브라우저 캔버스로 그려요. 외부 AI 호출은 없어요.</p>';
}

function bindCreate() {
  if (activeTab !== 'create') return;
  const c = createState;
  const t = $('#diaryTitle'); if (t) t.addEventListener('input', () => { c.title = t.value; });
  const b = $('#diaryBody'); if (b) b.addEventListener('input', () => { c.body = b.value; });
  const f = $('#diaryPhotoInput'); if (f) f.addEventListener('change', (e) => handlePhotos(e.target.files));
  const ct = $('#comicTitle'); if (ct) ct.addEventListener('input', () => { c.comicTitle = ct.value; scheduleComicDraw(); });
  $$('[data-comic]').forEach((inp) => inp.addEventListener('input', () => {
    ensureComicState();
    const i = Number(inp.dataset.i); const key = inp.dataset.comic;
    if (c.panels && c.panels[i]) c.panels[i][key] = inp.value;
    scheduleComicDraw();
  }));
  const cv = $('#comicCanvas');
  if (cv) drawComicCanvas(cv);
}
let comicDrawTimer = null;
function scheduleComicDraw() {
  clearTimeout(comicDrawTimer);
  comicDrawTimer = setTimeout(() => { const cv = $('#comicCanvas'); if (cv) drawComicCanvas(cv); }, 120);
}
function drawComicCanvas(canvas) {
  if (!canvas) return;
  ensureComicState();
  const c = createState; const th = COMIC_THEMES[c.theme] || COMIC_THEMES.pastel;
  const ctx = canvas.getContext('2d');
  const W = canvas.width, H = canvas.height;
  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = th.bg; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = 'rgba(255,255,255,.55)';
  for (let y = 24; y < H; y += 48) for (let x = 16; x < W; x += 48) { ctx.beginPath(); ctx.arc(x + ((Math.floor(y / 48) % 2) ? 24 : 0), y, 4, 0, Math.PI * 2); ctx.fill(); }
  const FONT = '"Apple SD Gothic Neo","Noto Sans KR","Malgun Gothic","맑은 고딕",sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = th.text; ctx.font = '800 34px ' + FONT;
  ctx.fillText(c.comicTitle || '나의 4컷 만화', W / 2, 46);
  ctx.strokeStyle = th.accent; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(W / 2 - 60, 74); ctx.lineTo(W / 2 + 60, 74); ctx.stroke();
  const m = 18, gap = 12, cw = (W - m * 2 - gap) / 2, ch = 300, top = 88;
  (c.panels || []).forEach((p, i) => {
    const col = i % 2, row = Math.floor(i / 2);
    const x = m + col * (cw + gap), y = top + row * (ch + gap);
    roundRectPath(ctx, x, y, cw, ch, 22); ctx.fillStyle = th.panel; ctx.fill();
    ctx.strokeStyle = th.accent; ctx.lineWidth = 3; ctx.stroke();
    ctx.beginPath(); ctx.arc(x + 24, y + 24, 15, 0, Math.PI * 2); ctx.fillStyle = th.accent; ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = '800 16px sans-serif'; ctx.textBaseline = 'middle';
    ctx.fillText(String(i + 1), x + 24, y + 25);
    ctx.font = '68px "Apple Color Emoji","Noto Color Emoji","Segoe UI Emoji",sans-serif';
    ctx.fillText(p.icon || '✨', x + cw / 2, y + 94);
    ctx.fillStyle = th.text; ctx.font = '700 17px ' + FONT;
    drawWrapped(ctx, p.cap || '', x + cw / 2, y + 164, cw - 38, 23, 2);
    const by = y + ch - 60;
    roundRectPath(ctx, x + 20, by - 26, cw - 40, 54, 26); ctx.fillStyle = th.bubble; ctx.fill();
    ctx.strokeStyle = th.accent; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = th.text; ctx.font = '800 16px ' + FONT;
    drawWrapped(ctx, p.say || '', x + cw / 2, by + 1, cw - 62, 19, 2);
  });
}

function handlePhotos(files) {
  if (!files || !files.length) return;
  const room = 4 - createState.images.length;
  if (room <= 0) { toast('사진은 최대 4장까지 올릴 수 있어요'); return; }
  Array.from(files).slice(0, room).forEach((file) => {
    const reader = new FileReader();
    reader.onload = (ev) => {
      const img = new Image();
      img.onload = () => {
        let w = img.width, h = img.height;
        const scale = Math.min(1, 900 / Math.max(w, h));
        w = Math.max(1, Math.round(w * scale)); h = Math.max(1, Math.round(h * scale));
        const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
        cv.getContext('2d').drawImage(img, 0, 0, w, h);
        let data = '';
        try { data = cv.toDataURL('image/jpeg', 0.78); } catch (e) { data = ''; }
        if (data) { createState.images.push(data); const th = $('#diaryThumbs'); if (th) th.innerHTML = thumbsHTML(); }
      };
      img.src = ev.target.result;
    };
    reader.readAsDataURL(file);
  });
}

function savePost(post) {
  const posts = lsGet(K.posts, []);
  posts.unshift(post);
  const ok = lsSet(K.posts, posts);
  if (!ok) { toast('저장 공간이 부족해요. 사진 수를 줄이거나 지난 기록을 지워 주세요'); return false; }
  const r = applyReward('post');
  const s = recordActivityDay();
  confetti(14);
  toast('📮 저장 완료! +' + r.xp + ' XP · 🍡 간식 ' + r.snack + ' · 🪙 ' + r.coin + ' · 🔖 도장 ' + r.stamp + (s.bonus ? ' · 연승 보너스 +' + s.bonus + '🪙' : '') + readyChestMsg(), 2800);
  return true;
}

/* ---------- 산책 ---------- */
function renderWalk() {
  const w = Object.assign({ step: 0, done: false, cycles: 0 }, lsGet(K.walk, {}));
  const total = WALK_STOPS.length;
  const step = clamp(Number(w.step) || 0, 0, total);
  const done = !!w.done || step >= total;
  const pos = 6 + (step / total) * 66;
  const petId = lsGet(K.activePet, null); const petObj = PETS.find((p) => p.id === petId);
  const lastStop = step > 0 ? WALK_STOPS[Math.min(step, total) - 1] : null;
  const nextStop = !done ? WALK_STOPS[step] : null;
  const rewChips = (s) => {
    const r = (s && s.reward) || {}; const out = [];
    if (r.coin) out.push('<span class="rew-chip">🪙 +' + r.coin + '</span>');
    if (r.snack) out.push('<span class="rew-chip">🍡 간식 +' + r.snack + '</span>');
    if (r.stamp) out.push('<span class="rew-chip">🔖 도장 +' + r.stamp + '</span>');
    if (r.xp) out.push('<span class="rew-chip">✨ +' + r.xp + ' XP</span>');
    if (r.happy) out.push('<span class="rew-chip">💖 기분 +' + r.happy + '</span>');
    if (r.energy) out.push('<span class="rew-chip">💤 체력 +' + r.energy + '</span>');
    return out.join('');
  };
  const scene =
    '<div class="walk-scene" id="walkScene">' +
      '<img src="assets/bg/bg_gyeongbokgung.jpg" alt="경복궁 산책길 배경">' +
      '<div class="w-shade"></div>' +
      '<span class="walk-stopb">🚶 ' + step + ' / ' + total + ' 걸음</span>' +
      '<div class="walk-mochi" style="left:' + pos + '%" data-act="walk-tap" role="button" aria-label="모찌와 산책하기">' + mochiHTML() + '</div>' +
      (petObj ? '<div class="walk-pet" style="left:' + Math.max(0, pos - 9) + '%">' + petObj.emoji + '</div>' : '') +
    '</div>';
  const dots = '<div class="walk-track">' + WALK_STOPS.map((s, i) =>
    '<span class="walk-dot' + (i < step ? ' done' : '') + (i === step && !done ? ' cur' : '') + '">' + (i < step ? '✓' : (i + 1)) + '</span>'
  ).join('') + '</div>';
  const event = done
    ? '<div class="walk-event"><div class="we-top"><span>🏁</span>산책 완주!</div><div class="we-msg">경복궁 한 바퀴를 다 돌았어요. 모찌가 뿌듯해하고 있어요! 다음 산책도 함께해요.</div></div>'
    : lastStop
      ? '<div class="walk-event"><div class="we-top"><span>' + lastStop.emoji + '</span>' + lastStop.name + '</div><div class="we-msg">' + lastStop.msg + '</div><div class="we-rew">' + rewChips(lastStop) + '</div></div>'
      : '<div class="walk-event"><div class="we-top"><span>🚶</span>모찌 산책길</div><div class="we-msg">경복궁을 한 바퀴 걸으며 미니 이벤트로 코인·도장·간식을 모아요. 아래 버튼을 눌러 한 걸음씩! (모찌를 눌러도 응원 문장을 들려줘요)</div></div>';
  const btn = done
    ? '<button class="btn mint wide" type="button" data-act="walk-reset">🔁 다시 산책하기</button>'
    : '<button class="btn primary wide" type="button" data-act="walk-step">🚶 ' + (step + 1) + '번째 걸음 · ' + nextStop.emoji + ' ' + nextStop.name + '</button>';
  const dex = '<div class="dex-grid">' + WALK_STOPS.map((s, i) => {
    const un = i >= step;
    return '<div class="dex-item' + (un ? ' un' : '') + '"><span class="de">' + (un ? '❓' : s.emoji) + '</span>' + (un ? '???' : s.name) + '</div>';
  }).join('') + '</div>';

  return scene + dots + event + btn +
    '<div class="card"><div class="sec-row"><b>🗺️ 산책 도감</b><span class="muted">' + Math.min(step, total) + ' / ' + total + ' 곳</span></div>' + dex + '</div>' +
    '<p class="edition-note">🚶 산책길 배경은 항상 경복궁(bg_gyeongbokgung.jpg)이에요. 한 바퀴를 다 돌면 다시 처음부터 걸을 수 있어요.</p>';
}

function walkStep() {
  const w = Object.assign({ step: 0, done: false, cycles: 0 }, lsGet(K.walk, {}));
  const total = WALK_STOPS.length;
  let step = clamp(Number(w.step) || 0, 0, total);
  if (w.done || step >= total) return;
  const s = WALK_STOPS[step];
  const r = s.reward || {};
  if (r.coin) st.setCoins(st.coins() + r.coin);
  if (r.snack) st.setSnacks(st.snacks() + r.snack);
  if (r.stamp) addStamps(r.stamp);
  if (r.xp) addXpOnly(r.xp);
  if (r.happy || r.energy) {
    const t = tamaNow();
    if (!t.sleeping) {
      if (r.happy) t.happy = Math.min(100, t.happy + r.happy);
      if (r.energy) t.energy = Math.min(100, t.energy + r.energy);
      tamaSave(t);
    }
  }
  step += 1;
  w.step = step; w.done = step >= total; if (w.done) w.cycles = (w.cycles || 0) + 1;
  lsSet(K.walk, w);
  if (step === 1 || w.done) playVoice('walk');
  if (w.done) confetti(14);
  toast(s.emoji + ' ' + s.name + ' — ' + s.msg + readyChestMsg(), 2500);
  render();
}
function readyChestMsg() {
  const ms = lsGet(K.milestones, {});
  const c = CHESTS.find((x) => st.stamps() >= x.n && !ms[x.n]);
  return c ? ' · 🎁 ' + c.n + '칸 보물상자를 열 수 있어요!' : '';
}

/* ---------- 도장·보상 ---------- */
function renderStamps() {
  const stamps = st.stamps(); const coins = st.coins(); const snacks = st.snacks();
  const xp = st.xp(); const L = levelInfo(xp);
  const ms = lsGet(K.milestones, {});
  const medals = lsGet(K.medals, []);
  const page = clamp(stampPage, 0, 4);
  const start = page * 20;
  let cells = '';
  for (let i = 0; i < 20; i++) {
    const n = start + i + 1; const on = n <= stamps;
    cells += '<div class="stamp-cell' + (on ? ' on' : '') + '"><i>' + n + '</i>' + (on ? '<span>⭐</span>' : '') + '</div>';
  }
  const pageTabs = [0, 1, 2, 3, 4].map((p) => {
    const from = p * 20 + 1, to = p * 20 + 20;
    const ready = CHESTS.some((c) => c.n >= from && c.n <= to && stamps >= c.n && !ms[c.n]);
    return '<button type="button" data-act="stamp-page" data-page="' + p + '" class="' + (p === page ? 'on' : '') + '">' + from + '–' + to + (ready ? '<span class="dot">🎁</span>' : '') + '</button>';
  }).join('');
  const chests = CHESTS.map((c) => {
    const opened = !!ms[c.n]; const ready = !opened && stamps >= c.n;
    return '<button type="button" class="chest-card ' + (opened ? 'opened' : ready ? 'ready' : 'locked') + '" data-act="chest" data-n="' + c.n + '" aria-label="' + c.n + '칸 보물상자">' +
      '<span class="ch-e">' + (opened ? '🎉' : ready ? '🎁' : '🔒') + '</span><b>' + c.n + '칸</b><i>' + (opened ? '열림 ✓' : ready ? '열기!' : '🎁 비밀') + '</i></button>';
  }).join('');
  const streakTxt = streakDisplay();
  const streakN = num(K.streak, 0); const best = num(K.bestStreak, 0); const lost = num(K.streakLost, 0);
  const bonusRow = [3, 7, 14, 30].map((d) => '<span class="' + (streakN >= d ? 'hit' : '') + '">' + d + '일 +' + STREAK_BONUS[d] + '🪙</span>').join('');
  const medalRow = medals.length ? '<div class="streak-bonus">' + medals.map((m) => '<span>' + (MEDAL_LABEL[m] || m) + '</span>').join('') + '</div>' : '';

  return '<div class="stamp-summary">' +
      '<div class="ss-cell"><i>도장</i><b>' + stamps + '/100</b></div>' +
      '<div class="ss-cell"><i>코인</i><b>🪙 ' + coins + '</b></div>' +
      '<div class="ss-cell"><i>간식</i><b>🍡 ' + snacks + '</b></div>' +
      '<div class="ss-cell"><i>레벨</i><b>Lv.' + L.lv + '</b></div>' +
    '</div>' +
    '<div class="card stamp-board-card">' +
      '<div class="board-head"><b>🔖 100칸 도장판</b><span class="muted">' + stamps + ' / 100 칸</span></div>' +
      '<div class="page-tabs">' + pageTabs + '</div>' +
      '<div class="stamp-grid">' + cells + '</div>' +
    '</div>' +
    '<div class="card">' +
      '<div class="sec-row"><b>🎁 비밀 보물상자</b><span class="muted">도장을 채우면 열려요</span></div>' +
      '<div class="chest-row">' + chests + '</div>' +
      '<p class="muted" style="margin:4px 2px 0">15 · 30 · 45 · 60 · 75 · 90 · 100칸마다 보물상자가 하나씩! 열기 전에는 내용이 비밀이에요.</p>' +
    '</div>' +
    '<div class="card streak-card">' +
      '<div class="sec-row" style="margin:0"><b>🔥 연승 기록</b><button class="btn ghost sm" type="button" data-act="voice-streak">🔊 안내 듣기</button></div>' +
      '<div class="streak-big"><span class="sb-e">' + (lost > 0 ? '💔' : '🔥') + '</span><div class="sb-t"><b>' + streakTxt.text + '</b><span>최고 기록 ' + best + '일 · 출석·퀴즈 정답·글 게시로 1일씩 쌓여요</span></div></div>' +
      '<div class="streak-bonus">' + bonusRow + '</div>' +
      (lost > 0 ? '<div class="restore-box"><span>🩹 잃은 연승 ' + lost + '일을 되살릴까요?</span><button type="button" data-act="restore">300코인으로 복구</button></div>' : '') +
      medalRow +
    '</div>' +
    '<div class="card">' +
      '<div class="sec-row"><b>✨ 레벨과 집</b><button class="btn ghost sm" type="button" data-act="voice-levelup">🔊 축하 인사</button></div>' +
      '<div class="xp-top"><span>Lv.' + L.lv + ' ' + L.name + ' · ' + L.houseEmoji + ' ' + L.house + '</span><span>' + (L.next != null ? L.need + ' XP 남음' : 'MAX') + '</span></div>' +
      '<div class="xp-bar"><i style="width:' + L.pct + '%"></i></div>' +
      '<p class="muted" style="margin:7px 2px 0">' + (L.next != null ? '다음 레벨: Lv.' + (L.lv + 1) + ' ' + L.nextName + ' · 다음 집: ' + L.nextHouseEmoji + ' ' + L.nextHouse : '최고 레벨! 황금 궁전에서 살아요 👑') + '</p>' +
    '</div>' +
    '<div class="card">' +
      '<div class="sec-row"><b>🛍️ 상점 — 아이템과 펫 친구</b><span class="muted">🪙 ' + coins + ' 코인</span></div>' +
      shopHTML() +
      '<div class="sec-row" style="margin:12px 2px 6px"><b>🐾 펫 친구 8종</b><span class="muted">🪙 ' + PET_PRICE + ' 코인</span></div>' +
      petGridHTML() +
    '</div>' +
    '<div class="card">' +
      '<div class="sec-row"><b>📋 활동 보상표</b></div>' +
      '<p class="muted" style="margin:0;line-height:1.7">📅 출석 체크 — +10 XP · 🍡 간식 1 · 🪙 10 · 🔖 도장 1<br>🎢 퀴즈 정답 — +15 XP · 🍡 간식 1 · 🪙 5 · 🔖 도장 1<br>📝 글 게시 — +25 XP · 🍡 간식 2 · 🪙 10 · 🔖 도장 1<br>🍚 간식 주기 — +10 XP · 간식 −1</p>' +
    '</div>';
}

function afterRender() {
  if (activeTab === 'create') bindCreate();
  if (activeTab === 'home' || activeTab === 'decorate') petStageAfter();
}

/* ------------------------------------------------------------------ *
 * 10. 홈 동작 (다마고치 · 출석 · 연승 복구)
 * ------------------------------------------------------------------ */
function careAction(act) {
  const t = tamaNow();
  if (act === 'sleep') {
    if (t.sleeping) {
      const hrs = Math.max(0, (Date.now() - (t.sleepAt || Date.now())) / 3600000);
      t.energy = Math.min(100, t.energy + Math.max(25, Math.round(14 * hrs)));
      t.sleeping = false; t.sleepAt = 0;
      const bonus = firstCareBonus(t);
      tamaSave(t);
      stageReact('☀️ 잘 잤어! 푹 잤지~', 2);
      toast('☀️ 깨우기! 체력 +' + Math.max(25, Math.round(14 * hrs)) + (bonus ? ' · 오늘 첫 돌봄 +5 XP · +3🪙' : ''));
    } else {
      t.sleeping = true; t.sleepAt = Date.now();
      tamaSave(t);
      stageReact('🌙 모찌가 잠들었어요 💤');
      toast('🌙 모찌가 잠들었어요. 자는 동안 체력이 시간당 14씩 회복돼요');
    }
    return;
  }
  if (t.sleeping) { toast('쉿~ 자고 있어요 💤'); return; }

  if (act === 'feed') {
    if (t.hunger >= 100) { stageReact('배불러~ 😋', 1); toast('🍚 배불러~ 간식은 조금 있다가!'); return; }
    if (st.snacks() < 1) { toast('🍡 간식이 없어요! 학습·퀴즈·출석으로 간식을 모아 보세요'); return; }
    t.hunger = Math.min(100, t.hunger + 25);
    t.happy = Math.min(100, t.happy + 5);
    t.careCount = (t.careCount || 0) + 1;
    const bonus = firstCareBonus(t);
    tamaSave(t);
    const r = applyReward('feed');
    playVoice('snack');
    stageReact('냠냠! 고마워~', 2);
    toast('🍚 냠냠! 배고픔 +25 · 기분 +5 · +' + r.xp + ' XP' + (bonus ? ' · 첫 돌봄 +5 XP · +3🪙' : '') + (r.leveled ? ' · 🎉 레벨 업!' : ''));
    return;
  }
  if (act === 'play') {
    if (t.energy <= 25) { stageReact('헉헉 조금 지쳤어'); toast('💤 체력이 낮아요! 잠깐 재워 주세요'); return; }
    t.happy = Math.min(100, t.happy + 25);
    t.energy = Math.max(8, t.energy - 8);
    t.careCount = (t.careCount || 0) + 1;
    const bonus = firstCareBonus(t);
    tamaSave(t);
    stageReact('신나! 한 번 더! 🎾', 3);
    toast('🎾 놀아 주기! 기분 +25 · 체력 −8' + (bonus ? ' · 첫 돌봄 +5 XP · +3🪙' : ''));
    return;
  }
  if (act === 'wash') {
    t.clean = Math.min(100, t.clean + 30);
    t.happy = Math.min(100, t.happy + 8);
    t.careCount = (t.careCount || 0) + 1;
    const bonus = firstCareBonus(t);
    tamaSave(t);
    stageReact('뽀드득! 깨끗해졌어 🫧', 2);
    toast('🫧 씻겨 주기! 청결 +30 · 기분 +8' + (bonus ? ' · 첫 돌봄 +5 XP · +3🪙' : ''));
    return;
  }
  if (act === 'poop') {
    t.clean = Math.min(100, t.clean + 20);
    tamaSave(t);
    stageReact('치워 줘서 고마워! ✨');
    toast('🧻 응가·먼지 치우기! 청결 +20');
    return;
  }
  if (act === 'pet') { stageTap(); }
}

function petFriendPlay() {
  const t = tamaNow();
  if (t.sleeping) { toast('쉿~ 자고 있어요 💤'); return; }
  t.happy = Math.min(100, t.happy + 5);
  tamaSave(t);
  stageReact('펫 친구와 신나게 놀았어! 🐾', 3);
  toast('🐾 펫 친구와 놀기! 기분 +5');
}

function doCheckin() {
  if (lsGet(K.checkin, '') === ymd()) { toast('오늘은 이미 출석했어요 ✓'); return; }
  lsSet(K.checkin, ymd());
  const r = applyReward('checkin');
  const s = recordActivityDay();
  confetti(10);
  toast('📅 출석 완료! +' + r.xp + ' XP · 🍡 간식 ' + r.snack + ' · 🪙 ' + r.coin + ' · 🔖 도장 ' + r.stamp +
    (s.bonus ? ' · 🔥 ' + s.streak + '일 연승 보너스 +' + s.bonus + '🪙' : (s.newDay ? ' · 🔥 ' + s.streak + '일째' : '')) + readyChestMsg(), 2800);
  render();
}

/* ------------------------------------------------------------------ *
 * 11. 시트(모달)들
 * ------------------------------------------------------------------ */
function showLevelUpSheet(info) {
  confetti(24);
  openSheet({
    kicker: '🎉 LEVEL UP', title: '레벨 업!',
    body: '<div class="lvlup"><div class="lu-big">' + info.houseEmoji + '</div>' +
      '<div class="lu-title">Lv.' + info.lv + ' ' + info.name + '</div>' +
      '<div class="lu-sub">모찌가 한 뼘 더 자랐어요!</div>' +
      '<div class="lu-house">🏠 ' + info.houseEmoji + ' ' + info.house + '</div>' +
      (info.next != null ? '<div class="lu-sub" style="font-size:11.5px;color:var(--muted)">다음 레벨까지 ' + info.need + ' XP</div>' : '<div class="lu-sub" style="font-size:11.5px;color:var(--muted)">최고 레벨 달성! 👑</div>') +
      '</div>',
    foot: '<button class="btn primary" type="button" data-lvl-ok>좋아!</button>',
  });
}

function openTravelSheet() { petShowTravelPicker(); }

function openHouseSheet() { petShowHouseTiers(); }

function openAvatarSheet() {
  const cur = clamp(num(K.avatar, 1), 1, 10);
  openSheet({
    kicker: '🎨 PROFILE AVATAR', title: '🎨 모찌 프로필 아바타 고르기',
    body: '<div class="avatar-grid">' + AVATARS.map((a) =>
      '<button type="button" class="av-pick' + (cur === a.n ? ' on' : '') + '" data-av="' + a.n + '"><span>' + a.emoji + '</span><b>' + a.name + '</b></button>'
    ).join('') + '</div><p class="muted" style="margin:10px 2px 0">고르면 바로 바뀌고 상단바 동그라미에도 나타나요.</p>',
  });
}

function openIntroSheet(withVoice) {
  if (withVoice) playVoice('home');
  openSheet({
    kicker: 'WELCOME TO MOZZI WORLD', title: '🌀💗 모찌월드',
    body: '<div class="intro-body">' +
      '<div class="ib-mochi">' + mochiHTML() + '</div>' +
      '<p>안녕! 나는 모찌야. 모찌월드에 온 걸 환영해!<br>모찌를 키우고, 배우고, 만들고, 산책하며 함께 자라자!</p>' +
      '<ul>' +
        '<li>🏠 <b>홈</b> — 다마고치 모찌 돌보기 · 출석 · 세계 배경</li>' +
        '<li>📚 <b>학습</b> — 🏛️ 라운지 15 3D 도서관 · 롤러코스터 퀴즈 · 레벨 테스트 · 빠른 수업</li>' +
        '<li>🎨 <b>꾸미기</b> — 8곳 배경 · 아바타 · 옷장·상점 · 펫 친구 · 집 단계</li>' +
        '<li>✏️ <b>만들기</b> — 일기·메모(사진) · 4컷 만화</li>' +
        '<li>🚶 <b>산책</b> — 경복궁 산책길에서 코인·도장 모으기</li>' +
        '<li>🏅 <b>도장·보상</b> — 100칸 도장판 · 비밀 보물상자 7개 · 연승 · 상점</li>' +
      '</ul>' +
      '</div>',
    foot: '<button class="btn primary" type="button" data-sheet-close>시작하기</button>',
  });
}

function openAboutSheet() {
  openSheet({
    kicker: 'ABOUT THIS APP', title: 'ℹ️ 모찌월드 웹 에디션 안내',
    body: '<div class="intro-body" style="align-items:flex-start;text-align:left">' +
      '<p>이 앱은 모찌월드 <b>테스트 용 🌀💓 2</b> 제작명세서(2026-12-30)와 실제 에셋 21개(배경 사진 8 · 모찌 목소리 13)로 다시 만든 <b>충실한 웹 재현판</b>이에요.</p>' +
      '<ul>' +
        '<li>💾 모든 기록은 이 브라우저(localStorage)에만 저장돼요. 서버가 없어요.</li>' +
        '<li>🔌 외부 인터넷·외부 AI 호출이 없어요. "4컷 만화" 등은 내장 템플릿·캔버스 규칙으로 만들어요.</li>' +
        '<li>🏛️ <b>학습</b> 탭 맨 위의 <b>라운지 15</b>는 실제 3D 도서관(lounge15/index.html)으로 이어져요.</li>' +
        '<li>📦 원본 14,175줄 앱의 렌더링(모찌 캐릭터·집 10단계·무대·꾸미기 아이템 76종·펫 친구 8종)은 원문 그대로 옮겼고, 6과목 195단원 대신 대표 6단원, 필터 영상·랭킹·커뮤니티 피드 등은 간단히 줄였어요.</li>' +
        '<li>🎵 배경 하프 음악·날씨 서버 연동은 이 웹판에서 빠졌어요.</li>' +
      '</ul></div>',
    foot: '<button class="btn primary" type="button" data-sheet-close>알겠어!</button>',
  });
}

function openGoalSheet() {
  const ms = lsGet(K.milestones, {}); const stamps = st.stamps(); const coins = st.coins();
  const next = CHESTS.find((c) => !ms[c.n]);
  const afford = ITEMS.filter((i) => i.price > 0 && i.price <= coins && !st.unlocked()[i.id]).slice(0, 4);
  const L = levelInfo(st.xp());
  openSheet({
    kicker: '🎯 NEXT GOAL', title: '🎯 다음 목표',
    body: '<div class="intro-body" style="align-items:stretch;text-align:left">' +
      '<ul>' +
        '<li>🔖 ' + (next ? next.n + '칸 보물상자까지 <b>' + Math.max(0, next.n - stamps) + '칸</b> 남았어요' : '모든 보물상자를 열었어요! 대단해요 🎉') + '</li>' +
        '<li>✨ ' + (L.next != null ? '다음 레벨 <b>' + L.nextName + '</b>까지 <b>' + L.need + ' XP</b>' : '최고 레벨이에요! 👑') + '</li>' +
        '<li>🛍️ 지금 살 수 있는 아이템 <b>' + afford.length + '개</b>' + (afford.length ? ' — ' + afford.map((i) => i.emoji + ' ' + i.name).join(', ') : '') + '</li>' +
      '</ul>' +
      '<p class="muted" style="margin:0">학습 탭의 롤러코스터 퀴즈·빠른 수업, 홈의 출석·돌봄, 산책길로 XP·코인·도장을 모아 보세요!</p>' +
      '</div>',
    foot: '<button class="btn ghost" type="button" data-sheet-close>닫기</button><button class="btn primary" type="button" data-go-close="learn">📚 학습 가기</button>',
  });
}

/* 보물상자 */
function readyChestFor(n) {
  const ms = lsGet(K.milestones, {});
  return !ms[n] && st.stamps() >= n;
}
function openChest(n) {
  const c = CHESTS.find((x) => x.n === n); if (!c) return;
  const ms = lsGet(K.milestones, {});
  if (ms[n]) { toast('이미 연 보물상자예요 ✓'); return; }
  if (st.stamps() < n) { toast('🔖 도장이 ' + (n - st.stamps()) + '칸 더 필요해요!'); return; }
  ms[n] = Date.now(); lsSet(K.milestones, ms);
  st.setCoins(st.coins() + c.coins);
  const unlocked = st.unlocked();
  c.items.forEach((id) => { unlocked[id] = true; });
  lsSet(K.unlocked, unlocked);
  if (c.medal) { const m = lsGet(K.medals, []); if (!m.includes(c.medal)) m.push(c.medal); lsSet(K.medals, m); }
  playVoice('chest'); confetti(20);
  const itemsHtml = c.items.map((id) => {
    const it = ITEM_MAP[id]; if (!it) return '';
    return '<div class="cr-item"><span>' + it.emoji + '</span><div>' + esc(it.name) + '<i>' + CAT_LABEL[it.cat] + ' · 보물상자 한정 아이템</i></div></div>';
  }).join('');
  openSheet({
    kicker: '🎁 SECRET TREASURE', title: n + '칸 비밀 보물상자',
    body: '<div class="chest-reveal">' +
      '<div class="cr-big">🎁</div>' +
      '<div class="cr-title">' + n + '칸 보물상자가 열렸어요!</div>' +
      '<div class="cr-coin">🪙 +' + c.coins + ' 코인</div>' +
      (itemsHtml ? '<div class="cr-items">' + itemsHtml + '</div>' : '') +
      (c.medal ? '<div class="cr-medal">' + (MEDAL_LABEL[c.medal] || c.medal) + '</div>' : '') +
      '</div>',
    foot: '<button class="btn primary" type="button" data-chest-ok>확인</button>',
  });
}

/* 상점 · 펫 */
function openBuySheet(it) {
  const coins = st.coins();
  openSheet({
    kicker: 'MOZZI SHOP', title: '🛍️ 구매할까요?',
    body: '<div class="confirm-body">' +
      '<div class="confirm-item"><span class="ci-e">' + it.emoji + '</span><div><b>' + esc(it.name) + '</b>' + CAT_LABEL[it.cat] + ' · 착용하면 바로 보여요</div></div>' +
      '<div class="confirm-price"><span>가격</span><span>🪙 ' + it.price + ' 코인</span></div>' +
      '<div class="confirm-price"><span>구매 후 남는 코인</span><span>🪙 ' + (coins - it.price) + ' 코인</span></div>' +
      '</div>',
    foot: '<button class="btn ghost" type="button" data-sheet-close>취소</button><button class="btn primary" type="button" data-buy-yes="' + it.id + '">구매하기</button>',
  });
}
function buyItem(id) {
  const it = ITEM_MAP[id]; if (!it || !it.price) return;
  const unlocked = st.unlocked(); const eq = st.equip(); const coins = st.coins();
  if (unlocked[it.id]) { closeSheet(); return; }
  if (coins < it.price) { toast('🪙 코인이 ' + (it.price - coins) + '개 부족해요!'); return; }
  st.setCoins(coins - it.price);
  unlocked[it.id] = true; lsSet(K.unlocked, unlocked);
  if (it.cat === 'bg') { if ((eq.bg || []).length < 3) { eq.bg = (eq.bg || []).concat([it.id]); lsSet(K.equip, eq); } }
  else { eq[it.cat] = it.id; lsSet(K.equip, eq); }
  playVoice('snack');
  confetti(8);
  toast('🛍️ ' + it.emoji + ' ' + it.name + ' 구매 완료! (' + (it.cat === 'bg' ? '무대에 놓았어요' : '바로 착용했어요') + ')');
  closeSheet(); render();
}

function onItemClick(id) {
  const it = ITEM_MAP[id]; if (!it) return;
  const unlocked = st.unlocked(); const eq = st.equip(); const coins = st.coins(); const lv = levelInfo(st.xp()).lv;
  if (!unlocked[it.id]) {
    if (it.chest) { toast('🎁 이 아이템은 ' + it.chest + '칸 비밀 보물상자에서 열려요!'); return; }
    if (it.lv && lv < it.lv) { toast('🔒 Lv.' + it.lv + '가 되면 살 수 있어요!'); return; }
    if (coins < it.price) { toast('🪙 코인이 ' + (it.price - coins) + '개 부족해요!'); return; }
    openBuySheet(it); return;
  }
  if (it.cat === 'bg') {
    const bg = (eq.bg || []).slice();
    const idx = bg.indexOf(it.id);
    if (idx >= 0) { bg.splice(idx, 1); eq.bg = bg; lsSet(K.equip, eq); toast(it.emoji + ' ' + it.name + '을(를) 치웠어요'); }
    else { if (bg.length >= 3) { toast('⛺ 배경 소품은 3개까지 놓을 수 있어요!'); return; } bg.push(it.id); eq.bg = bg; lsSet(K.equip, eq); toast(it.emoji + ' ' + it.name + '을(를) 무대에 놓았어요!'); }
    render(); return;
  }
  eq[it.cat] = it.id; lsSet(K.equip, eq);
  toast(it.emoji + ' ' + it.name + ' 착용!');
  render();
}

function onPetClick(id) {
  const p = PETS.find((x) => x.id === id); if (!p) return;
  const owned = lsGet(K.pets, []); const active = lsGet(K.activePet, null);
  if (!owned.includes(id)) {
    const coins = st.coins();
    if (coins < PET_PRICE) { toast('🪙 코인이 ' + (PET_PRICE - coins) + '개 부족해요! (펫 친구 ' + PET_PRICE + '코인)'); return; }
    openSheet({
      kicker: 'PET FRIEND', title: '🐾 펫 친구를 입양할까요?',
      body: '<div class="confirm-body"><div class="confirm-item"><span class="ci-e">' + p.emoji + '</span><div><b>' + p.name + '</b>입양하면 무대와 산책길에서 함께 다녀요</div></div>' +
        '<div class="confirm-price"><span>입양 비용</span><span>🪙 ' + PET_PRICE + ' 코인</span></div>' +
        '<div class="confirm-price"><span>입양 후 남는 코인</span><span>🪙 ' + (coins - PET_PRICE) + ' 코인</span></div></div>',
      foot: '<button class="btn ghost" type="button" data-sheet-close>취소</button><button class="btn primary" type="button" data-adopt-yes="' + id + '">입양하기</button>',
    });
    return;
  }
  if (active === id) { lsSet(K.activePet, null); toast(p.emoji + ' ' + p.name + '이(가) 쉬고 있어요'); }
  else { lsSet(K.activePet, id); toast(p.emoji + ' ' + p.name + '이(가) 모찌를 따라다녀요! 🐾'); }
  render();
}
function adoptPet(id) {
  const p = PETS.find((x) => x.id === id); if (!p) return;
  const owned = lsGet(K.pets, []); const coins = st.coins();
  if (owned.includes(id)) { closeSheet(); return; }
  if (coins < PET_PRICE) { toast('🪙 코인이 부족해요!'); return; }
  st.setCoins(coins - PET_PRICE);
  owned.push(id); lsSet(K.pets, owned); lsSet(K.activePet, id);
  confetti(10);
  toast('🐾 ' + p.name + ' 입양 완료! 이제 함께 다녀요');
  closeSheet(); render();
}

/* ------------------------------------------------------------------ *
 * 12. 퀴즈 — 롤러코스터 · 레벨 테스트 · 빠른 수업
 * ------------------------------------------------------------------ */
function shuffleQuestion(q) {
  const correct = q.opts[q.a];
  const opts = shuffle(q.opts);
  return { subjectKey: q.subjectKey, q: q.q, opts: opts, a: opts.indexOf(correct), ex: q.ex };
}
function addWrongNote(subjectKey, q, userAnswer) {
  const arr = lsGet(K.wrongNotes, []);
  arr.unshift({
    key: Date.now() + '-' + Math.random().toString(36).slice(2, 8),
    subject: subjectKey, q: q.q, opts: q.opts, answer: q.a, explain: q.ex,
    userAnswer: userAnswer, at: Date.now(), reviewDone: false,
  });
  lsSet(K.wrongNotes, arr.slice(0, 60));
}
function subjectLabel(k) { return SUBJECT_LABEL[k] || '🎓 퀴즈'; }

let quizRun = null;
function startQuiz(subject, customQuestions) {
  const sel = Object.assign({ subject: 'mix' }, lsGet(K.coasterSel, {}));
  const subj = subject || sel.subject || 'mix';
  let pool;
  if (customQuestions && customQuestions.length) pool = customQuestions.slice(0, 5);
  else {
    let bank = [];
    if (subj === 'mix') Object.keys(QUIZ_BANK).forEach((k) => { bank = bank.concat(QUIZ_BANK[k].map((q) => Object.assign({ subjectKey: k }, q))); });
    else bank = QUIZ_BANK[subj].map((q) => Object.assign({ subjectKey: subj }, q));
    pool = shuffle(bank).slice(0, 5).map(shuffleQuestion);
  }
  quizRun = { subject: subj, qs: pool, idx: 0, correct: 0, combo: 0, maxCombo: 0, xp: 0, coin: 0, snack: 0, stamp: 0, wrong: [], answered: false, levelUp: null };
  openSheet({ full: true, kicker: '🎢 모찌 롤러코스터 퀴즈', title: '🎢 코스를 달려 볼까요?', body: '<div id="quizWrap"></div>' });
  renderQuizQuestion();
}
function renderQuizQuestion() {
  const r = quizRun; if (!r) return;
  const q = r.qs[r.idx]; r.answered = false;
  const body = $('#sheetBody'); if (!body) return;
  body.innerHTML =
    '<div class="quiz-wrap">' +
      '<div class="quiz-top"><span class="q-badge">' + subjectLabel(q.subjectKey) + ' · ' + (r.idx + 1) + ' / ' + r.qs.length + '</span>' + (r.combo >= 2 ? '<span class="combo-chip">🔥 ' + r.combo + '콤보!</span>' : '<span class="q-badge">✨ ' + r.correct + '개 정답</span>') + '</div>' +
      '<div class="q-progress"><i style="width:' + Math.round((r.idx / r.qs.length) * 100) + '%"></i></div>' +
      '<div class="q-card">' +
        '<div class="q-sub">' + subjectLabel(q.subjectKey) + ' 퀴즈</div>' +
        '<div class="q-text">' + esc(q.q) + '</div>' +
        '<div class="q-opts">' + q.opts.map((o, i) => '<button class="q-opt" type="button" data-qopt="' + i + '">' + esc(o) + '</button>').join('') + '</div>' +
        '<div id="qFeedback"></div>' +
      '</div>' +
    '</div>';
  body.scrollTop = 0;
}
function answerQuiz(i) {
  const r = quizRun; if (!r || r.answered) return;
  const q = r.qs[r.idx]; r.answered = true;
  const last = r.idx === r.qs.length - 1;
  const btns = $$('.q-opt', $('#sheetBody'));
  btns.forEach((b, k) => { b.disabled = true; if (k === q.a) b.classList.add('ok'); else if (k === i) b.classList.add('no'); else b.classList.add('dim'); });
  const fb = $('#qFeedback'); if (!fb) return;
  if (i === q.a) {
    r.combo += 1; r.maxCombo = Math.max(r.maxCombo, r.combo); r.correct += 1;
    const res = applyReward('quiz');
    r.xp += res.xp; r.coin += res.coin; r.snack += res.snack; r.stamp += res.stamp;
    if (res.leveled) r.levelUp = res;
    const s = recordActivityDay();
    playVoice('quiz_ok'); confetti(12);
    const praise = ['완벽해! 🎉', '정답! 모찌가 박수 쳐요 👏', '와, 멋지다! ✨', '척척척! 🎢'][Math.floor(Math.random() * 4)];
    fb.innerHTML =
      '<div class="fb ok">' +
        '<div class="fb-title">🎉 정답! ' + praise + '</div>' +
        '<div class="fb-reward">+' + res.xp + ' XP · 🍡 간식 ' + res.snack + ' · 🪙 코인 ' + res.coin + ' · 🔖 도장 ' + res.stamp +
          (r.combo >= 2 ? ' · 🔥 ' + r.combo + '콤보!' : '') +
          (res.leveled ? ' · 🎉 레벨 업! Lv.' + res.newLv : '') +
          (s.bonus ? ' · 🔥 연승 보너스 +' + s.bonus + '🪙' : '') + '</div>' +
        '<button class="btn primary wide" type="button" data-qnext="1">' + (last ? '🏁 FINISH로 앞으로!' : '🎢 앞으로! →') + '</button>' +
      '</div>';
  } else {
    r.combo = 0;
    addWrongNote(q.subjectKey, q, i);
    r.wrong.push({ subjectKey: q.subjectKey, q: q.q, opts: q.opts, a: q.a, chosen: i, ex: q.ex });
    playVoice('quiz_no');
    fb.innerHTML =
      '<div class="fb no">' +
        '<div class="fb-mochi">' + mochiHTML() + '<div class="fb-bubble">앗, 아깝다! 모찌가 알려 줄게~</div></div>' +
        '<div class="fb-ans">정답은 <b>' + esc(q.opts[q.a]) + '</b> 이에요!</div>' +
        '<div class="fb-ex">💡 ' + esc(q.ex) + '</div>' +
        '<button class="btn primary wide" type="button" data-qnext="1">' + (last ? '🏁 이해했어! FINISH로 앞으로!' : '🎢 이해했어! 앞으로! →') + '</button>' +
      '</div>';
  }
  fb.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
}
function nextQuiz() {
  const r = quizRun; if (!r) return;
  r.idx += 1;
  if (r.idx >= r.qs.length) finishQuiz(); else renderQuizQuestion();
}
function finishQuiz() {
  const r = quizRun; if (!r) return;
  const total = r.qs.length; const correct = r.correct; const pct = Math.round((correct / total) * 100);
  const stats = Object.assign({ rides: 0, totalCorrect: 0, totalQ: 0, bestScore: 0, bestTotal: 0, bestPct: 0, bestCombo: 0 }, lsGet(K.coasterStats, {}));
  stats.rides += 1; stats.totalCorrect += correct; stats.totalQ += total;
  if (correct > stats.bestScore || (correct === stats.bestScore && pct > (stats.bestPct || 0))) { stats.bestScore = correct; stats.bestTotal = total; stats.bestPct = pct; }
  stats.bestCombo = Math.max(stats.bestCombo || 0, r.maxCombo);
  stats.updatedAt = Date.now();
  lsSet(K.coasterStats, stats);
  const body = $('#sheetBody'); if (!body) return;
  body.innerHTML =
    '<div class="quiz-wrap result">' +
      '<div class="result-hero">🏁 코스 완주!</div>' +
      '<div class="result-score">' + (pct >= 100 ? '🏆 100점! 완벽해요!' : correct >= 3 ? '🎉 잘했어요!' : '💪 다음엔 더 잘할 수 있어요!') + '</div>' +
      '<div class="result-grid">' +
        '<div><span>정답</span><b>' + correct + ' / ' + total + '</b></div>' +
        '<div><span>정답률</span><b>' + pct + '%</b></div>' +
        '<div><span>최대 콤보</span><b>' + r.maxCombo + '</b></div>' +
        '<div><span>모은 코인</span><b>' + r.coin + '</b></div>' +
        '<div><span>모은 XP</span><b>' + r.xp + '</b></div>' +
        '<div><span>최고 점수</span><b>' + stats.bestScore + '점</b></div>' +
      '</div>' +
      (r.levelUp ? '<div class="fb ok"><div class="fb-title">🎉 레벨 업! Lv.' + r.levelUp.newLv + ' ' + r.levelUp.newName + '</div></div>' : '') +
      (r.wrong.length ? '<div class="wrong-review"><div class="wr-title">틀린 문제 다시 보기</div>' + r.wrong.map((w) =>
        '<div class="wrong-item"><div class="wq">' + esc(w.q) + '</div><div class="wa">내 답: <b>' + esc(w.opts[w.chosen]) + '</b> · 정답: <i>' + esc(w.opts[w.a]) + '</i></div><div class="wex">💡 ' + esc(w.ex) + '</div></div>'
      ).join('') + '</div>' : '') +
      '<div class="result-btns">' +
        (r.wrong.length ? '<button class="btn" type="button" data-qact="retry">🔁 틀린 문제 다시 타기</button>' : '') +
        '<button class="btn" type="button" data-qact="again">🎢 새 코스 타기</button>' +
        '<button class="btn primary" type="button" data-qact="close">닫기</button>' +
      '</div>' +
    '</div>';
  body.scrollTop = 0;
  confetti(18);
  if (correct === total) playVoice('levelup');
}

/* 레벨 테스트 */
let lvTestRun = null;
function startLevelTest() {
  const defs = [['math', '수학', '📐'], ['english', '영어', '🔤'], ['social', '사회', '🗺️']];
  const qs = [];
  defs.forEach((d) => {
    QUIZ_BANK[d[0]].slice(0, 5).forEach((q) => {
      const sq = shuffleQuestion(Object.assign({ subjectKey: d[0] }, q));
      qs.push({ subjectKey: d[0], subLabel: d[1], subEmoji: d[2], q: sq.q, opts: sq.opts, a: sq.a, ex: sq.ex });
    });
  });
  lvTestRun = { qs: qs, idx: 0, results: { math: { correct: 0, total: 0, skipped: false }, english: { correct: 0, total: 0, skipped: false }, social: { correct: 0, total: 0, skipped: false } }, lock: false, timer: null };
  openSheet({ full: true, kicker: '📊 첫 레벨 테스트', title: '내 레벨을 확인해 볼까요?', body: '<div id="lvWrap"></div>' });
  renderLvTestQ();
}
function renderLvTestQ() {
  const r = lvTestRun; if (!r) return;
  const q = r.qs[r.idx];
  r.lock = false;
  const body = $('#sheetBody'); if (!body) return;
  body.innerHTML =
    '<div class="quiz-wrap">' +
      '<div class="quiz-top"><span class="q-badge">' + q.subEmoji + ' ' + q.subLabel + ' · ' + (r.idx + 1) + ' / ' + r.qs.length + '</span><span class="q-badge">틀려도 괜찮아요 🌱</span></div>' +
      '<div class="q-progress"><i style="width:' + Math.round((r.idx / r.qs.length) * 100) + '%"></i></div>' +
      '<div class="q-card">' +
        '<div class="q-sub">' + q.subEmoji + ' ' + q.subLabel + ' 문제</div>' +
        '<div class="q-text">' + esc(q.q) + '</div>' +
        '<div class="q-opts">' + q.opts.map((o, i) => '<button class="q-opt" type="button" data-lvopt="' + i + '">' + esc(o) + '</button>').join('') + '</div>' +
        '<div id="lvFeedback"></div>' +
      '</div>' +
      '<div class="result-btns">' +
        '<button class="btn sm ghost" type="button" data-lvskip="sub">과목만 건너뛰기 ⏭</button>' +
        '<button class="btn sm ghost" type="button" data-lvskip="all">건너뛰기</button>' +
      '</div>' +
    '</div>';
  body.scrollTop = 0;
}
function answerLvTest(i) {
  const r = lvTestRun; if (!r || r.lock) return;
  const q = r.qs[r.idx]; r.lock = true;
  const btns = $$('.q-opt', $('#sheetBody'));
  btns.forEach((b, k) => { b.disabled = true; if (k === q.a) b.classList.add('ok'); else if (k === i) b.classList.add('no'); else b.classList.add('dim'); });
  const res = r.results[q.subjectKey];
  res.total += 1;
  const ok = i === q.a;
  if (ok) { res.correct += 1; playVoice('quiz_ok'); }
  else { addWrongNote(q.subjectKey, q, i); playVoice('quiz_no'); }
  const fb = $('#lvFeedback');
  if (fb) fb.innerHTML = '<div class="fb ' + (ok ? 'ok' : 'no') + '"><div class="fb-title">' + (ok ? '🎉 정답!' : '앗, 아깝다! 정답은 ' + esc(q.opts[q.a])) + '</div><div class="fb-ex">💡 ' + esc(q.ex) + '</div></div>';
  r.timer = setTimeout(() => {
    if (lvTestRun !== r) return;
    r.idx += 1;
    if (r.idx >= r.qs.length) finishLevelTest(false); else renderLvTestQ();
  }, 900);
}
function skipLvTest(mode) {
  const r = lvTestRun; if (!r) return;
  clearTimeout(r.timer);
  if (mode === 'all') { finishLevelTest(true); return; }
  const curSub = r.qs[r.idx].subjectKey;
  r.results[curSub].skipped = true;
  let nextIdx = r.idx + 1;
  while (nextIdx < r.qs.length && r.qs[nextIdx].subjectKey === curSub) nextIdx += 1;
  r.idx = nextIdx;
  if (r.idx >= r.qs.length) finishLevelTest(false); else renderLvTestQ();
}
function finishLevelTest(skippedAll) {
  const r = lvTestRun; if (!r) return;
  clearTimeout(r.timer);
  if (skippedAll) {
    lsSet(K.levelTestDone, 'skipped');
    lvTestRun = null;
    closeSheet(); render();
    toast('레벨 테스트를 건너뛰었어요. 언제든 다시 할 수 있어요!');
    return;
  }
  const defs = [
    { key: 'math', label: '수학', emoji: '📐', rec: ['prime-factor', 'prime-factor', 'gcd-lcm'] },
    { key: 'english', label: '영어', emoji: '🔤', rec: ['be-verb', 'be-verb', 'reading-words'] },
    { key: 'social', label: '사회', emoji: '🗺️', rec: ['gojoseon', 'gojoseon', 'gojoseon'] },
  ];
  const LEVEL_NAMES = { 1: '새싹', 2: '도전자', 3: '마스터' };
  const subjects = defs.map((d) => {
    const res = r.results[d.key];
    if (res.skipped) return { key: d.key, label: d.label, emoji: d.emoji, skipped: true, score: 0, total: 0, level: 0, levelName: '건너뜀', rec: null };
    const lvl = res.correct >= 5 ? 3 : res.correct >= 3 ? 2 : 1;
    const recId = d.rec[lvl - 1];
    const lesson = LESSONS.find((l) => l.id === recId);
    return { key: d.key, label: d.label, emoji: d.emoji, skipped: false, score: res.correct, total: res.total, level: lvl, levelName: LEVEL_NAMES[lvl], rec: lesson ? { id: lesson.id, title: lesson.title } : null };
  });
  const payload = { version: 1, at: Date.now(), totalQuestions: r.qs.length, subjects: subjects };
  lsSet(K.levelTestResult, payload); lsSet(K.levelTestDone, '1');
  const totalScore = subjects.reduce((a, s) => a + (s.skipped ? 0 : s.score), 0);
  const totalQ = subjects.reduce((a, s) => a + (s.skipped ? 0 : s.total), 0);
  payload.totalScore = totalScore; payload.totalQ = totalQ; lsSet(K.levelTestResult, payload);
  lvTestRun = null;
  playVoice('quiz_ok'); confetti(16);
  const body = $('#sheetBody'); if (!body) return;
  body.innerHTML =
    '<div class="quiz-wrap result">' +
      '<div class="result-hero">📊 내 레벨 결과</div>' +
      '<div class="result-score">' + totalScore + ' / ' + totalQ + ' 문제를 맞혔어요!</div>' +
      '<div class="cr-items">' + subjects.map((s) =>
        '<div class="cr-item"><span>' + s.emoji + '</span><div>' + esc(s.label) + ' · ' + (s.skipped ? '건너뜀' : s.score + '/' + s.total + ' · Lv.' + s.level + ' ' + s.levelName) +
          (s.rec ? '<i>추천 시작 단원: ' + esc(s.rec.title) + '</i>' : '<i>나중에 다시 해 봐요!</i>') + '</div></div>'
      ).join('') + '</div>' +
      '<div class="result-btns">' +
        '<button class="btn primary" type="button" data-lvact="coaster">🎢 롤러코스터 타러 가기</button>' +
        '<button class="btn" type="button" data-lvact="close">닫기</button>' +
      '</div>' +
    '</div>';
  body.scrollTop = 0;
}

/* 빠른 수업 */
let lessonRun = null;
function openLesson(id) {
  const L = LESSONS.find((x) => x.id === id); if (!L) return;
  lessonRun = { lesson: L, qIdx: 0, correct: 0, xp: 0, coin: 0, snack: 0, stamp: 0, answered: false, levelUp: null };
  openSheet({ full: true, kicker: '📖 오늘의 한 판 · 5~10분 압축', title: L.title, body: '<div id="lessonBody"></div>' });
  renderLesson();
}
function renderLesson() {
  const r = lessonRun; if (!r) return;
  const L = r.lesson; const body = $('#sheetBody'); if (!body) return;
  const q = L.quiz[r.qIdx]; r.answered = false;
  body.innerHTML =
    '<div class="lesson-hero"><span class="lh-e2">' + L.emoji + '</span><div><b>' + esc(L.title) + '</b><span>' + esc(L.subject) + ' · ' + esc(L.grade) + '</span></div></div>' +
    '<ul class="concept-list">' + L.concept.map((c) => '<li>' + esc(c) + '</li>').join('') + '</ul>' +
    '<div class="example-box">' + esc(L.example) + '</div>' +
    '<div class="lesson-quiz-title">✏️ 맛보기 퀴즈 ' + (r.qIdx + 1) + ' / ' + L.quiz.length + ' — 맞히면 +15 XP · 🍡 간식 1 · 🪙 5 · 🔖 도장 1</div>' +
    '<div class="q-card">' +
      '<div class="q-sub">' + esc(L.subject) + '</div>' +
      '<div class="q-text">' + esc(q.q) + '</div>' +
      '<div class="q-opts">' + q.opts.map((o, i) => '<button class="q-opt" type="button" data-lesson-opt="' + i + '">' + esc(o) + '</button>').join('') + '</div>' +
      '<div id="lessonFeedback"></div>' +
    '</div>';
  body.scrollTop = body.scrollHeight * 0.35;
}
function answerLesson(i) {
  const r = lessonRun; if (!r || r.answered) return;
  const L = r.lesson; const q = L.quiz[r.qIdx]; r.answered = true;
  const last = r.qIdx === L.quiz.length - 1;
  const btns = $$('.q-opt', $('#sheetBody'));
  btns.forEach((b, k) => { b.disabled = true; if (k === q.a) b.classList.add('ok'); else if (k === i) b.classList.add('no'); else b.classList.add('dim'); });
  const fb = $('#lessonFeedback'); if (!fb) return;
  const qObj = { subjectKey: L.id, q: q.q, opts: q.opts, a: q.a, ex: q.ex };
  if (i === q.a) {
    r.correct += 1;
    const res = applyReward('quiz');
    r.xp += res.xp; r.coin += res.coin; r.snack += res.snack; r.stamp += res.stamp;
    if (res.leveled) r.levelUp = res;
    recordActivityDay();
    playVoice('quiz_ok'); confetti(10);
    fb.innerHTML = '<div class="fb ok"><div class="fb-title">🎉 정답!</div><div class="fb-reward">+' + res.xp + ' XP · 🍡 간식 ' + res.snack + ' · 🪙 코인 ' + res.coin + ' · 🔖 도장 ' + res.stamp + (res.leveled ? ' · 🎉 레벨 업! Lv.' + res.newLv : '') + '</div>' +
      '<button class="btn primary wide" type="button" data-lesson-next="1">' + (last ? '🎓 단원 완료 보기 →' : '다음 문제 →') + '</button></div>';
  } else {
    addWrongNote(L.id, qObj, i);
    playVoice('quiz_no');
    fb.innerHTML = '<div class="fb no"><div class="fb-mochi">' + mochiHTML() + '<div class="fb-bubble">앗, 아깝다! 모찌가 알려 줄게~</div></div>' +
      '<div class="fb-ans">정답은 <b>' + esc(q.opts[q.a]) + '</b> 이에요!</div><div class="fb-ex">💡 ' + esc(q.ex) + '</div>' +
      '<button class="btn primary wide" type="button" data-lesson-next="1">' + (last ? '🎓 이해했어! 완료 보기 →' : '🎢 이해했어! 다음 문제 →') + '</button></div>';
  }
}
function nextLesson() {
  const r = lessonRun; if (!r) return;
  const L = r.lesson;
  r.qIdx += 1;
  if (r.qIdx < L.quiz.length) { renderLesson(); return; }
  // 단원 완료
  const prog = Object.assign({ done: {}, stats: { correct: 0, total: 0 }, activity: [] }, lsGet(K.progress, {}));
  if (!prog.done) prog.done = {};
  prog.done[L.id] = Date.now();
  if (!prog.stats) prog.stats = { correct: 0, total: 0 };
  prog.stats.correct += r.correct; prog.stats.total += L.quiz.length;
  if (!Array.isArray(prog.activity)) prog.activity = [];
  prog.activity.unshift({ at: Date.now(), text: "'" + L.title + "' 학습 완료" });
  prog.activity = prog.activity.slice(0, 40);
  lsSet(K.progress, prog);
  const body = $('#sheetBody'); if (!body) return;
  body.innerHTML =
    '<div class="lesson-done">' +
      '<div class="ld-big">🎓</div>' +
      '<b>단원 완료! ' + esc(L.title) + '</b>' +
      '<span>맛보기 퀴즈 ' + r.correct + ' / ' + L.quiz.length + ' 정답 · +' + r.xp + ' XP · 🪙 ' + r.coin + ' · 🍡 ' + r.snack + ' · 🔖 ' + r.stamp + '</span>' +
      (r.levelUp ? '<span>🎉 레벨 업! Lv.' + r.levelUp.newLv + ' ' + r.levelUp.newName + '</span>' : '') +
      '<span class="muted">학습 기록은 이 브라우저에 저장돼요.</span>' +
      '<button class="btn primary wide" type="button" data-lesson-close="1" style="margin-top:6px">좋아!</button>' +
    '</div>';
  confetti(16);
  playVoice('levelup');
}

/* ------------------------------------------------------------------ *
 * 13. 이벤트 처리 (전역 위임)
 * ------------------------------------------------------------------ */
function handleAction(act, el) {
  switch (act) {
    case 'pet': careAction('pet'); break;
    case 'feed': careAction('feed'); break;
    /* pet-pick 은 상점· 펫 친구 카드에서 입양/데리기 */
    case 'play': careAction('play'); break;
    case 'wash': careAction('wash'); break;
    case 'sleep': careAction('sleep'); break;
    case 'poop': careAction('poop'); break;
    case 'play-pet': petFriendPlay(); break;
    case 'pet-tap': stageTap(); break;
    case 'pet-pal-tap': petFriendPlay(); break;
    case 'pet-house-tiers': petShowHouseTiers(); break;
    case 'pet-travel-picker': petShowTravelPicker(); break;
    case 'pet-travel-go': { const key = el.dataset.world; if (petWorldSet(key)) { closeSheet(); render(); } break; }
    case 'pet-travel-default': { petWorldSet(petDefaultWorld().key); closeSheet(); render(); break; }
    case 'close-modal': closeSheet(); render(); break;
    case 'pet-recover-streak': restoreStreak(); render(); break;
    case 'pet-go-decorate': setTab('decorate'); break;
    case 'pet-go-learn': setTab('learn'); break;
    case 'pet-go-stamps': setTab('stamps'); break;
    case 'pet-go-profile': openAvatarSheet(); break;
    case 'pet-snack-stamp': setTab('stamps'); break;
    case 'pet-go-shop': decoSeg = 'shop'; if (el.dataset.cat && ['head', 'wear', 'prop', 'color', 'bg'].indexOf(el.dataset.cat) >= 0) shopCat = el.dataset.cat; setTab('decorate'); break;
    case 'pet-tab': { const tb = el.dataset.tab === 'shop' ? 'decorate' : (el.dataset.tab || 'home'); if (tb === 'decorate') decoSeg = 'shop'; if (TABS.some((t) => t.id === tb)) setTab(tb); break; }
    case 'travel': openTravelSheet(); break;
    case 'house': openHouseSheet(); break;
    case 'checkin': doCheckin(); break;
    case 'restore': restoreStreak(); render(); break;
    case 'goal': openGoalSheet(); break;
    case 'intro': openIntroSheet(true); break;
    case 'about': openAboutSheet(); break;
    case 'voice-learn': playVoice('learn'); if (!voiceOn()) toast('🔇 음성이 꺼져 있어요. 상단바에서 켜 주세요'); break;
    case 'voice-decorate': playVoice('decorate'); if (!voiceOn()) toast('🔇 음성이 꺼져 있어요. 상단바에서 켜 주세요'); break;
    case 'voice-streak': playVoice('streak'); if (!voiceOn()) toast('🔇 음성이 꺼져 있어요. 상단바에서 켜 주세요'); break;
    case 'voice-levelup': playVoice('levelup'); if (!voiceOn()) toast('🔇 음성이 꺼져 있어요. 상단바에서 켜 주세요'); break;
    case 'quiz-subject': {
      const sel = Object.assign({ subject: 'mix', unit: 'all', length: 5 }, lsGet(K.coasterSel, {}));
      sel.subject = el.dataset.subject || 'mix';
      sel.unit = 'all';
      lsSet(K.coasterSel, sel);
      render();
      break;
    }
    case 'quiz-unit': {
      const sel = Object.assign({ subject: 'mix', unit: 'all', length: 5 }, lsGet(K.coasterSel, {}));
      sel.unit = el.dataset.unit || 'all';
      lsSet(K.coasterSel, sel);
      render();
      break;
    }
    case 'quiz-length': {
      const sel = Object.assign({ subject: 'mix', unit: 'all', length: 5 }, lsGet(K.coasterSel, {}));
      const n = Number(el.dataset.length) || 5;
      sel.length = [5, 8, 12].indexOf(n) >= 0 ? n : 5;
      lsSet(K.coasterSel, sel);
      render();
      break;
    }
    case 'quiz-start': {
      const sel = Object.assign({ subject: 'mix', unit: 'all', length: 5 }, lsGet(K.coasterSel, {}));
      if (window.MozziCoaster && window.MozziCoaster.open) window.MozziCoaster.open(sel);
      else startQuiz(sel.subject);
      break;
    }
    case 'lvtest-start': startLevelTest(); break;
    case 'lesson': openLesson(el.dataset.lesson); break;
    case 'wrong-review': {
      const arr = lsGet(K.wrongNotes, []);
      const k = el.dataset.key;
      arr.forEach((w) => { if (w.key === k) w.reviewDone = true; });
      lsSet(K.wrongNotes, arr);
      toast('✓ 복습 완료! 오답노트에서 정리했어요');
      render();
      break;
    }
    case 'deco-seg': decoSeg = el.dataset.seg || 'bg'; render(); break;
    case 'shop-cat': shopCat = el.dataset.cat || 'head'; render(); break;
    case 'item': onItemClick(el.dataset.id); break;
    case 'pet-pick': onPetClick(el.dataset.pet); break;
    case 'avatar-set': {
      const n = clamp(Number(el.dataset.n) || 1, 1, 10);
      lsSet(K.avatar, n); render(); toast('🎨 프로필 아바타를 바꿨어요!');
      break;
    }
    case 'adopt-yes': adoptPet(el.dataset.pet || el.getAttribute('data-adopt-yes')); break;
    case 'create-mode': createState.mode = el.dataset.mode === 'comic' ? 'comic' : 'diary'; render(); break;
    case 'mood': createState.mood = el.dataset.mood || MOODS[0]; render(); break;
    case 'photo-remove': {
      const i = Number(el.dataset.i);
      if (i >= 0) { createState.images.splice(i, 1); const th = $('#diaryThumbs'); if (th) th.innerHTML = thumbsHTML(); }
      break;
    }
    case 'diary-save': {
      const c = createState;
      const title = (c.title || '').trim(); const bodyTxt = (c.body || '').trim();
      if (!title && !bodyTxt && !c.images.length) { toast('✏️ 제목이나 내용을 먼저 적어 주세요!'); return; }
      const ok = savePost({ id: 'p' + Date.now(), type: 'diary', title: title || '제목 없는 일기', body: bodyTxt, mood: c.mood, images: c.images.slice(), at: Date.now() });
      if (ok) { c.title = ''; c.body = ''; c.images = []; c.mood = MOODS[0]; render(); }
      break;
    }
    case 'comic-tpl': {
      const k = el.dataset.tpl; const tpl = COMIC_TEMPLATES[k]; if (!tpl) return;
      createState.template = k; createState.comicTitle = tpl.title;
      createState.panels = tpl.panels.map((p) => Object.assign({}, p)); createState.comicData = null;
      render();
      break;
    }
    case 'comic-theme': createState.theme = el.dataset.theme || 'pastel'; createState.comicData = null; render(); break;
    case 'comic-make': {
      const cv = $('#comicCanvas'); if (!cv) return;
      drawComicCanvas(cv);
      let data = ''; try { data = cv.toDataURL('image/jpeg', 0.86); } catch (e) { data = ''; }
      if (!data) { toast('만화를 만들지 못했어요. 다시 시도해 주세요'); return; }
      createState.comicData = data;
      const wrap = $('#comicPreviewWrap');
      if (wrap) { wrap.classList.remove('hidden'); wrap.innerHTML = '<img class="comic-preview-img" src="' + data + '" alt="완성된 4컷 만화">'; }
      confetti(8);
      toast('🖼️ 4컷 만화 완성! 아래 저장하기를 눌러 주세요');
      break;
    }
    case 'comic-save': {
      const cv = $('#comicCanvas');
      if (!createState.comicData && cv) { drawComicCanvas(cv); try { createState.comicData = cv.toDataURL('image/jpeg', 0.86); } catch (e) { /* noop */ } }
      if (!createState.comicData) { toast('먼저 4컷 만화를 완성해 주세요!'); return; }
      const ok = savePost({ id: 'c' + Date.now(), type: 'comic', title: (createState.comicTitle || '나의 4컷 만화').trim(), body: '', images: [createState.comicData], theme: createState.theme, at: Date.now() });
      if (ok) { createState.comicData = null; render(); }
      break;
    }
    case 'post-del': {
      const id = el.dataset.id;
      const posts = lsGet(K.posts, []).filter((p) => p.id !== id);
      lsSet(K.posts, posts);
      const wrap = $('#postListWrap'); if (wrap) wrap.innerHTML = postsHTML();
      toast('🗑️ 기록을 지웠어요');
      break;
    }
    case 'walk-step': walkStep(); break;
    case 'walk-reset': {
      const w = Object.assign({ step: 0, done: false, cycles: 0 }, lsGet(K.walk, {}));
      lsSet(K.walk, { step: 0, done: false, cycles: w.cycles || 0 });
      render(); toast('🔁 다시 경복궁 산책을 시작해요!');
      break;
    }
    case 'walk-tap': playVoice('walk'); toast('🐾 모찌가 신나게 산책 중이에요!'); break;
    case 'stamp-page': stampPage = clamp(Number(el.dataset.page) || 0, 0, 4); render(); break;
    case 'chest': openChest(Number(el.dataset.n) || 0); break;
    default: break;
  }
}

function onViewClick(e) {
  const t = e.target;
  const a = t.closest('[data-act]');
  if (a) { handleAction(a.dataset.act, a); return; }
  const go = t.closest('[data-go]');
  if (go) { setTab(go.dataset.go); return; }
  const w = t.closest('[data-world]');
  if (w) { chooseWorld(w.dataset.world); return; }
}

function onSheetClick(e) {
  const t = e.target;
  if (t.closest('[data-sheet-close]')) { closeSheet(); return; }
  const dact = t.closest('[data-act]'); if (dact) { handleAction(dact.dataset.act, dact); return; }
  const qopt = t.closest('[data-qopt]'); if (qopt) { answerQuiz(Number(qopt.dataset.qopt)); return; }
  const qnext = t.closest('[data-qnext]'); if (qnext) { nextQuiz(); return; }
  const qact = t.closest('[data-qact]');
  if (qact) {
    const act = qact.dataset.qact;
    if (act === 'retry' && quizRun) {
      const wrongs = quizRun.wrong.map((w) => shuffleQuestion({ subjectKey: w.subjectKey, q: w.q, opts: w.opts, a: w.a, ex: w.ex }));
      startQuiz(null, wrongs);
    } else if (act === 'again' && quizRun) { startQuiz(quizRun.subject); }
    else if (act === 'close') { pendingLevelUp = null; closeSheet(); render(); }
    return;
  }
  const lvopt = t.closest('[data-lvopt]'); if (lvopt) { answerLvTest(Number(lvopt.dataset.lvopt)); return; }
  const lvskip = t.closest('[data-lvskip]'); if (lvskip) { skipLvTest(lvskip.dataset.lvskip); return; }
  const lvact = t.closest('[data-lvact]');
  if (lvact) {
    if (lvact.dataset.lvact === 'coaster') {
      pendingLevelUp = null; closeSheet();
      const sel = Object.assign({ subject: 'mix', unit: 'all', length: 5 }, lsGet(K.coasterSel, {}));
      if (window.MozziCoaster && window.MozziCoaster.open) window.MozziCoaster.open(sel); else startQuiz('mix');
    }
    else { closeSheet(); render(); }
    return;
  }
  const lopt = t.closest('[data-lesson-opt]'); if (lopt) { answerLesson(Number(lopt.dataset.lessonOpt)); return; }
  const lnext = t.closest('[data-lesson-next]'); if (lnext) { nextLesson(); return; }
  const lclose = t.closest('[data-lesson-close]'); if (lclose) { pendingLevelUp = null; closeSheet(); render(); return; }
  const trv = t.closest('[data-trv]');
  if (trv) {
    const k = trv.getAttribute('data-trv');
    if (k === 'default') { lsSet(K.visitWorld, ''); closeSheet(); toast('🏠 내 레벨 기본 배경으로 돌아왔어요'); render(); }
    else { chooseWorld(k); closeSheet(); }
    return;
  }
  const av = t.closest('[data-av]');
  if (av) { lsSet(K.avatar, clamp(Number(av.dataset.av) || 1, 1, 10)); closeSheet(); render(); toast('🎨 프로필 아바타를 바꿨어요!'); return; }
  const buy = t.closest('[data-buy-yes]'); if (buy) { buyItem(buy.getAttribute('data-buy-yes')); return; }
  const ad = t.closest('[data-adopt-yes]'); if (ad) { adoptPet(ad.getAttribute('data-adopt-yes')); return; }
  const chestOk = t.closest('[data-chest-ok]'); if (chestOk) { closeSheet(); render(); return; }
  const lvlOk = t.closest('[data-lvl-ok]'); if (lvlOk) { pendingLevelUp = null; closeSheet(); render(); return; }
  const goc = t.closest('[data-go-close]'); if (goc) { const tab = goc.getAttribute('data-go-close'); closeSheet(); setTab(tab); return; }
}

/* 탭 바 · 상단바 이벤트 */
function bindGlobal() {
  document.getElementById('view').addEventListener('click', onViewClick);
  $('#tabbar').addEventListener('click', (e) => {
    const b = e.target.closest('[data-tab]'); if (!b) return;
    setTab(b.dataset.tab);
  });
  $('#sheetRoot').addEventListener('click', onSheetClick);
  $('#brandBtn').addEventListener('click', () => openIntroSheet(true));
  $('#voiceBtn').addEventListener('click', () => {
    const on = !voiceOn(); setVoiceOn(on); renderTopbar();
    if (on) { playVoice('home'); toast('🔊 모찌 목소리를 켰어요'); } else { try { if (curAudio) curAudio.pause(); } catch (e) { /* noop */ } toast('🔇 모찌 목소리를 껐어요'); }
  });
  $('#avatarBtn').addEventListener('click', openAvatarSheet);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && isSheetOpen()) closeSheet(); });
  window.addEventListener('hashchange', () => {
    const h = (location.hash || '').replace('#', '');
    if (TABS.some((t) => t.id === h) && h !== activeTab) setTab(h, { push: false });
  });
  // 첫 사용자 제스처 이후 음성 재생 준비 완료 (오류 없이)
  const unlock = () => { try { const a = new Audio(); a.muted = true; a.play && a.play().catch && a.play().catch(() => {}); } catch (e) { /* noop */ } document.removeEventListener('pointerdown', unlock); };
  document.addEventListener('pointerdown', unlock);
}

function liveTick() {
  if (document.visibilityState && document.visibilityState !== 'visible') return;
  if (isSheetOpen()) return;
  if (activeTab === 'home') render();
}

/* 창 열기/닫기 시 레벨업 대기 정리 */
/* ------------------------------------------------------------------ *
 * 14. 초기화
 * ------------------------------------------------------------------ */
function init() {
  migrateLegacy();
  /* 롤러코스터 퀴즈(rollercoaster.js)가 앱의 퀴즈 은행·보상·오답노트를 그대로 재사용할 수 있게 다리를 놓는다 */
  window.__mozziCoasterBridge = {
    quizBank: QUIZ_BANK,
    addWrongNote: addWrongNote,
    applyReward: applyReward,
    recordActivityDay: recordActivityDay,
    addXpOnly: addXpOnly,
    addCoins: function (n) { st.setCoins(st.coins() + n); },
    getWallet: function () {
      const L = levelInfo(st.xp());
      return { xp: st.xp(), coins: st.coins(), snacks: st.snacks(), stamps: st.stamps(), level: L.lv, levelName: L.name, streak: num(K.streak, 0) };
    },
    playVoice: playVoice,
    confetti: confetti,
    toast: toast,
    mozziSVG: mozziSVG,
    petEquip: petEquipForSVG,
    showLevelUp: showLevelUpSheet,
    keys: K,
    lsGet: lsGet,
    lsSet: lsSet,
    shuffle: shuffle,
    refresh: function () { render(); },
  };
  bindGlobal();
  const hash = (location.hash || '').replace('#', '');
  activeTab = TABS.some((t) => t.id === hash) ? hash : 'home';
  render();
  setInterval(liveTick, 45000);
  window.__mozzi = {
    version: 2,
    refresh: function () { render(); },
    quizAnswer: function () { return (quizRun && quizRun.qs[quizRun.idx]) ? quizRun.qs[quizRun.idx].a : -1; },
    state: function () {
      const L = levelInfo(st.xp());
      return {
        tab: activeTab, xp: st.xp(), level: L.lv, levelName: L.name, coins: st.coins(), snacks: st.snacks(), stamps: st.stamps(),
        world: currentWorld().key, voice: voiceOn(), sheetOpen: isSheetOpen(),
        milestones: lsGet(K.milestones, {}), pets: lsGet(K.pets, []), activePet: lsGet(K.activePet, null),
        unlocked: st.unlocked(), equip: st.equip(), posts: lsGet(K.posts, []).length,
        wrongNotes: lsGet(K.wrongNotes, []).length, lessonDone: Object.keys((lsGet(K.progress, {}) || {}).done || {}).length,
        streak: num(K.streak, 0), streakLost: num(K.streakLost, 0), coasterStats: lsGet(K.coasterStats, null), levelTest: lsGet(K.levelTestResult, null),
        chests: lsGet(K.milestones, {}), walk: lsGet(K.walk, null)
      };
    },
  };
  document.documentElement.setAttribute('data-ready', '1');
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
