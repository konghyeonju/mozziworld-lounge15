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
const LEVELS = [
  { lv: 1, xp: 0, name: '아기 모찌', house: '낡은 오두막', he: '🛖' },
  { lv: 2, xp: 40, name: '새싹 모찌', house: '따뜻한 나무집', he: '🏠' },
  { lv: 3, xp: 100, name: '꽃봉오리 모찌', house: '벽돌 2층집', he: '🏡' },
  { lv: 4, xp: 180, name: '별빛 모찌', house: '유리 테라스 빌라', he: '🏢' },
  { lv: 5, xp: 280, name: '황금 왕관 모찌', house: '남산 뷰 드림 하우스', he: '🏙️' },
  { lv: 6, xp: 400, name: '한옥 정원 모찌', house: '한옥 정원채', he: '🏯' },
  { lv: 7, xp: 550, name: '별빛 온실 모찌', house: '별빛 온실 저택', he: '🏛️' },
  { lv: 8, xp: 730, name: '구름 타워 모찌', house: '구름 타워 하우스', he: '🏰' },
  { lv: 9, xp: 940, name: '크리스탈 모찌', house: '크리스탈 캐슬', he: '💎' },
  { lv: 10, xp: 1200, name: '황금 궁전 모찌', house: '남산 뷰 황금 궁전', he: '👑' },
];

const WORLDS = [
  { key: 'seoul', emoji: '🇰🇷', name: '서울 야경', sub: '남산', file: 'bg_seoul_night.jpg', lv: 1, lvLabel: 'Lv.1~3' },
  { key: 'japan', emoji: '🇯🇵', name: '일본 · 도쿄', sub: '도쿄타워', file: 'bg_japan.jpg', lv: 4, lvLabel: 'Lv.4~5' },
  { key: 'singapore', emoji: '🇸🇬', name: '싱가포르', sub: '마리나 베이', file: 'bg_singapore.jpg', lv: 6, lvLabel: 'Lv.6' },
  { key: 'maldives', emoji: '🇲🇻', name: '몰디브', sub: '바다 앞', file: 'bg_maldives.jpg', lv: 7, lvLabel: 'Lv.7' },
  { key: 'france', emoji: '🇫🇷', name: '프랑스 · 파리', sub: '에펠탑', file: 'bg_france.jpg', lv: 8, lvLabel: 'Lv.8' },
  { key: 'space', emoji: '🪐', name: '우주', sub: '달 표면', file: 'bg_space.jpg', lv: 9, lvLabel: 'Lv.9' },
  { key: 'galaxy', emoji: '🌌', name: '은하계', sub: '별의 바다', file: 'bg_galaxy.jpg', lv: 10, lvLabel: 'Lv.10' },
];
const WALK_WORLD = { key: 'gyeongbokgung', emoji: '🏯', name: '경복궁', sub: '산책길', file: 'bg_gyeongbokgung.jpg', lv: 0, lvLabel: '산책' };
const ALL_WORLDS = WORLDS.concat([WALK_WORLD]);

/* 꾸미기 아이템 — 5개 분류: 머리 장식 · 옷 · 소품·얼굴 · 모찌 컬러 · 배경 소품
   무료 4종 + 코인 구매 25종 + 보물상자 한정 21종 = 50종 (명세서 68종 중 핵심 50종 수록) */
const ITEMS = [
  // 머리 장식
  { id: 'sprout', cat: 'head', name: '기본 새싹', emoji: '🌱', price: 0, free: true, pos: 'head' },
  { id: 'clip', cat: 'head', name: '반짝 머리핀', emoji: '✨', price: 40, pos: 'head' },
  { id: 'bud', cat: 'head', name: '꽃봉오리', emoji: '🌷', price: 80, lv: 3, pos: 'head' },
  { id: 'starpin', cat: 'head', name: '별빛 핀', emoji: '🌟', price: 120, lv: 4, pos: 'head' },
  { id: 'crown', cat: 'head', name: '황금 왕관', emoji: '👑', chest: 100, pos: 'head' },
  { id: 'santa', cat: 'head', name: '산타 모자', emoji: '🎅', chest: 100, pos: 'head' },
  { id: 'bow', cat: 'head', name: '분홍 리본', emoji: '🎀', chest: 30, pos: 'head' },
  { id: 'catear', cat: 'head', name: '고양이 귀', emoji: '🐱', chest: 45, pos: 'head' },
  { id: 'rabbitear', cat: 'head', name: '토끼 귀', emoji: '🐰', chest: 60, pos: 'head' },
  { id: 'daisy', cat: 'head', name: '데이지 화관', emoji: '🌼', chest: 75, pos: 'head' },
  { id: 'tiara', cat: 'head', name: '반짝 티아라', emoji: '👸', chest: 90, pos: 'head' },
  { id: 'bparty', cat: 'head', name: '생일 파티 모자', emoji: '🎊', chest: 100, pos: 'head' },
  // 옷
  { id: 'season', cat: 'wear', name: '기본 계절 복장', emoji: '🍁', price: 0, free: true },
  { id: 'hoodie', cat: 'wear', name: '후드티', emoji: '👕', price: 90 },
  { id: 'dress', cat: 'wear', name: '공주 드레스', emoji: '👗', price: 220 },
  { id: 'royal', cat: 'wear', name: '황금 왕실 망토', emoji: '👑', chest: 100 },
  { id: 'knit', cat: 'wear', name: '포근 니트', emoji: '🧶', chest: 60 },
  { id: 'overall', cat: 'wear', name: '체크 멜빵', emoji: '👖', chest: 60 },
  { id: 'sport', cat: 'wear', name: '운동복', emoji: '🏃', chest: 75 },
  { id: 'raincoat', cat: 'wear', name: '노란 우비', emoji: '🧥', chest: 90 },
  { id: 'spacesuit', cat: 'wear', name: '우주복', emoji: '🚀', chest: 90 },
  { id: 'wizard', cat: 'wear', name: '마법사 망토', emoji: '🧙', chest: 75 },
  // 소품·얼굴
  { id: 'none', cat: 'prop', name: '기본', emoji: '🚫', price: 0, free: true },
  { id: 'glasses', cat: 'prop', name: '동그란 안경', emoji: '👓', price: 40, pos: 'face' },
  { id: 'balloon', cat: 'prop', name: '풍선', emoji: '🎈', price: 90, pos: 'side' },
  { id: 'wings', cat: 'prop', name: '요정 날개', emoji: '🧚', price: 200, pos: 'side' },
  { id: 'mask', cat: 'prop', name: '무도회 가면', emoji: '🎭', chest: 100, pos: 'face' },
  { id: 'halo', cat: 'prop', name: '천사 후광', emoji: '😇', chest: 75, pos: 'head' },
  { id: 'starface', cat: 'prop', name: '반짝 별 페이스 스티커', emoji: '⭐', chest: 90, pos: 'face' },
  { id: 'mustache', cat: 'prop', name: '멋쟁이 콧수염', emoji: '👨', chest: 100, pos: 'face' },
  { id: 'heartsunglass', cat: 'prop', name: '하트 선글라스', emoji: '😎', chest: 45, pos: 'face' },
  // 모찌 컬러
  { id: 'cream', cat: 'color', name: '크림 기본', emoji: '🥚', price: 0, free: true, hex: '#FFF4E2', hex2: '#EFD9B9' },
  { id: 'strawberry', cat: 'color', name: '딸기우유 핑크', emoji: '🍓', price: 50, hex: '#FFC9DA', hex2: '#F3A3BC' },
  { id: 'mint', cat: 'color', name: '민트', emoji: '🌿', price: 50, hex: '#BFEBD7', hex2: '#98D3B8' },
  { id: 'sky', cat: 'color', name: '하늘', emoji: '☁️', price: 70, hex: '#BFE3FF', hex2: '#93C7F0' },
  { id: 'lemon', cat: 'color', name: '레몬', emoji: '🍋', price: 70, hex: '#FFF0A8', hex2: '#EDD46C' },
  { id: 'lavender', cat: 'color', name: '라벤더', emoji: '💜', price: 90, hex: '#D8CCFF', hex2: '#B7A3EE' },
  { id: 'peach', cat: 'color', name: '복숭아', emoji: '🍑', price: 90, hex: '#FFD3B8', hex2: '#F1A981' },
  { id: 'aurora', cat: 'color', name: '오로라', emoji: '🌈', price: 260, special: 'aurora' },
  { id: 'milkyway', cat: 'color', name: '은하수', emoji: '🌠', chest: 90, special: 'galaxymochi' },
  // 배경 소품
  { id: 'tent', cat: 'bg', name: '텐트', emoji: '⛺', price: 60 },
  { id: 'lamp', cat: 'bg', name: '가로등', emoji: '🏮', price: 50 },
  { id: 'smallhouse', cat: 'bg', name: '작은 집', emoji: '🏠', price: 120 },
  { id: 'cherry', cat: 'bg', name: '벚꽃 나무', emoji: '🌸', price: 160 },
  { id: 'fence', cat: 'bg', name: '울타리', emoji: '🪵', price: 50 },
  { id: 'fountain', cat: 'bg', name: '분수', emoji: '⛲', price: 180 },
  { id: 'windmill', cat: 'bg', name: '풍차', emoji: '🌾', price: 140 },
  { id: 'snowman', cat: 'bg', name: '눈사람', emoji: '⛄', price: 80 },
  { id: 'balloonbush', cat: 'bg', name: '풍선 나무', emoji: '🎈', price: 100 },
  { id: 'moonlamp', cat: 'bg', name: '달 조명', emoji: '🌙', price: 150 },
];
const ITEM_MAP = {};
ITEMS.forEach((it) => { ITEM_MAP[it.id] = it; });
const CAT_LABEL = { head: '머리 장식', wear: '옷', prop: '소품·얼굴', color: '모찌 컬러', bg: '배경 소품' };
const CAT_EMOJI = { head: '👒', wear: '👗', prop: '🎭', color: '🎨', bg: '⛺' };

/* 비밀 보물상자 7개 — 15·30·45·60·75·90·100칸 */
const CHESTS = [
  { n: 15, coins: 300, items: [], medal: null },
  { n: 30, coins: 500, items: ['bow'], medal: null },
  { n: 45, coins: 800, items: ['catear', 'heartsunglass'], medal: null },
  { n: 60, coins: 1000, items: ['knit', 'overall', 'rabbitear'], medal: null },
  { n: 75, coins: 1200, items: ['daisy', 'sport', 'wizard', 'halo'], medal: null },
  { n: 90, coins: 1300, items: ['tiara', 'starface', 'raincoat', 'spacesuit', 'milkyway'], medal: 'medal_90' },
  { n: 100, coins: 1500, items: ['crown', 'royal', 'santa', 'bparty', 'mask', 'mustache'], medal: 'medal_100' },
];
const MEDAL_LABEL = { medal_90: '🥈 90칸 마스터 메달', medal_100: '🥇 100칸 레전드 황금 메달' };

const PETS = [
  { id: 'shiba', name: '시바 강아지', emoji: '🐕' },
  { id: 'cat', name: '치즈 고양이', emoji: '🐱' },
  { id: 'hamster', name: '햄스터', emoji: '🐹' },
  { id: 'rabbit', name: '아기 토끼', emoji: '🐰' },
  { id: 'raccoon', name: '라쿤', emoji: '🦝' },
  { id: 'fennec', name: '사막여우', emoji: '🦊' },
  { id: 'penguin', name: '펭귄', emoji: '🐧' },
  { id: 'squirrel', name: '하늘다람쥐', emoji: '🐿️' },
];
const PET_PRICE = 500;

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
  let idx = 0;
  for (let i = 0; i < LEVELS.length; i++) if (xp >= LEVELS[i].xp) idx = i;
  const L = LEVELS[idx]; const nx = LEVELS[idx + 1] || null;
  return {
    lv: L.lv, name: L.name, house: L.house, houseEmoji: L.he, cur: L.xp,
    next: nx ? nx.xp : null, need: nx ? Math.max(0, nx.xp - xp) : 0,
    pct: nx ? clamp(Math.round(((xp - L.xp) / (nx.xp - L.xp)) * 100), 0, 100) : 100,
    nextHouse: nx ? nx.house : null, nextHouseEmoji: nx ? nx.he : null, nextName: nx ? nx.name : null,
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

function syncStreak() {
  const streak = num(K.streak, 0); const last = lsGet(K.streakLast, '');
  if (streak > 0 && last && daysBetween(last, ymd()) >= 2 && num(K.streakLost, 0) === 0) {
    lsSet(K.streakLost, streak); lsSet(K.streakLostLast, ymd()); lsSet(K.streak, 0);
  }
}
function streakDisplay() {
  syncStreak();
  const streak = num(K.streak, 0); const last = lsGet(K.streakLast, ''); const lost = num(K.streakLost, 0);
  if (lost > 0) return { text: '💔 연승 끊김', raw: 'lost' };
  if (streak > 0 && last === ymd()) return { text: '🔥 ' + streak + '일 연속', raw: 'on' };
  if (streak > 0 && last && daysBetween(last, ymd()) === 1) return { text: '🔥 오늘 하면 ' + (streak + 1) + '일째', raw: 'today' };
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
 * 7. 세계 배경
 * ------------------------------------------------------------------ */
function defaultWorldKey(xp) {
  const lv = levelInfo(xp == null ? st.xp() : xp).lv;
  if (lv >= 10) return 'galaxy';
  if (lv >= 9) return 'space';
  if (lv >= 8) return 'france';
  if (lv >= 7) return 'maldives';
  if (lv >= 6) return 'singapore';
  if (lv >= 4) return 'japan';
  return 'seoul';
}
function currentWorld() {
  const key = lsGet(K.visitWorld, '');
  return ALL_WORLDS.find((w) => w.key === key) || ALL_WORLDS.find((w) => w.key === defaultWorldKey()) || WORLDS[0];
}
function worldByKey(key) { return ALL_WORLDS.find((w) => w.key === key) || null; }
function chooseWorld(key) {
  const w = worldByKey(key); if (!w) return;
  lsSet(K.visitWorld, key);
  toast(w.emoji + ' ' + w.name + ' 배경으로 바꿨어요!');
  render();
}
function envBadges() {
  const h = new Date().getHours();
  const t = h >= 5 && h < 12 ? '🌅 아침' : h >= 12 && h < 18 ? '☀️ 오후' : '🌙 밤';
  const m = new Date().getMonth() + 1;
  const s = m >= 3 && m <= 5 ? '🌸 봄' : m >= 6 && m <= 8 ? '🌊 여름' : m >= 9 && m <= 11 ? '🍁 가을' : '❄️ 겨울';
  return t + ' · ' + s + ' · ☀️ 맑음';
}

/* ------------------------------------------------------------------ *
 * 8. 모찌 캐릭터 렌더
 * ------------------------------------------------------------------ */
function mochiHTML(extraClass) {
  const eq = st.equip();
  const head = ITEM_MAP[eq.head] || ITEM_MAP.sprout;
  const wear = ITEM_MAP[eq.wear] || ITEM_MAP.season;
  const prop = ITEM_MAP[eq.prop] || ITEM_MAP.none;
  const col = ITEM_MAP[eq.color] || ITEM_MAP.cream;
  const cls = col.special ? ' special-' + col.special : '';
  const style = col.hex ? '--mc:' + col.hex + ';--mc2:' + col.hex2 + ';' : '';
  const headHtml = (head && head.id !== 'none') ? '<span class="m-head">' + head.emoji + '</span>' : '';
  const propFace = (prop && prop.pos === 'face') ? '<span class="m-face">' + prop.emoji + '</span>' : '';
  const propHalo = (prop && prop.pos === 'head') ? '<span class="m-halo">' + prop.emoji + '</span>' : '';
  const propSide = (prop && prop.pos === 'side') ? '<span class="m-prop">' + prop.emoji + '</span>' : '';
  const wearHtml = wear ? '<span class="m-wear">' + wear.emoji + '</span>' : '';
  return '<div class="mochi' + cls + (extraClass ? ' ' + extraClass : '') + '" style="' + style + '">' +
    headHtml +
    '<div class="m-body"><span class="m-eye l"></span><span class="m-eye r"></span><span class="m-blush l"></span><span class="m-blush r"></span><span class="m-mouth"></span>' + propFace + '</div>' +
    propHalo + propSide + wearHtml + '</div>';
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
function gaugeHTML(cls, emoji, label, v) {
  return '<div class="gauge ' + cls + (v <= 30 ? ' warn' : '') + '"><div class="g-head"><span>' + emoji + ' ' + label + '</span><b>' + v + '</b></div>' +
    '<div class="g-bar"><i style="width:' + v + '%"></i></div></div>';
}

function renderHome() {
  const xp = st.xp(); const L = levelInfo(xp);
  const t = tamaNow();
  const world = currentWorld();
  const streak = streakDisplay();
  const petId = lsGet(K.activePet, null);
  const petObj = PETS.find((p) => p.id === petId) || null;
  const env = envBadges();
  const stamps = st.stamps(); const coins = st.coins(); const snacks = st.snacks();
  const poops = t.sleeping ? 0 : (t.clean <= 40 ? 2 : t.clean <= 65 ? 1 : 0);
  const eq = st.equip();
  const bgProps = (eq.bg || []).slice(0, 3).map((id, i) => { const it = ITEM_MAP[id]; return it ? '<span class="bgprop p' + (i + 1) + '">' + it.emoji + '</span>' : ''; }).join('');
  const checked = lsGet(K.checkin, '') === ymd();
  const lost = num(K.streakLost, 0);
  const nextChest = CHESTS.find((c) => !(lsGet(K.milestones, {})[c.n]));
  const afford = ITEMS.filter((i) => i.price > 0 && i.price <= coins && !st.unlocked()[i.id]).length;
  const goalText = nextChest ? (nextChest.n + '칸 보물상자까지 ' + Math.max(0, nextChest.n - stamps) + '칸') : '상점에서 아이템을 사 볼까요?';

  const stage =
    '<div class="stage" id="homeStage">' +
      '<img class="stage-bg" src="assets/bg/' + world.file + '" alt="' + esc(world.name) + ' 배경">' +
      '<div class="stage-shade"></div>' +
      '<div class="stage-row top">' +
        '<button class="sbadge loc" type="button" data-act="travel">📍 ' + world.emoji + ' ' + esc(world.name) + ' ▾</button>' +
        '<span class="sbadge env">' + env + '</span>' +
      '</div>' +
      '<span class="house-art" aria-hidden="true">' + L.houseEmoji + '</span>' +
      '<button class="sbadge house" type="button" data-act="house">🏠 Lv.' + L.lv + ' ' + esc(L.house) + '</button>' +
      bgProps +
      (t.sleeping ? '<div class="sleep-veil"></div><div class="zzz">💤<i>Zzz</i></div>' : '') +
      '<div class="stage-shadow"></div>' +
      '<div class="stage-mochi" id="stageMochi" data-act="pet" role="button" tabindex="0" aria-label="모찌 쓰다듬기">' + mochiHTML() + '</div>' +
      (petObj && !t.sleeping ? '<button class="pet-friend" type="button" data-act="play-pet" aria-label="' + esc(petObj.name) + '와 놀기"><span>' + petObj.emoji + '</span></button>' : '') +
      (poops >= 1 ? '<button class="poop p1" type="button" data-act="poop" aria-label="응가 치우기">💩</button>' : '') +
      (poops >= 2 ? '<button class="poop p2" type="button" data-act="poop" aria-label="응가 치우기">💩</button>' : '') +
      '<div id="stageBubble" class="bubble hidden"></div>' +
    '</div>';

  const petCard =
    '<div class="card pet-card">' +
      '<div class="card-head">' +
        '<div class="pet-title"><span class="mini-mochi">' + (itemEmoji(eq.head) || '🌱') + '</span><div><div class="kicker">🌱 내 모찌</div><div class="h-title">Lv.' + L.lv + ' ' + L.name + '</div></div></div>' +
        '<span class="xp-tag">✨ ' + xp + ' XP</span>' +
      '</div>' +
      '<div class="chips-row">' +
        '<span class="stat-chip">🪙 <b>' + coins + '</b></span>' +
        '<span class="stat-chip streak">' + streak.text + '</span>' +
        '<span class="stat-chip">' + (L.next != null ? '✨ 다음 레벨까지 ' + (L.next - xp) + ' XP' : '✨ 최고 레벨') + '</span>' +
        (petObj ? '<span class="stat-chip">🐾 ' + petObj.name + '</span>' : '') +
      '</div>' +
      stage +
      '<div class="xp-wrap">' +
        '<div class="xp-top"><span>Lv.' + L.lv + ' ' + L.name + '</span><span>' + (L.next != null ? xp + ' / ' + L.next + ' XP' : 'MAX') + '</span></div>' +
        '<div class="xp-bar"><i style="width:' + L.pct + '%"></i></div>' +
        '<div class="xp-note">' + (L.next != null ? '다음 레벨까지 ' + (L.next - xp) + ' XP · 다음 집: ' + L.nextHouseEmoji + ' ' + L.nextHouse : '최고 레벨이에요! 👑 ' + L.house) + '</div>' +
      '</div>' +
      '<div class="tama-panel">' +
        '<div class="tama-grid">' +
          gaugeHTML('hunger', '🍚', '배고픔', t.hunger) +
          gaugeHTML('happy', '💖', '기분', t.happy) +
          gaugeHTML('clean', '🧼', '청결', t.clean) +
          gaugeHTML('energy', '💤', '체력', t.energy) +
        '</div>' +
        '<div class="care-row">' +
          '<button class="care c-feed" type="button" data-act="feed"><span>🍚</span><b>밥 주기</b><i>간식 ' + snacks + '개</i></button>' +
          '<button class="care c-play" type="button" data-act="play"><span>🎾</span><b>놀아 주기</b><i>기분 +25</i></button>' +
          '<button class="care c-wash" type="button" data-act="wash"><span>🫧</span><b>씻겨 주기</b><i>청결 +30</i></button>' +
          '<button class="care c-sleep" type="button" data-act="sleep"><span>' + (t.sleeping ? '☀️' : '🌙') + '</span><b>' + (t.sleeping ? '깨우기' : '재우기') + '</b><i>' + (t.sleeping ? '체력 회복' : '체력 +14/h') + '</i></button>' +
        '</div>' +
      '</div>' +
    '</div>';

  const tiles =
    '<div class="tile-grid">' +
      '<button class="tile t-deco" type="button" data-go="decorate"><span class="t-emoji">👕</span><b>모찌 꾸미기</b><i>옷장 · 배경 · 소품</i></button>' +
      '<button class="tile t-learn" type="button" data-go="learn"><span class="t-emoji">⭐</span><b>코인 모으기</b><i>학습·퀴즈로 코인·간식 모으기</i></button>' +
      '<button class="tile t-goal" type="button" data-act="goal"><span class="t-emoji">🎯</span><b>다음 목표</b><i>' + goalText + (afford ? ' · 살 수 있는 아이템 ' + afford + '개' : '') + '</i></button>' +
      '<button class="tile t-stamp" type="button" data-go="stamps"><span class="t-emoji">🔖</span><b>100칸 도장판</b><i>' + stamps + '/100 · 간식 ' + snacks + '개</i></button>' +
    '</div>';

  const restore = lost > 0 ?
    '<div class="restore-box"><span>🩹 연승이 끊겼어요 · 잃은 연승 ' + lost + '일</span><button type="button" data-act="restore">300코인으로 복구</button></div>' : '';

  const checkin =
    '<div class="card checkin-card">' +
      '<div><div class="c-title">📅 오늘의 출석</div><div class="c-sub">' + (checked ? '오늘 출석 완료! 내일 또 만나요 ✨' : '출석하면 +10 XP · 🍡 간식 1 · 🪙 10 · 🔖 도장 1') + '</div></div>' +
      '<button class="btn ' + (checked ? '' : 'pink') + '" type="button" data-act="checkin"' + (checked ? ' disabled' : '') + '>' + (checked ? '✓ 출석 완료' : '출석하기') + '</button>' +
    '</div>';

  const worldStrip =
    '<div class="card">' +
      '<div class="sec-row"><b>🌍 세계 배경 빠른 이동</b><button class="link" type="button" data-go="decorate">전체 보기 ›</button></div>' +
      '<div class="world-strip">' + ALL_WORLDS.map((w) =>
        '<button class="w-mini' + (world.key === w.key ? ' on' : '') + '" type="button" data-world="' + w.key + '"><img src="assets/bg/' + w.file + '" alt="' + esc(w.name) + '" loading="eager"><span>' + w.emoji + ' ' + esc(w.name) + '</span></button>'
      ).join('') + '</div>' +
    '</div>';

  const welcome =
    '<button class="welcome-hero" type="button" data-act="intro">' +
      '<span class="welcome-logo">🌀💗</span>' +
      '<span class="welcome-txt"><b>모찌월드에 오신 걸 환영해요!</b><span>청소년이 만들고, 또래가 배우는 곳 · 눌러서 모찌 인사 듣기</span></span>' +
      '<span class="welcome-play">▶</span>' +
    '</button>';

  const note = '<p class="edition-note">ℹ️ 모찌월드 웹 에디션 — 제작명세서와 실제 에셋 21개(배경 8 · 음성 13)로 다시 만든 단독 웹 앱이에요. 외부 서버·AI 호출 없이 이 브라우저에만 저장돼요. <button class="link" type="button" data-act="about">자세히</button></p>';

  return petCard + tiles + restore + checkin + worldStrip + welcome + note;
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

  const coaster =
    '<div class="card coaster-card" id="coasterCard">' +
      '<div class="cc-head"><div><div class="kicker">🎢 모찌 롤러코스터 퀴즈</div><div class="cc-title">5문제 코스를 달려 볼까요?</div></div><span class="cc-emoji">🎢</span></div>' +
      '<div class="cc-stats"><span>🚂 탑승 ' + stats.rides + '회</span><span>🏆 최고 ' + stats.bestScore + '점</span><span>🔥 최고 콤보 ' + stats.bestCombo + '</span></div>' +
      '<div class="chip-line" id="quizSubjects">' +
        [['mix', '🎲 전체 섞기'], ['math', '📐 수학'], ['english', '🔤 영어'], ['science', '🔬 과학'], ['social', '🗺️ 사회'], ['economy', '💰 경제'], ['coding', '💻 코딩']].map((p) =>
          '<button class="qchip' + (sel.subject === p[0] ? ' on' : '') + '" type="button" data-act="quiz-subject" data-subject="' + p[0] + '">' + p[1] + '</button>'
        ).join('') +
      '</div>' +
      '<button class="btn primary wide" type="button" data-act="quiz-start">🚀 퀴즈 출발!</button>' +
    '</div>';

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
  const world = currentWorld(); const eq = st.equip();
  const bgProps = (eq.bg || []).slice(0, 3).map((id, i) => { const it = ITEM_MAP[id]; return it ? '<span class="bgprop p' + (i + 1) + '">' + it.emoji + '</span>' : ''; }).join('');
  return '<div class="stage deco-stage" id="decoStage">' +
    '<img class="stage-bg" src="assets/bg/' + world.file + '" alt="' + esc(world.name) + ' 배경">' +
    '<div class="stage-shade"></div>' +
    '<div class="stage-row top"><span class="sbadge loc">📍 ' + world.emoji + ' ' + esc(world.name) + '</span><span class="sbadge env">' + envBadges() + '</span></div>' +
    bgProps +
    '<div class="stage-shadow"></div>' +
    '<div class="stage-mochi" data-act="pet" role="button" aria-label="모찌 쓰다듬기">' + mochiHTML() + '</div>' +
  '</div>';
}

function bgGridHTML() {
  const cur = currentWorld().key;
  return '<div class="bg-grid">' + ALL_WORLDS.map((w) =>
    '<button type="button" class="bg-card' + (cur === w.key ? ' on' : '') + '" data-world="' + w.key + '" aria-label="' + esc(w.name) + ' 배경으로 바꾸기">' +
      '<img src="assets/bg/' + w.file + '" alt="' + esc(w.name) + '" loading="eager">' +
      (cur === w.key ? '<span class="bg-on">✓ 사용 중</span>' : '') +
      '<span class="bg-name">' + w.emoji + ' ' + esc(w.name) + '</span>' +
    '</button>'
  ).join('') + '</div>' +
  '<p class="muted" style="margin:8px 2px 0">🖼️ 배경 사진 8곳 — 꾸미기에서는 8곳 모두 자유롭게 바꿀 수 있어요. (홈의 위치 배지로 여행지에 가면 레벨이 낮은 곳은 잠겨 있어요)</p>';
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
  return '<div class="pet-grid">' + PETS.map((p) => {
    const has = owned.includes(p.id); const on = active === p.id;
    return '<button type="button" class="pet-card2' + (has ? ' owned' : '') + (on ? ' active' : '') + '" data-act="pet-pick" data-pet="' + p.id + '">' +
      '<span class="pe">' + p.emoji + '</span><b>' + p.name + '</b>' +
      '<i>' + (on ? '✓ 함께 다니는 중' : has ? '🐾 눌러서 데리기' : '🪙 ' + PET_PRICE + '코인 입양') + '</i></button>';
  }).join('') + '</div>' +
  '<p class="muted" style="margin:8px 2px 0">펫 친구는 500코인으로 입양할 수 있어요. 데리고 있으면 무대와 산책길에서 모찌 뒤를 따라와요!</p>';
}

function houseListHTML() {
  const lv = levelInfo(st.xp()).lv;
  return '<div class="house-list">' + LEVELS.map((L) => {
    const cls = L.lv === lv ? 'cur' : L.lv < lv ? 'done' : 'future';
    const label = L.lv === lv ? '🏠 지금 우리 집' : L.lv < lv ? '✓ 지나왔어요' : L.lv === lv + 1 ? '다음 집' : '🔒 Lv.' + L.lv;
    return '<div class="house-row ' + cls + '"><span class="he">' + L.he + '</span><span class="hn">' + L.name + ' <small style="font-weight:600;color:var(--muted)">· ' + L.house + '</small></span><span class="hl">' + label + '</span></div>';
  }).join('') + '</div>';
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
}

/* ------------------------------------------------------------------ *
 * 10. 홈 동작 (다마고치 · 출석 · 연승 복구)
 * ------------------------------------------------------------------ */
let bubbleTimer = null;
function sayOnStage(text) {
  const b = $('#stageBubble'); if (!b) return;
  b.textContent = text; b.classList.remove('hidden');
  clearTimeout(bubbleTimer);
  bubbleTimer = setTimeout(() => b.classList.add('hidden'), 2300);
}
function popHearts(el, n) {
  const stage = el && el.closest ? el.closest('.stage') : null; if (!stage) return;
  for (let i = 0; i < (n || 3); i++) {
    const h = document.createElement('span'); h.className = 'heart-pop';
    h.textContent = ['💖', '💕', '✨'][i % 3];
    h.style.left = (36 + Math.random() * 28) + '%'; h.style.bottom = (70 + Math.random() * 30) + 'px';
    stage.appendChild(h);
    setTimeout(() => h.remove(), 1150);
  }
}

function careAction(act) {
  const t = tamaNow();
  if (act === 'sleep') {
    if (t.sleeping) {
      const hrs = Math.max(0, (Date.now() - (t.sleepAt || Date.now())) / 3600000);
      t.energy = Math.min(100, t.energy + Math.max(25, Math.round(14 * hrs)));
      t.sleeping = false; t.sleepAt = 0;
      const bonus = firstCareBonus(t);
      tamaSave(t);
      render(); sayOnStage('☀️ 잘 잤어! 푹 잤지~');
      toast('☀️ 깨우기! 체력 +' + Math.max(25, Math.round(14 * hrs)) + (bonus ? ' · 오늘 첫 돌봄 +5 XP · +3🪙' : ''));
    } else {
      t.sleeping = true; t.sleepAt = Date.now();
      tamaSave(t);
      render(); toast('🌙 모찌가 잠들었어요. 자는 동안 체력이 시간당 14씩 회복돼요');
    }
    return;
  }
  if (t.sleeping) { toast('쉿~ 자고 있어요 💤'); return; }

  if (act === 'feed') {
    if (t.hunger >= 100) { sayOnStage('배불러~ 😋'); toast('🍚 배불러~ 간식은 조금 있다가!'); return; }
    if (st.snacks() < 1) { toast('🍡 간식이 없어요! 학습·퀴즈·출석으로 간식을 모아 보세요'); return; }
    t.hunger = Math.min(100, t.hunger + 25);
    t.happy = Math.min(100, t.happy + 5);
    t.careCount = (t.careCount || 0) + 1;
    const bonus = firstCareBonus(t);
    tamaSave(t);
    const r = applyReward('feed');
    playVoice('snack');
    render(); sayOnStage('냠냠! 고마워~');
    popHearts($('#stageMochi'), 2);
    toast('🍚 냠냠! 배고픔 +25 · 기분 +5 · +' + r.xp + ' XP' + (bonus ? ' · 첫 돌봄 +5 XP · +3🪙' : '') + (r.leveled ? ' · 🎉 레벨 업!' : ''));
    return;
  }
  if (act === 'play') {
    if (t.energy <= 25) { sayOnStage('헉헉 조금 지쳤어'); toast('💤 체력이 낮아요! 잠깐 재워 주세요'); return; }
    t.happy = Math.min(100, t.happy + 25);
    t.energy = Math.max(8, t.energy - 8);
    t.careCount = (t.careCount || 0) + 1;
    const bonus = firstCareBonus(t);
    tamaSave(t);
    render(); sayOnStage('신나! 한 번 더! 🎾');
    popHearts($('#stageMochi'), 3);
    toast('🎾 놀아 주기! 기분 +25 · 체력 −8' + (bonus ? ' · 첫 돌봄 +5 XP · +3🪙' : ''));
    return;
  }
  if (act === 'wash') {
    t.clean = Math.min(100, t.clean + 30);
    t.happy = Math.min(100, t.happy + 8);
    t.careCount = (t.careCount || 0) + 1;
    const bonus = firstCareBonus(t);
    tamaSave(t);
    render(); sayOnStage('뽀드득! 깨끗해졌어 🫧');
    toast('🫧 씻겨 주기! 청결 +30 · 기분 +8' + (bonus ? ' · 첫 돌봄 +5 XP · +3🪙' : ''));
    return;
  }
  if (act === 'poop') {
    t.clean = Math.min(100, t.clean + 20);
    tamaSave(t);
    render(); sayOnStage('치워 줘서 고마워! ✨');
    toast('🧻 응가·먼지 치우기! 청결 +20');
    return;
  }
  if (act === 'pet') {
    t.happy = Math.min(100, t.happy + 5);
    tamaSave(t);
    render();
    const lines = ['모찌가 기뻐해! 💖', '냠냠, 또 쓰다듬어 줘~', '오늘도 함께해요! ✨', '기분 +5!', '모찌가 방글방글 😊'];
    sayOnStage(lines[Math.floor(Math.random() * lines.length)]);
    popHearts($('#stageMochi'), 4);
  }
}

function petFriendPlay() {
  const t = tamaNow();
  if (t.sleeping) { toast('쉿~ 자고 있어요 💤'); return; }
  t.happy = Math.min(100, t.happy + 5);
  tamaSave(t);
  render(); sayOnStage('펫 친구와 신나게 놀았어! 🐾');
  popHearts($('#stageMochi'), 3);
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

function openTravelSheet() {
  const lv = levelInfo(st.xp()).lv;
  const effKey = currentWorld().key;
  const defKey = defaultWorldKey();
  const rows = WORLDS.map((w) => {
    const isCur = w.key === effKey;
    const can = lv >= w.lv;
    const state = isCur ? '✓ 현재 위치' : can ? '이동 가능 ›' : '🔒 Lv.' + w.lv + ' 달성 시 열림';
    return '<button type="button" class="travel-item' + (isCur ? ' cur' : '') + (can ? '' : ' locked') + '" data-trv="' + w.key + '"' + (can ? '' : ' disabled') + '>' +
      '<img src="assets/bg/' + w.file + '" alt="' + esc(w.name) + '">' +
      '<span class="ti-txt"><b>' + w.emoji + ' ' + esc(w.name) + '</b><span>' + esc(w.sub) + ' · ' + w.lvLabel + '</span></span>' +
      '<span class="ti-state">' + state + '</span></button>';
  }).join('');
  openSheet({
    kicker: '✈️ TRAVEL', title: '✈️ 여행지 고르기',
    body: '<div class="travel-list">' + rows + '</div>' +
      '<p class="muted" style="margin:10px 2px 0">여행지를 고르면 <b>배경만</b> 바뀌고 레벨·XP·코인·집은 그대로예요.</p>',
    foot: '<button class="btn ghost" type="button" data-trv="default">🏠 내 레벨 기본 배경으로</button>',
  });
}

function openHouseSheet() {
  openSheet({
    kicker: '🏠 MY HOUSE', title: '모찌의 집 진화 단계',
    body: houseListHTML() + '<p class="muted" style="margin:10px 2px 0">레벨이 오르면 집도 함께 진화해요. 지금은 Lv.' + levelInfo(st.xp()).lv + ' ' + levelInfo(st.xp()).houseEmoji + ' ' + levelInfo(st.xp()).house + '에 살고 있어요.</p>',
    foot: '<button class="btn primary" type="button" data-sheet-close>닫기</button>',
  });
}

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
        '<li>📦 원본 14,175줄 앱의 모든 기능을 담지는 못했어요 — 6과목 195단원 대신 대표 6단원, 아이템 68종 대신 50종, 필터 영상·랭킹·커뮤니티 피드 등은 간단히 줄였어요.</li>' +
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
      const sel = Object.assign({ subject: 'mix' }, lsGet(K.coasterSel, {}));
      sel.subject = el.dataset.subject || 'mix';
      lsSet(K.coasterSel, sel);
      render();
      break;
    }
    case 'quiz-start': {
      const sel = Object.assign({ subject: 'mix' }, lsGet(K.coasterSel, {}));
      startQuiz(sel.subject);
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
  const go = t.closest('[data-go]');
  if (go) { setTab(go.dataset.go); return; }
  const w = t.closest('[data-world]');
  if (w) { chooseWorld(w.dataset.world); return; }
  const a = t.closest('[data-act]');
  if (a) { handleAction(a.dataset.act, a); return; }
}

function onSheetClick(e) {
  const t = e.target;
  if (t.closest('[data-sheet-close]')) { closeSheet(); return; }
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
    if (lvact.dataset.lvact === 'coaster') { pendingLevelUp = null; startQuiz('mix'); }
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
  bindGlobal();
  const hash = (location.hash || '').replace('#', '');
  activeTab = TABS.some((t) => t.id === hash) ? hash : 'home';
  render();
  setInterval(liveTick, 45000);
  window.__mozzi = {
    version: 1,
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
