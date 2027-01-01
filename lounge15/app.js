/* =========================================================================
   라운지 15 (Lounge 15) — 3D 도서관 학습 라운지
   Three.js r144 · 단일 페이지 · 외부 CDN 없음
   ========================================================================= */
'use strict';
(function () {

/* ------------------------------------------------------------------ *
 * 0. 공통 유틸 & 저장소
 * ------------------------------------------------------------------ */
const STORE = 'lounge15_';
function load(key, fallback) {
  try {
    const raw = localStorage.getItem(STORE + key);
    if (raw === null) return fallback;
    return JSON.parse(raw);
  } catch (e) { return fallback; }
}
function save(key, value) {
  try { localStorage.setItem(STORE + key, JSON.stringify(value)); } catch (e) {}
}
const $ = (sel) => document.querySelector(sel);
function el(tag, cls, html) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (html !== undefined) n.innerHTML = html;
  return n;
}
function esc(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const damp = (cur, target, rate, dt) => cur + (target - cur) * (1 - Math.exp(-rate * dt));
const pad2 = (n) => String(n).padStart(2, '0');
function fmtSec(sec) { sec = Math.max(0, Math.ceil(sec)); return pad2(Math.floor(sec / 60)) + ':' + pad2(sec % 60); }
function fmtDateKR(iso) {
  const d = new Date(iso);
  const wd = ['일', '월', '화', '수', '목', '금', '토'][d.getDay()];
  return `${d.getMonth() + 1}월 ${d.getDate()}일 (${wd})`;
}
function roundRect(ctx, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
function wrapText(ctx, text, maxW) {
  const words = String(text).split(' ');
  const lines = [];
  let cur = '';
  const pushChars = (str) => {
    let s = '';
    for (const ch of str) {
      if (ctx.measureText(s + ch).width > maxW && s) { lines.push(s); s = ch; } else s += ch;
    }
    return s;
  };
  for (const w of words) {
    const test = cur ? cur + ' ' + w : w;
    if (ctx.measureText(test).width <= maxW) cur = test;
    else {
      if (cur) lines.push(cur);
      cur = ctx.measureText(w).width > maxW ? pushChars(w) : w;
    }
  }
  if (cur) lines.push(cur);
  return lines;
}

/* ------------------------------------------------------------------ *
 * 1. 데이터
 * ------------------------------------------------------------------ */
const CHARACTERS = [
  { id: 'mozzi', name: '모찌', short: '모찌', desc: '찹쌀떡처럼 말랑한 흰 몸, 새싹 장식', sw: '#FBF4E6', kind: 'mochi' },
  { id: 'sprout', name: '새싹이', short: '새싹이', desc: '새싹 잎의 초록빛, 싱그러운 인상', sw: '#A7D98A', kind: 'mochi' },
  { id: 'kong', name: '인절미 콩콩이', short: '콩콩이', desc: '콩고물이 묻은 고소한 질감', sw: '#E3C8A2', kind: 'kong' },
  { id: 'drop', name: '물방울 똑똑이', short: '똑똑이', desc: '반투명 물방울, 빛이 비치는 몸', sw: 'linear-gradient(145deg,#DDF1FF,#8CC6EE)', kind: 'drop' },
];
const WINDOWS = [
  { id: 'paris', label: '파리 에펠탑', sub: 'Paris' },
  { id: 'kyoto', label: '교토', sub: 'Kyoto' },
  { id: 'santorini', label: '산토리니', sub: 'Santorini' },
  { id: 'alps', label: '알프스', sub: 'Alps' },
  { id: 'newyork', label: '뉴욕', sub: 'New York' },
];
const TRACKS = [
  { id: 'intro', title: '모던록 피아노 인트로 (10초 미리듣기)', sub: '짧게 듣고 마음 고르기 · 10초', file: 'assets/audio/intro.mp3', icon: '♪' },
  { id: 'introFull', title: '모던록 피아노 인트로', sub: '풀버전 · 2분 20초', file: 'assets/audio/modernrock_piano_intro.mp3', icon: '♬' },
  { id: 'song', title: '모찌 모던록 송', sub: '“괜찮아 조금 돌아가도 돼” — 라운지 주제와 맞는 가사', file: 'assets/audio/song.mp3', icon: '♫' },
  { id: 'ambient', title: '브라우저 앰비언트 사운드', sub: '도서관 공기의 소리 · 잔잔한 빗소리 (자동 생성)', icon: '≋' },
];
const PROPS = [
  { id: 'holder', name: '연필꽂이', emo: '✏️' },
  { id: 'plant', name: '화분', emo: '🌿' },
  { id: 'mug', name: '머그', emo: '☕' },
  { id: 'stars', name: '별 스티커', emo: '⭐' },
  { id: 'light', name: '미니 조명', emo: '💡' },
];
const POSTIT_COLORS = [
  { id: 'cream', label: '크림', hex: '#FFF1B8' },
  { id: 'yellow', label: '옐로', hex: '#FFE066' },
  { id: 'mint', label: '민트', hex: '#C9EBD5' },
  { id: 'pink', label: '핑크', hex: '#FFD3DD' },
  { id: 'blue', label: '블루', hex: '#C9E1F7' },
];
const POSTIT_TEXTS = [
  '오늘도 천천히, 나답게',
  '한 번 틀려도 괜찮아',
  '쉬었다 가도 같은 길이야',
  '지금 이 순간에만 집중!',
  '작은 진전도 진전이야 ✿',
  '할 수 있어, 믿어 ♡',
  '복습이 제일 쎄다!',
  '괜찮아 조금 돌아가도 돼',
];
const CHEERS = [
  '괜찮아, 조금 돌아가도 돼',
  '너의 속도가 제일 좋아',
  '오늘 한 판이면 충분해',
  '한 문제만 더 — 할 수 있어',
  '쉬는 것도 공부의 일부야',
  '같이 있으니까 덜 외로워',
  '천천히, 그래도 꾸준히',
  '지금 이 자리에서, 잘하고 있어',
];

/* ---- 학습 콘텐츠 (중1 대표 단원 · 파일럿) ---- */
const LESSONS = {
  math: {
    id: 'math', subject: '수학', grade: '중1', unit: '소인수분해', tab: '수학 · 소인수분해', title: '중1 수학 · 소인수분해',
    steps: {
      predict: {
        kicker: 'STEP 1 · 예측',
        prompt: '12를 소인수분해하면 무엇일까요?',
        sub: '정답을 몰라도 괜찮아요. 먼저 한번 골라보세요.',
        options: [
          { t: '2 × 6', ok: false },
          { t: '2² × 3', ok: true },
          { t: '3 × 4', ok: false },
        ],
        good: '맞아요! 12 = 2 × 2 × 3 = 2² × 3',
        retry: '좋은 시도예요. 2×6이나 3×4에는 아직 소수가 아닌 수(6, 4)가 남아 있어요. 개념에서 확인해요.',
      },
      concept: {
        kicker: 'STEP 2 · 개념',
        title: '짧고 굵게, 세 가지만',
        sub: '오늘 가져갈 핵심만 봐요.',
        cards: [
          { h: '소수', p: '<b>1과 자기 자신만</b> 약수로 갖는 1보다 큰 수 · 2, 3, 5, 7, 11, 13 … (1은 소수가 아니에요)' },
          { h: '합성수', p: '약수가 <b>3개 이상</b>인 수 · 4, 6, 8, 9, 10 …' },
          { h: '소인수분해', p: '자연수를 <b>소수만의 곱</b>으로 나타내는 것 · 예) 12 = 2 × 2 × 3 = 2² × 3, 60 = 2² × 3 × 5' },
          { h: '왜 배울까', p: '약수 구하기, 최대공약수·최소공배수의 <b>바탕</b>이 돼요.' },
        ],
      },
      guided: {
        kicker: 'STEP 3 · 따라 풀기',
        title: '36을 소인수분해해요',
        sub: '한 단계씩 같이 가요. 작은 소수부터 나눠요.',
        items: [
          { prompt: '36을 가장 작은 소수 2로 나누면?', options: [{ t: '18', ok: true }, { t: '13', ok: false }, { t: '9', ok: false }], good: '36 ÷ 2 = 18', retry: '36 ÷ 2는 18이에요. 다시 골라보세요.' },
          { prompt: '18을 다시 2로 나누면 9가 돼요. 이제 9를 나눌 수 있는 가장 작은 소수는?', options: [{ t: '3', ok: true }, { t: '2', ok: false }, { t: '9', ok: false }], good: '9는 2로 나누어떨어지지 않아요. 다음 소수 3으로 나눠요.', retry: '9는 2로 나누어떨어지지 않아요. 9의 약수 중 소수를 찾아보세요.' },
          { prompt: '9 ÷ 3 = 3, 3 ÷ 3 = 1. 36을 소인수분해한 결과는?', options: [{ t: '2² × 3²', ok: true }, { t: '2 × 3³', ok: false }, { t: '2³ × 3', ok: false }], good: '36 = 2 × 2 × 3 × 3 = 2² × 3²', retry: '2가 두 번, 3이 두 번 곱해져요. 다시 골라보세요.' },
        ],
      },
      solo: {
        kicker: 'STEP 4 · 혼자 풀기',
        title: '이번엔 혼자서',
        prompt: '90을 소인수분해한 결과는?',
        sub: '틀려도 괜찮아요. 힌트를 하나씩 드릴게요.',
        options: [{ t: '2 × 3² × 5', ok: true }, { t: '2² × 3 × 5', ok: false }, { t: '2 × 3 × 5²', ok: false }],
        hints: [
          '가장 작은 소수 2부터 나눠 보세요. 90 ÷ 2 = 45',
          '45는 3으로 나누어떨어져요. 45 ÷ 3 = 15, 15 ÷ 3 = 5',
          '2 × 3 × 3 × 5 — 같은 소수는 지수로 묶어요.',
        ],
        good: '90 = 2 × 45 = 2 × 3 × 15 = 2 × 3 × 3 × 5 = 2 × 3² × 5',
      },
      explain: {
        kicker: 'STEP 5 · 한 문장 설명',
        title: '내 말로 한 문장',
        sub: '오늘 배운 것을 내 말로 한 문장 적어보세요. 정답이 없어도 괜찮아요.',
        starters: ['소인수분해란 __이다.', '소수는 __이고, 합성수는 __이다.'],
        placeholder: '예: 소인수분해는 자연수를 소수만의 곱으로 나타내는 것이다.',
      },
      check: {
        kicker: 'STEP 6 · 확인 문제',
        title: '이해도 점검',
        sub: '세 문제예요. 틀리면 다시 골라볼 수 있어요.',
        questions: [
          { q: '다음 중 소수가 아닌 것은?', options: [{ t: '2', ok: false }, { t: '7', ok: false }, { t: '9', ok: true }, { t: '11', ok: false }], why: '9는 1, 3, 9를 약수로 가져요. 약수가 3개 이상이면 합성수예요.' },
          { q: '24를 소인수분해하면?', options: [{ t: '2³ × 3', ok: true }, { t: '2 × 3²', ok: false }, { t: '2² × 6', ok: false }], why: '24 = 2 × 2 × 2 × 3 = 2³ × 3' },
          { q: '45를 소인수분해하면?', options: [{ t: '3² × 5', ok: true }, { t: '3 × 5²', ok: false }, { t: '5 × 9', ok: false }], why: '45 = 3 × 3 × 5 = 3² × 5' },
        ],
      },
    },
  },
  english: {
    id: 'english', subject: '영어', grade: '중1', unit: 'be동사와 일반동사', tab: '영어 · be동사와 일반동사', title: '중1 영어 · be동사와 일반동사',
    steps: {
      predict: {
        kicker: 'STEP 1 · 예측',
        prompt: 'I ___ a middle school student.',
        en: true,
        sub: '빈칸에 들어갈 말을 먼저 골라보세요.',
        options: [{ t: 'am', ok: true }, { t: 'is', ok: false }, { t: 'do', ok: false }],
        good: '맞아요! I am a middle school student.',
        retry: '좋은 시도예요. be동사는 주어에 따라 모양이 바뀌어요. I는 am과 짝이에요.',
      },
      concept: {
        kicker: 'STEP 2 · 개념',
        title: 'be동사 vs 일반동사',
        sub: '뜻과 모양이 어떻게 다른지 봐요.',
        cards: [
          { h: 'be동사 = ~이다 / ~있다', p: '<span class="en">I am · You are · He/She/It is · We/They are</span>' },
          { h: '일반동사 = ~하다', p: '<span class="en">play, study, like, go</span> … 주어가 he/she/it이면 동사 뒤에 <b>-s/-es</b> (<span class="en">plays, studies, goes</span>)' },
          { h: '부정문', p: 'be동사는 뒤에 <b>not</b> (<span class="en">is not = isn\'t</span>). 일반동사는 앞에 <b>don\'t / doesn\'t + 동사원형</b> (<span class="en">doesn\'t like</span>)' },
          { h: '의문문', p: 'be동사는 주어 앞으로 (<span class="en">Are you ~?</span>). 일반동사는 앞에 <b>Do / Does</b> (<span class="en">Do you like ~? Does she play ~?</span>)' },
        ],
      },
      guided: {
        kicker: 'STEP 3 · 따라 풀기',
        title: '세 문장을 같이 봐요',
        sub: '주어와 동사를 먼저 찾는 게 포인트!',
        items: [
          { prompt: 'She ___ a student. 빈칸에 알맞은 말은?', options: [{ t: 'is', ok: true }, { t: 'are', ok: false }, { t: 'do', ok: false }], good: 'She는 3인칭 단수 주어 → be동사 is', retry: 'She는 3인칭 단수예요. be동사 is와 짝이에요.' },
          { prompt: 'He ___ soccer every day. (play)', options: [{ t: 'plays', ok: true }, { t: 'play', ok: false }, { t: 'is play', ok: false }], good: '일반동사에 -s: play → plays', retry: 'He는 3인칭 단수 주어라 일반동사 뒤에 -s가 붙어요.' },
          { prompt: 'She ___ like coffee. (부정문)', options: [{ t: "doesn't", ok: true }, { t: "don't", ok: false }, { t: "isn't", ok: false }], good: "일반동사 부정문은 doesn't + 동사원형", retry: "일반동사 like의 부정문이에요. She는 3인칭 단수라 doesn't를 써요." },
        ],
      },
      solo: {
        kicker: 'STEP 4 · 혼자 풀기',
        title: '이번엔 혼자서',
        prompt: '___ you like music? 빈칸에 알맞은 말은?',
        en: true,
        sub: 'like가 be동사인지 일반동사인지 먼저 생각해 보세요.',
        options: [{ t: 'Do', ok: true }, { t: 'Does', ok: false }, { t: 'Are', ok: false }],
        hints: [
          'like는 ‘~하다’라는 뜻의 일반동사예요.',
          '일반동사 의문문은 Do / Does로 시작해요.',
          '주어 you는 3인칭 단수가 아니에요 → Do',
        ],
        good: 'Do you like music? — 일반동사 의문문은 Do/Does로 시작해요.',
      },
      explain: {
        kicker: 'STEP 5 · 한 문장 설명',
        title: '내 말로 한 문장',
        sub: '오늘 배운 것을 내 말로 한 문장 적어보세요. 정답이 없어도 괜찮아요.',
        starters: ['be동사는 __이고, 일반동사는 __이다.', '일반동사 부정문은 __ + 동사원형이다.'],
        placeholder: '예: be동사는 ~이다·~있다이고, 일반동사는 ~하다라는 뜻이다.',
      },
      check: {
        kicker: 'STEP 6 · 확인 문제',
        title: '이해도 점검',
        sub: '세 문제예요. 틀리면 다시 골라볼 수 있어요.',
        questions: [
          { q: 'They ___ my friends.', en: true, options: [{ t: 'are', ok: true }, { t: 'is', ok: false }, { t: 'does', ok: false }], why: 'They는 복수 주어 → be동사 are' },
          { q: '다음 중 올바른 문장은?', en: true, options: [{ t: "She doesn't like apples.", ok: true }, { t: "She don't like apples.", ok: false }, { t: "She doesn't likes apples.", ok: false }], why: "doesn't 뒤에는 동사원형 like가 와요." },
          { q: '___ she play the piano?', en: true, options: [{ t: 'Does', ok: true }, { t: 'Do', ok: false }, { t: 'Is', ok: false }], why: 'she는 3인칭 단수 주어 + 일반동사 play → Does' },
        ],
      },
    },
  },
  science: {
    id: 'science', subject: '과학', grade: '중1', unit: '지권의 변화', tab: '과학 · 지권의 변화', title: '중1 과학 · 지권의 변화',
    steps: {
      predict: {
        kicker: 'STEP 1 · 예측',
        prompt: '지구의 겉을 둘러싸고 있는 단단한 부분, 암석과 흙으로 이루어진 층은?',
        sub: '먼저 한번 골라보세요.',
        options: [{ t: '지권', ok: true }, { t: '수권', ok: false }, { t: '기권', ok: false }],
        good: '맞아요! 지권은 지각·맨틀·핵으로 이루어져 있어요.',
        retry: '좋은 시도예요. 수권은 물, 기권은 공기의 세계예요. 암석과 흙의 층은 지권!',
      },
      concept: {
        kicker: 'STEP 2 · 개념',
        title: '지권, 네 가지만',
        sub: '층과 암석의 순환을 기억해요.',
        cards: [
          { h: '지권의 층', p: '지각(대륙 지각·해양 지각) → 맨틀 → 핵. 지각과 맨틀 윗부분을 합쳐 <b>암석권</b>이라고 해요.' },
          { h: '암석의 순환', p: '마그마 →(냉각·굳음) <b>화성암</b> / 퇴적물 →(쌓이고 굳음) <b>퇴적암</b> / 열과 압력 → <b>변성암</b> / 다시 녹으면 마그마' },
          { h: '대표 암석', p: '<b>화강암</b>(대륙 지각, 밝은 색·결정 큼), <b>현무암</b>(해양 지각, 어두운 색·구멍 많음), <b>셰일·사암</b>(퇴적암, 층리), <b>편마암</b>(변성암, 줄무늬)' },
          { h: '지권의 변화 원인', p: '<b>내적 요인</b>(지진, 화산 활동, 대륙 이동)과 <b>외적 요인</b>(풍화, 침식, 운반, 퇴적)' },
        ],
      },
      guided: {
        kicker: 'STEP 3 · 따라 풀기',
        title: '암석의 순환을 따라가요',
        sub: '마그마에서 시작해 봐요.',
        items: [
          { prompt: '마그마가 식어서 굳으면 어떤 암석이 될까요?', options: [{ t: '화성암', ok: true }, { t: '퇴적암', ok: false }, { t: '변성암', ok: false }], good: '마그마가 굳어 생긴 암석 = 화성암', retry: '‘화성’은 불(마그마)에서 왔다는 뜻이에요.' },
          { prompt: '화강암과 현무암은 어디에서 만들어졌을까요?', options: [{ t: '화강암: 대륙 지각 / 현무암: 해양 지각', ok: true }, { t: '화강암: 해양 지각 / 현무암: 대륙 지각', ok: false }, { t: '둘 다 변성암이다', ok: false }], good: '대륙 지각은 화강암, 해양 지각은 현무암이 대표예요.', retry: '밝고 결정이 큰 화강암은 대륙 지각, 어둡고 구멍이 많은 현무암은 해양 지각이에요.' },
          { prompt: '쌓인 퇴적물이 오랜 시간 압력을 받아 굳으면?', options: [{ t: '퇴적암', ok: true }, { t: '화성암', ok: false }, { t: '마그마', ok: false }], good: '층리가 보이는 퇴적암이 돼요. (예: 사암, 셰일)', retry: '쌓이고 굳으면 퇴적암이에요.' },
        ],
      },
      solo: {
        kicker: 'STEP 4 · 혼자 풀기',
        title: '이번엔 혼자서',
        prompt: '현무암에 대한 설명으로 알맞은 것은?',
        sub: '틀려도 괜찮아요. 힌트를 하나씩 드릴게요.',
        options: [
          { t: '마그마가 지표에서 빠르게 식어 구멍이 많은 어두운 암석이다', ok: true },
          { t: '대륙 지각의 대표로 밝고 결정이 크다', ok: false },
          { t: '층리가 뚜렷한 퇴적암이다', ok: false },
        ],
        hints: [
          '현무암은 해양 지각을 이루는 대표 암석이에요.',
          '표면에 식은 자국과 구멍(기공)이 많아요.',
          '빠르게 식으면 결정이 잘 자라지 못해 구멍이 남아요.',
        ],
        good: '현무암 = 마그마가 지표에서 빠르게 식어 생긴 구멍 많은 어두운 암석.',
      },
      explain: {
        kicker: 'STEP 5 · 한 문장 설명',
        title: '내 말로 한 문장',
        sub: '오늘 배운 것을 내 말로 한 문장 적어보세요. 정답이 없어도 괜찮아요.',
        starters: ['지권이란 __이다.', '화성암은 __, 퇴적암은 __, 변성암은 __이다.'],
        placeholder: '예: 지권은 지각·맨틀·핵으로 이루어진 단단한 부분이다.',
      },
      check: {
        kicker: 'STEP 6 · 확인 문제',
        title: '이해도 점검',
        sub: '세 문제예요. 틀리면 다시 골라볼 수 있어요.',
        questions: [
          { q: '지권에 속하지 않는 것은?', options: [{ t: '수권', ok: true }, { t: '지각', ok: false }, { t: '맨틀', ok: false }, { t: '핵', ok: false }], why: '수권은 바닷물·호수 같은 물의 세계예요.' },
          { q: '퇴적물이 쌓이고 굳어서 만들어지는 암석은?', options: [{ t: '퇴적암', ok: true }, { t: '화성암', ok: false }, { t: '변성암', ok: false }], why: '쌓이고 굳으면 퇴적암 (예: 셰일, 사암)' },
          { q: '대륙 지각을 대표하는 화성암은?', options: [{ t: '화강암', ok: true }, { t: '현무암', ok: false }, { t: '편마암', ok: false }], why: '대륙 지각 = 화강암, 해양 지각 = 현무암' },
        ],
      },
    },
  },
};
const LESSON_IDS = ['math', 'english', 'science'];
const STEP_ORDER = ['predict', 'concept', 'guided', 'solo', 'explain', 'check'];
const STEP_META = [
  { id: 'predict', name: '예측', sub: '먼저 골라보기' },
  { id: 'concept', name: '개념', sub: '짧고 굵게' },
  { id: 'guided', name: '따라 풀기', sub: '단계 안내' },
  { id: 'solo', name: '혼자 풀기', sub: '스스로 시도' },
  { id: 'explain', name: '한 문장 설명', sub: '내 말로 정리' },
  { id: 'check', name: '확인 문제', sub: '이해도 점검' },
];
const CURRICULUM = [
  { subject: '수학', grade: '중1', unit: '소인수분해', status: 'active', note: '파일럿' },
  { subject: '영어', grade: '중1', unit: 'be동사와 일반동사', status: 'active', note: '파일럿' },
  { subject: '과학', grade: '중1', unit: '지권의 변화', status: 'active', note: '파일럿' },
  { subject: '수학', grade: '중1', unit: '정수와 유리수', status: 'next', note: '다음 단계' },
  { subject: '수학', grade: '중1', unit: '문자와 식 · 일차방정식', status: 'next', note: '다음 단계' },
  { subject: '영어', grade: '중1', unit: '현재진행형', status: 'next', note: '다음 단계' },
  { subject: '과학', grade: '중1', unit: '지각의 구성과 암석', status: 'next', note: '다음 단계' },
  { subject: '전 과목', grade: '중2~3', unit: '학년·과목 확장', status: 'later', note: '구현 전' },
];

/* ------------------------------------------------------------------ *
 * 2. 상태
 * ------------------------------------------------------------------ */
const state = {
  character: load('character', 'mozzi'),
  windowId: load('window', 'paris'),
  timeMode: load('timeMode', 'auto'),
  seat: load('seat', null),
  props: Object.assign({ holder: false, plant: false, mug: false, stars: false, light: false }, load('props', {})),
  postitColor: load('postitColor', 'cream'),
  postitIdx: load('postitIdx', 0),
  nickname: load('nickname', ''),
  lessons: load('lessons', {}),
  mode: 'walk',          // walk | seated | deskZoom | rest
  cushion: null,
  focusMode: false,
  musicTrack: null,
  musicPlaying: false,
  musicPanelOpen: false,
  fireGaze: false,        // ⑤ 휴식 시간 한정 '불멍 모드'
  soundOff: false,        // '소리 끄기' 토글(미니 플레이어 ✕ · 음악 코너 소리 끄기 칩) — 모닥불 소리도 함께 잠깐 멈춘다
};
if (!CHARACTERS.some((c) => c.id === state.character)) state.character = 'mozzi';
if (!WINDOWS.some((w) => w.id === state.windowId)) state.windowId = 'paris';
if (!POSTIT_COLORS.some((c) => c.id === state.postitColor)) state.postitColor = 'cream';
state.postitIdx = clamp(Number(state.postitIdx) || 0, 0, POSTIT_TEXTS.length - 1);
if (state.seat !== null && (state.seat < 0 || state.seat > 6)) state.seat = null;

/* ------------------------------------------------------------------ *
 * 3. 토스트 & 시트 관리
 * ------------------------------------------------------------------ */
let toastTimer = null;
function hideToastNow() {
  const t = $('#toast');
  clearTimeout(toastTimer);
  t.classList.remove('show');
  t.classList.add('hidden');
}
function showToast(msg, ms) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.remove('hidden');
  if (openSheetId === 'lessonModal') { t.style.top = 'auto'; t.style.bottom = 'calc(env(safe-area-inset-bottom,0px) + 86px)'; }
  else { t.style.top = ''; t.style.bottom = ''; layoutMiniPlayer(); }
  requestAnimationFrame(() => t.classList.add('show'));
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    t.classList.remove('show');
    setTimeout(() => t.classList.add('hidden'), 260);
  }, ms || 3000);
}

const SHEETS = ['settingsSheet', 'lessonModal', 'musicSheet', 'decorSheet', 'cheerSheet'];
let openSheetId = null;
function openSheet(id) {
  hideToastNow();
  if (openSheetId && openSheetId !== id) closeSheet(openSheetId, true);
  openSheetId = id;
  const node = document.getElementById(id);
  node.classList.add('open');
  if (id !== 'lessonModal') $('#sheetBackdrop').classList.add('open');
  else $('#sheetBackdrop').classList.remove('open');
  if (id === 'musicSheet') { state.musicPanelOpen = true; syncMusicUI(); }
  if (id === 'settingsSheet') renderSettings();
  if (id === 'decorSheet') renderDecor();
  if (id === 'cheerSheet') renderCheer();
  if (id === 'lessonModal') renderLesson();
}
function closeSheet(id, silent) {
  const node = document.getElementById(id);
  node.classList.remove('open');
  if (openSheetId === id) openSheetId = null;
  if (id !== 'lessonModal' || !openSheetId) $('#sheetBackdrop').classList.remove('open');
  if (id === 'musicSheet') { state.musicPanelOpen = false; syncMusicUI(); }
  if (id === 'lessonModal') {
    const t = $('#toast'); t.style.top = ''; t.style.bottom = '';
    layoutMiniPlayer();
  }
  if (!silent) renderBottombar();
  if (id === 'lessonModal' && !silent) renderBottombar();
}
function anySheetOpen() { return openSheetId !== null; }
function closeAllSheets() {
  SHEETS.forEach((id) => { document.getElementById(id).classList.remove('open'); });
  openSheetId = null;
  $('#sheetBackdrop').classList.remove('open');
  state.musicPanelOpen = false;
  syncMusicUI();
}
document.querySelectorAll('[data-close]').forEach((b) => {
  b.addEventListener('click', () => closeSheet(b.getAttribute('data-close')));
});
$('#sheetBackdrop').addEventListener('click', () => { if (openSheetId && openSheetId !== 'lessonModal') closeSheet(openSheetId); });

/* ------------------------------------------------------------------ *
 * 4. UI : 상단 · 리듬 · 설정 · 하단 바
 * ------------------------------------------------------------------ */
const rhythmOffset = { sec: 0 };
const RHYTHM = { cycle: 17 * 60, focus: 15 * 60 };
function rhythmInfo() {
  const t = (((Date.now() / 1000 + rhythmOffset.sec) % RHYTHM.cycle) + RHYTHM.cycle) % RHYTHM.cycle;
  const isFocus = t < RHYTHM.focus;
  return { isFocus, remain: (isFocus ? RHYTHM.focus : RHYTHM.cycle) - t, t };
}
let lastRhythmFocus = null;
function tickRhythm() {
  const info = rhythmInfo();
  const pill = $('#rhythmPill'), txt = $('#rhythmText');
  pill.classList.toggle('break', !info.isFocus);
  txt.textContent = (info.isFocus ? '같이 집중 ' : '2분 힐링 ') + fmtSec(info.remain);
  if (lastRhythmFocus === null) lastRhythmFocus = info.isFocus;
  else if (lastRhythmFocus !== info.isFocus) {
    lastRhythmFocus = info.isFocus;
    onRhythmChange(info.isFocus);
  }
  updateFireGazeChip();
}

/* ---- 설정 ---- */
function characterSwatch(c) {
  if (c.id === 'drop') return `<div class="sw" style="background:linear-gradient(145deg,#E4F4FF,#8CC6EE)"></div>`;
  if (c.id === 'kong') return `<div class="sw" style="background:repeating-radial-gradient(circle at 30% 30%, #E9D2AF 0 3px, #DEC49D 4px 6px)"></div>`;
  if (c.id === 'sprout') return `<div class="sw" style="background:radial-gradient(circle at 38% 32%,#BFE5A6,#93CF77)"><i></i></div>`;
  return `<div class="sw" style="background:radial-gradient(circle at 38% 32%,#FFFFFF,#F4EAD7)"><i></i></div>`;
}
function renderSettings() {
  const grid = $('#winGrid');
  grid.innerHTML = WINDOWS.map((w) => `
    <button class="win-opt ${w.id === state.windowId ? 'sel' : ''}" data-win="${w.id}" type="button" aria-label="${esc(w.label)}">
      <img src="assets/windows/${w.id}.jpg" alt="">
      <span>${esc(w.label)}</span>
    </button>`).join('');
  const eff = effectiveTime();
  document.querySelectorAll('#timeSeg button').forEach((b) => {
    const t = b.getAttribute('data-time');
    b.classList.toggle('sel', t === state.timeMode);
    b.textContent = t === 'auto' ? ('자동 · ' + timeLabel(eff)) : b.getAttribute('data-base');
  });
  const cg = $('#charGrid');
  cg.innerHTML = CHARACTERS.map((c) => `
    <button class="char-opt ${c.id === state.character ? 'sel' : ''}" data-char="${c.id}" type="button" aria-label="${esc(c.name)}">
      ${characterSwatch(c)}
      <b>${esc(c.short)}</b>
    </button>`).join('');
  $('#nickInput').value = state.nickname || '';
}
function bindSettings() {
  $('#winGrid').addEventListener('click', (e) => {
    const b = e.target.closest('[data-win]');
    if (!b) return;
    state.windowId = b.getAttribute('data-win');
    save('window', state.windowId);
    applyWindowBackdrop();
    ensureNightOverlay();
    renderSettings();
    showToast('창밖 배경: ' + WINDOWS.find((w) => w.id === state.windowId).label);
  });
  document.querySelectorAll('#timeSeg button').forEach((b) => {
    const t = b.getAttribute('data-time');
    b.setAttribute('data-base', b.textContent);
    b.addEventListener('click', () => {
      state.timeMode = t;
      save('timeMode', t);
      applyTimeTarget(true);
      renderSettings();
      showToast(t === 'auto' ? ('시간대: 자동 (' + timeLabel(effectiveTime()) + ')') : ('시간대 미리보기: ' + timeLabel(t)));
    });
  });
  $('#charGrid').addEventListener('click', (e) => {
    const b = e.target.closest('[data-char]');
    if (!b) return;
    const id = b.getAttribute('data-char');
    if (id === state.character) return;
    state.character = id;
    save('character', id);
    rebuildPlayerDoll();
    syncFriendDolls();
    renderSettings();
    showToast('내 캐릭터: ' + CHARACTERS.find((c) => c.id === id).name);
  });
  $('#nickInput').addEventListener('input', (e) => {
    state.nickname = e.target.value.trim().slice(0, 10);
    save('nickname', state.nickname);
    refreshLabels();
  });
  $('#settingsBtn').addEventListener('click', () => openSheet('settingsSheet'));
}

/* ---- 하단 바 ---- */
let barModeCache = '';
function renderBottombar() {
  const bar = $('#bottombar');
  const nearCircle = state.mode === 'walk' && Math.hypot(player.pos.x - CIRCLE.x, player.pos.z - CIRCLE.z) < 3.4;
  let mode = state.mode;
  if (mode === 'walk' && nearCircle) mode = 'nearCircle';

  if (mode === 'walk' || mode === 'nearCircle') {
    bar.innerHTML = `<div class="chip-row">
      <button class="chip" data-go="entrance" type="button"><span class="ci">⌂</span>입구</button>
      <button class="chip" data-go="circle" type="button"><span class="ci">✿</span>힐링 서클</button>
      <button class="chip" data-go="seat" type="button"><span class="ci">✦</span>내 자리</button>
      <button class="chip" data-go="board" type="button"><span class="ci">▤</span>수업 보드</button>
      <button class="chip" data-go="music" type="button"><span class="ci">♪</span>음악 코너</button>
    </div>`;
    $('#joystick').classList.toggle('off', state.focusMode || state.mode !== 'walk');
    if (mode === 'nearCircle' && state.mode === 'walk') {
      // 힐링 서클 위에서는 살짝 위쪽에 힐링 바를 겹쳐 보여준다
      bar.innerHTML = `<div style="display:flex;flex-direction:column;align-items:center;gap:6px;width:100%">
        <div class="bar-capsule" style="width:min(100%,430px)">
          <div class="bar-btns">
            <button class="bar-btn primary" data-heal="breath" type="button">호흡 가이드</button>
            <button class="bar-btn" data-heal="cheer" type="button">응원 카드</button>
            <button class="bar-btn" data-heal="bow" type="button">꾸벅 인사</button>
          </div>
        </div>
        <div class="chip-row">
          <button class="chip" data-go="entrance" type="button"><span class="ci">⌂</span>입구</button>
          <button class="chip" data-go="seat" type="button"><span class="ci">✦</span>내 자리</button>
          <button class="chip" data-go="board" type="button"><span class="ci">▤</span>수업 보드</button>
          <button class="chip" data-go="music" type="button"><span class="ci">♪</span>음악 코너</button>
        </div>
      </div>`;
    }
  } else if (mode === 'rest') {
    bar.innerHTML = `<div class="bar-capsule">
      <div class="bar-status"><span class="bs-dot"></span>모닥불 앞 빈백에 앉아 쉬는 중 · 4·4·4 호흡으로 숨을 고르세요</div>
      <div class="bar-btns">
        <button class="bar-btn primary" data-heal="breath" type="button">호흡 가이드</button>
        <button class="bar-btn" data-heal="cheer" type="button">응원 카드</button>
        <button class="bar-btn" data-heal="bow" type="button">꾸벅 인사</button>
        <button class="bar-btn" data-heal="stand" type="button">일어나기</button>
      </div>
    </div>`;
    $('#joystick').classList.add('off');
  } else if (mode === 'seated') {
    const sc = state.seat !== null ? (state.seat + 1) + '번 창가' : '창가';
    const dueN = dueReviewItems().length;
    bar.innerHTML = `<div class="bar-capsule">
      <div class="bar-status"><span class="bs-dot"></span>스탠드 켜짐 · ${sc} · 오늘의 한 판 ${curLessonSummary()}</div>
      <div class="bar-btns">
        <button class="bar-btn primary" data-seat="lesson" type="button">오늘의 한 판<span id="lessonDueDot" class="due-dot ${dueN ? '' : 'hidden'}">${dueN || ''}</span></button>
        <button class="bar-btn ${state.focusMode ? 'on' : ''}" data-seat="focus" type="button">조용히 집중</button>
        <button class="bar-btn" data-seat="decor" type="button">책상 꾸미기</button>
        <button class="bar-btn" data-seat="stand" type="button">일어나기</button>
      </div>
    </div>`;
    $('#joystick').classList.add('off');
  } else if (mode === 'deskZoom') {
    bar.innerHTML = `<div class="bar-capsule">
      <div class="bar-row" id="zoomPropRow">
        ${PROPS.map((p) => `<button class="mini-chip ${state.props[p.id] ? 'on' : ''}" data-prop="${p.id}" type="button">${state.props[p.id] ? '✓ ' : ''}${p.name}</button>`).join('')}
      </div>
      <div class="bar-row" style="align-items:center">
        ${POSTIT_COLORS.map((c) => `<button class="dot-pick ${state.postitColor === c.id ? 'sel' : ''}" data-pcolor="${c.id}" type="button" aria-label="${c.label}" style="background:${c.hex}"></button>`).join('')}
        <button class="mini-chip" data-postit="next" type="button">문장 바꾸기</button>
        <button class="mini-chip primary" data-zoom="back" type="button" style="margin-left:auto">돌아가기</button>
      </div>
    </div>`;
    $('#joystick').classList.add('off');
  }
  barModeCache = mode;
  // 힐링 서클 위에서는 하단 바가 두 줄로 높아지므로 오른쪽 조이스틱을 그 위로 올린다
  document.body.classList.toggle('bar-tall', mode === 'nearCircle');
  layoutMiniPlayer();
  if (typeof updateFireGazeChip === 'function') updateFireGazeChip();
}

function curLessonSummary() {
  return '중1 수학 소인수분해 · 수의 재료';
}

$('#bottombar').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.dataset.go) handleGoChip(b.dataset.go);
  else if (b.dataset.heal) handleHeal(b.dataset.heal);
  else if (b.dataset.seat) handleSeatBtn(b.dataset.seat);
  else if (b.dataset.zoom === 'back') exitDeskZoom();
  else if (b.dataset.prop) toggleProp(b.dataset.prop);
  else if (b.dataset.pcolor) setPostitColor(b.dataset.pcolor);
  else if (b.dataset.postit === 'next') cyclePostit();
});

/* ------------------------------------------------------------------ *
 * 5. Three.js 기본
 * ------------------------------------------------------------------ */
let renderer, scene, camera, canvas;
let MAX_ANISO = 4;
let floorMesh, raycaster, ndc;
let clockLast = performance.now();
const interactables = [];
const occluders = []; // {id, meshes, materials, fade}
const READING_TABLE = { x: 0, z: 6.9, hx: 4.2, hz: 0.65 };
const BOARD = { x: 9.4, z: 1.0 };
const MUSIC = { x: -9.4, z: 1.0 };
const colliders = [
  { x: 0, z: -3.0, r: 0.85 },             // 나무
  { x: 0, z: 0.5, r: 0.86 },              // ① 가운데 모닥불 (돌링 밖으로 지나가게)
  { x: MUSIC.x, z: MUSIC.z, r: 1.35 },    // 피아노
  { x: BOARD.x, z: BOARD.z, r: 1.35 },    // 수업 보드
  { x: 2.9, z: -2.4, r: 0.32 },           // 조명
  { x: -2.9, z: -2.4, r: 0.32 },
  { x: 2.3, z: 14.7, r: 0.5 },           // 입구 화분
  { x: -2.3, z: 14.7, r: 0.5 },
];
const TABLE_BLOCK = { minX: -4.5, maxX: 4.5, minZ: 5.25, maxZ: 8.55 };
const BOUNDS = { minX: -8.7, maxX: 8.7, minZ: -10.3, maxZ: 14.4 };

/* ---- 월드 좌표 ---- */
const ROOM = { halfX: 13, zN: -13, zS: 15.5, H: 9 };
const BOOTH_X = [-9, -6, -3, 0, 3, 6, 9];
/* ---- 창밖 파노라마 원호 ----
 * 방 중심(0, 1.25)을 축으로 반지름 19.75, 각도 ±43.5°의 원통 원호 한 장이
 * 북쪽 창벽 뒤를 감싼다. 방 안 어디서 회전해도, 어느 창가에 앉아도 원호 끝이 보이지 않는다. */
const BACKDROP = { radius: 19.75, cz: 1.25, halfAngle: 43.5 * Math.PI / 180, y0: -3.0, y1: 10.6, segs: 72 };
function backdropArcGeometry(radius, halfAngle, y0, y1, segs) {
  const pos = [], uv = [], idx = [];
  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const th = -halfAngle + t * 2 * halfAngle;
    const x = Math.sin(th) * radius, z = -Math.cos(th) * radius;
    pos.push(x, y0, z, x, y1, z);
    uv.push(t, 0, t, 1);
  }
  for (let i = 0; i < segs; i++) {
    const a = i * 2;
    idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
const SEAT_Z = -10.86;
const SEAT_Y = 0.54;
const CIRCLE = { x: 0, z: 0.5, r: 4.0, cushionR: 2.7 };
const CUSHION_ANGLES = [22.5, 67.5, 112.5, 157.5, 202.5, 247.5, 292.5, 337.5].map((d) => (d * Math.PI) / 180);
function cushionPos(i) {
  const a = CUSHION_ANGLES[i];
  return { x: CIRCLE.x + Math.sin(a) * CIRCLE.cushionR, z: CIRCLE.z + Math.cos(a) * CIRCLE.cushionR, ry: a + Math.PI, a };
}

/* ---- 절차적 텍스처 ---- */
function makeCanvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function canvasTex(c, opts) {
  opts = opts || {};
  const t = new THREE.CanvasTexture(c);
  t.encoding = THREE.sRGBEncoding;
  t.anisotropy = MAX_ANISO;
  if (opts.repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(opts.repeat[0], opts.repeat[1]); }
  return t;
}
function woodFloorCanvas() {
  const c = makeCanvas(512, 512), g = c.getContext('2d');
  g.fillStyle = '#B98A5C'; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 8; i++) {
    const y = i * 64;
    const tone = 165 + Math.floor(Math.random() * 30);
    g.fillStyle = `rgb(${tone}, ${Math.floor(tone * 0.77)}, ${Math.floor(tone * 0.53)})`;
    g.fillRect(0, y, 512, 63);
    for (let k = 0; k < 22; k++) {
      g.strokeStyle = `rgba(92,60,30,${0.04 + Math.random() * 0.07})`;
      g.lineWidth = 1;
      const yy = y + 5 + Math.random() * 53;
      g.beginPath(); g.moveTo(0, yy);
      g.bezierCurveTo(170, yy + (Math.random() * 6 - 3), 340, yy + (Math.random() * 6 - 3), 512, yy + (Math.random() * 4 - 2));
      g.stroke();
    }
    g.fillStyle = 'rgba(72,46,24,0.5)'; g.fillRect(0, y + 62, 512, 2);
    const jx = ((i % 2 === 0 ? 120 : 330) + Math.random() * 100) % 500;
    g.fillRect(jx, y, 2, 63);
  }
  return c;
}
function rugCanvas() {
  const c = makeCanvas(512, 512), g = c.getContext('2d');
  const ring = (r, col) => { g.beginPath(); g.arc(256, 256, r, 0, Math.PI * 2); g.fillStyle = col; g.fill(); };
  ring(256, '#B26A4B'); ring(246, '#F1E3CB'); ring(212, '#C98B56'); ring(200, '#EAD9BE');
  ring(152, '#93A587'); ring(142, '#F3E8D5'); ring(90, '#D8A752'); ring(80, '#F7EFE2');
  for (let i = 0; i < 40; i++) {
    const a = (i / 40) * Math.PI * 2;
    g.beginPath(); g.arc(256 + Math.cos(a) * 226, 256 + Math.sin(a) * 226, 7, 0, Math.PI * 2);
    g.fillStyle = '#B26A4B'; g.fill();
  }
  g.beginPath(); g.arc(256, 256, 46, 0, Math.PI * 2); g.fillStyle = '#E9D7BC'; g.fill();
  return c;
}
function musicRugCanvas() {
  const c = makeCanvas(256, 256), g = c.getContext('2d');
  const ring = (r, col) => { g.beginPath(); g.arc(128, 128, r, 0, Math.PI * 2); g.fillStyle = col; g.fill(); };
  ring(128, '#7E4A3A'); ring(120, '#D9B58C'); ring(96, '#8E5B45'); ring(86, '#EAD6B8'); ring(52, '#B96A4A'); ring(42, '#F3E7D2');
  return c;
}
function shadowBlobCanvas() {
  const c = makeCanvas(128, 128), g = c.getContext('2d');
  const grd = g.createRadialGradient(64, 64, 4, 64, 64, 62);
  grd.addColorStop(0, 'rgba(30,18,8,0.42)'); grd.addColorStop(0.55, 'rgba(30,18,8,0.20)'); grd.addColorStop(1, 'rgba(30,18,8,0)');
  g.fillStyle = grd; g.fillRect(0, 0, 128, 128);
  return c;
}
function kongCanvas() {
  const c = makeCanvas(128, 128), g = c.getContext('2d');
  g.fillStyle = '#E2C7A1'; g.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 950; i++) {
    g.fillStyle = Math.random() < 0.5 ? 'rgba(150,108,62,0.32)' : 'rgba(255,246,226,0.5)';
    g.beginPath(); g.arc(Math.random() * 128, Math.random() * 128, 0.5 + Math.random() * 2.0, 0, 6.3); g.fill();
  }
  return c;
}
/* ---- 밤 창밖 불빛 오버레이 (한 장의 캔버스가 파노라마 원호 전체에 그대로 펼쳐진다) ----
 * 창 아래(책상 바로 위)에서 은은하게 번지는 따뜻한 도시 빛무리와 작은 보케만 남긴다.
 * 조각·이음새 없이 한 장이므로 밤으로 바꿔도 줄무늬나 블록이 생기지 않는다. */
function nightLightsCanvas() {
  const W2 = 2048, H2 = 928;
  const c = makeCanvas(W2, H2), g = c.getContext('2d');
  g.clearRect(0, 0, W2, H2);
  // 아래에서 위로 사라지는 따뜻한 빛무리 (화면에 보이는 창 아래 구간 v≈0.31~0.55)
  const grd = g.createLinearGradient(0, H2, 0, H2 * 0.40);
  grd.addColorStop(0.0, 'rgba(255,186,108,0.34)');
  grd.addColorStop(0.36, 'rgba(255,176,104,0.24)');
  grd.addColorStop(0.62, 'rgba(255,166,98,0.12)');
  grd.addColorStop(1.0, 'rgba(255,156,94,0)');
  g.fillStyle = grd; g.fillRect(0, 0, W2, H2);
  // 부드러운 불빛 보케 (아래쪽에 촘촘히)
  let seed = 20261231;
  const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
  for (let i = 0; i < 130; i++) {
    const x = rnd() * W2;
    const v = 0.29 + rnd() * rnd() * 0.30;
    const y = H2 * (1 - v);
    const r = 1.4 + rnd() * rnd() * 5.0;
    const warm = rnd() < 0.86;
    const col = warm ? '255,206,140' : '205,224,255';
    const a = 0.09 + rnd() * 0.26;
    const rg = g.createRadialGradient(x, y, 0, x, y, r * 3.4);
    rg.addColorStop(0, `rgba(${col},${a})`);
    rg.addColorStop(0.45, `rgba(${col},${(a * 0.42).toFixed(3)})`);
    rg.addColorStop(1, `rgba(${col},0)`);
    g.fillStyle = rg; g.beginPath(); g.arc(x, y, r * 3.4, 0, Math.PI * 2); g.fill();
  }
  return c;
}
function boardCanvas() {
  const c = makeCanvas(1024, 640), g = c.getContext('2d');
  g.fillStyle = '#2E463D'; g.fillRect(0, 0, 1024, 640);
  const grd = g.createRadialGradient(512, 300, 60, 512, 320, 640);
  grd.addColorStop(0, 'rgba(255,255,255,0.07)'); grd.addColorStop(1, 'rgba(0,0,0,0.3)');
  g.fillStyle = grd; g.fillRect(0, 0, 1024, 640);
  const F = '"Noto Sans CJK KR","Noto Sans KR","Apple SD Gothic Neo",sans-serif';
  g.textAlign = 'left';
  g.font = `700 32px ${F}`; g.fillStyle = 'rgba(243,235,217,0.7)'; g.fillText('LOUNGE 15 · 수업 보드', 64, 84);
  g.font = `800 72px ${F}`; g.fillStyle = '#FBF4E2'; g.fillText('오늘의 한 판', 62, 172);
  g.font = `600 29px ${F}`; g.fillStyle = 'rgba(243,235,217,0.72)'; g.fillText('5~10분 압축 수업 · 중1 대표 단원', 64, 222);
  const cards = [
    ['수학', '소인수분해', '#E7B36A'],
    ['영어', 'be동사와 일반동사', '#8FC3A0'],
    ['과학', '지권의 변화', '#8FB8E0'],
  ];
  cards.forEach((cd, i) => {
    const x = 64 + i * 312, y = 278, w = 286, h = 226;
    roundRect(g, x, y, w, h, 26); g.fillStyle = 'rgba(250,243,226,0.10)'; g.fill();
    g.strokeStyle = 'rgba(250,243,226,0.45)'; g.lineWidth = 3; g.stroke();
    roundRect(g, x + 26, y + 30, 88, 46, 13); g.fillStyle = cd[2]; g.fill();
    g.fillStyle = '#22332C'; g.font = `800 28px ${F}`; g.fillText(cd[0], x + 43, y + 63);
    g.fillStyle = '#FBF4E2'; g.font = `800 40px ${F}`;
    const lines = wrapText(g, cd[1], w - 52);
    lines.slice(0, 2).forEach((ln, k) => g.fillText(ln, x + 27, y + 132 + k * 50));
  });
  g.fillStyle = 'rgba(243,235,217,0.68)'; g.font = `600 27px ${F}`; g.fillText('보드를 눌러 오늘의 한 판을 시작해요', 64, 578);
  return c;
}
function doormatCanvas() {
  const c = makeCanvas(512, 256), g = c.getContext('2d');
  g.fillStyle = '#3B2C22'; g.fillRect(0, 0, 512, 256);
  g.strokeStyle = '#C89B62'; g.lineWidth = 6; roundRect(g, 18, 18, 476, 220, 20); g.stroke();
  g.fillStyle = '#F1E3CA'; g.textAlign = 'center';
  g.font = '800 74px "Noto Sans CJK KR",sans-serif'; g.fillText('LOUNGE 15', 256, 122);
  g.font = '700 36px "Noto Sans CJK KR",sans-serif'; g.fillStyle = '#D9B173'; g.fillText('라운지 15 · 어서 오세요', 256, 186);
  return c;
}
function signCanvas() {
  const c = makeCanvas(1024, 256), g = c.getContext('2d');
  g.fillStyle = '#3B2C22'; g.fillRect(0, 0, 1024, 256);
  g.strokeStyle = 'rgba(231,179,106,0.6)'; g.lineWidth = 5; roundRect(g, 14, 14, 996, 228, 22); g.stroke();
  g.textAlign = 'center'; g.fillStyle = '#F6E8CF';
  g.font = '800 112px Georgia,serif'; g.fillText('LOUNGE 15', 512, 138);
  g.font = '700 40px "Noto Sans CJK KR",sans-serif'; g.fillStyle = '#D9B173'; g.fillText('같이 공부하는 도서관 라운지', 512, 206);
  return c;
}
function pianoKeysCanvas() {
  const c = makeCanvas(512, 96), g = c.getContext('2d');
  g.fillStyle = '#F7F2E6'; g.fillRect(0, 0, 512, 96);
  const whites = 36, ww = 512 / whites;
  g.fillStyle = '#B9A98F';
  for (let i = 0; i <= whites; i++) g.fillRect(Math.round(i * ww) - 1, 0, 2, 96);
  const pat = [1, 1, 0, 1, 1, 1, 0];
  g.fillStyle = '#241A13';
  for (let i = 0; i < whites - 1; i++) {
    if (pat[i % 7]) g.fillRect(Math.round((i + 1) * ww - ww * 0.28), 0, ww * 0.56, 58);
  }
  g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(0, 58, 512, 4);
  return c;
}
function labelCanvas(text, opt) {
  opt = opt || {};
  const fs = opt.fs || 30;
  const c = makeCanvas(opt.w || 384, opt.h || 96), g = c.getContext('2d');
  g.clearRect(0, 0, c.width, c.height);
  const padX = 20, padY = 14;
  g.font = `800 ${fs}px "Noto Sans CJK KR","Noto Sans KR",sans-serif`;
  const tw = Math.min(c.width - padX * 2, g.measureText(text).width);
  const bw = tw + padX * 2, bh = fs + padY * 2;
  const bx = (c.width - bw) / 2, by = (c.height - bh) / 2;
  g.fillStyle = opt.bg || 'rgba(250,247,242,0.93)';
  roundRect(g, bx, by, bw, bh, bh / 2); g.fill();
  if (opt.border) { g.strokeStyle = opt.border; g.lineWidth = opt.lw || 4; roundRect(g, bx + 2, by + 2, bw - 4, bh - 4, (bh - 4) / 2); g.stroke(); }
  g.fillStyle = opt.fg || '#2C221B'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(text, c.width / 2, c.height / 2 + 2);
  return c;
}
function makeSprite(canvas, w, h) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.encoding = THREE.sRGBEncoding; tex.anisotropy = MAX_ANISO;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false });
  const s = new THREE.Sprite(mat);
  s.scale.set(w, h, 1);
  return s;
}
function blobShadow(radius) {
  if (!blobShadow._tex) blobShadow._tex = canvasTex(shadowBlobCanvas());
  const m = new THREE.Mesh(new THREE.PlaneGeometry(radius * 2, radius * 2),
    new THREE.MeshBasicMaterial({ map: blobShadow._tex, transparent: true, depthWrite: false, opacity: 0.9 }));
  m.rotation.x = -Math.PI / 2;
  m.position.y = 0.022;
  m.renderOrder = 1;
  return m;
}
function std(color, rough, metal, extra) {
  return new THREE.MeshStandardMaterial(Object.assign({ color, roughness: rough === undefined ? 0.85 : rough, metalness: metal || 0 }, extra || {}));
}

/* ---- 월드 재질 ---- */
const MAT = {};
function initMaterials() {
  MAT.plaster = std(0xEDE1CF, 0.96);
  MAT.plasterDark = std(0xDCCCB4, 0.95);
  MAT.wainscot = std(0xB08252, 0.8);
  MAT.oak = std(0xAD7C4C, 0.76);
  MAT.oakLight = std(0xC89C68, 0.74);
  MAT.deskTop = std(0xD5A974, 0.62);
  MAT.walnut = std(0x5E3F2A, 0.72);
  MAT.darkWood = std(0x3F2A1C, 0.78);
  MAT.linen = std(0xD7C09A, 0.97);
  MAT.cream = std(0xF5EDDD, 0.92);
  MAT.brass = std(0xC9954B, 0.34, 0.7);
  MAT.cushionTerracotta = std(0xC87B5A, 0.95);
  MAT.cushionSage = std(0x8FA788, 0.95);
  MAT.cushionCream = std(0xEBDDC4, 0.95);
  MAT.cushionMustard = std(0xD8A64B, 0.95);
  MAT.leafA = std(0x5F955A, 0.9);
  MAT.leafB = std(0x78AC68, 0.9);
  MAT.trunk = std(0x7B5A3C, 0.9);
  MAT.terra = std(0xB86E4C, 0.88);
  MAT.shade = new THREE.MeshStandardMaterial({ color: 0xF4E6C8, roughness: 0.85, emissive: 0xFFD590, emissiveIntensity: 0.15 });
  MAT.bulb = new THREE.MeshBasicMaterial({ color: 0xFFF1CE });
  MAT.glass = new THREE.MeshBasicMaterial({ color: 0xCFE7F7, transparent: true, opacity: 0.07, depthWrite: false });
  MAT.black = std(0x1E1814, 0.5);
  MAT.white = std(0xF9F5EC, 0.7);
  MAT.frameDark = std(0x5E4130, 0.6);
  MAT.skyFrame = std(0x7A634B, 0.56, 0.3);
  MAT.cornice = std(0xE9DAC2, 0.94);
}

/* ---- 유리 천장(아트리움 스카이라이트) · 하늘 돔 ----
 * 방 위 천장을 유리 스카이라이트로 바꾸고, 그 너머로 시간대(낮·노을·밤)에 맞는
 * 하늘 돔을 띄운다. 유리·창살·하늘은 모두 시간대 보간(timeState)에 맞춰 함께 변한다. */
const SKYLIGHT = { x0: -10.2, x1: 10.2, z0: -11.5, z1: 13.4, cols: 7, rows: 8 };
function skyRand(seed) { let s = seed; return () => { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x7fffffff; }; }
function skyCloud(g, x, y, rx, ry, col, a) {
  g.save();
  g.translate(x, y); g.scale(1, ry / rx);
  const rg = g.createRadialGradient(0, 0, 0, 0, 0, rx);
  rg.addColorStop(0, `rgba(${col},${a})`);
  rg.addColorStop(0.55, `rgba(${col},${(a * 0.55).toFixed(3)})`);
  rg.addColorStop(1, `rgba(${col},0)`);
  g.fillStyle = rg; g.beginPath(); g.arc(0, 0, rx, 0, Math.PI * 2); g.fill();
  g.restore();
}
function skyCanvas(kind) {
  const W2 = 2048, H2 = 1024;
  const c = makeCanvas(W2, H2), g = c.getContext('2d');
  // 캔버스 위 = 천정(zenith), 가운데 = 지평선. 구면 SphereGeometry 의 uv 와 그대로 맞는다.
  const stops = kind === 'day'
    ? [[0, '#2A66C8'], [0.16, '#3E88DC'], [0.32, '#6FB0EA'], [0.44, '#A9D4F5'], [0.5, '#D3E9F9'], [0.56, '#DDEEF9'], [1, '#C4D8E8']]
    : kind === 'sunset'
      ? [[0, '#2B3672'], [0.16, '#514F96'], [0.30, '#9C6BA6'], [0.41, '#D9838F'], [0.48, '#F5A97A'], [0.53, '#FFD5A1'], [0.6, '#F3B58C'], [1, '#7E6170']]
      : [[0, '#050A1E'], [0.18, '#081230'], [0.36, '#101F4A'], [0.47, '#1B2C5C'], [0.53, '#243565'], [0.6, '#1A2750'], [1, '#0C1226']];
  const grd = g.createLinearGradient(0, 0, 0, H2);
  for (const [p, col] of stops) grd.addColorStop(p, col);
  g.fillStyle = grd; g.fillRect(0, 0, W2, H2);
  const rnd = skyRand(kind === 'day' ? 20261231 : kind === 'sunset' ? 19891020 : 5867);
  const wrap = (fn, x) => { fn(x); fn(x - W2); fn(x + W2); };
  if (kind === 'day') {
    // 부드러운 햇빛 번짐 (북동쪽 하늘)
    const sx = W2 * 0.80, sy = H2 * 0.24;
    const sun = g.createRadialGradient(sx, sy, 0, sx, sy, 120);
    sun.addColorStop(0, 'rgba(255,252,235,0.92)'); sun.addColorStop(0.22, 'rgba(255,246,214,0.4)'); sun.addColorStop(1, 'rgba(255,246,214,0)');
    g.fillStyle = sun; g.beginPath(); g.arc(sx, sy, 120, 0, Math.PI * 2); g.fill();
    // 섬세한 옅은 구름 다발 — 온 하늘에 고루, 북쪽(스카이라이트 정면)에는 더 풍성하게
    const puff = (cxp, cyp, sp, aScale) => {
      const n = 4 + Math.floor(rnd() * 5);
      for (let i = 0; i < n; i++) {
        const ox = (rnd() - 0.5) * 360 * sp, oy = (rnd() - 0.5) * 54 * sp;
        const rx = (50 + rnd() * 130) * sp, ry = rx * (0.10 + rnd() * 0.10);
        const a = Math.min(0.34, (0.10 + rnd() * 0.15) * aScale);
        wrap((x) => skyCloud(g, x + ox, cyp + oy, rx, ry, '255,255,255', a), cxp);
      }
    };
    for (let k = 0; k < 18; k++) puff(rnd() * W2, H2 * (0.05 + rnd() * 0.38), 0.5 + rnd() * 0.8, 1);
    for (let k = 0; k < 9; k++) puff(W2 * (0.64 + rnd() * 0.26), H2 * (0.12 + rnd() * 0.28), 0.5 + rnd() * 0.75, 1.1);
  } else if (kind === 'sunset') {
    const gx = W2 * 0.72, gy = H2 * 0.48;
    const glow = g.createRadialGradient(gx, gy, 0, gx, gy, 230);
    glow.addColorStop(0, 'rgba(255,214,150,0.9)'); glow.addColorStop(0.4, 'rgba(255,170,110,0.36)'); glow.addColorStop(1, 'rgba(255,160,100,0)');
    g.fillStyle = glow; g.beginPath(); g.arc(gx, gy, 230, 0, Math.PI * 2); g.fill();
    // 금빛·장밋빛으로 물든 구름
    const puff = (cxp, cyp, sp) => {
      const n = 6 + Math.floor(rnd() * 8);
      for (let i = 0; i < n; i++) {
        const ox = (rnd() - 0.5) * 420 * sp, oy = (rnd() - 0.5) * 54 * sp;
        const rx = (70 + rnd() * 190) * sp, ry = rx * (0.14 + rnd() * 0.13);
        const a1 = 0.14 + rnd() * 0.16, a2 = 0.22 + rnd() * 0.24;
        wrap((x) => skyCloud(g, x + ox, cyp + oy, rx, ry, '120,78,110', a1), cxp);
        wrap((x) => skyCloud(g, x + ox, cyp + oy + ry * 0.7, rx * 0.9, ry * 0.9, '255,186,132', a2), cxp);
      }
    };
    for (let k = 0; k < 24; k++) puff(rnd() * W2, H2 * (0.10 + rnd() * 0.36), 0.6 + rnd() * 1.05);
    for (let k = 0; k < 10; k++) puff(W2 * (0.62 + rnd() * 0.28), H2 * (0.12 + rnd() * 0.30), 0.55 + rnd() * 0.85);
  } else {
    // 별 · 은은하게 반짝이는 별들
    for (let i = 0; i < 2200; i++) {
      const x = rnd() * W2, y = Math.pow(rnd(), 1.25) * H2 * 0.52;
      const r = 0.55 + rnd() * rnd() * 1.9, a = 0.3 + rnd() * 0.7;
      g.fillStyle = `rgba(${rnd() < 0.2 ? '205,220,255' : '255,248,235'},${a.toFixed(2)})`;
      g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
      if (rnd() < 0.05) {
        const rg = g.createRadialGradient(x, y, 0, x, y, r * 7);
        rg.addColorStop(0, `rgba(232,240,255,${(a * 0.55).toFixed(2)})`); rg.addColorStop(1, 'rgba(232,240,255,0)');
        g.fillStyle = rg; g.beginPath(); g.arc(x, y, r * 7, 0, Math.PI * 2); g.fill();
      }
    }
    // 초승달 + 은은한 달빛 고리
    const mx = W2 * 0.76, my = H2 * 0.26, mr = 15;
    const halo = g.createRadialGradient(mx, my, mr * 0.5, mx, my, mr * 6.0);
    halo.addColorStop(0, 'rgba(214,226,255,0.36)'); halo.addColorStop(0.45, 'rgba(190,206,255,0.12)'); halo.addColorStop(1, 'rgba(190,206,255,0)');
    g.fillStyle = halo; g.beginPath(); g.arc(mx, my, mr * 6.0, 0, Math.PI * 2); g.fill();
    g.save();
    g.beginPath(); g.arc(mx, my, mr, 0, Math.PI * 2); g.clip();
    g.fillStyle = '#F7F2DF'; g.beginPath(); g.arc(mx, my, mr, 0, Math.PI * 2); g.fill();
    g.fillStyle = grd; g.beginPath(); g.arc(mx + 6.8, my - 3.2, mr * 0.93, 0, Math.PI * 2); g.fill();
    g.restore();
  }
  return c;
}
function skylightGlassCanvas() {
  const N = 1024;
  const c = makeCanvas(N, N), g = c.getContext('2d');
  g.clearRect(0, 0, N, N);
  // 1) 아주 옅은 하늘빛 유리 — 거의 투명해 하늘이 그대로 비친다
  g.fillStyle = 'rgba(200,226,250,0.10)'; g.fillRect(0, 0, N, N);
  // 2) 비스듬한 반사 광택(유리 느낌) — 가는 빛줄기 네 개
  const sheen = (x, wd, a) => {
    const lg = g.createLinearGradient(x, 0, x + wd, 0);
    lg.addColorStop(0, 'rgba(255,255,255,0)'); lg.addColorStop(0.5, `rgba(255,255,255,${a})`); lg.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = lg;
    g.save(); g.translate(N / 2, N / 2); g.rotate(-0.62); g.translate(-N / 2, -N / 2);
    g.fillRect(x - 600, -260, wd, 1700);
    g.restore();
  };
  sheen(150, 120, 0.7); sheen(300, 34, 0.5); sheen(610, 190, 0.6); sheen(845, 46, 0.38);
  // 3) 테두리 안쪽의 은은한 빛 번짐 — 유리 가장자리 반사
  const edge = 90;
  const eg = (x0, y0, x1, y1, rx, ry, rw, rh) => {
    const lg = g.createLinearGradient(x0, y0, x1, y1);
    lg.addColorStop(0, 'rgba(255,255,255,0.5)'); lg.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = lg; g.fillRect(rx, ry, rw, rh);
  };
  eg(0, 0, 0, edge, 0, 0, N, edge);
  eg(0, N, 0, N - edge, 0, N - edge, N, edge);
  eg(0, 0, edge, 0, 0, 0, edge, N);
  eg(N, 0, N - edge, 0, N - edge, 0, edge, N);
  // 4) 머리카락처럼 가는 유리 이음선(큰 판유리 9장) — 인장 리본 위치와 나란히, 아주 희미하게
  const S = SKYLIGHT, u1 = (-3.3 - S.x0) / (S.x1 - S.x0), u2 = 1 - u1;
  g.strokeStyle = 'rgba(255,255,255,0.5)'; g.lineWidth = 2.5;
  for (const u of [u1, u2]) { g.beginPath(); g.moveTo(N * u, 0); g.lineTo(N * u, N); g.stroke(); }
  for (const v of [1 / 3, 2 / 3]) { g.beginPath(); g.moveTo(0, N * v); g.lineTo(N, N * v); g.stroke(); }
  g.strokeStyle = 'rgba(110,140,175,0.3)'; g.lineWidth = 1;
  for (const u of [u1, u2]) { g.beginPath(); g.moveTo(N * u + 2, 0); g.lineTo(N * u + 2, N); g.stroke(); }
  for (const v of [1 / 3, 2 / 3]) { g.beginPath(); g.moveTo(0, N * v + 2); g.lineTo(N, N * v + 2); g.stroke(); }
  return c;
}
function buildSkylight() {
  const S = SKYLIGHT, Hc = ROOM.H;
  const w = S.x1 - S.x0, d = S.z1 - S.z0;
  const cx = (S.x0 + S.x1) / 2, cz = (S.z0 + S.z1) / 2;
  const add = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); scene.add(m); return m; };

  // 1) 외곽 회벽 천장 띠 — 벽·책장·갤러리 위를 덮는 아치트라브
  add(new THREE.BoxGeometry(26, 0.38, S.z0 + 13.2), MAT.cornice, 0, Hc - 0.19, (-13.2 + S.z0) / 2);
  add(new THREE.BoxGeometry(26, 0.38, 15.7 - S.z1), MAT.cornice, 0, Hc - 0.19, (15.7 + S.z1) / 2);
  add(new THREE.BoxGeometry(S.x0 + 13.2, 0.38, d), MAT.cornice, (-13.2 + S.x0) / 2, Hc - 0.19, cz);
  add(new THREE.BoxGeometry(13.2 - S.x1, 0.38, d), MAT.cornice, (13.2 + S.x1) / 2, Hc - 0.19, cz);

  // 2) 스카이라이트 테두리 몰딩 — 크림 코니스 아치트라브 + 얇은 청동 트림으로 벽과 빈틈없이 마감
  const cw = 0.5, ch = 0.46;
  add(new THREE.BoxGeometry(w + cw * 2, ch, cw), MAT.cream, cx, Hc - ch / 2, S.z0 - cw / 2);
  add(new THREE.BoxGeometry(w + cw * 2, ch, cw), MAT.cream, cx, Hc - ch / 2, S.z1 + cw / 2);
  add(new THREE.BoxGeometry(cw, ch, d), MAT.cream, S.x0 - cw / 2, Hc - ch / 2, cz);
  add(new THREE.BoxGeometry(cw, ch, d), MAT.cream, S.x1 + cw / 2, Hc - ch / 2, cz);
  const tw = 0.14, th = 0.2;
  add(new THREE.BoxGeometry(w + tw * 2, th, tw), MAT.skyFrame, cx, Hc - th / 2, S.z0 + tw / 2);
  add(new THREE.BoxGeometry(w + tw * 2, th, tw), MAT.skyFrame, cx, Hc - th / 2, S.z1 - tw / 2);
  add(new THREE.BoxGeometry(tw, th, d), MAT.skyFrame, S.x0 + tw / 2, Hc - th / 2, cz);
  add(new THREE.BoxGeometry(tw, th, d), MAT.skyFrame, S.x1 - tw / 2, Hc - th / 2, cz);

  // 3) 통유리 지붕 — 창살 격자·굵은 들보 없이 활짝 트인 하늘.
  //    머리카락처럼 가는 인장 리본 2개만 ±3.3m에 z 방향으로 걸치고,
  //    펜던트 조명 6개의 줄은 이 리본 아래에 매달린다.
  for (const rx of [-3.3, 3.3]) {
    add(new THREE.BoxGeometry(0.05, 0.1, d), MAT.skyFrame, rx, Hc - 0.05, cz);
    for (const rz of [S.z0 + 0.09, S.z1 - 0.09]) add(new THREE.BoxGeometry(0.14, 0.15, 0.2), MAT.brass, rx, Hc - 0.05, rz);
  }

  // 4) 유리 판 — 거의 투명한 판유리 한 장 + 은은한 반사 광택
  const glassMat = new THREE.MeshBasicMaterial({ map: canvasTex(skylightGlassCanvas()), transparent: true, opacity: 0.09, depthWrite: false, side: THREE.DoubleSide });
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(w, d), glassMat);
  glass.rotation.x = Math.PI / 2;
  glass.position.set(cx, Hc + 0.015, cz);
  glass.renderOrder = 3;
  scene.add(glass);

  // 5) 하늘 돔 — 낮·노을·밤 세 장을 겹쳐 두고 시간대에 맞춰 교차 페이드
  world.skylight = { glassMat, skyMats: {}, glass, skyRadius: 86 };
  const skyGeo = new THREE.SphereGeometry(86, 48, 32);
  for (const kind of ['day', 'sunset', 'night']) {
    const tex = canvasTex(skyCanvas(kind));
    tex.wrapS = THREE.RepeatWrapping;
    const mat = new THREE.MeshBasicMaterial({ map: tex, side: THREE.BackSide, transparent: true, depthWrite: false, opacity: kind === 'day' ? 1 : 0, fog: false });
    const mesh = new THREE.Mesh(skyGeo, mat);
    mesh.position.set(0, 0, 1.25);
    mesh.renderOrder = -2;
    mesh.frustumCulled = false;
    scene.add(mesh);
    world.skylight.skyMats[kind] = mat;
  }
}

/* ---- 월드 빌드 ---- */
const world = {
  backdropMats: [],     // per bay {mat, lightsMat}
  windowBaseTex: {},    // id -> {tex, aspect}
  windowNightTex: {},   // id -> 밤 전용 파노라마 {tex} (창밖 배경 5곳 모두)
  windowNights: {},     // id -> 밤 조명 오버레이 {mesh, mat, tex, cur, spark?, sparkMat?}
  parisNight: null,     // (하위 호환) 파리 밤 조명 오버레이 참조 = windowNights.paris
  windowTex: {},        // id -> THREE.Texture
  boardGroup: null, boardHit: null,
  musicGroup: null, musicHit: null,
  cushionMeshes: [], boothHit: [], boothLamps: [], boothLampMats: [], boothBulbs: [],
  guideBooth: null, guideLampSpot: null,
  pendants: [],
  playerLampSpot: null, playerLampBulb: null, playerLampShade: null,
  deskDecor: null, postitGroup: null, postitMat: null, postitCanvas: null, postitTex: null,
  seatLabel: null, zoneLabels: {},
  bubbles: [],
  lights: null,
  skylight: null,
  campfire: null,       // ① 모닥불 (돌링 · 장작 · 불꽃 셰이더 · 불티 · 포인트 라이트)
  cushionSquish: [],    // ② 빈백 쿠션별 스프링 { x(눌린 정도), v, target }
  shelfMats: [],        // ④ 밤에 가라앉는 책장 재질
};

/* ------------------------------------------------------------------ *
 * 5.5 ①·② 힐링 서클 — 모닥불 · 빈백 쿠션
 *  ① 돌링 + 장작 + 셰이더 불꽃 + 불티 파티클 + 따뜻한 포인트 라이트
 *  ② 폭신한 빈백 + 푹 꺼지는 스쿼시 스프링 + 기대어 앉는 자세 · 휴식 마이크로 모션
 * ------------------------------------------------------------------ */
const SPARK_N = 46;
const FLAME_VERT = [
  'uniform float uTime; uniform float uSeed;',
  'varying float vH; varying float vAng;',
  'void main() {',
  '  vec3 p = position;',
  '  float h = clamp(p.y, 0.0, 1.0);',
  '  vH = h; vAng = uv.x * 6.28318;',
  '  float sw = sin(uTime * 5.6 + uSeed + h * 5.0) * 0.12 + sin(uTime * 9.4 + uSeed * 1.7 + h * 9.0) * 0.05;',
  '  p.x += sw * h * h;',
  '  p.z += cos(uTime * 4.3 + uSeed * 0.7 + h * 4.0) * 0.075 * h * h;',
  '  float pinch = 1.0 - 0.36 * h * h;',
  '  p.x *= pinch; p.z *= pinch;',
  '  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);',
  '}',
].join('\n');
const FLAME_FRAG = [
  'uniform float uTime; uniform float uSeed; uniform vec3 uColA; uniform vec3 uColB; uniform float uAlpha;',
  'varying float vH; varying float vAng;',
  'void main() {',
  '  float n = 0.5 + 0.5 * sin(vAng * 3.0 + uTime * 7.0 + uSeed + vH * 9.0);',
  '  float n2 = 0.5 + 0.5 * sin(vAng * 5.0 - uTime * 5.3 + uSeed * 1.3 - vH * 6.0);',
  '  float body = smoothstep(0.0, 0.09, vH) * (1.0 - smoothstep(0.46 + 0.22 * n, 1.0, vH));',
  '  float streak = 0.70 + 0.30 * n * n2;',
  '  float a = clamp((body * streak + body * 0.16 * n) * uAlpha, 0.0, 1.0);',
  '  vec3 col = mix(uColB, uColA, smoothstep(0.12, 0.92, vH + (n - 0.5) * 0.28));',
  '  gl_FragColor = vec4(col * (0.70 + 0.30 * streak), a);',
  '}',
].join('\n');

let _campGlowTex = null, _campSparkTex = null;
function campGlowTex() {
  if (_campGlowTex) return _campGlowTex;
  const c = makeCanvas(128, 128), g = c.getContext('2d');
  const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grd.addColorStop(0, 'rgba(255,238,196,1)');
  grd.addColorStop(0.26, 'rgba(255,190,112,0.72)');
  grd.addColorStop(0.56, 'rgba(255,132,54,0.28)');
  grd.addColorStop(1, 'rgba(255,110,40,0)');
  g.fillStyle = grd; g.fillRect(0, 0, 128, 128);
  _campGlowTex = new THREE.CanvasTexture(c); _campGlowTex.encoding = THREE.sRGBEncoding;
  return _campGlowTex;
}
function campSparkTex() {
  if (_campSparkTex) return _campSparkTex;
  const c = makeCanvas(64, 64), g = c.getContext('2d');
  const grd = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grd.addColorStop(0, 'rgba(255,248,220,1)');
  grd.addColorStop(0.3, 'rgba(255,214,130,0.9)');
  grd.addColorStop(0.62, 'rgba(255,140,50,0.4)');
  grd.addColorStop(1, 'rgba(255,110,30,0)');
  g.fillStyle = grd; g.fillRect(0, 0, 64, 64);
  _campSparkTex = new THREE.CanvasTexture(c); _campSparkTex.encoding = THREE.sRGBEncoding;
  return _campSparkTex;
}

/* ② 폭신한 빈백 쿠션 8개 — 크림 · 테라코타 · 세이지 · 머스터드의 둥근 몬드 + 등받침 + 옷솔기 스티치 */
function buildBeanbags() {
  const plushMats = [
    std(0xD18C65, 0.97),   // 테라코타
    std(0x9EB595, 0.97),   // 세이지
    std(0xF3E7D0, 0.97),   // 크림
    std(0xE2B665, 0.97),   // 머스터드
  ];
  const threadMat = std(0xB07C52, 0.95);
  const stitchGeo = new THREE.BoxGeometry(0.055, 0.016, 0.014);
  const stitchDummy = new THREE.Object3D();
  for (let i = 0; i < 8; i++) {
    const c = cushionPos(i);
    const g = new THREE.Group();
    const mat = plushMats[i % 4];
    const stitchInst = new THREE.InstancedMesh(stitchGeo, threadMat, 10);
    // 바닥에 퍼진 아랫도리 (주름)
    const skirt = new THREE.Mesh(new THREE.SphereGeometry(0.70, 26, 14), mat);
    skirt.scale.set(1.06, 0.26, 1.06); skirt.position.y = 0.08; g.add(skirt);
    // 볼록한 본체
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.66, 30, 22), mat);
    body.scale.set(1.02, 0.62, 1.02); body.position.y = 0.26; g.add(body);
    // 등받침 (뒤 = 로컬 -z, 모닥불 쪽이 +z)
    const back = new THREE.Mesh(new THREE.SphereGeometry(0.47, 24, 18), mat);
    back.scale.set(1.06, 0.92, 0.62); back.position.set(0, 0.50, -0.30); back.rotation.x = -0.22; g.add(back);
    // 앉는 자리의 둥근 쿠션 홈
    const seat = new THREE.Mesh(new THREE.SphereGeometry(0.40, 22, 12), mat);
    seat.scale.set(0.96, 0.15, 0.96); seat.position.set(0, 0.535, 0.12); g.add(seat);
    // 옷솔기 링 + 실밥 스티치
    const seam = new THREE.Mesh(new THREE.TorusGeometry(0.667, 0.014, 6, 44), threadMat);
    seam.rotation.x = Math.PI / 2; seam.position.y = 0.30; g.add(seam);
    for (let k = 0; k < 10; k++) {
      const a2 = (k / 10) * Math.PI * 2 + i * 0.31;
      // 스티치 10바늘은 인스턴스 한 번에 그린다 (드로우콜 절약)
      stitchDummy.position.set(Math.sin(a2) * 0.70, 0.30, Math.cos(a2) * 0.70);
      stitchDummy.rotation.set(0, a2, 0);
      stitchDummy.scale.set(1, 1, 1);
      stitchDummy.updateMatrix();
      stitchInst.setMatrixAt(k, stitchDummy.matrix);
    }
    stitchInst.instanceMatrix.needsUpdate = true;
    stitchInst.frustumCulled = false;
    g.add(stitchInst);
    // 바닥 그림자
    const sh = blobShadow(0.84); sh.position.y = 0.015; g.add(sh);
    g.position.set(c.x, 0, c.z); g.rotation.y = c.ry;
    scene.add(g);
    // 탭용 히트박스
    const hit = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.76, 0.95, 12), hitMat());
    hit.position.set(c.x, 0.5, c.z);
    hit.userData = { type: 'cushion', index: i };
    scene.add(hit); interactables.push(hit);
    world.cushionMeshes.push(g);
    world.cushionSquish.push({ x: 0, v: 0, target: 0 });
  }
}

/* ① 가운데 모닥불 */
function buildCampfire() {
  const g = new THREE.Group();
  g.position.set(CIRCLE.x, 0, CIRCLE.z);
  scene.add(g);

  // 돌 링 10개
  const stoneA = std(0x8E8378, 0.96), stoneB = std(0x7A6F64, 0.96);
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 + 0.2;
    const s = new THREE.Mesh(new THREE.DodecahedronGeometry(0.155, 0), i % 2 ? stoneA : stoneB);
    s.position.set(Math.sin(a) * 0.66, 0.075, Math.cos(a) * 0.66);
    s.rotation.set(i * 0.7, i * 1.31, i * 0.33);
    s.scale.set(1.15, 0.72, 1.0);
    g.add(s);
  }
  // 재 바닥
  const ash = new THREE.Mesh(new THREE.CircleGeometry(0.56, 24), std(0x2A211B, 1.0));
  ash.rotation.x = -Math.PI / 2; ash.position.y = 0.018; g.add(ash);
  // 숯 조각 (은은하게 이글거림)
  const coalMat = new THREE.MeshStandardMaterial({ color: 0x2A1B12, roughness: 0.95, emissive: 0xFF5A1A, emissiveIntensity: 0.9 });
  for (let i = 0; i < 7; i++) {
    const a = i * 0.9 + 0.3, r = 0.14 + (i % 3) * 0.09;
    const coal = new THREE.Mesh(new THREE.DodecahedronGeometry(0.075 + (i % 2) * 0.02, 0), coalMat);
    coal.position.set(Math.sin(a) * r, 0.07, Math.cos(a) * r);
    coal.rotation.set(i, i * 2.1, i * 0.6);
    coal.scale.set(1.1, 0.7, 1.0);
    g.add(coal);
  }
  // 장작 4개 — 서로 엇갈려 놓인 통나무
  const logMat = std(0x5B3B24, 0.9), charMat = std(0x24160E, 0.98);
  const logDefs = [
    { y: 0.11, ry: 0.42, rz: 0.10, len: 0.98 },
    { y: 0.11, ry: -0.72, rz: -0.08, len: 1.0 },
    { y: 0.215, ry: 0.98, rz: 0.14, len: 0.90 },
    { y: 0.21, ry: -0.22, rz: -0.12, len: 0.88 },
  ];
  for (const d of logDefs) {
    const holder = new THREE.Group(); holder.position.y = d.y; holder.rotation.y = d.ry;
    const tilt = new THREE.Group(); tilt.rotation.z = d.rz; holder.add(tilt);
    const log = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.085, d.len, 10), logMat);
    log.rotation.z = Math.PI / 2; tilt.add(log);
    for (const sx of [-1, 1]) {
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.074, 0.074, 0.07, 10), charMat);
      cap.rotation.z = Math.PI / 2; cap.position.x = sx * (d.len / 2 - 0.02); tilt.add(cap);
    }
    g.add(holder);
  }
  // 이글거리는 숯불 발광판
  const emberMat = new THREE.MeshBasicMaterial({ map: campGlowTex(), color: 0xFF8A30, transparent: true, opacity: 0.8, depthWrite: false, blending: THREE.AdditiveBlending });
  const ember = new THREE.Mesh(new THREE.CircleGeometry(0.58, 24), emberMat);
  ember.rotation.x = -Math.PI / 2; ember.position.y = 0.035; g.add(ember);

  // 셰이더 불꽃 6겹
  const flames = new THREE.Group(); flames.position.y = 0.10; g.add(flames);
  const flameMats = [];
  const flameDefs = [
    { r: 0.40, h: 0.95, seed: 1.7, base: 0xFF5A14, tip: 0xFFC046, alpha: 0.30 },
    { r: 0.29, h: 0.80, seed: 3.1, base: 0xFF8A1E, tip: 0xFFD85A, alpha: 0.36 },
    { r: 0.17, h: 0.58, seed: 5.4, base: 0xFFCD5E, tip: 0xFFF0B8, alpha: 0.40 },
    { r: 0.20, h: 0.64, x: -0.20, z: 0.05, seed: 8.2, base: 0xFF6A18, tip: 0xFFC850, alpha: 0.22 },
    { r: 0.18, h: 0.56, x: 0.21, z: -0.05, seed: 9.9, base: 0xFF7A1C, tip: 0xFFD060, alpha: 0.20 },
    { r: 0.16, h: 0.50, x: 0.03, z: -0.20, seed: 12.4, base: 0xFF6A18, tip: 0xFFD668, alpha: 0.18 },
  ];
  for (const d of flameDefs) {
    const geo = new THREE.ConeGeometry(d.r, 1, 18, 4, true);
    geo.translate(0, 0.5, 0);
    const mat = new THREE.ShaderMaterial({
      uniforms: { uTime: { value: 0 }, uSeed: { value: d.seed }, uColA: { value: new THREE.Color(d.tip) }, uColB: { value: new THREE.Color(d.base) }, uAlpha: { value: d.alpha } },
      vertexShader: FLAME_VERT, fragmentShader: FLAME_FRAG,
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    });
    const m = new THREE.Mesh(geo, mat);
    m.position.set(d.x || 0, 0, d.z || 0);
    m.scale.set(1, d.h, 1);
    m.rotation.y = d.seed * 2.1;
    m.renderOrder = 3;
    mat.userData.baseAlpha = d.alpha;
    flames.add(m); flameMats.push(mat);
  }
  // 불빛 번짐 (빌보드)
  const glowMat = new THREE.SpriteMaterial({ map: campGlowTex(), color: 0xFFB25E, transparent: true, opacity: 0.2, depthWrite: false, blending: THREE.AdditiveBlending });
  const glow = new THREE.Sprite(glowMat);
  glow.position.set(0, 0.72, 0); glow.scale.set(1.5, 1.5, 1); glow.renderOrder = 2;
  g.add(glow);

  // 불티 파티클 (위로 떠오르며 사그라듦 — 정점 색을 검게 줄여 소멸)
  const sp = { x: new Float32Array(SPARK_N), y: new Float32Array(SPARK_N), z: new Float32Array(SPARK_N), vx: new Float32Array(SPARK_N), vy: new Float32Array(SPARK_N), vz: new Float32Array(SPARK_N), life: new Float32Array(SPARK_N), max: new Float32Array(SPARK_N) };
  function spawnSpark(i, initial) {
    const a = Math.random() * Math.PI * 2, r = Math.random() * 0.22;
    sp.x[i] = Math.sin(a) * r; sp.z[i] = Math.cos(a) * r; sp.y[i] = 0.18 + Math.random() * 0.45;
    sp.vx[i] = (Math.random() - 0.5) * 0.36; sp.vz[i] = (Math.random() - 0.5) * 0.36;
    sp.vy[i] = 0.55 + Math.random() * 0.85;
    sp.max[i] = 1.1 + Math.random() * 1.9;
    sp.life[i] = initial ? Math.random() * sp.max[i] : sp.max[i];
  }
  for (let i = 0; i < SPARK_N; i++) spawnSpark(i, true);
  const sparkPos = new Float32Array(SPARK_N * 3), sparkCol = new Float32Array(SPARK_N * 3);
  const sparkGeo = new THREE.BufferGeometry();
  sparkGeo.setAttribute('position', new THREE.BufferAttribute(sparkPos, 3));
  sparkGeo.setAttribute('color', new THREE.BufferAttribute(sparkCol, 3));
  const sparkMat = new THREE.PointsMaterial({ size: 0.09, map: campSparkTex(), vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true });
  const points = new THREE.Points(sparkGeo, sparkMat);
  points.frustumCulled = false; points.renderOrder = 4;
  g.add(points);

  // 따뜻한 불빛 포인트 라이트 (주변 빈백 · 캐릭터 얼굴을 비춘다)
  const light = new THREE.PointLight(0xFF9A4A, 1.0, 9.0, 1.9);
  light.position.set(0, 1.0, 0);
  g.add(light);

  world.campfire = {
    group: g, flames, flameMats, glow, glowMat, ember, emberMat, coalMat, light, points, sparkGeo, sparkPos, sparkCol,
    spark: sp, spawnSpark: null,
    crackle: 0, nextCrackle: 2.2, flick: 1,
  };
  world.campfire.spawnSpark = spawnSpark;
}

/* ①·④ 매 프레임: 불꽃 일렁임 · 불티 · 깜빡이는 불빛 (시간대 preset 의 fire/fireLight 를 따른다) */
function updateCampfire(dt, t) {
  const cf = world.campfire; if (!cf) return;
  const c = timeState.cur || timeState.target;
  const fireSize = c ? c.fire : 0.9;
  const fireLight = c ? c.fireLight : 1;
  // 불멍 모드처럼 코앞에서 볼 때는 겹겹의 가산 불꽃이 하얗게 타 버리지 않도록 살짝 옅게
  const closeK = state.fireGaze ? 0.52 : 1.0;
  for (const m of cf.flameMats) {
    m.uniforms.uTime.value = t;
    m.uniforms.uAlpha.value = (m.userData.baseAlpha !== undefined ? m.userData.baseAlpha : 0.4) * closeK;
  }
  cf.flames.scale.set(fireSize, fireSize * (0.95 + 0.05 * Math.sin(t * 3.1)), fireSize);
  cf.flames.rotation.y = Math.sin(t * 0.6) * 0.22;
  // 불규칙하게 툭툭 튀는 불빛
  cf.nextCrackle -= dt;
  if (cf.nextCrackle <= 0) { cf.crackle = 1; cf.nextCrackle = 0.07 + Math.random() * 0.30; }
  cf.crackle = Math.max(0, cf.crackle - dt * 5.5);
  const fl = 0.86 + 0.085 * Math.sin(t * 11.3) + 0.05 * Math.sin(t * 23.7 + 1.3) + 0.10 * cf.crackle + 0.04 * Math.sin(t * 5.1 + 0.7);
  cf.flick = fl;
  cf.light.intensity = fireLight * fl;
  cf.light.position.set(Math.sin(t * 7.1) * 0.05, 1.0 + Math.sin(t * 9.3) * 0.04, Math.cos(t * 5.3) * 0.05);
  const strength = clamp((fireSize - 0.55) / 0.55, 0.2, 1.15);
  cf.glowMat.opacity = (0.16 + 0.05 * Math.sin(t * 8.3) + 0.06 * cf.crackle) * (0.5 + 0.5 * strength) * closeK;
  cf.glow.scale.setScalar((1.42 + 0.16 * Math.sin(t * 6.7) + 0.18 * cf.crackle) * (0.72 + 0.28 * fireSize));
  cf.emberMat.opacity = (0.24 + 0.10 * Math.sin(t * 3.7) + 0.10 * cf.crackle) * closeK;
  cf.coalMat.emissiveIntensity = 0.6 + 0.3 * Math.sin(t * 2.9) + 0.4 * cf.crackle;
  // 불티
  const sp = cf.spark, pos = cf.sparkPos, col = cf.sparkCol;
  const warm = clamp(0.35 + fireSize * 0.72, 0.3, 1.0);
  for (let i = 0; i < SPARK_N; i++) {
    sp.life[i] -= dt;
    if (sp.life[i] <= 0) cf.spawnSpark(i, false);
    const k = Math.max(0, sp.life[i] / sp.max[i]);
    sp.x[i] += (sp.vx[i] + Math.sin(t * 2.1 + i * 1.7) * 0.09) * dt;
    sp.z[i] += (sp.vz[i] + Math.cos(t * 1.7 + i) * 0.07) * dt;
    sp.y[i] += sp.vy[i] * dt * (0.5 + 0.5 * fireSize);
    pos[i * 3] = sp.x[i]; pos[i * 3 + 1] = sp.y[i]; pos[i * 3 + 2] = sp.z[i];
    const f = Math.pow(k, 0.8) * warm * (0.7 + 0.3 * Math.sin(t * 17 + i * 2.3));
    col[i * 3] = 1.0 * f; col[i * 3 + 1] = 0.58 * f; col[i * 3 + 2] = 0.20 * f;
  }
  cf.sparkGeo.attributes.position.needsUpdate = true;
  cf.sparkGeo.attributes.color.needsUpdate = true;
}

/* ② 빈백 스프링: 앉으면 푹 꺼지며 한번 출렁이고, 일어나면 다시 부풀어 오른다 */
function cushionOccupant(i) {
  if (state.mode === 'rest' && state.cushion === i) return true;
  for (const f of friends) if (f.state === 'rest' && f.cushion === i) return true;
  return false;
}
function updateCushionSquish(dt) {
  const list = world.cushionSquish; if (!list || !list.length) return;
  for (let i = 0; i < list.length; i++) {
    const sq = list[i];
    sq.target = cushionOccupant(i) ? 1 : 0;
    const k = 135, c = 11.5;
    sq.v += (-k * (sq.x - sq.target) - c * sq.v) * dt;
    sq.x += sq.v * dt;
    const g = world.cushionMeshes[i];
    if (g) g.scale.set(1 + 0.14 * sq.x, 1 - 0.30 * sq.x, 1 + 0.14 * sq.x);
  }
}

function buildWorld() {
  /* ---- 바닥 ---- */
  const floorTex = canvasTex(woodFloorCanvas(), { repeat: [9, 10] });
  floorMesh = new THREE.Mesh(new THREE.PlaneGeometry(26, 28.6), new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.62, metalness: 0.02 }));
  floorMesh.rotation.x = -Math.PI / 2;
  floorMesh.position.set(0, 0, 1.25);
  scene.add(floorMesh);

  /* ---- 천장: 유리 스카이라이트 + 하늘 돔 ---- */
  buildSkylight();
  // 천장 몰딩(벽 상단)
  for (const z of [-12.86, 15.36]) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(26, 0.3, 0.28), MAT.cream);
    m.position.set(0, ROOM.H - 0.15, z); scene.add(m);
  }
  for (const x of [-12.86, 12.86]) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.3, 28.6), MAT.cream);
    m.position.set(x, ROOM.H - 0.15, 1.25); scene.add(m);
  }

  /* ---- 남쪽 벽 + 입구 ---- */
  const southWall = new THREE.Mesh(new THREE.BoxGeometry(26, ROOM.H, 0.4), MAT.plaster);
  southWall.position.set(0, ROOM.H / 2, 15.7); scene.add(southWall);
  const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(4.2, 4.2, 0.24), MAT.walnut);
  doorFrame.position.set(0, 2.1, 15.46); scene.add(doorFrame);
  for (const sx of [-0.86, 0.86]) {
    const door = new THREE.Mesh(new THREE.BoxGeometry(1.58, 3.6, 0.14), MAT.walnut);
    door.position.set(sx, 1.8, 15.36); scene.add(door);
    const panel = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.6, 0.05), MAT.oak);
    panel.position.set(sx, 2.2, 15.28); scene.add(panel);
    const panel2 = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.8, 0.05), MAT.oak);
    panel2.position.set(sx, 0.75, 15.28); scene.add(panel2);
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.07, 12, 10), MAT.brass);
    knob.position.set(sx * 0.16, 1.6, 15.24); scene.add(knob);
  }
  // 입구 위 간판
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(3.8, 0.95), new THREE.MeshBasicMaterial({ map: canvasTex(signCanvas()) }));
  sign.position.set(0, 4.75, 15.28); sign.rotation.y = Math.PI; scene.add(sign);
  // 도어매트
  const mat = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 1.4), new THREE.MeshStandardMaterial({ map: canvasTex(doormatCanvas()), roughness: 0.95 }));
  mat.rotation.x = -Math.PI / 2; mat.position.set(0, 0.014, 14.15); scene.add(mat);
  // 입구 화분 2개
  for (const sx of [-2.3, 2.3]) {
    const g = new THREE.Group();
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.26, 0.62, 16), MAT.terra);
    pot.position.y = 0.31; g.add(pot);
    for (let i = 0; i < 5; i++) {
      const lf = new THREE.Mesh(new THREE.SphereGeometry(0.26 - i * 0.02, 12, 10), i % 2 ? MAT.leafA : MAT.leafB);
      lf.position.set(Math.cos(i * 1.3) * 0.16, 0.82 + i * 0.2, Math.sin(i * 1.3) * 0.16);
      lf.scale.set(1, 0.75, 1); g.add(lf);
    }
    g.position.set(sx, 0, 14.7); scene.add(g);
  }

  /* ---- 북쪽 창벽 + 창밖 배경 ----
   * 클래식 7개 높은 아치 창: 부스 7칸(BOOTH_X)마다 세로 창살·가로살·아치 살대가 있는
   * 좁고 높은 아치 창 7개와 사이 기둥 8개(±1.5·±4.5·±7.5·±10.5m). */
  const wallZ = -13.2;
  // 창 아래 벽( sill 1.0 )
  let w = new THREE.Mesh(new THREE.BoxGeometry(26, 1.0, 0.4), MAT.plaster);
  w.position.set(0, 0.5, wallZ); scene.add(w);
  const wains = new THREE.Mesh(new THREE.BoxGeometry(26, 0.98, 0.06), MAT.wainscot);
  wains.position.set(0, 0.5, -12.98); scene.add(wains);
  // 아치 위 벽띠
  w = new THREE.Mesh(new THREE.BoxGeometry(26, 0.55, 0.4), MAT.plaster);
  w.position.set(0, 8.725, wallZ); scene.add(w);
  // 좌우 모서리 벽
  for (const [x0, x1] of [[-13, -10.775], [10.775, 13]]) {
    const cw = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, 7.45, 0.4), MAT.plaster);
    cw.position.set((x0 + x1) / 2, 1.0 + 7.45 / 2, wallZ); scene.add(cw);
  }
  // 사이 기둥(pilaster)
  for (const px of [-10.5, -7.5, -4.5, -1.5, 1.5, 4.5, 7.5, 10.5]) {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.55, 7.45, 0.46), MAT.plaster);
    col.position.set(px, 1.0 + 7.45 / 2, wallZ); scene.add(col);
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.26, 0.56), MAT.wainscot);
    base.position.set(px, 1.13, wallZ); scene.add(base);
  }
  // 베이(창틀 받침)
  for (let i = 0; i < 7; i++) {
    const bx = BOOTH_X[i];
    const sill = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.1, 0.5), MAT.oak);
    sill.position.set(bx, 1.0, -12.85); scene.add(sill);
    // 스팬드럴 (아치 위 모서리 채움)
    const shape = new THREE.Shape();
    shape.moveTo(bx - 1.25, 7.2);
    shape.lineTo(bx - 1.25, 8.45);
    shape.lineTo(bx + 1.25, 8.45);
    shape.lineTo(bx + 1.25, 7.2);
    shape.absarc(bx, 7.2, 1.25, 0, Math.PI, false);
    const span = new THREE.Mesh(new THREE.ShapeGeometry(shape, 24), MAT.plaster);
    span.position.z = -13.0; scene.add(span);
    // 유리
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 7.45), MAT.glass);
    glass.position.set(bx, 1.0 + 7.45 / 2, -13.02); scene.add(glass);
    // 창틀 (나무)
    const frameParts = [];
    const addBox = (w2, h2, d2, px, py, pz, mat) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w2, h2, d2), mat || MAT.frameDark);
      m.position.set(px, py, pz); scene.add(m); frameParts.push(m); return m;
    };
    addBox(0.1, 6.2, 0.16, bx - 1.2, 4.1, -13.0);
    addBox(0.1, 6.2, 0.16, bx + 1.2, 4.1, -13.0);
    addBox(0.075, 6.2, 0.12, bx, 4.1, -13.0);
    for (const ty of [1.05, 2.9, 5.0, 7.2]) addBox(2.5, 0.075, 0.14, bx, ty, -13.0);
    // 아치 링
    const arch = new THREE.Mesh(new THREE.TorusGeometry(1.2, 0.06, 8, 28, Math.PI), MAT.frameDark);
    arch.position.set(bx, 7.2, -13.0); scene.add(arch);
    for (const ang of [Math.PI * 0.25, Math.PI * 0.5, Math.PI * 0.75]) {
      const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.045, 1.2, 0.1), MAT.frameDark);
      spoke.position.set(bx + Math.cos(ang) * 0.6, 7.2 + Math.sin(ang) * 0.6, -13.0);
      spoke.rotation.z = ang - Math.PI / 2; scene.add(spoke);
    }
  }
  // 창밖 배경 — 베이 7개로 자르지 않은 하나의 이음새 없는 원통형 파노라마
  {
    const bgMat = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide });
    const bgMesh = new THREE.Mesh(backdropArcGeometry(BACKDROP.radius, BACKDROP.halfAngle, BACKDROP.y0, BACKDROP.y1, BACKDROP.segs), bgMat);
    bgMesh.position.set(0, 0, BACKDROP.cz);
    bgMesh.frustumCulled = false;
    scene.add(bgMesh);
    const lightsMat = new THREE.MeshBasicMaterial({ map: lightsBaseTex(), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
    const lightsMesh = new THREE.Mesh(backdropArcGeometry(BACKDROP.radius - 0.15, BACKDROP.halfAngle, BACKDROP.y0, BACKDROP.y1, BACKDROP.segs), lightsMat);
    lightsMesh.position.set(0, 0, BACKDROP.cz);
    lightsMesh.frustumCulled = false;
    lightsMesh.renderOrder = 2;
    scene.add(lightsMesh);
    world.backdropMats.push({ mat: bgMat, lightsMat, mesh: bgMesh, lightsMesh });
    /* 창밖 배경: 밤 모드에서만 켜지는 '야경 조명' 밤 파노라마.
     * 낮·노을 파노라마와 같은 원호·같은 구도(2400×1088)로 맞춰 밤으로 바꾸면 같은 자리에서 야경이 부드럽게 밝아진다.
     * 오버레이 생성·정리는 ensureNightOverlay() 가 지금 배경 하나만 골라 맡는다 (모바일 GPU 메모리·로딩 절약). */
  }

  /* ---- 동/서 벽 & 2층 갤러리 & 책장 ---- */
  for (const side of [-1, 1]) {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(0.4, ROOM.H, 28.6), MAT.plaster);
    wall.position.set(side * 13.2, ROOM.H / 2, 1.25); scene.add(wall);
    buildBookshelfSide(side);
    buildGallerySide(side);
  }

  /* ---- 기둥 8개 (가리면 투명해짐) ---- */
  for (const side of [-1, 1]) {
    for (const pz of [-8.5, -2.8, 2.9, 8.6]) {
      const g = new THREE.Group();
      const base = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.3, 0.78), MAT.oak);
      base.position.y = 0.15; g.add(base);
      const lower = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.31, 3.9, 20), MAT.cream);
      lower.position.y = 0.3 + 1.95; g.add(lower);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.16, 0.72), MAT.oak);
      cap.position.y = 4.28; g.add(cap);
      const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.27, 4.55, 20), MAT.cream);
      upper.position.y = 4.36 + 2.275; g.add(upper);
      const cap2 = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.18, 0.68), MAT.oak);
      cap2.position.y = 8.9; g.add(cap2);
      g.position.set(side * 10.42, 0, pz);
      scene.add(g);
      registerOccluder(g);
    }
  }

  /* ---- 중앙 힐링 서클 ---- */
  const rug = new THREE.Mesh(new THREE.CircleGeometry(CIRCLE.r, 64), new THREE.MeshStandardMaterial({ map: canvasTex(rugCanvas()), roughness: 0.96 }));
  rug.rotation.x = -Math.PI / 2; rug.position.set(CIRCLE.x, 0.012, CIRCLE.z); scene.add(rug);
  // ② 빈백 쿠션 8개 (폭신한 몬드 + 등받침 + 옷솔기)
  buildBeanbags();
  // ① 가운데 모닥불 (돌링 · 장작 · 셰이더 불꽃 · 불티 파티클 · 따뜻한 포인트 라이트)
  buildCampfire();
  // 나무
  const tree = new THREE.Group();
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.4, 0.55, 20), MAT.terra);
  pot.position.y = 0.275; tree.add(pot);
  const soil = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.44, 0.06, 20), MAT.trunk);
  soil.position.y = 0.55; tree.add(soil);
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.17, 1.5, 12), MAT.trunk);
  trunk.position.y = 1.25; tree.add(trunk);
  const canopyDefs = [
    [0, 2.75, 0, 1.05, MAT.leafA], [-0.62, 2.45, 0.18, 0.74, MAT.leafB], [0.6, 2.5, -0.12, 0.78, MAT.leafB],
    [0.06, 3.28, 0.06, 0.72, MAT.leafA], [0.16, 2.2, 0.66, 0.6, MAT.leafB],
  ];
  for (const cd of canopyDefs) {
    const s = new THREE.Mesh(new THREE.SphereGeometry(cd[3], 18, 14), cd[4]);
    s.position.set(cd[0], cd[1], cd[2]); s.scale.set(1, 0.88, 1); tree.add(s);
  }
  tree.position.set(0, 0, -3.0);
  scene.add(tree);
  const treeSh = blobShadow(0.85); treeSh.position.y = 0.02; tree.add(treeSh);
  registerOccluder(tree);
  // 바닥 조명 2개
  for (const lx of [-2.9, 2.9]) {
    const g = new THREE.Group();
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.24, 0.06, 16), MAT.brass);
    base.position.y = 0.03; g.add(base);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.65, 8), MAT.brass);
    pole.position.y = 0.855; g.add(pole);
    const shade = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.42, 20, 1, true), new THREE.MeshStandardMaterial({ color: 0xF6E7C9, roughness: 0.9, emissive: 0xFFD188, emissiveIntensity: 0.5, side: THREE.DoubleSide }));
    shade.position.y = 1.82; g.add(shade);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), MAT.bulb);
    bulb.position.y = 1.68; g.add(bulb);
    g.position.set(lx, 0, -2.4); scene.add(g);
    registerOccluder(g);
  }

  /* ---- 긴 중앙 열람 테이블 ---- */
  buildReadingTable();

  /* ---- 창가 스터디 부스 7개 ---- */
  for (let i = 0; i < 7; i++) buildBooth(i);

  /* ---- 수업 보드 ---- */
  buildBoard();

  /* ---- 음악 코너 ---- */
  buildMusicCorner();

  /* ---- 펜던트 조명 6개 ---- */
  for (const px of [-3.3, 3.3]) {
    for (const pz of [-5.6, 0.8, 6.6]) {
      const g = new THREE.Group();
      // 줄은 x=±3.3 인장 리본 아래(y 8.88)에 작은 황동 로제트로 고정된다
      const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 2.38, 6), MAT.black);
      cord.position.y = 7.69; g.add(cord);
      const rose = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.044, 0.06, 12), MAT.brass);
      rose.position.y = 8.85; g.add(rose);
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.16, 0.14, 14), MAT.brass);
      cap.position.y = 6.46; g.add(cap);
      const bulbMat = new THREE.MeshStandardMaterial({ color: 0xFFF3DA, roughness: 0.4, emissive: 0xFFD181, emissiveIntensity: 1.3 });
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.26, 20, 16), bulbMat);
      bulb.position.y = 6.2; g.add(bulb);
      g.position.set(px, 0, pz); scene.add(g);
      world.pendants.push(bulbMat);
    }
  }

  /* ---- 구역 라벨 ---- */
  addZoneLabel('healing', '힐링 서클', 0, 4.5, 0.5, 1.9);
  addZoneLabel('board', '수업 보드', 9.4, 4.15, 1.0, 1.7);
  addZoneLabel('music', '음악 코너', -9.4, 4.15, 1.0, 1.7);
  addZoneLabel('entrance', '입구', 0, 5.4, 13.9, 1.2);
  for (let i = 0; i < 7; i++) addZoneLabel('booth' + i, '창가 ' + (i + 1), BOOTH_X[i], 2.0, -12.25, 1.1);
  // 내 자리 라벨
  const seatSprite = makeSprite(labelCanvas('내 자리', { fs: 30, bg: 'rgba(44,34,27,0.92)', fg: '#F7D9A6', border: 'rgba(231,179,106,0.8)' }), 1.5, 0.375);
  seatSprite.position.set(0, 2.35, -12.0);
  seatSprite.visible = false;
  scene.add(seatSprite);
  world.seatLabel = seatSprite;

  /* ---- 내 책상 꾸밈 그룹 (저장된 자리 위에 배치) ---- */
  buildDeskDecor();

  /* ---- 파티클 : 음악 코너 노트 ---- */
  buildNoteSprites();

  /* ---- 조명 ---- */
  initLights();

  /* ---- 플레이어 & 친구들 ---- */
  initPlayerAndFriends();

  /* ---- 바닥 탭용 (floorMesh) ---- */
  raycaster = new THREE.Raycaster();
  ndc = new THREE.Vector2();
}

function hitMat() {
  if (!hitMat._m) hitMat._m = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, colorWrite: false });
  return hitMat._m;
}

let LIGHTS_BASE_TEX = null;
function lightsBaseTex() {
  if (!LIGHTS_BASE_TEX) LIGHTS_BASE_TEX = canvasTex(nightLightsCanvas());
  return LIGHTS_BASE_TEX;
}

function addZoneLabel(key, text, x, y, z, w) {
  const s = makeSprite(labelCanvas(text, { fs: 30, bg: 'rgba(250,247,242,0.92)', fg: '#2C221B', border: 'rgba(44,34,27,0.14)' }), w || 1.6, (w || 1.6) * 0.25);
  s.position.set(x, y, z);
  scene.add(s);
  world.zoneLabels[key] = s;
}

/* ---- 벽면 책장 (양옆) ---- */
const BOOK_PALETTE = ['#8C3B32', '#B4653A', '#C99345', '#5E7350', '#3F5B6B', '#713E4E', '#D9C7A3', '#4A3B30', '#9C6B4E', '#57705E', '#B08968', '#6B4F6B', '#A34E3A', '#E3D2B3', '#3E4E5E'];
function buildBookshelfSide(side) {
  const zLen = 27.0, zMid = 1.25;
  const xInner = 12.42;                  // 책 등이 보이는 앞면
  const xBack = 12.98;
  // 뒤판
  const back = new THREE.Mesh(new THREE.BoxGeometry(0.08, 8.5, zLen), MAT.walnut);
  back.position.set(side * xBack, 4.25, zMid); scene.add(back);
  // 선반 판 (아래 5칸 + 위 5칸)
  const boardMat = MAT.oak;
  const shelfYs = [0.15, 0.98, 1.81, 2.64, 3.47, 4.2, 4.5, 5.3, 6.1, 6.9, 7.7, 8.5];
  for (const y of shelfYs) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.075, zLen), boardMat);
    b.position.set(side * ((xInner + xBack) / 2), y, zMid); scene.add(b);
  }
  // 세로 칸막이
  for (let k = 0; k <= 9; k++) {
    const z = -zLen / 2 + (zLen / 9) * k;
    for (const [y0, y1] of [[0.15, 4.2], [4.5, 8.5]]) {
      const d = new THREE.Mesh(new THREE.BoxGeometry(0.54, y1 - y0, 0.07), MAT.oak);
      d.position.set(side * ((xInner + xBack) / 2), (y0 + y1) / 2, z); scene.add(d);
    }
  }
  // 책 (InstancedMesh)
  const rows = [[0.19, 0.92], [1.02, 1.75], [1.85, 2.58], [2.68, 3.41], [3.51, 4.16], [4.54, 5.24], [5.34, 6.04], [6.14, 6.84], [6.94, 7.64], [7.74, 8.44]];
  const dummy = new THREE.Object3D();
  const col = new THREE.Color();
  const items = [];
  for (let r = 0; r < rows.length; r++) {
    const [y0, y1] = rows[r];
    const maxH = (y1 - y0) - 0.03;
    let z = -zLen / 2 + 0.1;
    while (z < zLen / 2 - 0.1) {
      if (Math.random() < 0.1) { z += 0.14 + Math.random() * 0.2; continue; }
      const bw = 0.055 + Math.random() * 0.075;
      const bh = Math.min(maxH, 0.42 + Math.random() * 0.22);
      const bd = 0.3 + Math.random() * 0.14;
      const x = side * (xInner + 0.05 + bd / 2 + Math.random() * 0.05);
      items.push({ x, y: y0 + bh / 2 + 0.01, z: z + bw / 2, bw, bh, bd, ci: Math.floor(Math.random() * BOOK_PALETTE.length), tilt: Math.random() < 0.08 ? (Math.random() - 0.5) * 0.12 : 0 });
      z += bw + 0.008 + (Math.random() < 0.15 ? 0.03 : 0);
    }
  }
  const geo = new THREE.BoxGeometry(1, 1, 1);
  const mat = new THREE.MeshStandardMaterial({ roughness: 0.86, metalness: 0 });
  world.shelfMats.push(mat);
  const inst = new THREE.InstancedMesh(geo, mat, items.length);
  items.forEach((b, i) => {
    dummy.position.set(b.x, b.y, b.z);
    dummy.rotation.set(0, 0, b.tilt);
    dummy.scale.set(b.bd, b.bh, b.bw);
    dummy.updateMatrix();
    inst.setMatrixAt(i, dummy.matrix);
    col.set(BOOK_PALETTE[b.ci]);
    // 살짝 밝기 변화
    col.multiplyScalar(0.82 + Math.random() * 0.32);
    inst.setColorAt(i, col);
  });
  inst.instanceMatrix.needsUpdate = true;
  if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
  inst.frustumCulled = false;
  scene.add(inst);
}

function buildGallerySide(side) {
  const xEdge = 10.42;
  const zLen = 28.4, zMid = 1.25;
  // 갤러리 바닥
  const deck = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.16, zLen), MAT.oakLight);
  deck.position.set(side * (xEdge + 1.3), 4.12, zMid); scene.add(deck);
  const fascia = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.34, zLen), MAT.oak);
  fascia.position.set(side * xEdge, 4.02, zMid); scene.add(fascia);
  // 난간
  const railX = side * (xEdge + 0.02);
  const top = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.09, zLen), MAT.walnut);
  top.position.set(railX, 5.22, zMid); scene.add(top);
  const bottom = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.07, zLen), MAT.walnut);
  bottom.position.set(railX, 4.36, zMid); scene.add(bottom);
  // 난간 기둥 (Instanced)
  const MAXP = 150;
  const posts = new THREE.InstancedMesh(new THREE.BoxGeometry(0.03, 0.84, 0.03), MAT.walnut, MAXP);
  const dummy = new THREE.Object3D();
  let n = 0;
  for (let z = -12.7; z <= 15.2 && n < MAXP; z += 0.22) {
    dummy.position.set(railX, 4.8, z); dummy.rotation.set(0, 0, 0); dummy.scale.set(1, 1, 1); dummy.updateMatrix();
    posts.setMatrixAt(n++, dummy.matrix);
  }
  posts.count = n; posts.instanceMatrix.needsUpdate = true; posts.frustumCulled = false;
  scene.add(posts);
  // 큰 난간 기등
  for (let z = -12.5; z <= 15.3; z += 2.4) {
    const p = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.95, 0.09), MAT.walnut);
    p.position.set(railX, 4.85, z); scene.add(p);
  }
  // 사다리 (양옆 하나씩) — 책장 앞에 살짝 기울어져 선다
  const lz = side === 1 ? -4.4 : -5.6;
  const ladder = new THREE.Group();
  for (const dz of [-0.26, 0.26]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.07, 3.7, 0.07), MAT.oak);
    rail.position.set(0, 1.85, dz); ladder.add(rail);
  }
  for (let k = 0; k < 10; k++) {
    const rung = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.54, 8), MAT.oak);
    rung.rotation.x = Math.PI / 2; rung.position.set(0, 0.32 + k * 0.34, 0);
    ladder.add(rung);
  }
  ladder.position.set(side * 11.98, 0, lz);
  ladder.rotation.z = -side * 0.17;
  scene.add(ladder);
  registerOccluder(ladder);
}

/* ---- 긴 열람 테이블 ---- */
function buildReadingTable() {
  const g = new THREE.Group();
  const top = new THREE.Mesh(new THREE.BoxGeometry(8.4, 0.08, 1.3), MAT.deskTop);
  top.position.y = 0.78; g.add(top);
  const edge = new THREE.Mesh(new THREE.BoxGeometry(8.5, 0.04, 1.4), MAT.oak);
  edge.position.y = 0.735; g.add(edge);
  for (const lx of [-3.7, -1.75, 0, 1.75, 3.7]) {
    for (const lz of [-0.52, 0.52]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.74, 0.12), MAT.oak);
      leg.position.set(lx, 0.37, lz); g.add(leg);
    }
  }
  // 작은 열람등 4개
  for (let i = 0; i < 4; i++) {
    const lx = -3 + i * 2;
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.035, 14), MAT.brass);
    base.position.set(lx, 0.837, 0); g.add(base);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.3, 8), MAT.brass);
    stem.position.set(lx, 0.99, 0); g.add(stem);
    const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.17, 0.12, 14, 1, true), new THREE.MeshStandardMaterial({ color: 0x3F6B55, roughness: 0.5, metalness: 0.3, side: THREE.DoubleSide }));
    shade.position.set(lx, 1.17, 0); g.add(shade);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), MAT.bulb);
    bulb.position.set(lx, 1.12, 0); g.add(bulb);
  }
  // 펼친 책 두 권
  for (const bx of [-2.1, 1.5]) {
    const book = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.035, 0.4), MAT.cream);
    book.position.set(bx, 0.84, 0.12); book.rotation.y = bx > 0 ? 0.2 : -0.24; g.add(book);
    const cover = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.012, 0.44), std(bx > 0 ? 0x8C3B32 : 0x3F5B6B, 0.8));
    cover.position.set(bx, 0.822, 0.12); cover.rotation.y = book.rotation.y; g.add(cover);
  }
  // 의자 6개
  for (const cx of [-2.8, 0, 2.8]) {
    for (const side of [-1, 1]) {
      const chair = makeChair();
      chair.position.set(cx, 0, READING_TABLE.z + side * 1.2);
      chair.rotation.y = side === 1 ? 0 : Math.PI;
      g.add(chair);
    }
  }
  g.position.set(READING_TABLE.x, 0, READING_TABLE.z);
  scene.add(g);
  const sh = blobShadow(1.0);
  g.add(sh); sh.position.set(0, 0.02, 0); sh.scale.set(4.4, 1.0, 1);
}

function makeChair(withCushion) {
  const g = new THREE.Group();
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.07, 0.58), withCushion || MAT.oakLight);
  seat.position.y = 0.52; g.add(seat);
  if (withCushion) {
    const cus = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.28, 0.06, 18), MAT.cushionSage);
    cus.position.y = 0.545 + 0.04; g.add(cus);
  }
  for (const lx of [-0.25, 0.25]) for (const lz of [-0.24, 0.24]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.5, 0.06), MAT.oak);
    leg.position.set(lx, 0.25, lz); g.add(leg);
  }
  const back = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.52, 0.06), MAT.oak);
  back.position.set(0, 0.82, 0.28); back.rotation.x = -0.08; g.add(back);
  const backCus = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.34, 0.04), MAT.cushionCream);
  backCus.position.set(0, 0.84, 0.245); backCus.rotation.x = -0.08; g.add(backCus);
  return g;
}

/* ---- 창가 스터디 부스 ---- */
function buildBooth(i) {
  const bx = BOOTH_X[i];
  const g = new THREE.Group();
  // 옆 칸막이 2개
  const partL = new THREE.Mesh(new THREE.BoxGeometry(0.085, 1.32, 1.72), MAT.oakLight);
  partL.position.set(bx - 1.36, 0.66, -11.76); g.add(partL);
  const partR = new THREE.Mesh(new THREE.BoxGeometry(0.085, 1.32, 1.72), MAT.oakLight);
  partR.position.set(bx + 1.36, 0.66, -11.76); g.add(partR);
  for (const px of [bx - 1.36, bx + 1.36]) {
    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.05, 1.78), MAT.oak);
    cap.position.set(px, 1.33, -11.76); g.add(cap);
  }
  // 책상
  const desk = new THREE.Mesh(new THREE.BoxGeometry(2.06, 0.07, 0.76), MAT.deskTop);
  desk.position.set(bx, 0.755, -12.02); g.add(desk);
  const apron = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.1, 0.62), MAT.oak);
  apron.position.set(bx, 0.67, -12.02); g.add(apron);
  for (const lx of [bx - 0.94, bx + 0.94]) for (const lz of [-12.31, -11.73]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.74, 0.08), MAT.oak);
    leg.position.set(lx, 0.37, lz); g.add(leg);
  }
  // 책상 뒤 칸막이 (포스트잇이 붙는 곳)
  const divider = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.84, 0.05), MAT.linen);
  divider.position.set(bx, 1.21, -12.31); g.add(divider);
  const divTop = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.05, 0.08), MAT.oak);
  divTop.position.set(bx, 1.65, -12.31); g.add(divTop);
  // 의자
  const chair = makeChair(MAT.cushionTerracotta);
  chair.position.set(bx, 0, SEAT_Z);
  g.add(chair);
  // 스탠드 (데스크 램프)
  const lampG = new THREE.Group();
  const lBase = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.035, 14), MAT.brass);
  lBase.position.y = 0.018; lampG.add(lBase);
  const lArm = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.56, 8), MAT.brass);
  lArm.position.set(0.0, 0.29, -0.04); lArm.rotation.x = 0.22; lArm.rotation.z = 0.16; lampG.add(lArm);
  const lArm2 = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.34, 8), MAT.brass);
  lArm2.position.set(-0.11, 0.58, 0.04); lArm2.rotation.z = 1.05; lArm2.rotation.x = -0.2; lampG.add(lArm2);
  const lShadeMat = MAT.shade.clone();
  const lShade = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.2, 18, 1, true), lShadeMat);
  lShade.position.set(-0.3, 0.53, 0.08); lShade.rotation.z = 0.5; lShade.rotation.x = -0.25; lampG.add(lShade);
  const lBulbMat = new THREE.MeshBasicMaterial({ color: 0xFFE9BD });
  const lBulb = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), lBulbMat);
  lBulb.position.set(-0.31, 0.5, 0.08); lampG.add(lBulb);
  lampG.position.set(bx + 0.94, 0.79, -12.14);
  g.add(lampG);
  world.boothLamps.push(lampG);
  world.boothLampMats.push(lShadeMat);
  world.boothBulbs.push(lBulbMat);

  // 책 두 권 + 종이 + 연필
  const b1 = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.24, 0.32), std(0x8C3B32, 0.85));
  b1.position.set(bx - 0.84, 0.91, -12.14); g.add(b1);
  const b2 = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.22, 0.3), std(0x3F5B6B, 0.85));
  b2.position.set(bx - 0.78, 0.9, -12.12); b2.rotation.z = 0.12; g.add(b2);
  const paper = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.3), MAT.white);
  paper.rotation.x = -Math.PI / 2; paper.rotation.z = 0.08; paper.position.set(bx + 0.02, 0.794, -11.94); g.add(paper);
  const pencil = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.24, 6), std(0xD9A441, 0.7));
  pencil.rotation.z = Math.PI / 2; pencil.rotation.y = 0.4; pencil.position.set(bx + 0.22, 0.808, -11.86); g.add(pencil);

  scene.add(g);
  const sh = blobShadow(1.15); sh.position.set(bx, 0.02, -11.75); scene.add(sh);

  // 가림 투명화 대상 : 옆 칸막이
  registerOccluder(partL);
  registerOccluder(partR);

  // 부스 탭 히트박스
  const hit = new THREE.Mesh(new THREE.BoxGeometry(2.62, 2.2, 3.0), hitMat());
  hit.position.set(bx, 1.1, -11.45);
  hit.userData = { type: 'booth', index: i };
  scene.add(hit); interactables.push(hit); world.boothHit[i] = hit;
}

/* ---- 수업 보드 ---- */
function buildBoard() {
  const g = new THREE.Group();
  const frame = new THREE.Mesh(new THREE.BoxGeometry(0.22, 3.0, 4.2), MAT.walnut);
  frame.position.y = 2.35; g.add(frame);
  const board = new THREE.Mesh(new THREE.PlaneGeometry(3.85, 2.55), new THREE.MeshBasicMaterial({ map: canvasTex(boardCanvas()) }));
  board.position.set(-0.12, 2.35, 0); board.rotation.y = -Math.PI / 2; g.add(board);
  const tray = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.07, 3.9), MAT.oak);
  tray.position.set(-0.2, 1.02, 0); g.add(tray);
  for (const lz of [-1.85, 1.85]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.9, 0.2), MAT.walnut);
    leg.position.set(0, 0.45, lz); g.add(leg);
  }
  // 분필 조각
  for (let i = 0; i < 3; i++) {
    const ch = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.1, 6), MAT.white);
    ch.rotation.z = Math.PI / 2; ch.position.set(-0.22, 1.07, -1.2 + i * 0.5); g.add(ch);
  }
  g.position.set(BOARD.x, 0, BOARD.z);
  scene.add(g);
  world.boardGroup = g;
  registerOccluder(g);
  const hit = new THREE.Mesh(new THREE.BoxGeometry(1.6, 3.4, 4.6), hitMat());
  hit.position.set(BOARD.x, 1.7, BOARD.z);
  hit.userData = { type: 'board' };
  scene.add(hit); interactables.push(hit); world.boardHit = hit;
  const sh = blobShadow(1.2); sh.scale.set(1.6, 1, 1); sh.position.set(BOARD.x - 0.2, 0.02, BOARD.z); scene.add(sh);
}

/* ---- 음악 코너 ---- */
function buildMusicCorner() {
  const g = new THREE.Group();
  // 러그
  const rug = new THREE.Mesh(new THREE.CircleGeometry(2.2, 40), new THREE.MeshStandardMaterial({ map: canvasTex(musicRugCanvas()), roughness: 0.96 }));
  rug.rotation.x = -Math.PI / 2; rug.position.set(MUSIC.x + 0.5, 0.011, MUSIC.z); scene.add(rug);
  // 피아노 (업라이트)
  const piano = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.72, 1.18, 1.74), MAT.walnut);
  body.position.y = 0.72; piano.add(body);
  const lid = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.08, 1.84), std(0x5A3A26, 0.5));
  lid.position.y = 1.35; piano.add(lid);
  const keys = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.07, 1.5), new THREE.MeshStandardMaterial({ map: canvasTex(pianoKeysCanvas()), roughness: 0.4 }));
  keys.position.set(0.42, 0.86, 0); piano.add(keys);
  const fallboard = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.3, 1.6), MAT.walnut);
  fallboard.position.set(0.34, 1.06, 0); piano.add(fallboard);
  const musicDesk = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.44, 1.15), MAT.cream);
  musicDesk.position.set(0.12, 1.36, 0); musicDesk.rotation.z = 0.35; piano.add(musicDesk);
  for (const lz of [-0.78, 0.78]) for (const lx of [-0.28, 0.3]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.14, 0.08), MAT.walnut);
    leg.position.set(lx, 0.07, lz); piano.add(leg);
  }
  // 건반 위 악보
  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.28), MAT.white);
  sheet.position.set(0.3, 0.9, 0.25); sheet.rotation.x = -Math.PI / 2; sheet.rotation.z = -0.1; piano.add(sheet);
  piano.position.set(MUSIC.x - 0.1, 0, MUSIC.z);
  g.add(piano);
  // 피아노 의자
  const stool = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.5, 0.86), MAT.oakLight);
  stool.position.set(MUSIC.x + 1.25, 0.25, MUSIC.z); g.add(stool);
  const stoolTop = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.08, 0.88), MAT.cushionTerracotta);
  stoolTop.position.set(MUSIC.x + 1.25, 0.53, MUSIC.z); g.add(stoolTop);
  // 레코드 콘솔 + 스피커
  const console = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.62, 1.15), MAT.oak);
  console.position.set(MUSIC.x - 0.05, 0.31, MUSIC.z + 1.75); g.add(console);
  const platter = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.03, 24), MAT.black);
  platter.position.set(MUSIC.x - 0.05, 0.64, MUSIC.z + 1.6); g.add(platter);
  const label = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.034, 16), std(0xD9A441, 0.5));
  label.position.set(MUSIC.x - 0.05, 0.642, MUSIC.z + 1.6); g.add(label);
  for (const sz of [2.15]) {
    const sp = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.56, 0.3), MAT.darkWood);
    sp.position.set(MUSIC.x - 0.05, 0.9, MUSIC.z + sz); g.add(sp);
    const cone = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.03, 16), MAT.black);
    cone.rotation.x = Math.PI / 2; cone.position.set(MUSIC.x - 0.05, 0.9, MUSIC.z + sz - 0.16); g.add(cone);
  }
  // 벽면 레코드판 장식 (서쪽 벽면 앞)
  const vinylColors = [0x8C3B32, 0xC99345, 0x3F5B6B, 0x5E7350, 0x713E4E, 0xD9A441];
  for (let k = 0; k < 6; k++) {
    const v = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.02, 24), std(vinylColors[k], 0.5));
    v.rotation.z = Math.PI / 2;
    v.position.set(MUSIC.x - 3.05, 3.1, MUSIC.z - 1.6 + k * 0.62);
    g.add(v);
  }
  scene.add(g);
  world.musicGroup = g;
  registerOccluder(piano);
  const hit = new THREE.Mesh(new THREE.BoxGeometry(2.2, 3.2, 4.4), hitMat());
  hit.position.set(MUSIC.x + 0.2, 1.6, MUSIC.z + 0.3);
  hit.userData = { type: 'music' };
  scene.add(hit); interactables.push(hit); world.musicHit = hit;
  const sh = blobShadow(1.5); sh.position.set(MUSIC.x + 0.1, 0.02, MUSIC.z); scene.add(sh);
}

/* ---- 음악 코너 노트 스프라이트 ---- */
function buildNoteSprites() {
  for (let i = 0; i < 5; i++) {
    const c = makeCanvas(64, 64), gg = c.getContext('2d');
    gg.font = '700 48px Georgia,serif'; gg.fillStyle = '#FFF3D9'; gg.textAlign = 'center'; gg.textBaseline = 'middle';
    gg.fillText(i % 2 ? '♪' : '♫', 32, 34);
    const sp = makeSprite(c, 0.26, 0.26);
    sp.material.depthWrite = false;
    const base = { x: MUSIC.x + 0.5 + (i % 3) * 0.35, y: 1.9 + i * 0.32, z: MUSIC.z - 0.6 + i * 0.35, ph: i * 1.7 };
    sp.position.set(base.x, base.y, base.z);
    scene.add(sp);
    world.bubbles.push({ sprite: sp, base });
  }
}

/* ---- 책상 꾸밈 ---- */
function buildDeskDecor() {
  // 포스트잇 메인
  const canvas = makeCanvas(512, 560);
  world.postitCanvas = canvas;
  const tex = new THREE.CanvasTexture(canvas);
  tex.encoding = THREE.sRGBEncoding; tex.anisotropy = MAX_ANISO;
  world.postitTex = tex;
  const pMat = new THREE.MeshBasicMaterial({ map: tex, transparent: true });
  world.postitMat = pMat;

  const group = new THREE.Group(); // 위치는 좌석 x로 이동
  const main = new THREE.Mesh(new THREE.PlaneGeometry(0.44, 0.481), pMat);
  main.position.set(0.0, 1.27, 0.036);
  main.rotation.z = -0.02;
  group.add(main);
  // 작은 메모 2장 (장식)
  const tiny1 = new THREE.Mesh(new THREE.PlaneGeometry(0.17, 0.17), new THREE.MeshBasicMaterial({ color: 0xC9EBD5 }));
  tiny1.position.set(-0.68, 1.36, 0.03); tiny1.rotation.z = 0.07; group.add(tiny1);
  const tiny2 = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.16), new THREE.MeshBasicMaterial({ color: 0xFFD3DD }));
  tiny2.position.set(-0.42, 1.5, 0.03); tiny2.rotation.z = -0.09; group.add(tiny2);
  const pin = new THREE.Mesh(new THREE.SphereGeometry(0.022, 10, 8), MAT.brass);
  pin.position.set(0.0, 1.49, 0.05); group.add(pin);
  group.position.set(0, 0, -12.31); // divider 남쪽 면 +0.036
  scene.add(group);
  world.postitGroup = group;

  // 소품 그룹
  const decor = new THREE.Group();
  // 연필꽂이
  const holder = new THREE.Group();
  const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.05, 0.13, 14), std(0xD9C7A6, 0.7));
  cup.position.y = 0.065; holder.add(cup);
  const pcols = [0xD9A441, 0x8C3B32, 0x3F5B6B, 0x5E7350];
  for (let i = 0; i < 4; i++) {
    const pc = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.2, 6), std(pcols[i], 0.6));
    pc.position.set(Math.cos(i * 1.6) * 0.022, 0.15, Math.sin(i * 1.6) * 0.022);
    pc.rotation.z = Math.cos(i * 1.6) * 0.16; pc.rotation.x = Math.sin(i * 1.6) * 0.16;
    holder.add(pc);
  }
  holder.position.set(-0.72, 0.79, -11.82);
  decor.add(holder);
  // 화분
  const plant = new THREE.Group();
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.055, 0.11, 14), MAT.terra);
  pot.position.y = 0.055; plant.add(pot);
  for (let i = 0; i < 7; i++) {
    const lf = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), i % 2 ? MAT.leafA : MAT.leafB);
    lf.scale.set(0.7, 1.25, 0.7);
    lf.position.set(Math.cos(i * 0.9) * 0.05, 0.16 + (i % 3) * 0.03, Math.sin(i * 0.9) * 0.05);
    lf.rotation.z = Math.cos(i * 0.9) * 0.5;
    plant.add(lf);
  }
  plant.position.set(-0.24, 0.79, -11.86);
  decor.add(plant);
  // 머그
  const mug = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.05, 0.11, 16), std(0xEADBC0, 0.55));
  body.position.y = 0.055; mug.add(body);
  const coffee = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.046, 0.012, 16), std(0x5A3A22, 0.4));
  coffee.position.y = 0.106; mug.add(coffee);
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.011, 8, 14, Math.PI), std(0xEADBC0, 0.55));
  handle.position.set(0.055, 0.055, 0); handle.rotation.z = -Math.PI / 2; mug.add(handle);
  mug.position.set(0.62, 0.79, -11.84);
  decor.add(mug);
  // 별 스티커 (뒤 칸막이에 붙음 → local z relative to decor at -12.31)
  const stars = new THREE.Group();
  const starShape = new THREE.Shape();
  const spikes = 5, outer = 0.05, inner = 0.022;
  for (let i = 0; i < spikes * 2; i++) {
    const r = i % 2 === 0 ? outer : inner;
    const a = (i / (spikes * 2)) * Math.PI * 2 - Math.PI / 2;
    const x = Math.cos(a) * r, y = Math.sin(a) * r;
    if (i === 0) starShape.moveTo(x, y); else starShape.lineTo(x, y);
  }
  starShape.closePath();
  const starGeo = new THREE.ShapeGeometry(starShape);
  const starDefs = [[-0.76, 1.57, 0.03], [-0.56, 1.63, -0.03], [-0.82, 1.2, 0.02], [0.56, 1.56, 0.05], [0.74, 1.32, 0], [0.52, 1.14, 0.04], [-0.3, 1.57, -0.02]];
  for (const sd of starDefs) {
    const st = new THREE.Mesh(starGeo, new THREE.MeshBasicMaterial({ color: 0xF3C452 }));
    st.position.set(sd[0], sd[1], 0.04 + Math.abs(sd[2]));
    st.rotation.z = sd[2] * 8;
    stars.add(st);
  }
  decor.add(stars);
  // 미니 조명
  const miniLight = new THREE.Group();
  const mlBase = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.025, 14), MAT.brass);
  mlBase.position.y = 0.012; miniLight.add(mlBase);
  const mlStem = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.16, 8), MAT.brass);
  mlStem.position.y = 0.09; miniLight.add(mlStem);
  const mlGlobe = new THREE.Mesh(new THREE.SphereGeometry(0.06, 16, 12), new THREE.MeshStandardMaterial({ color: 0xFFF1CF, roughness: 0.35, emissive: 0xFFCE7E, emissiveIntensity: 1.5 }));
  mlGlobe.position.y = 0.21; miniLight.add(mlGlobe);
  miniLight.position.set(0.84, 0.79, -12.08);
  decor.add(miniLight);

  decor.children.forEach((ch) => { ch.visible = false; });
  decor.position.set(0, 0, -12.31 + 12.31); // 자체 좌표는 z=0 기준으로 맞추기 위해 아래에서 재배치
  scene.add(decor);
  world.deskDecor = decor;
  // 각 소품의 기준 좌표 (booth bx 기준 오프셋, 절대 z로 설정했으므로 그대로 사용)
  world.decorParts = { holder, plant, mug, stars, miniLight };
  world.starsGroup = stars;
  applyDecorVisibility();
}

function drawPostit() {
  const canvas = world.postitCanvas;
  const color = POSTIT_COLORS.find((c) => c.id === state.postitColor) || POSTIT_COLORS[0];
  const text = POSTIT_TEXTS[state.postitIdx];
  const g = canvas.getContext('2d');
  const W = canvas.width, H = canvas.height;
  g.clearRect(0, 0, W, H);
  // 그림자
  g.fillStyle = 'rgba(40,25,10,0.22)';
  roundRect(g, 18, 24, W - 24, H - 20, 22); g.fill();
  // 종이
  g.fillStyle = color.hex;
  roundRect(g, 10, 12, W - 20, H - 22, 20); g.fill();
  // 아래쪽 접힘 느낌
  const grd = g.createLinearGradient(0, H - 90, 0, H - 10);
  grd.addColorStop(0, 'rgba(255,255,255,0)'); grd.addColorStop(1, 'rgba(90,60,20,0.10)');
  roundRect(g, 10, 12, W - 20, H - 22, 20); g.fillStyle = grd; g.fill();
  // 테이프
  g.fillStyle = 'rgba(255,255,255,0.6)';
  roundRect(g, W / 2 - 72, 0, 144, 34, 7); g.fill();
  // 문장
  const F = '"Noto Sans CJK KR","Noto Sans KR","Apple SD Gothic Neo",sans-serif';
  g.fillStyle = '#2C221B'; g.textAlign = 'center'; g.textBaseline = 'middle';
  let fs = 62, lines;
  for (; fs >= 42; fs -= 2) {
    g.font = `800 ${fs}px ${F}`;
    lines = wrapText(g, text, W - 92);
    if (lines.length <= 3) break;
  }
  const lineH = fs * 1.28;
  const totalH = lines.length * lineH;
  const startY = (H - 40) / 2 - totalH / 2 + lineH / 2 + 12;
  lines.forEach((ln, i) => g.fillText(ln, W / 2, startY + i * lineH));
  // 발밑 서명
  g.font = `700 24px ${F}`; g.fillStyle = 'rgba(44,34,27,0.42)';
  g.fillText('— 라운지 15 —', W / 2, H - 50);
  if (world.postitTex) world.postitTex.needsUpdate = true;
}

function applyDecorVisibility() {
  if (!world.decorParts) return;
  for (const p of PROPS) {
    const part = p.id === 'light' ? world.decorParts.miniLight : world.decorParts[p.id];
    if (part) part.visible = !!state.props[p.id];
  }
}

function updateDeskPositions() {
  const bx = state.seat !== null ? BOOTH_X[state.seat] : 0;
  world.postitGroup.position.x = bx;
  world.postitGroup.visible = state.seat !== null;
  world.deskDecor.position.x = bx;
  world.deskDecor.visible = state.seat !== null;
  // 별 스티커와 포스트잇은 뒷 칸막이(z=-12.31)에 붙으므로 위치 보정
  world.postitGroup.position.z = -12.31;
  world.deskDecor.position.z = 0;
  if (world.starsGroup) {
    world.starsGroup.position.set(0, 0, -12.31);
  }
  updateLabelVisibility();
}
function updateLabelVisibility() {
  const seatedView = state.mode === 'seated' || state.mode === 'deskZoom';
  const bx = state.seat !== null ? BOOTH_X[state.seat] : 0;
  if (world.seatLabel) {
    world.seatLabel.visible = state.seat !== null && !seatedView;
    if (state.seat !== null) world.seatLabel.position.set(bx, 2.4, -12.05);
  }
  for (let i = 0; i < 7; i++) {
    const lb = world.zoneLabels['booth' + i];
    if (lb) lb.visible = !seatedView;
  }
  if (world.zoneLabels.healing) world.zoneLabels.healing.visible = !seatedView && state.mode !== 'rest';
}

/* ---- 조명 ---- */
function initLights() {
  const hemi = new THREE.HemisphereLight(0xFFF4E0, 0x8F7256, 0.85);
  scene.add(hemi);
  const dir = new THREE.DirectionalLight(0xFFF0D6, 0.85);
  dir.position.set(3, 11, -22);
  dir.target.position.set(0, 0, 2);
  scene.add(dir); scene.add(dir.target);
  const amb = new THREE.AmbientLight(0xFFF4E6, 0.22);
  scene.add(amb);
  const circleLight = new THREE.PointLight(0xFFD3A0, 0.35, 18, 1.4);
  circleLight.position.set(CIRCLE.x, 3.0, CIRCLE.z + 0.4);
  scene.add(circleLight);
  const musicLight = new THREE.PointLight(0xFFC88C, 0.4, 10, 1.5);
  musicLight.position.set(MUSIC.x + 1.0, 2.3, MUSIC.z);
  scene.add(musicLight);
  const boardLight = new THREE.PointLight(0xFFF0D2, 0.35, 10, 1.5);
  boardLight.position.set(BOARD.x - 1.2, 2.9, BOARD.z);
  scene.add(boardLight);

  const spot = new THREE.SpotLight(0xFFD79B, 0, 5.5, 0.7, 0.75, 1.0);
  spot.position.set(0, 1.6, -12.0);
  spot.target.position.set(0, 0.8, -11.85);
  scene.add(spot); scene.add(spot.target);
  world.playerLampSpot = spot;
  // ① 빈자리 안내등: 앉기 전까지 빈 창가 자리의 스탠드를 따뜻하게 비춘다
  const guideSpot = new THREE.SpotLight(0xFFCF94, 0, 5.0, 0.72, 0.8, 1.0);
  guideSpot.position.set(0, 1.5, -12.06);
  guideSpot.target.position.set(0, 0.8, -11.86);
  scene.add(guideSpot); scene.add(guideSpot.target);
  world.guideLampSpot = guideSpot;
  world.lights = { hemi, dir, amb, circleLight, musicLight, boardLight, spot };
}

/* ------------------------------------------------------------------ *
 * 6. 캐릭터 (말랑한 3D 인형 4종)
 * ------------------------------------------------------------------ */
const DOLL_FACES = {};
function buildDoll(typeId) {
  const spec = CHARACTERS.find((c) => c.id === typeId) || CHARACTERS[0];
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);
  const R = 0.42;
  let bodyMat, bodyMesh;
  if (spec.kind === 'drop') {
    bodyMat = new THREE.MeshPhysicalMaterial({
      color: 0x9FD4F4, roughness: 0.08, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.05,
      transparent: true, opacity: 0.86, emissive: 0x4FA6DD, emissiveIntensity: 0.22,
    });
    const pts = [
      [0.0, 0.02], [0.17, 0.045], [0.3, 0.115], [0.39, 0.24], [0.43, 0.42],
      [0.385, 0.58], [0.265, 0.74], [0.12, 0.87], [0.0, 0.96],
    ].map((p) => new THREE.Vector2(p[0], p[1]));
    const geo = new THREE.LatheGeometry(pts, 36);
    bodyMesh = new THREE.Mesh(geo, bodyMat);
    bodyGroup.add(bodyMesh);
    // 속 빛 (굴절 느낌)
    const inner = new THREE.Mesh(new THREE.SphereGeometry(0.27, 20, 16),
      new THREE.MeshBasicMaterial({ color: 0xDCF2FF, transparent: true, opacity: 0.45 }));
    inner.position.y = 0.38; inner.scale.set(1, 1.25, 1); bodyGroup.add(inner);
    // 반짝 구슬
    const bub1 = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 8), new THREE.MeshBasicMaterial({ color: 0xFFFFFF, transparent: true, opacity: 0.8 }));
    bub1.position.set(-0.18, 0.78, 0.12); bodyGroup.add(bub1);
    const bub2 = new THREE.Mesh(new THREE.SphereGeometry(0.024, 8, 8), new THREE.MeshBasicMaterial({ color: 0xFFFFFF, transparent: true, opacity: 0.7 }));
    bub2.position.set(0.16, 0.88, 0.06); bodyGroup.add(bub2);
  } else {
    let map = null;
    if (spec.kind === 'kong') {
      const kt = canvasTex(kongCanvas(), { repeat: [2, 2] });
      map = kt;
    }
    const baseColor = spec.kind === 'kong' ? 0xECD6B4 : (spec.id === 'sprout' ? 0x9BD07E : 0xFFF6E8);
    bodyMat = new THREE.MeshStandardMaterial({ color: map ? 0xFFFFFF : baseColor, map: map || null, roughness: spec.kind === 'kong' ? 1.0 : 0.62, metalness: 0 });
    bodyMesh = new THREE.Mesh(new THREE.SphereGeometry(R, 36, 26), bodyMat);
    bodyMesh.scale.set(1, 0.94, 1);
    bodyMesh.position.y = 0.44;
    bodyGroup.add(bodyMesh);
    // 바닥 말랑한 납작함
    const foot = new THREE.Mesh(new THREE.SphereGeometry(R * 0.78, 24, 14), bodyMat);
    foot.scale.set(1.0, 0.3, 1.0); foot.position.y = 0.12;
    if (map) { foot.visible = false; }
    bodyGroup.add(foot);
  }
  // 얼굴 위치 (종류별)
  const faceZ = spec.kind === 'drop' ? 0.393 : 0.386;
  const eyeY = spec.kind === 'drop' ? 0.51 : 0.53;
  const mouthY = spec.kind === 'drop' ? 0.44 : 0.455;
  const faceZsmall = spec.kind === 'drop' ? 0.36 : 0.365;
  // 팔
  const armMat = bodyMat;
  const arms = [];
  for (const sx of [-1, 1]) {
    const arm = new THREE.Mesh(new THREE.SphereGeometry(0.09, 14, 12), armMat);
    arm.scale.set(0.82, 1.5, 0.82);
    arm.position.set(sx * 0.43, 0.42, 0.02);
    arm.rotation.z = sx * -0.5;
    bodyGroup.add(arm);
    arms.push({ mesh: arm, sx, px: arm.position.x, py: arm.position.y, pz: arm.position.z, rz: arm.rotation.z });
  }
  // 발
  const feet = [];
  if (spec.kind !== 'drop') {
    const footMat = spec.kind === 'kong' ? std(0xC9A87E, 0.95) : std(spec.id === 'sprout' ? 0x84C06A : 0xEFE2CC, 0.7);
    for (const sx of [-1, 1]) {
      const ft = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 10), footMat);
      ft.scale.set(1, 0.62, 1.25);
      ft.position.set(sx * 0.17, 0.06, 0.26);
      bodyGroup.add(ft);
      feet.push({ mesh: ft, px: ft.position.x, py: ft.position.y, pz: ft.position.z });
    }
  }
  // 눈
  const eyes = [];
  for (const sx of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.056, 18, 14), new THREE.MeshStandardMaterial({ color: 0x231913, roughness: 0.18, metalness: 0.05 }));
    eye.position.set(sx * 0.15, eyeY, faceZ);
    bodyGroup.add(eye);
    const hl = new THREE.Mesh(new THREE.SphereGeometry(0.021, 10, 8), new THREE.MeshBasicMaterial({ color: 0xFFFFFF }));
    hl.position.set(sx * 0.15 + 0.02, eyeY + 0.026, faceZ + 0.045);
    bodyGroup.add(hl);
    const hl2 = new THREE.Mesh(new THREE.SphereGeometry(0.010, 8, 6), new THREE.MeshBasicMaterial({ color: 0xFFFFFF }));
    hl2.position.set(sx * 0.15 - 0.024, eyeY - 0.018, faceZ + 0.05);
    bodyGroup.add(hl2);
    eyes.push(eye);
  }
  // 볼터치
  for (const sx of [-1, 1]) {
    const cheek = new THREE.Mesh(new THREE.CircleGeometry(0.06, 18), new THREE.MeshBasicMaterial({ color: 0xFF9DAB, transparent: true, opacity: 0.55, depthWrite: false }));
    cheek.position.set(sx * 0.265, eyeY - 0.105, faceZsmall - 0.02);
    cheek.rotation.y = sx * 0.56;
    bodyGroup.add(cheek);
  }
  // 입
  const mouth = new THREE.Mesh(new THREE.TorusGeometry(0.043, 0.011, 8, 16, Math.PI), new THREE.MeshStandardMaterial({ color: 0x4A3226, roughness: 0.5 }));
  mouth.position.set(0, mouthY, faceZsmall + 0.02);
  mouth.rotation.z = Math.PI;
  bodyGroup.add(mouth);
  // 장식(새싹 / 콩고물 / 물방울)
  const topY = spec.kind === 'drop' ? 0.94 : 0.82;
  if (spec.id === 'mozzi' || spec.id === 'sprout') {
    const grow = spec.id === 'sprout' ? 1.35 : 1.0;
    const stemMat = std(0x5FA85C, 0.7);
    const leafMat = std(spec.id === 'sprout' ? 0x4FAE55 : 0x6CC070, 0.7);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.024, 0.14, 8), stemMat);
    stem.position.y = topY + 0.07; bodyGroup.add(stem);
    for (const sx of [-1, 1]) {
      const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.095, 14, 10), leafMat);
      leaf.scale.set(1.45 * grow, 0.32, 0.72);
      leaf.position.set(sx * 0.09 * grow, topY + 0.155 + (sx > 0 ? 0.02 : 0), 0);
      leaf.rotation.z = sx * 0.52;
      bodyGroup.add(leaf);
    }
    const leaf3 = new THREE.Mesh(new THREE.SphereGeometry(0.07, 12, 10), leafMat);
    leaf3.scale.set(0.6, 1.1, 0.5);
    leaf3.position.set(0, topY + 0.17, -0.02);
    bodyGroup.add(leaf3);
  } else if (spec.id === 'kong') {
    const puffMat = std(0xF3E4C8, 1.0);
    const puff = new THREE.Mesh(new THREE.SphereGeometry(0.115, 18, 14), puffMat);
    puff.scale.set(1, 0.72, 1); puff.position.y = topY + 0.06; bodyGroup.add(puff);
    for (let i = 0; i < 5; i++) {
      const bean = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 8), std(i % 2 ? 0xC9A275 : 0xEBD6B2, 0.95));
      const a = i * 1.26;
      bean.position.set(Math.cos(a) * 0.085, topY + 0.115 + (i % 2) * 0.02, Math.sin(a) * 0.085);
      bodyGroup.add(bean);
    }
  } else {
    const sparkMat = new THREE.MeshBasicMaterial({ color: 0xFFFFFF, transparent: true, opacity: 0.75 });
    const spark = new THREE.Mesh(new THREE.SphereGeometry(0.042, 10, 8), sparkMat);
    spark.position.set(0, topY + 0.05, 0); bodyGroup.add(spark);
  }
  // 그림자
  const shadow = blobShadow(0.56);
  shadow.position.y = 0.018;
  root.add(shadow);

  const doll = {
    id: spec.id, root, bodyGroup, eyes, bodyMat, arms, feet,
    phase: Math.random() * 6.28, nextBlink: 1 + Math.random() * 3, blinkT: 0,
    bowT: 0, isDrop: spec.kind === 'drop',
    rest: { on: false, amt: 0, kind: null, kt: 0, kdur: 0, next: 2.5 + Math.random() * 4.5, leanBack: 0, armsFwd: 0, armsUp: 0, tilt: 0, sleepy: 0, stretch: 1 },
  };
  DOLL_FACES[root.uuid] = doll;
  return doll;
}

/* ② 휴식 마이크로 모션: 모닥불에 손 녹이기 · 기지개 · 살랑 흔들기 · 꾸벅 졸기 */
const REST_IDLES = ['warm', 'stretch', 'sway', 'sleepy'];
function startDollIdle(doll, kind, dur) {
  if (!doll || !doll.rest) return null;
  const R = doll.rest;
  if (!kind) kind = REST_IDLES[Math.floor(Math.random() * REST_IDLES.length)];
  R.kind = kind;
  R.kt = 0;
  R.kdur = dur || (kind === 'warm' ? 3.0 : kind === 'stretch' ? 2.5 : kind === 'sway' ? 2.4 : 2.8);
  return kind;
}
function animateDoll(doll, t, dt, moving, seatedLike) {
  const body = doll.bodyGroup;
  const R = doll.rest || (doll.rest = { on: false, amt: 0, kind: null, kt: 0, kdur: 0, next: 3, leanBack: 0, armsFwd: 0, armsUp: 0, tilt: 0, sleepy: 0, stretch: 1 });
  R.amt = damp(R.amt, R.on ? 1 : 0, R.on ? 7 : 5, dt);
  const a = R.amt;
  // 잔잔한 휴식 마이크로 모션 스케줄
  let leanBack = -0.26 * a, armsFwd = 0, armsUp = 0, tilt = 0, sleepy = 0, stretchY = 1;
  if (R.on && a > 0.6) {
    if (!R.kind) {
      R.next -= dt;
      if (R.next <= 0) startDollIdle(doll, null);
    }
    if (R.kind) {
      R.kt += dt;
      const p = clamp(R.kt / R.kdur, 0, 1);
      const e = Math.sin(Math.PI * p);
      if (R.kind === 'warm') { leanBack += 0.17 * e; armsFwd = e; }
      else if (R.kind === 'stretch') { leanBack -= 0.10 * e; armsUp = e; stretchY = 1 + 0.13 * e; }
      else if (R.kind === 'sway') { tilt = Math.sin(p * Math.PI * 3) * 0.11 * e; }
      else if (R.kind === 'sleepy') { leanBack += 0.10 * e; sleepy = e; }
      if (R.kt >= R.kdur) { R.kind = null; R.next = 4.0 + Math.random() * 5.0; }
    }
  }
  R.leanBack = leanBack; R.armsFwd = armsFwd; R.armsUp = armsUp; R.tilt = tilt; R.sleepy = sleepy; R.stretch = stretchY;
  // 호흡 (+ 빈백에 앉으면 살짝 눌리고 말랑하게 퍼진 몸)
  const br = 1 + Math.sin(t * 1.25 + doll.phase) * 0.018;
  const flat = 1 - 0.055 * a;
  body.scale.set((1 / Math.sqrt(br)) * (1 + 0.05 * a * stretchY), br * flat * stretchY, (1 / Math.sqrt(br)) * (1 + 0.05 * a * stretchY));
  // 깜빡임
  doll.nextBlink -= dt;
  if (doll.nextBlink <= 0) { doll.blinkT = 0.14; doll.nextBlink = 2.2 + Math.random() * 3; }
  let eyeS = 1;
  if (doll.blinkT > 0) { doll.blinkT -= dt; eyeS = 0.08 + 0.92 * Math.abs(Math.sin((doll.blinkT / 0.14) * Math.PI)); }
  if (sleepy > 0.001) eyeS *= (1 - 0.78 * sleepy);
  for (const e of doll.eyes) e.scale.y = eyeS;
  // 꾸벅 인사
  let bow = 0;
  if (doll.bowT > 0) {
    doll.bowT -= dt;
    const p = clamp(1 - doll.bowT / 0.95, 0, 1);
    bow = 0.62 * Math.sin(Math.PI * p);
  }
  body.rotation.x = bow + leanBack;
  // 걷기 바운스
  if (moving) {
    body.position.y = Math.abs(Math.sin(t * 9 + doll.phase)) * 0.075;
    body.rotation.z = Math.sin(t * 9 + doll.phase) * 0.035;
  } else {
    body.position.y *= 0.82;
    body.rotation.z *= 0.82;
  }
  if (a > 0.001) {
    body.position.y += -0.055 * a + Math.sin(t * 1.25 + doll.phase) * 0.012 * a;
    body.rotation.z += tilt;
  }
  // 팔 · 발: 휴식 자세(빈백에 기대기 · 손 녹이기 · 기지개)
  if (doll.arms) {
    for (const ar of doll.arms) {
      const m = ar.mesh;
      m.position.set(ar.px, ar.py, ar.pz);
      m.rotation.set(0, 0, ar.rz);
      if (a > 0.01) {
        if (armsFwd > 0.001) {
          m.rotation.x = -1.18 * armsFwd * a;
          m.position.z = ar.pz + 0.15 * armsFwd * a;
          m.position.y = ar.py + 0.09 * armsFwd * a;
        }
        if (armsUp > 0.001) {
          m.rotation.z = ar.sx * -(0.5 + 1.25 * armsUp * a);
          m.position.y = ar.py + 0.20 * armsUp * a;
          m.position.x = ar.px + ar.sx * 0.08 * armsUp * a;
        }
        if (sleepy > 0.001) m.rotation.x = -0.35 * sleepy * a;
      }
    }
  }
  if (doll.feet && a > 0.001) {
    for (const ft of doll.feet) {
      ft.mesh.position.set(ft.px, ft.py, ft.pz + 0.13 * a * (0.85 + 0.15 * stretchY));
    }
  }
}

/* ---- 플레이어 ---- */
let playerDoll = null;
const player = {
  pos: new THREE.Vector3(0, 0, 11.0),
  ry: Math.PI,
  targetRy: Math.PI,
  moving: false,
  path: [],
  pending: null,
  speed: 3.3,
  label: null,
};
function initPlayerAndFriends() {
  rebuildPlayerDoll();
  initDemoFriends();
  refreshLabels();
}
function rebuildPlayerDoll() {
  if (playerDoll) {
    scene.remove(playerDoll.root);
    playerDoll = null;
  }
  playerDoll = buildDoll(state.character);
  playerDoll.root.position.set(player.pos.x, 0, player.pos.z);
  playerDoll.root.rotation.y = player.ry;
  scene.add(playerDoll.root);
  if (player.label) { scene.remove(player.label); }
  player.label = makeSprite(labelCanvas('나 · ' + shortCharName(), { fs: 28, bg: 'rgba(44,34,27,0.88)', fg: '#FFF3D9', border: 'rgba(231,179,106,0.7)', w: 320, h: 84 }), 1.15, 0.30);
  scene.add(player.label);
  refreshLabels();
}
function shortCharName() {
  const c = CHARACTERS.find((x) => x.id === state.character) || CHARACTERS[0];
  return state.nickname ? (state.nickname + ' · ' + c.short) : c.short;
}
function refreshLabels() {
  if (!player.label) return;
  const c = makeCanvas(384, 84), g = c.getContext('2d');
  const text = '나 · ' + shortCharName();
  const font = '800 30px "Noto Sans CJK KR","Noto Sans KR",sans-serif';
  g.font = font;
  const tw = Math.min(384 - 36, g.measureText(text).width) + 36;
  roundRect(g, (384 - tw) / 2, 10, tw, 64, 32);
  g.fillStyle = 'rgba(44,34,27,0.9)'; g.fill();
  g.strokeStyle = 'rgba(231,179,106,0.75)'; g.lineWidth = 3;
  roundRect(g, (384 - tw) / 2 + 2, 12, tw - 4, 60, 30); g.stroke();
  g.fillStyle = '#FFF3D9'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(text, 192, 44);
  player.label.material.map.dispose();
  player.label.material.map = new THREE.CanvasTexture(c);
  player.label.material.map.encoding = THREE.sRGBEncoding;
  player.label.material.map.anisotropy = MAX_ANISO;
  player.label.material.needsUpdate = true;
}

/* ---- 체험용 친구 3명 ---- */
const friends = [];
function initDemoFriends() {
  friends.length = 0;
  const assign = assignFriendBooths();
  const types = CHARACTERS.filter((c) => c.id !== state.character).slice(0, 3).map((c) => c.id);
  const cushionIdx = [0, 3, 6];
  for (let i = 0; i < 3; i++) {
    const doll = buildDoll(types[i]);
    scene.add(doll.root);
    const label = makeSprite(labelCanvas('체험용 친구', { fs: 26, bg: 'rgba(245,228,199,0.95)', fg: '#5A3A18', border: 'rgba(200,138,62,0.85)', w: 300, h: 80 }), 1.05, 0.28);
    doll.root.add(label);
    doll.label = label;
    const f = {
      doll, booth: assign[i], cushion: cushionIdx[i], state: 'seat', path: [], speed: 1.55, ry: Math.PI,
      pos: new THREE.Vector3(BOOTH_X[assign[i]], 0, SEAT_Z), targetRy: Math.PI,
    };
    doll.root.position.set(f.pos.x, SEAT_Y, f.pos.z);
    doll.root.rotation.y = Math.PI;
    friends.push(f);
  }
  syncFriendsToRhythm(true);
}
function assignFriendBooths() {
  const pool = [0, 1, 2, 3, 4, 5, 6].filter((i) => i !== state.seat);
  return [pool[1], pool[3], pool[5]];
}
function syncFriendDolls() {
  // 플레이어 캐릭터가 바뀌면 친구들도 겹치지 않게 재구성
  friends.forEach((f) => { if (f.doll) scene.remove(f.doll.root); });
  friends.length = 0;
  initDemoFriends();
}
function reassignFriendsIfConflict() {
  friends.forEach((f, idx) => {
    if (f.booth === state.seat) {
      const used = new Set(friends.map((x) => x.booth)); used.add(state.seat);
      const free = [0, 1, 2, 3, 4, 5, 6].find((i) => !used.has(i));
      if (free !== undefined) { f.booth = free; if (f.state === 'seat') { f.pos.set(BOOTH_X[free], 0, SEAT_Z); f.doll.root.position.set(f.pos.x, SEAT_Y, f.pos.z); } }
    }
  });
}
function friendSeatedAt(i) { return friends.some((f) => f.booth === i); }

function friendPathToCushion(f) {
  const c = cushionPos(f.cushion);
  const bx = BOOTH_X[f.booth];
  const out = { x: CIRCLE.x + Math.sin(c.a) * (CIRCLE.r + 0.9), z: CIRCLE.z + Math.cos(c.a) * (CIRCLE.r + 0.9) };
  const mid = { x: (bx * 0.25 + out.x * 0.75), z: -8.0 };
  return [{ x: bx * 0.8, z: -8.4 }, { x: out.x, z: out.z }, { x: c.x, z: c.z }];
}
function friendPathToDesk(f) {
  const bx = BOOTH_X[f.booth];
  const c = cushionPos(f.cushion);
  const out = { x: CIRCLE.x + Math.sin(c.a) * (CIRCLE.r + 0.9), z: CIRCLE.z + Math.cos(c.a) * (CIRCLE.r + 0.9) };
  return [{ x: out.x, z: out.z }, { x: bx * 0.8, z: -8.4 }, { x: bx, z: SEAT_Z }];
}
function syncFriendsToRhythm(instant) {
  const info = rhythmInfo();
  friends.forEach((f) => {
    if (instant) {
      if (info.isFocus) {
        f.state = 'seat'; f.path = [];
        f.pos.set(BOOTH_X[f.booth], 0, SEAT_Z); f.ry = Math.PI; f.targetRy = Math.PI;
      } else {
        const c = cushionPos(f.cushion);
        f.state = 'rest'; f.path = [];
        f.pos.set(c.x, 0, c.z); f.ry = c.ry; f.targetRy = c.ry;
      }
    } else {
      if (info.isFocus && f.state !== 'seat' && f.state !== 'toDesk') {
        f.state = 'toDesk'; f.path = friendPathToDesk(f);
      } else if (!info.isFocus && f.state !== 'rest' && f.state !== 'toCircle') {
        f.state = 'toCircle'; f.path = friendPathToCushion(f);
      }
    }
  });
}
function updateFriends(dt, t) {
  for (const f of friends) {
    let moving = false;
    if (f.path.length) {
      moving = true;
      const wp = f.path[0];
      const dx = wp.x - f.pos.x, dz = wp.z - f.pos.z;
      const d = Math.hypot(dx, dz);
      const step = f.speed * dt;
      if (d <= step) {
        f.pos.x = wp.x; f.pos.z = wp.z; f.path.shift();
        if (!f.path.length) {
          if (f.state === 'toCircle') { f.state = 'rest'; }
          else if (f.state === 'toDesk') { f.state = 'seat'; }
        }
      } else {
        f.pos.x += (dx / d) * step; f.pos.z += (dz / d) * step;
        f.targetRy = Math.atan2(dx, dz);
      }
    }
    // 도착지 바라보기
    if (!f.path.length && f.state === 'rest') {
      const c = cushionPos(f.cushion); f.targetRy = c.ry;
    } else if (!f.path.length && f.state === 'seat') {
      f.targetRy = Math.PI;
    }
    let dr = f.targetRy - f.ry;
    while (dr > Math.PI) dr -= Math.PI * 2;
    while (dr < -Math.PI) dr += Math.PI * 2;
    f.ry += dr * Math.min(1, dt * 8);
    const onCushion = f.state === 'rest';
    const onSeat = f.state === 'seat' || f.state === 'toDesk';
    // 목적지에 따라 y 보간 (빈백에 앉으면 푹 꺼진 만큼 조금 더 내려앉는다)
    const fSq = world.cushionSquish[f.cushion] ? clamp(world.cushionSquish[f.cushion].x, 0, 1.2) : 0;
    const targetY = moving ? 0 : (f.state === 'rest' ? 0.30 + 0.06 * fSq : SEAT_Y);
    f.doll.root.position.x = f.pos.x;
    f.doll.root.position.z = f.pos.z;
    f.doll.root.position.y = damp(f.doll.root.position.y, targetY, 10, dt);
    f.doll.root.rotation.y = f.ry;
    f.doll.rest.on = onCushion && !moving;
    animateDoll(f.doll, t, dt, moving, onCushion || onSeat);
    // 라벨은 항상 머리 위
    if (f.doll.label) f.doll.label.position.set(0, 1.5 - f.doll.bodyGroup.position.y, 0);
  }
}

/* ------------------------------------------------------------------ *
 * 7. 카메라 · 입력 · 이동
 * ------------------------------------------------------------------ */
const orbit = { theta: 0, phi: 1.1, radius: 7.6, lift: 0 };
const orbitT = { theta: 0, phi: 1.1, radius: 7.6, lift: 0 };
const ORBIT_LIFT_MAX = 7.0;        // 위로 드래그하면 천장 스카이라이트를 올려다보는 높이
const ORBIT_LIFT_PER_RAD = 5.6;
const SEAT_LIFT_MAX = 6.0;         // 앉아서 위로 드래그 → 창 위쪽·천장 올려다보기
const camState = {
  pos: new THREE.Vector3(0, 3.0, 18),
  look: new THREE.Vector3(0, 1.1, 10),
  desiredPos: new THREE.Vector3(0, 3, 18),
  desiredLook: new THREE.Vector3(0, 1.1, 10),
};
let orbitDragging = false;

function setCameraPreset() {
  orbitT.lift = 0;
  if (state.mode === 'walk') {
    orbitT.theta = 0; orbitT.phi = 1.05; orbitT.radius = 7.4;
  } else if (state.mode === 'rest') {
    const c = state.cushion !== null ? cushionPos(state.cushion) : { a: 0 };
    orbitT.theta = c.a; orbitT.phi = 1.13; orbitT.radius = 6.0;
  } else if (state.mode === 'seated' || state.mode === 'deskZoom') {
    orbitT.theta = 0; orbitT.phi = 1.1; orbitT.radius = 4;
  }
}
/* ⑤ 불멍 모드 카메라: 빈백에 앉은 자리(a) 반대편, 모닥불을 살짝 옆에 두고 바라보는 포근한 앵글 */
function fireGazeCamPose() {
  const idx = state.cushion !== null ? state.cushion : 0;
  const c = cushionPos(idx);
  const ang = c.a + Math.PI + 0.36;
  const rad = 3.3;
  return {
    pos: { x: CIRCLE.x + Math.sin(ang) * rad, y: 1.24, z: CIRCLE.z + Math.cos(ang) * rad },
    look: { x: c.x * 0.40, y: 0.56, z: CIRCLE.z + (c.z - CIRCLE.z) * 0.40 },
  };
}
function computeDesiredCamera() {
  const px = player.pos.x, pz = player.pos.z;
  if (state.fireGaze) {
    // ⑤ 불멍 모드: 모닥불을 중심으로 빙 돌아 들어가는 부드러운 궤도 글라이드
    const gp = fireGazeCamPose();
    if (gazeGlide.on) {
      const f = gazeGlide.from;
      const r0 = Math.hypot(f.x - CIRCLE.x, f.z - CIRCLE.z), r1 = Math.hypot(gp.pos.x - CIRCLE.x, gp.pos.z - CIRCLE.z);
      const th0 = Math.atan2(f.x - CIRCLE.x, f.z - CIRCLE.z), th1 = Math.atan2(gp.pos.x - CIRCLE.x, gp.pos.z - CIRCLE.z);
      let dth = th1 - th0;
      while (dth > Math.PI) dth -= Math.PI * 2;
      while (dth < -Math.PI) dth += Math.PI * 2;
      const k = clamp(gazeGlide.t / gazeGlide.dur, 0, 1);
      const e = k * k * (3 - 2 * k);
      const r = lerp(r0, r1, e), th = th0 + dth * e;
      camState.desiredPos.set(CIRCLE.x + Math.sin(th) * r, lerp(f.y, gp.pos.y, e), CIRCLE.z + Math.cos(th) * r);
      camState.desiredLook.set(lerp(f.lx, gp.look.x, e), lerp(f.ly, gp.look.y, e), lerp(f.lz, gp.look.z, e));
      return;
    }
    camState.desiredPos.set(gp.pos.x, gp.pos.y, gp.pos.z);
    camState.desiredLook.set(gp.look.x, gp.look.y, gp.look.z);
    return;
  }
  if (state.mode === 'seated') {
    const bx = state.seat !== null ? BOOTH_X[state.seat] : 0;
    camState.desiredPos.set(bx + 0.82, 2.15, -5.9);
    // 위로 드래그하면 시선이 천장으로 올라간다
    camState.desiredLook.set(bx - 0.14, 2.2 + orbit.lift * 0.55, -12.6);
  } else if (state.mode === 'deskZoom') {
    const bx = state.seat !== null ? BOOTH_X[state.seat] : 0;
    camState.desiredPos.set(bx + 0.55, 1.58, -9.95);
    camState.desiredLook.set(bx + 0.0, 1.22 + orbit.lift * 0.5, -12.28);
  } else {
    const lookH = state.mode === 'rest' ? 1.0 : 1.15;
    const lx = px, ly = lookH, lz = pz;
    const sp = Math.sin(orbit.phi), cp = Math.cos(orbit.phi);
    // 방 밖으로 나가지 않도록 현재 방향에서 가능한 최대 거리
    let rmax = 40;
    const dxu = sp * Math.sin(orbit.theta), dzu = sp * Math.cos(orbit.theta), dyu = cp;
    if (dxu > 1e-4) rmax = Math.min(rmax, (12.35 - lx) / dxu); else if (dxu < -1e-4) rmax = Math.min(rmax, (-12.35 - lx) / dxu);
    if (dzu > 1e-4) rmax = Math.min(rmax, (15.0 - lz) / dzu); else if (dzu < -1e-4) rmax = Math.min(rmax, (-12.6 - lz) / dzu);
    if (dyu > 1e-4) rmax = Math.min(rmax, (8.5 - ly) / dyu); else if (dyu < -1e-4) rmax = Math.min(rmax, (0.6 - ly) / dyu);
    const r = Math.max(1.2, Math.min(orbit.radius, rmax));
    const cx = lx + r * dxu;
    const cy = ly + r * dyu;
    const cz = lz + r * dzu;
    camState.desiredPos.set(cx, cy, cz);
    // 위로 당기면(드래그) 시선만 천장 스카이라이트로 올라간다 (카메라 궤도는 그대로)
    camState.desiredLook.set(lx, ly + orbit.lift, lz);
  }
}

function setupInput() {
  canvas = $('#glcanvas');
  // ---- 궤도 회전 & 탭 ----
  let drag = null;
  canvas.addEventListener('pointerdown', (e) => {
    if (state.fireGaze) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    drag = { id: e.pointerId, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, moved: false };
    try { canvas.setPointerCapture(e.pointerId); } catch (err) {}
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    drag.x = e.clientX; drag.y = e.clientY;
    if (Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) > 7) drag.moved = true;
    if (drag.moved && (state.mode === 'walk' || state.mode === 'rest')) {
        orbitT.theta -= dx * 0.0056;
        const dphi = -dy * 0.0042;
        if (dphi > 0) {
          // 위로 드래그: 먼저 카메라를 수평(phi 1.42)까지 내렸다가, 더 당기면 시선을 천장으로 올린다
          const room = 1.42 - orbitT.phi;
          const used = Math.min(room, dphi);
          orbitT.phi = Math.min(1.42, orbitT.phi + used);
          orbitT.lift = clamp(orbitT.lift + (dphi - used) * ORBIT_LIFT_PER_RAD, 0, ORBIT_LIFT_MAX);
        } else if (dphi < 0) {
          // 아래로 드래그: 먼저 올린 시선을 내리고, 그 다음 카메라를 올린다
          let rest = -dphi;
          const lower = Math.min(rest, orbitT.lift / ORBIT_LIFT_PER_RAD);
          orbitT.lift = Math.max(0, orbitT.lift - lower * ORBIT_LIFT_PER_RAD);
          rest -= lower;
          if (rest > 0) orbitT.phi = clamp(orbitT.phi - rest, 0.45, 1.42);
        }
      } else if (drag.moved && (state.mode === 'seated' || state.mode === 'deskZoom')) {
        // 앉은 자리에서도 위로 살짝 드래그하면 창 위쪽·유리 천장을 올려다볼 수 있다
        orbitT.lift = clamp(orbitT.lift - dy * 0.028, 0, SEAT_LIFT_MAX);
      }
  });
  const endDrag = (e) => {
    if (!drag || (e && e.pointerId !== drag.id)) return;
    const moved = drag.moved; drag = null;
    if (!moved && e && e.type === 'pointerup') handleTap(e.clientX, e.clientY);
  };
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);
  canvas.addEventListener('wheel', (e) => {
    if (state.mode === 'seated' || state.mode === 'deskZoom') return;
    e.preventDefault();
    orbitT.radius = clamp(orbitT.radius + e.deltaY * 0.004, 3.4, 12.5);
  }, { passive: false });

  // ---- 조이스틱 ----
  const joyEl = $('#joystick'), knob = $('#joyKnob');
  const joy = { active: false, id: null, x: 0, y: 0 };
  const JOY_R = 36;
  function joyMove(e) {
    const r = joyEl.getBoundingClientRect();
    const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    let dx = e.clientX - cx, dy = e.clientY - cy;
    const d = Math.hypot(dx, dy);
    if (d > JOY_R) { dx = (dx / d) * JOY_R; dy = (dy / d) * JOY_R; }
    knob.style.transform = `translate(${dx}px, ${dy}px)`;
    joy.x = dx / JOY_R; joy.y = dy / JOY_R;
    window.__joyState = joy;
  }
  joyEl.addEventListener('pointerdown', (e) => {
    if (state.mode !== 'walk' || state.focusMode) return;
    e.preventDefault();
    joy.active = true; joy.id = e.pointerId;
    try { joyEl.setPointerCapture(e.pointerId); } catch (err) {}
    joyMove(e);
  });
  joyEl.addEventListener('pointermove', (e) => { if (joy.active && e.pointerId === joy.id) joyMove(e); });
  const joyEnd = (e) => {
    if (!joy.active || (e && e.pointerId !== joy.id)) return;
    joy.active = false; joy.id = null; joy.x = 0; joy.y = 0;
    knob.style.transform = 'translate(0px, 0px)';
  };
  joyEl.addEventListener('pointerup', joyEnd);
  joyEl.addEventListener('pointercancel', joyEnd);
  window.__joyState = joy;

  window.addEventListener('keydown', (e) => {
    if (state.fireGaze) {
      if (e.key === 'Escape') exitFireGaze();
      return;
    }
    if (anySheetOpen()) return;
    if (e.key === 'Escape') {
      if (openSheetId) closeSheet(openSheetId);
      else if (state.focusMode) toggleFocusMode(false);
      return;
    }
    if (state.mode !== 'walk') return;
    const k = e.key.toLowerCase();
    let dx = 0, dz = 0;
    if (k === 'w' || k === 'arrowup') dz = -1;
    else if (k === 's' || k === 'arrowdown') dz = 1;
    else if (k === 'a' || k === 'arrowleft') dx = -1;
    else if (k === 'd' || k === 'arrowright') dx = 1;
    if (dx || dz) {
      interruptCinematic();
      const camDir = new THREE.Vector3(); camera.getWorldDirection(camDir); camDir.y = 0; camDir.normalize();
      const right = new THREE.Vector3().crossVectors(camDir, new THREE.Vector3(0, 1, 0)).normalize();
      const mvx = camDir.x * -dz + right.x * dx, mvz = camDir.z * -dz + right.z * dx;
      const n = Math.hypot(mvx, mvz) || 1;
      player.path = [];
      player.pending = null;
      const nx = clamp(player.pos.x + (mvx / n) * 0.9, BOUNDS.minX, BOUNDS.maxX);
      const nz = clamp(player.pos.z + (mvz / n) * 0.9, BOUNDS.minZ, BOUNDS.maxZ);
      player.pos.x = nx; player.pos.z = nz;
      resolveCollisions(player.pos);
      player.targetRy = Math.atan2(mvx, mvz);
    }
  });
  window.addEventListener('resize', onResize);
}

function handleTap(cx, cy) {
  if (state.fireGaze) return;
  if (anySheetOpen() || state.focusMode) return;
  /* '기다리는 모찌' ③ 책상 위 선물 상자·코코아·편지 탭 → 오늘의 편지 모달 */
  if (window.LoungeWaiting && window.LoungeWaiting.tapCheck && window.LoungeWaiting.tapCheck(cx, cy)) return;
  if (state.mode === 'seated') {
    // 앉은 화면에서 책상을 탭하면 확대
    const rect = canvas.getBoundingClientRect();
    ndc.set(((cx - rect.left) / rect.width) * 2 - 1, -((cy - rect.top) / rect.height) * 2 + 1);
    raycaster.setFromCamera(ndc, camera);
    const hits = raycaster.intersectObjects(interactables, false);
    if (hits.length && hits[0].object.userData.type === 'booth' && hits[0].object.userData.index === state.seat) {
      enterDeskZoom();
    }
    return;
  }
  if (state.mode === 'deskZoom') return;
  const rect = canvas.getBoundingClientRect();
  ndc.set(((cx - rect.left) / rect.width) * 2 - 1, -((cy - rect.top) / rect.height) * 2 + 1);
  raycaster.setFromCamera(ndc, camera);
  const hits = raycaster.intersectObjects(interactables, false);
  if (hits.length) {
    const ud = hits[0].object.userData;
    if (ud.type === 'booth') return tapBooth(ud.index);
    if (ud.type === 'cushion') return tapCushion(ud.index);
    if (ud.type === 'board') return handleGoChip('board');
    if (ud.type === 'music') return handleGoChip('music');
  }
  const fhit = raycaster.intersectObject(floorMesh, false);
  if (fhit.length) {
    const p = fhit[0].point;
    walkTo(p.x, p.z);
  }
}

/* ---- 경로 계획(테이블 우회) ---- */
function segRectHit(ax, az, bx, bz, r) {
  let t0 = 0, t1 = 1;
  const dx = bx - ax, dz = bz - az;
  const p = [-dx, dx, -dz, dz];
  const q = [ax - r.minX, r.maxX - ax, az - r.minZ, r.maxZ - az];
  for (let i = 0; i < 4; i++) {
    if (p[i] === 0) { if (q[i] < 0) return false; }
    else {
      const t = q[i] / p[i];
      if (p[i] < 0) { if (t > t1) return false; if (t > t0) t0 = t; }
      else { if (t < t0) return false; if (t < t1) t1 = t; }
    }
  }
  return t0 <= t1;
}
function planPath(ax, az, bx, bz) {
  const pad = 0.62;
  const R = { minX: TABLE_BLOCK.minX - pad, maxX: TABLE_BLOCK.maxX + pad, minZ: TABLE_BLOCK.minZ - pad, maxZ: TABLE_BLOCK.maxZ + pad };
  const R2 = { minX: R.minX + 0.08, maxX: R.maxX - 0.08, minZ: R.minZ + 0.08, maxZ: R.maxZ - 0.08 };
  if (!segRectHit(ax, az, bx, bz, R2)) return [{ x: bx, z: bz }];
  const corners = [
    { x: R.minX, z: R.minZ }, { x: R.maxX, z: R.minZ }, { x: R.minX, z: R.maxZ }, { x: R.maxX, z: R.maxZ },
  ];
  let best = null;
  for (const c1 of corners) for (const c2 of corners) {
    if (c1 === c2) continue;
    if (segRectHit(ax, az, c1.x, c1.z, R2)) continue;
    if (segRectHit(c1.x, c1.z, c2.x, c2.z, R2)) continue;
    if (segRectHit(c2.x, c2.z, bx, bz, R2)) continue;
    const len = Math.hypot(ax - c1.x, az - c1.z) + Math.hypot(c1.x - c2.x, c1.z - c2.z) + Math.hypot(bx - c2.x, bz - c2.z);
    if (!best || len < best.len) best = { len, pts: [c1, c2] };
  }
  if (best) return best.pts.concat([{ x: bx, z: bz }]);
  return [{ x: bx, z: bz }];
}
function clampWalkTarget(x, z) {
  const R = { minX: TABLE_BLOCK.minX - 0.5, maxX: TABLE_BLOCK.maxX + 0.5, minZ: TABLE_BLOCK.minZ - 0.5, maxZ: TABLE_BLOCK.maxZ + 0.5 };
  if (x > R.minX && x < R.maxX && z > R.minZ && z < R.maxZ) {
    const d = [x - R.minX, R.maxX - x, z - R.minZ, R.maxZ - z];
    const m = Math.min(...d);
    if (m === d[0]) x = R.minX; else if (m === d[1]) x = R.maxX; else if (m === d[2]) z = R.minZ; else z = R.maxZ;
  }
  return { x: clamp(x, BOUNDS.minX, BOUNDS.maxX), z: clamp(z, BOUNDS.minZ, BOUNDS.maxZ) };
}
function walkTo(x, z, pending, speedBoost) {
  if (state.mode !== 'walk') return;
  const t = clampWalkTarget(x, z);
  const pts = planPath(player.pos.x, player.pos.z, t.x, t.z);
  player.path = pts; player.pending = pending || null;
}
function resolveCollisions(p) {
  for (const c of colliders) {
    const dx = p.x - c.x, dz = p.z - c.z;
    const d = Math.hypot(dx, dz);
    const min = c.r + 0.34;
    if (d < min && d > 1e-4) { const k = (min - d) / d; p.x += dx * k; p.z += dz * k; }
  }
  const pad = 0.3, r = TABLE_BLOCK;
  if (p.x > r.minX - pad && p.x < r.maxX + pad && p.z > r.minZ - pad && p.z < r.maxZ + pad) {
    const dl = p.x - (r.minX - pad), drr = (r.maxX + pad) - p.x, dn = p.z - (r.minZ - pad), df = (r.maxZ + pad) - p.z;
    const m = Math.min(dl, drr, dn, df);
    if (m === dl) p.x = r.minX - pad; else if (m === drr) p.x = r.maxX + pad; else if (m === dn) p.z = r.minZ - pad; else p.z = r.maxZ + pad;
  }
  p.x = clamp(p.x, BOUNDS.minX, BOUNDS.maxX);
  p.z = clamp(p.z, BOUNDS.minZ, BOUNDS.maxZ);
}
function updatePlayerMovement(dt) {
  if (state.mode !== 'walk') { player.moving = false; return; }
  let movedX = 0, movedZ = 0;
  const joy = window.__joyState;
  const joyMag = joy && joy.active ? Math.hypot(joy.x, joy.y) : 0;
  if (joyMag > 0.16) {
    player.path = []; player.pending = null;
    const camDir = new THREE.Vector3(); camera.getWorldDirection(camDir); camDir.y = 0; camDir.normalize();
    const right = new THREE.Vector3().crossVectors(camDir, new THREE.Vector3(0, 1, 0)).normalize();
    const k = clamp(joyMag, 0, 1);
    const dx = (camDir.x * -joy.y + right.x * joy.x);
    const dz = (camDir.z * -joy.y + right.z * joy.x);
    const n = Math.hypot(dx, dz) || 1;
    movedX = (dx / n) * player.speed * k * dt;
    movedZ = (dz / n) * player.speed * k * dt;
    player.pos.x += movedX; player.pos.z += movedZ;
    resolveCollisions(player.pos);
    player.targetRy = Math.atan2(dx, dz);
  } else if (player.path.length) {
    const wp = player.path[0];
    const dx = wp.x - player.pos.x, dz = wp.z - player.pos.z;
    const d = Math.hypot(dx, dz);
    const step = player.speed * dt;
    if (d <= Math.max(step, 0.06)) {
      player.pos.x = wp.x; player.pos.z = wp.z;
      player.path.shift();
      if (!player.path.length) {
        const pend = player.pending; player.pending = null;
        if (pend) runPending(pend);
        if (state.mode !== 'walk') { player.moving = false; return; }
      }
    } else {
      player.pos.x += (dx / d) * Math.min(step, d);
      player.pos.z += (dz / d) * Math.min(step, d);
      player.targetRy = Math.atan2(dx, dz);
    }
    resolveCollisions(player.pos);
    movedX = 1;
  }
  player.moving = !!player.path.length || joyMag > 0.16;
  // 회전 보간
  let dr = player.targetRy - player.ry;
  while (dr > Math.PI) dr -= Math.PI * 2;
  while (dr < -Math.PI) dr += Math.PI * 2;
  player.ry += dr * Math.min(1, dt * 10);
}

function runPending(pend) {
  if (pend.type === 'sitSeat') {
    sitAt(pend.index);
  } else if (pend.type === 'sitCushion') {
    sitCushion(pend.index);
  } else if (pend.type === 'openLesson') {
    openLessonModal();
  } else if (pend.type === 'openMusic') {
    openSheet('musicSheet');
  }
}

/* ---- 장소 칩 ---- */
function handleGoChip(go) {
  interruptCinematic();
  if (state.mode === 'seated' || state.mode === 'deskZoom') {
    standUp();
    return;
  }
  if (state.mode === 'rest') { standFromCushion(); }
  if (go === 'entrance') {
    walkTo(0, 12.6); showToast('입구로 걸어가요');
  } else if (go === 'circle') {
    walkTo(CIRCLE.x, CIRCLE.z + 1.6); showToast('힐링 서클로 걸어가요');
  } else if (go === 'seat') {
    let idx = state.seat;
    if (idx === null) {
      idx = [3, 2, 4, 1, 5, 0, 6].find((i) => !friendSeatedAt(i));
      if (idx === undefined) idx = 3;
    }
    if (friendSeatedAt(idx)) {
      const free = [0, 1, 2, 3, 4, 5, 6].find((i) => !friendSeatedAt(i));
      if (free !== undefined) idx = free;
      else { showToast('지금은 빈자리가 없어요. 잠시 뒤 다시 오세요'); return; }
    }
    walkTo(BOOTH_X[idx], -9.95, { type: 'sitSeat', index: idx });
    showToast(state.seat === null ? '내 자리를 정하러 걸어가요' : '내 자리로 걸어가요');
  } else if (go === 'board') {
    walkTo(BOARD.x - 2.2, BOARD.z, { type: 'openLesson' });
    showToast('수업 보드로 걸어가요');
  } else if (go === 'music') {
    walkTo(MUSIC.x + 2.2, MUSIC.z, { type: 'openMusic' });
    showToast('음악 코너로 걸어가요');
  }
}
function tapBooth(i) {
  if (state.mode === 'seated' || state.mode === 'deskZoom') return;
  if (state.mode === 'rest') standFromCushion();
  if (friendSeatedAt(i)) {
    showToast(`창가 ${i + 1}번은 체험용 친구가 공부 중이에요. 다른 빈자리를 골라 보세요`);
    return;
  }
  walkTo(BOOTH_X[i], -9.95, { type: 'sitSeat', index: i });
  showToast(`창가 ${i + 1}번 자리로 걸어가요`);
}
function cushionTakenByFriend(i) { return friends.some((f) => f.cushion === i); }
function freeCushionFor(i) {
  if (!cushionTakenByFriend(i)) return i;
  for (let d = 1; d < 8; d++) {
    const a = (i + d) % 8, b = (i - d + 8) % 8;
    if (!cushionTakenByFriend(a)) return a;
    if (!cushionTakenByFriend(b)) return b;
  }
  return i;
}
function tapCushion(i) {
  if (state.mode === 'seated' || state.mode === 'deskZoom') return;
  if (state.mode === 'rest') standFromCushion();
  const want = i;
  i = freeCushionFor(i);   // 체험용 친구가 앉는 빈백(0·3·6)이면 겹치지 않게 옆 빈백으로 안내
  const c = cushionPos(i);
  const out = 1.15;
  walkTo(c.x + Math.sin(c.a) * out, c.z + Math.cos(c.a) * out, { type: 'sitCushion', index: i });
  showToast(want !== i ? '친구가 앉은 빈백 옆으로 안내할게요' : '빈백으로 걸어가요');
}

/* ---- 앉기 / 일어서기 ---- */
function sitAt(i) {
  if (friendSeatedAt(i)) { showToast('체험용 친구의 자리예요'); return; }
  state.seat = i; save('seat', i);
  state.mode = 'seated';
  state.cushion = null;
  player.path = []; player.pending = null;
  player.pos.set(BOOTH_X[i], 0, SEAT_Z);
  player.ry = Math.PI; player.targetRy = Math.PI;
  updateDeskPositions();
  applyDecorVisibility();
  updateLampStates();
  setCameraPreset();
  renderBottombar();
  showToast(`창가 ${i + 1}번 자리에 앉았어요 · 스탠드 켜짐`);
  // ② 앉으면 바로 ‘오늘의 한 판’ 카드 (한 번 앉은 세션당 1회)
  maybeAutoOpenLesson();
}
function standUp() {
  const i = state.seat !== null ? state.seat : 3;
  sitPrompted = false;
  state.mode = 'walk';
  state.focusMode = false;
  document.body.classList.remove('focus-mode');
  $('#focusExit').classList.add('hidden');
  $('#focusVignette').classList.add('hidden');
  player.pos.set(BOOTH_X[i], 0, -10.0);
  player.ry = Math.PI; player.targetRy = Math.PI;
  updateLampStates();
  updateLabelVisibility();
  orbitT.theta = 0; orbitT.phi = 1.05; orbitT.radius = 6.4; orbitT.lift = 0;
  renderBottombar();
  showToast('일어났어요');
}
function sitCushion(i) {
  if (cushionTakenByFriend(i)) i = freeCushionFor(i);
  state.mode = 'rest';
  state.cushion = i;
  player.path = []; player.pending = null;
  const c = cushionPos(i);
  player.pos.set(c.x, 0, c.z);
  player.ry = c.ry; player.targetRy = c.ry;
  updateLampStates();
  setCameraPreset();
  renderBottombar();
  // ③ 빈백에 앉으면 장작 타는 소리 · 밤 벌레 소리가 스며든다 (제스처 후에만)
  campAudio.want = true;
  ensureCampAudio();
  updateFireGazeChip();
  showToast('빈백에 폭신하게 앉았어요 · 숨을 고르거나 응원 카드를 골라보세요');
}
function standFromCushion() {
  const c = state.cushion !== null ? cushionPos(state.cushion) : { x: CIRCLE.x, z: CIRCLE.z + 1.5, a: 0 };
  sitPrompted = false;
  if (state.fireGaze) exitFireGaze();
  campAudio.want = false;
  state.mode = 'walk';
  state.cushion = null;
  const nx = clamp(c.x + Math.sin(c.a) * 1.15, BOUNDS.minX, BOUNDS.maxX);
  const nz = clamp(c.z + Math.cos(c.a) * 1.15, BOUNDS.minZ, BOUNDS.maxZ);
  player.pos.set(nx, 0, nz);
  orbitT.theta = 0; orbitT.phi = 1.08; orbitT.radius = 7.0; orbitT.lift = 0;
  updateLabelVisibility();
  renderBottombar();
  updateFireGazeChip();
  showToast('일어났어요');
}

/* ---- 앉은 화면 버튼 ---- */
function handleSeatBtn(action) {
  if (action === 'lesson') openLessonModal();
  else if (action === 'focus') toggleFocusMode(!state.focusMode);
  else if (action === 'decor') openSheet('decorSheet');
  else if (action === 'stand') standUp();
}
function toggleFocusMode(on) {
  state.focusMode = on;
  document.body.classList.toggle('focus-mode', on);
  $('#focusExit').classList.toggle('hidden', !on);
  $('#focusVignette').classList.toggle('hidden', !on);
  if (on) showToast('조용히 집중 — 타이머는 화면을 옮겨도 계속 흘러요');
  renderBottombar();
}
$('#focusExit').addEventListener('click', () => toggleFocusMode(false));

/* ---- 책상 확대 ---- */
function enterDeskZoom() {
  if (state.mode !== 'seated') return;
  state.mode = 'deskZoom';
  updateLabelVisibility();
  renderBottombar();
  showToast('책상 확대 — 포스트잇을 크게 읽고 꾸밀 수 있어요');
}
function exitDeskZoom() {
  if (state.mode !== 'deskZoom') return;
  state.mode = 'seated';
  setCameraPreset();
  updateLabelVisibility();
  renderBottombar();
}
$('#toDeskZoom').addEventListener('click', () => { closeSheet('decorSheet'); enterDeskZoom(); });

/* ---- 꾸미기 / 포스트잇 ---- */
function toggleProp(id) {
  state.props[id] = !state.props[id];
  save('props', state.props);
  applyDecorVisibility();
  if (openSheetId === 'decorSheet') renderDecor();
  renderBottombar();
}
function setPostitColor(id) {
  state.postitColor = id;
  save('postitColor', id);
  drawPostit();
  if (openSheetId === 'decorSheet') renderDecor();
  renderBottombar();
}
function cyclePostit() {
  state.postitIdx = (state.postitIdx + 1) % POSTIT_TEXTS.length;
  save('postitIdx', state.postitIdx);
  drawPostit();
  if (openSheetId === 'decorSheet') renderDecor();
  showToast('포스트잇 문장: ' + POSTIT_TEXTS[state.postitIdx]);
}
function renderDecor() {
  $('#propRow').innerHTML = PROPS.map((p) => `
    <button class="prop-opt ${state.props[p.id] ? 'on' : ''}" data-prop="${p.id}" type="button">
      <span class="po-emo">${p.emo}</span>${esc(p.name)}${state.props[p.id] ? '<span class="po-state">✓</span>' : ''}
    </button>`).join('');
  $('#postitColors').innerHTML = POSTIT_COLORS.map((c) => `
    <button class="pc-dot ${state.postitColor === c.id ? 'sel' : ''}" data-pcolor="${c.id}" type="button" aria-label="${c.label}" style="background:${c.hex}"></button>`).join('');
  const curColor = POSTIT_COLORS.find((c) => c.id === state.postitColor) || POSTIT_COLORS[0];
  $('#postitList').innerHTML = POSTIT_TEXTS.map((t, i) => `
    <button class="postit-opt ${state.postitIdx === i ? 'sel' : ''}" data-pidx="${i}" type="button">
      <span class="pi-swatch" style="background:${curColor.hex}"></span>${esc(t)}
    </button>`).join('');
}
$('#decorSheet').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.dataset.prop) toggleProp(b.dataset.prop);
  else if (b.dataset.pcolor) setPostitColor(b.dataset.pcolor);
  else if (b.dataset.pidx) { state.postitIdx = Number(b.dataset.pidx); save('postitIdx', state.postitIdx); drawPostit(); renderDecor(); }
});

/* ------------------------------------------------------------------ *
 * 8. 힐링 서클 : 호흡 · 응원 카드 · 꾸벅 인사 · 음악
 * ------------------------------------------------------------------ */
function handleHeal(action) {
  if (action === 'breath') startBreath();
  else if (action === 'cheer') openSheet('cheerSheet');
  else if (action === 'bow') doBow();
  else if (action === 'stand') standFromCushion();
}
function doBow() {
  if (playerDoll) playerDoll.bowT = 0.95;
  const px = player.pos.x, pz = player.pos.z;
  friends.forEach((f, i) => {
    const d = Math.hypot(f.pos.x - px, f.pos.z - pz);
    if (d < 7) { setTimeout(() => { if (f.doll) f.doll.bowT = 0.95; }, 180 + i * 90); }
  });
  showToast('꾸벅 — 가볍게 인사했어요');
}
function renderCheer() {
  $('#cheerList').innerHTML = CHEERS.map((c, i) => `<button class="cheer-opt" data-cheer="${i}" type="button">${esc(c)}</button>`).join('');
  renderTrackList($('#healTrackList'), true);
}
$('#cheerList').addEventListener('click', (e) => {
  const b = e.target.closest('[data-cheer]');
  if (!b) return;
  const text = CHEERS[Number(b.dataset.cheer)];
  showBubble(text);
  closeSheet('cheerSheet');
  showToast('응원 카드를 건넸어요: ' + text);
});

let bubbleSprite = null, bubbleTimer = null;
function showBubble(text) {
  if (!bubbleSprite) {
    bubbleSprite = makeSprite(makeCanvas(512, 176), 1.24, 0.426);
    bubbleSprite.material.depthWrite = false;
    bubbleSprite.renderOrder = 5;
    scene.add(bubbleSprite);
  }
  const c = bubbleSprite.material.map.image;
  const g = c.getContext('2d');
  g.clearRect(0, 0, c.width, c.height);
  g.fillStyle = 'rgba(250,247,242,0.96)';
  roundRect(g, 12, 10, c.width - 24, 118, 40); g.fill();
  g.beginPath(); g.moveTo(c.width / 2 - 22, 126); g.lineTo(c.width / 2, 162); g.lineTo(c.width / 2 + 22, 126); g.closePath();
  g.fillStyle = 'rgba(250,247,242,0.96)'; g.fill();
  g.strokeStyle = 'rgba(176,116,60,0.55)'; g.lineWidth = 4;
  roundRect(g, 14, 12, c.width - 28, 114, 38); g.stroke();
  g.fillStyle = '#2C221B'; g.textAlign = 'center'; g.textBaseline = 'middle';
  const F = '"Noto Sans CJK KR","Noto Sans KR",sans-serif';
  let fs = 46; g.font = `800 ${fs}px ${F}`;
  let lines = wrapText(g, text, c.width - 90);
  if (lines.length > 1) { fs = 36; g.font = `800 ${fs}px ${F}`; lines = wrapText(g, text, c.width - 90); }
  const lh = fs * 1.25;
  const y0 = 68 - ((lines.length - 1) * lh) / 2 + 2;
  lines.forEach((ln, i) => g.fillText(ln, c.width / 2, y0 + i * lh));
  bubbleSprite.material.map.needsUpdate = true;
  bubbleSprite.visible = true;
  clearTimeout(bubbleTimer);
  bubbleTimer = setTimeout(() => { bubbleSprite.visible = false; }, 4200);
}

/* ---- 호흡 가이드 (4·4·4) ---- */
const breath = { active: false, phase: 'in', phaseStart: 0, cycle: 1, timers: [], tickTimer: null };
function startBreath() {
  const ov = $('#breathOverlay');
  ov.classList.remove('hidden');
  breath.active = true; breath.cycle = 1;
  setBreathPhase('in');
  breath.tickTimer = setInterval(() => {
    if (!breath.active) return;
    const el = (performance.now() - breath.phaseStart) / 1000;
    const remain = Math.max(1, 4 - Math.floor(el));
    $('#breathCore').textContent = remain;
  }, 120);
}
function setBreathPhase(ph) {
  breath.phase = ph;
  breath.phaseStart = performance.now();
  const core = $('#breathCore'), phaseEl = $('#breathPhase'), sub = $('#breathSub');
  core.classList.remove('inh', 'hold', 'exh');
  core.classList.add(ph === 'in' ? 'inh' : ph === 'hold' ? 'hold' : 'exh');
  phaseEl.textContent = ph === 'in' ? '들이쉬세요' : ph === 'hold' ? '잠시 멈춰요' : '내쉬세요';
  sub.textContent = `4초 동안 천천히 — ${breath.cycle}회차`;
  core.textContent = '4';
  document.querySelectorAll('.breath-steps span').forEach((s) => s.classList.toggle('on', s.dataset.ph === ph));
  breath.timers.forEach(clearTimeout); breath.timers = [];
  breath.timers.push(setTimeout(() => {
    if (!breath.active) return;
    if (ph === 'in') setBreathPhase('hold');
    else if (ph === 'hold') setBreathPhase('out');
    else { breath.cycle++; setBreathPhase('in'); }
  }, 4000));
}
function stopBreath() {
  breath.active = false;
  breath.timers.forEach(clearTimeout); breath.timers = [];
  clearInterval(breath.tickTimer);
  $('#breathOverlay').classList.add('hidden');
  showToast('호흡을 마쳤어요 · 천천히 돌아가요');
}
$('#breathStop').addEventListener('click', stopBreath);

/* ------------------------------------------------------------------ *
 * 9. 오늘의 한 판 (6단계 학습 흐름)
 * ------------------------------------------------------------------ */
const lessonUI = {
  subject: 'math',
  view: 'steps',        // steps | result | map
  step: 'predict',
  guidedIdx: 0,
  selected: null,
  feedback: null,       // {type:'good'|'retry', html}
  wrongOpt: null,
  guidedDone: false,
  soloDone: false,
  hintIdx: 0,
  checkState: [],       // per question: {picked, solved, wrong:Set-ish lastWrong}
  reflection: '',
};
/* ------------------------------------------------------------------ *
 * 9.5 ② 1·3·7일 복습 큐 (틀린 문제 자동 예약 · localStorage lounge15_review_queue_v1)
 * ------------------------------------------------------------------ */
const REVIEW_KEY = 'review_queue_v1';
const REVIEW_MASTERED_KEY = 'review_mastered_v1';
const REVIEW_STAGES = [
  { days: 1, badge: '복습 D+1' },
  { days: 3, badge: '복습 D+3' },
  { days: 7, badge: '복습 D+7' },
];
let reviewQueue = load(REVIEW_KEY, []);
if (!Array.isArray(reviewQueue)) reviewQueue = [];
reviewQueue = reviewQueue.filter((it) => it && typeof it.id === 'string' && typeof it.due === 'string');
let reviewMastered = load(REVIEW_MASTERED_KEY, []);
if (!Array.isArray(reviewMastered)) reviewMastered = [];
let sitPrompted = false;

function dayKey(d) { const x = d ? new Date(d) : new Date(); return x.getFullYear() + '-' + pad2(x.getMonth() + 1) + '-' + pad2(x.getDate()); }
function dayKeyPlus(days) { const x = new Date(); x.setHours(12, 0, 0, 0); x.setDate(x.getDate() + days); return dayKey(x); }
function reviewBadgeOf(stage) { return REVIEW_STAGES[clamp(Number(stage) || 0, 0, REVIEW_STAGES.length - 1)].badge; }
function clipText(s, n) { s = String(s || ''); return s.length > n ? s.slice(0, n - 1) + '…' : s; }
function reviewItemMeta(subject, step, idx) {
  const L = LESSONS[subject];
  if (!L) return null;
  idx = Number(idx) || 0;
  if (step === 'predict') return { id: subject + ':predict', subject, step, idx: 0, label: clipText('예측 · ' + L.steps.predict.prompt, 24) };
  if (step === 'guided') {
    const it = L.steps.guided.items[idx];
    if (!it) return null;
    return { id: subject + ':guided:' + idx, subject, step, idx, label: clipText('따라 풀기 ' + (idx + 1) + ' · ' + it.prompt, 24) };
  }
  if (step === 'solo') return { id: subject + ':solo', subject, step, idx: 0, label: clipText('혼자 풀기 · ' + L.steps.solo.prompt, 24) };
  if (step === 'check') {
    const q = L.steps.check.questions[idx];
    if (!q) return null;
    return { id: subject + ':check:' + idx, subject, step, idx, label: clipText('확인 문제 ' + (idx + 1) + ' · ' + q.q, 24) };
  }
  return null;
}
function saveReviewQueue() {
  save(REVIEW_KEY, reviewQueue);
  refreshReviewUI();
}
// 틀리면: 큐에 없으면 새로 넣고, 있으면 D+1 단계로 되돌려 내일 다시 예약
function scheduleWrong(meta) {
  if (!meta) return;
  let it = reviewQueue.find((x) => x.id === meta.id);
  if (!it) { it = { id: meta.id, subject: meta.subject, step: meta.step, idx: meta.idx, label: meta.label, wrongCount: 0 }; reviewQueue.push(it); }
  it.stage = 0;
  it.due = dayKeyPlus(1);
  it.wrongCount = (it.wrongCount || 0) + 1;
  it.lastWrongAt = Date.now();
  saveReviewQueue();
}
// 복습 예정일이 된 항목을 맞히면: D+1 → D+3 → D+7 단계 상승, D+7을 맞히면 마스터(큐에서 제거)
function advanceReview(meta) {
  if (!meta) return;
  const it = reviewQueue.find((x) => x.id === meta.id);
  if (!it) return;
  if (it.due > dayKey()) return; // 아직 복습 예정일 전
  if ((Number(it.stage) || 0) >= REVIEW_STAGES.length - 1) {
    reviewQueue = reviewQueue.filter((x) => x !== it);
    reviewMastered.push({ id: it.id, label: it.label, masteredAt: Date.now() });
    if (reviewMastered.length > 60) reviewMastered = reviewMastered.slice(-60);
    save(REVIEW_MASTERED_KEY, reviewMastered);
    saveReviewQueue();
    showToast('복습 완료! ‘' + it.label + '’ 마스터 ✦', 3000);
    return;
  }
  it.stage = (Number(it.stage) || 0) + 1;
  it.due = dayKeyPlus(REVIEW_STAGES[it.stage].days);
  it.lastReviewAt = Date.now();
  saveReviewQueue();
}
function dueReviewItems() {
  const today = dayKey();
  return reviewQueue.filter((it) => it.due <= today);
}
function dueReviewItemFor(subject, step, idx) {
  const due = dueReviewItems();
  for (const it of due) {
    if (it.subject !== subject || it.step !== step) continue;
    if ((step === 'guided' || step === 'check') && Number(it.idx) !== Number(idx)) continue;
    return it;
  }
  return null;
}
function stepReviewBadge(subject, step, idx) {
  const it = dueReviewItemFor(subject, step, idx);
  return it ? '<span class="rb-badge step-badge">' + reviewBadgeOf(it.stage) + '</span>' : '';
}
function renderReviewBanner() {
  const box = $('#reviewBanner');
  if (!box) return;
  const due = dueReviewItems();
  if (!due.length) { box.innerHTML = ''; box.classList.add('hidden'); return; }
  box.classList.remove('hidden');
  box.innerHTML = '<div class="rb-head"><span>🔁</span>오늘 복습할 항목 <b>' + due.length + '</b>개</div>' +
    '<div class="rb-list">' + due.map((it) => (
      '<button class="rb-chip" data-review-jump="' + esc(it.id) + '" type="button">' +
      '<span class="rb-badge">' + reviewBadgeOf(it.stage) + '</span>' +
      '<span class="rb-label">' + esc(it.label) + '</span></button>'
    )).join('') + '</div>';
}
function refreshReviewUI() {
  renderReviewBanner();
  const dot = document.getElementById('lessonDueDot');
  if (dot) { const n = dueReviewItems().length; dot.textContent = n ? String(n) : ''; dot.classList.toggle('hidden', !n); }
}
function jumpToReviewItem(id) {
  const it = dueReviewItems().find((x) => x.id === id) || reviewQueue.find((x) => x.id === id);
  if (!it) return;
  lessonUI.subject = LESSONS[it.subject] ? it.subject : 'math';
  lessonUI.view = 'steps';
  resetLessonStepState();
  lessonUI.step = STEP_ORDER.includes(it.step) ? it.step : 'predict';
  if (lessonUI.step === 'guided') lessonUI.guidedIdx = clamp(Number(it.idx) || 0, 0, LESSONS[lessonUI.subject].steps.guided.items.length - 1);
  if (lessonUI.step === 'check') lessonUI.step = 'check';
  renderLesson();
  const body = $('#lessonBody'); if (body) body.scrollTop = 0;
}
// 자리에 앉으면 한 번만(한 번 앉은 세션당 1회) 오늘의 한 판을 부드럽게 연다. 닫아도 다시 안 뜬다.
function maybeAutoOpenLesson() {
  if (sitPrompted) return;
  sitPrompted = true;
  setTimeout(() => {
    if (state.mode !== 'seated' || anySheetOpen() || state.focusMode) return;
    const due = dueReviewItems();
    const subj = due.length && LESSONS[due[0].subject] ? due[0].subject : (LESSONS[lessonUI.subject] ? lessonUI.subject : 'math');
    openLessonModal(subj);
    if (due.length) showToast('오늘 복습할 항목 ' + due.length + '개가 오늘의 한 판에 있어요', 3400);
  }, 650);
}
function openLessonModal(subject) {
  lessonUI.subject = subject && LESSONS[subject] ? subject : (lessonUI.subject || 'math');
  lessonUI.view = 'steps';
  resetLessonStepState();
  openSheet('lessonModal');
}
function resetLessonStepState() {
  lessonUI.step = 'predict';
  lessonUI.guidedIdx = 0;
  lessonUI.selected = null;
  lessonUI.feedback = null;
  lessonUI.wrongOpt = null;
  lessonUI.guidedDone = false;
  lessonUI.soloDone = false;
  lessonUI.hintIdx = 0;
  const prev = state.lessons[lessonUI.subject];
  lessonUI.reflection = prev && prev.reflection ? prev.reflection : '';
  const n = LESSONS[lessonUI.subject].steps.check.questions.length;
  lessonUI.checkState = Array.from({ length: n }, () => ({ picked: null, solved: false }));
}
function stepIndex(id) { return STEP_ORDER.indexOf(id); }
function renderLesson() {
  const L = LESSONS[lessonUI.subject];
  // 탭
  $('#lessonTabs').innerHTML = LESSON_IDS.map((id) => {
    const l = LESSONS[id];
    const done = !!state.lessons[id];
    return `<button class="ltab ${lessonUI.view === 'steps' && lessonUI.subject === id ? 'sel' : ''}" data-ltab="${id}" type="button">${esc(l.subject)} · ${esc(l.unit)}${done ? ' <span class="lt-check">✓</span>' : ''}</button>`;
  }).join('') + `<button class="ltab ${lessonUI.view === 'map' ? 'sel' : ''}" data-ltab="map" type="button">전 과목 수업 지도</button>`;
  $('#lessonTitle').textContent = lessonUI.view === 'map' ? '전 과목 압축 수업 지도' : L.title;
  renderReviewBanner();

  if (lessonUI.view === 'map') {
    $('#lessonSteps').innerHTML = '';
    $('#lessonSteps').style.display = 'none';
    $('#lessonBody').innerHTML = renderMapHTML();
    $('#lessonFoot').innerHTML = `<button class="btn-primary" data-laction="close" type="button">닫기</button>`;
    return;
  }
  $('#lessonSteps').style.display = '';
  const curIdx = stepIndex(lessonUI.step);
  $('#lessonSteps').innerHTML = STEP_META.map((s, i) => `
    <div class="lstep ${i === curIdx ? 'sel' : i < curIdx ? 'done' : ''}">
      <span class="ls-num">${i < curIdx ? '✓' : (i + 1)}</span>
      <b>${s.name}</b><i>${s.sub}</i>
    </div>`).join('');

  if (lessonUI.view === 'result') {
    $('#lessonBody').innerHTML = renderResultHTML();
    $('#lessonFoot').innerHTML = `
      <button class="btn-ghost" data-laction="map" type="button">수업 지도</button>
      <button class="btn-primary" data-laction="close" type="button">닫기</button>`;
    return;
  }
  // steps view
  $('#lessonBody').innerHTML = renderStepHTML(L);
  $('#lessonFoot').innerHTML = renderFootHTML(L);
}

function renderMapHTML() {
  const rows = CURRICULUM.map((c) => {
    const badge = c.status === 'active' ? '<span class="map-badge active">파일럿 진행 중</span>' :
      c.status === 'next' ? '<span class="map-badge next">다음 단계 예정</span>' :
        '<span class="map-badge later">구현 전</span>';
    return `<div class="map-row"><span class="map-sub">${esc(c.subject)}</span><span>${esc(c.grade)}</span><span class="map-unit">${esc(c.unit)}</span>${badge}</div>`;
  }).join('');
  const doneList = LESSON_IDS.filter((id) => state.lessons[id]);
  const revHtml = doneList.length ? doneList.map((id) => {
    const l = LESSONS[id], rec = state.lessons[id];
    return `<div class="rev-row"><span class="rev-tag">${esc(l.subject)}</span>
      <span class="rev-date">1일 ${fmtDateKR(rec.reviews[0].date)} · 3일 ${fmtDateKR(rec.reviews[1].date)} · 7일 ${fmtDateKR(rec.reviews[2].date)}</span></div>`;
  }).join('') : '<p class="sheet-lead" style="margin:0">아직 완료한 한 판이 없어요. 한 판을 마치면 1일·3일·7일 복습이 여기에 예약돼요.</p>';
  return `
    <div class="lq-kicker">압축 수업 지도</div>
    <h3 class="lq-title" style="margin-bottom:6px">어느 과목·단원이 있는지 한눈에</h3>
    <p class="lq-sub">지금 파일럿은 중1 대표 단원 3개예요. 완료하면 1일·3일·7일 복습을 예약해요.</p>
    <div class="map-table">
      <div class="map-row head"><span>과목</span><span>학년</span><span>단원</span><span>상태</span></div>
      ${rows}
    </div>
    <div class="review-box">
      <h3>🗓 내 복습 예약</h3>
      ${revHtml}
      ${reviewQueue.length ? `<h3 style="margin-top:12px">🔁 틀린 문제 복습 큐 (1·3·7일)</h3>` + reviewQueue.map((it) => `<div class="rev-row"><span class="rb-badge">${reviewBadgeOf(it.stage)}</span><span class="rev-date">${esc(it.label)}</span><span class="rev-note">${it.due <= dayKey() ? '오늘 복습' : fmtDateKR(it.due) + ' 예정'}</span></div>`).join('') : ''}
    </div>`;
}

function renderStepHTML(L) {
  const st = L.steps[lessonUI.step];
  if (lessonUI.step === 'predict') {
    return `<div class="lq-kicker">${st.kicker}${stepReviewBadge(lessonUI.subject, 'predict', 0)}</div>
      <h3 class="lq-title">${st.en ? `<span class="q-en">${esc(st.prompt)}</span>` : esc(st.prompt)}</h3>
      <p class="lq-sub">${esc(st.sub)}</p>
      <div class="q-card">
        <div class="opts">${st.options.map((o, i) => {
          const cls = lessonUI.selected === i ? (o.ok ? 'ok' : 'no') : (lessonUI.feedback && lessonUI.selected === i ? 'sel' : '');
          return `<button class="opt ${cls}" data-opt="${i}" type="button"><span class="ok-badge">${String.fromCharCode(65 + i)}</span><span>${st.en ? `<span class="q-en">${esc(o.t)}</span>` : esc(o.t)}</span></button>`;
        }).join('')}</div>
        ${renderFeedback()}
      </div>`;
  }
  if (lessonUI.step === 'concept') {
    return `<div class="lq-kicker">${st.kicker}</div>
      <h3 class="lq-title">${esc(st.title)}</h3>
      <p class="lq-sub">${esc(st.sub)}</p>
      <div class="concept-grid">${st.cards.map((c, i) => `
        <div class="ccard"><div class="cnum">${i + 1}</div><div><h3>${esc(c.h)}</h3><p>${c.p}</p></div></div>`).join('')}
      </div>`;
  }
  if (lessonUI.step === 'guided') {
    const idx = lessonUI.guidedIdx;
    const it = st.items[idx];
    return `<div class="lq-kicker">${st.kicker}${stepReviewBadge(lessonUI.subject, 'guided', idx)}</div>
      <h3 class="lq-title">${esc(st.title)}</h3>
      <div class="guided-head">
        <div class="guided-dots">${st.items.map((_, k) => `<i class="${k < idx ? 'done' : k === idx ? 'cur' : ''}"></i>`).join('')}</div>
        <span class="guided-label">${idx + 1} / ${st.items.length} 단계</span>
      </div>
      <div class="q-card">
        <p class="q-prompt">${esc(it.prompt)}</p>
        <div class="opts">${it.options.map((o, i) => {
          let cls = '';
          if (lessonUI.selected === i) cls = lessonUI.feedback && lessonUI.feedback.type === 'good' ? 'ok' : (lessonUI.feedback ? 'no' : 'sel');
          return `<button class="opt ${cls}" data-opt="${i}" type="button"><span class="ok-badge">${String.fromCharCode(65 + i)}</span><span>${esc(o.t)}</span></button>`;
        }).join('')}</div>
        ${renderFeedback()}
      </div>`;
  }
  if (lessonUI.step === 'solo') {
    return `<div class="lq-kicker">${st.kicker}${stepReviewBadge(lessonUI.subject, 'solo', 0)}</div>
      <h3 class="lq-title">${esc(st.title)}</h3>
      <div class="q-card">
        <p class="q-prompt">${esc(st.prompt)}</p>
        <p class="lq-sub" style="margin:-6px 0 12px">${esc(st.sub)}</p>
        <div class="opts">${st.options.map((o, i) => {
          let cls = '';
          if (lessonUI.selected === i) cls = lessonUI.soloDone ? 'ok' : 'no';
          return `<button class="opt ${cls}" data-opt="${i}" type="button"><span class="ok-badge">${String.fromCharCode(65 + i)}</span><span>${esc(o.t)}</span></button>`;
        }).join('')}</div>
        ${renderFeedback()}
      </div>`;
  }
  if (lessonUI.step === 'explain') {
    return `<div class="lq-kicker">${st.kicker}</div>
      <h3 class="lq-title">${esc(st.title)}</h3>
      <p class="lq-sub">${esc(st.sub)}</p>
      <div class="starters">${st.starters.map((s, i) => `<button class="starter" data-starter="${i}" type="button">✎ ${esc(s)}</button>`).join('')}</div>
      <textarea id="reflectInput" class="reflect-input" maxlength="160" placeholder="${esc(st.placeholder)}">${esc(lessonUI.reflection)}</textarea>
      <div class="private-note"><span>🔒</span>이 문장은 내 기기에만 저장돼요. 밖으로 공개되지 않아요.</div>`;
  }
  if (lessonUI.step === 'check') {
    return `<div class="lq-kicker">${st.kicker}</div>
      <h3 class="lq-title">${esc(st.title)}</h3>
      <p class="lq-sub">${esc(st.sub)}</p>
      ${st.questions.map((q, qi) => {
        const cs = lessonUI.checkState[qi];
        const rv = dueReviewItemFor(lessonUI.subject, 'check', qi);
        return `<div class="q-card check-q">
          <div class="q-head"><span class="qn">${qi + 1}</span><span>${q.en ? `<span class="q-en">${esc(q.q)}</span>` : esc(q.q)}</span>${rv ? `<span class="rb-badge">${reviewBadgeOf(rv.stage)}</span>` : ''}</div>
          <div class="opts">${q.options.map((o, oi) => {
            let cls = '';
            if (cs.picked === oi) cls = o.ok ? 'ok' : 'no';
            else if (cs.picked !== null && !cs.solved && o.ok && cs.showWhy) cls = '';
            if (cs.solved && o.ok) cls = 'ok';
            return `<button class="opt ${cls}" data-copt="${qi}:${oi}" type="button" ${cs.solved ? 'disabled' : ''}><span class="ok-badge">${String.fromCharCode(65 + oi)}</span><span>${q.en ? `<span class="q-en">${esc(o.t)}</span>` : esc(o.t)}</span></button>`;
          }).join('')}</div>
          ${cs.picked !== null && cs.picked !== undefined ? (cs.solved
            ? `<div class="feedback good"><span class="fb-ic">✓</span><span><b>맞아요!</b> ${esc(q.why)}</span></div>`
            : `<div class="feedback retry"><span class="fb-ic">↻</span><span><b>다시 골라보세요.</b> 한 번 더 생각해 보면 알 수 있어요.</span></div>`) : ''}
        </div>`;
      }).join('')}`;
  }
  return '';
}
function renderFeedback() {
  if (!lessonUI.feedback) return '';
  const f = lessonUI.feedback;
  return `<div class="feedback ${f.type}"><span class="fb-ic">${f.type === 'good' ? '✓' : '↻'}</span><span>${f.html}</span></div>`;
}
function renderFootHTML(L) {
  const step = lessonUI.step;
  let backBtn = `<button class="btn-ghost" data-laction="back" type="button" ${step === 'predict' ? 'disabled style="opacity:.4"' : ''}>이전</button>`;
  let nextLabel = '다음', nextDis = false, action = 'next';
  if (step === 'predict') {
    nextLabel = '개념 보기 →';
    nextDis = lessonUI.selected === null;
  } else if (step === 'concept') {
    nextLabel = '따라 풀기 →';
  } else if (step === 'guided') {
    if (!lessonUI.guidedDone) { action = 'checkAnswer'; nextLabel = '확인'; nextDis = lessonUI.selected === null; }
    else { action = 'next'; nextLabel = lessonUI.guidedIdx < L.steps.guided.items.length - 1 ? '다음 단계 →' : '혼자 풀기 →'; }
  } else if (step === 'solo') {
    if (!lessonUI.soloDone) { action = 'checkAnswer'; nextLabel = '확인'; nextDis = lessonUI.selected === null; }
    else { action = 'next'; nextLabel = '한 문장 설명 →'; }
  } else if (step === 'explain') {
    nextLabel = '확인 문제 →';
    nextDis = lessonUI.reflection.trim().length < 4;
  } else if (step === 'check') {
    action = 'finish';
    nextLabel = '한 판 마치기';
    nextDis = !lessonUI.checkState.every((c) => c.solved);
  }
  return `${backBtn}<button class="btn-primary" data-laction="${action}" type="button" ${nextDis ? 'disabled' : ''}>${nextLabel}</button>`;
}

/* ---- 수업 이벤트 ---- */
$('#lessonModal').addEventListener('click', (e) => {
  const tab = e.target.closest('[data-ltab]');
  if (tab) {
    const v = tab.getAttribute('data-ltab');
    if (v === 'map') { lessonUI.view = 'map'; }
    else { lessonUI.subject = v; lessonUI.view = 'steps'; resetLessonStepState(); }
    renderLesson();
    return;
  }
  const rj = e.target.closest('[data-review-jump]');
  if (rj) { jumpToReviewItem(rj.getAttribute('data-review-jump')); return; }
  const opt = e.target.closest('[data-opt]');
  if (opt) {
    const i = Number(opt.dataset.opt);
    if (lessonUI.step === 'predict') {
      lessonUI.selected = i;
      const o = LESSONS[lessonUI.subject].steps.predict.options[i];
      const meta = reviewItemMeta(lessonUI.subject, 'predict', 0);
      if (o.ok) advanceReview(meta); else scheduleWrong(meta);
      lessonUI.feedback = o.ok ? { type: 'good', html: `<b>맞아요!</b> ${esc(LESSONS[lessonUI.subject].steps.predict.good)}` } : { type: 'retry', html: `<b>좋은 시도예요.</b> ${esc(LESSONS[lessonUI.subject].steps.predict.retry)}` };
      renderLesson();
    } else if (lessonUI.step === 'guided') {
      if (lessonUI.guidedDone) return;
      lessonUI.selected = i;
      lessonUI.feedback = null;
      renderLesson();
    } else if (lessonUI.step === 'solo') {
      if (lessonUI.soloDone) return;
      lessonUI.selected = i;
      lessonUI.feedback = null;
      renderLesson();
    }
    return;
  }
  const copt = e.target.closest('[data-copt]');
  if (copt) {
    const [qi, oi] = copt.dataset.copt.split(':').map(Number);
    const cs = lessonUI.checkState[qi];
    if (cs.solved) return;
    const q = LESSONS[lessonUI.subject].steps.check.questions[qi];
    cs.picked = oi; cs.showWhy = true;
    const meta = reviewItemMeta(lessonUI.subject, 'check', qi);
    if (q.options[oi].ok) { cs.solved = true; advanceReview(meta); } else { scheduleWrong(meta); }
    renderLesson();
    return;
  }
  const starter = e.target.closest('[data-starter]');
  if (starter) {
    const s = LESSONS[lessonUI.subject].steps.explain.starters[Number(starter.dataset.starter)];
    const ta = $('#reflectInput');
    ta.value = s.replace('__', '');
    ta.focus();
    lessonUI.reflection = ta.value;
    const nextBtn = document.querySelector('#lessonFoot [data-laction="next"]');
    if (nextBtn) nextBtn.disabled = lessonUI.reflection.trim().length < 4;
    return;
  }
  const act = e.target.closest('[data-laction]');
  if (act) { handleLessonAction(act.getAttribute('data-laction')); }
});
$('#lessonModal').addEventListener('input', (e) => {
  if (e.target.id === 'reflectInput') {
    lessonUI.reflection = e.target.value;
    const nextBtn = document.querySelector('#lessonFoot [data-laction="next"]');
    if (nextBtn) nextBtn.disabled = lessonUI.reflection.trim().length < 4;
  }
});
$('#lessonClose').addEventListener('click', () => closeSheet('lessonModal'));

function handleLessonAction(action) {
  const L = LESSONS[lessonUI.subject];
  if (action === 'close') { closeSheet('lessonModal'); return; }
  if (action === 'map') { lessonUI.view = 'map'; renderLesson(); return; }
  if (action === 'back') {
    if (lessonUI.step === 'predict') return;
    if (lessonUI.step === 'guided' && lessonUI.guidedIdx > 0) { lessonUI.guidedIdx--; lessonUI.selected = null; lessonUI.feedback = null; lessonUI.guidedDone = false; renderLesson(); return; }
    const i = stepIndex(lessonUI.step);
    lessonUI.step = STEP_ORDER[i - 1];
    lessonUI.selected = null; lessonUI.feedback = null; lessonUI.guidedDone = false; lessonUI.soloDone = false;
    if (lessonUI.step === 'guided') lessonUI.guidedIdx = 0;
    renderLesson();
    return;
  }
  if (action === 'checkAnswer') {
    if (lessonUI.step === 'guided') {
      const it = L.steps.guided.items[lessonUI.guidedIdx];
      const o = it.options[lessonUI.selected];
      const meta = reviewItemMeta(lessonUI.subject, 'guided', lessonUI.guidedIdx);
      if (o.ok) {
        lessonUI.feedback = { type: 'good', html: `<b>정확해요!</b> ${esc(it.good)}` };
        lessonUI.guidedDone = true;
        advanceReview(meta);
      } else {
        lessonUI.feedback = { type: 'retry', html: `<b>아직이에요.</b> ${esc(it.retry)}` };
        lessonUI.guidedDone = false;
        scheduleWrong(meta);
      }
      renderLesson();
      return;
    }
    if (lessonUI.step === 'solo') {
      const st = L.steps.solo;
      const o = st.options[lessonUI.selected];
      const meta = reviewItemMeta(lessonUI.subject, 'solo', 0);
      if (o.ok) {
        lessonUI.feedback = { type: 'good', html: `<b>잘했어요!</b> ${esc(st.good)}` };
        lessonUI.soloDone = true;
        advanceReview(meta);
      } else {
        const hint = st.hints[Math.min(lessonUI.hintIdx, st.hints.length - 1)];
        lessonUI.hintIdx++;
        lessonUI.feedback = { type: 'retry', html: `<b>힌트 ${Math.min(lessonUI.hintIdx, st.hints.length)}:</b> ${esc(hint)} 다시 골라보세요.` };
        lessonUI.selected = null;
        lessonUI.soloDone = false;
        scheduleWrong(meta);
      }
      renderLesson();
      return;
    }
  }
  if (action === 'next') {
    if (lessonUI.step === 'predict') { lessonUI.step = 'concept'; lessonUI.selected = null; lessonUI.feedback = null; }
    else if (lessonUI.step === 'concept') { lessonUI.step = 'guided'; lessonUI.guidedIdx = 0; lessonUI.selected = null; lessonUI.feedback = null; lessonUI.guidedDone = false; }
    else if (lessonUI.step === 'guided') {
      if (lessonUI.guidedIdx < L.steps.guided.items.length - 1) {
        lessonUI.guidedIdx++; lessonUI.selected = null; lessonUI.feedback = null; lessonUI.guidedDone = false;
      } else {
        lessonUI.step = 'solo'; lessonUI.selected = null; lessonUI.feedback = null; lessonUI.soloDone = false; lessonUI.hintIdx = 0;
      }
    } else if (lessonUI.step === 'solo') {
      lessonUI.step = 'explain'; lessonUI.selected = null; lessonUI.feedback = null;
    } else if (lessonUI.step === 'explain') {
      lessonUI.step = 'check'; lessonUI.selected = null; lessonUI.feedback = null;
    }
    renderLesson();
    const body = $('#lessonBody'); if (body) body.scrollTop = 0;
    return;
  }
  if (action === 'finish') {
    completeLesson(lessonUI.subject, lessonUI.reflection.trim());
    lessonUI.view = 'result';
    renderLesson();
    const body = $('#lessonBody'); if (body) body.scrollTop = 0;
    showToast('한 판 완료! 1일·3일·7일 복습을 예약했어요');
  }
}
function completeLesson(subjectId, reflection) {
  const now = new Date();
  const mk = (days) => new Date(now.getTime() + days * 86400000).toISOString();
  state.lessons[subjectId] = {
    completedAt: now.toISOString(),
    reflection: reflection || '',
    reviews: [
      { label: '1일', days: 1, date: mk(1), done: false },
      { label: '3일', days: 3, date: mk(3), done: false },
      { label: '7일', days: 7, date: mk(7), done: false },
    ],
  };
  save('lessons', state.lessons);
  renderBottombar();
}
function renderResultHTML() {
  const L = LESSONS[lessonUI.subject];
  const rec = state.lessons[lessonUI.subject];
  const rev = rec ? rec.reviews : [];
  return `<div class="result-hero">
      <div class="result-badge">✓</div>
      <h2>한 판 완료!</h2>
      <p>${esc(L.grade)} ${esc(L.subject)} · ${esc(L.unit)}<br>오늘의 한 판을 끝까지 해냈어요.</p>
      <div class="review-box">
        <h3>🗓 복습 예약 — 1일 · 3일 · 7일 간격</h3>
        ${rev.map((r) => `<div class="rev-row"><span class="rev-tag">${r.label} 후</span><span class="rev-date">${fmtDateKR(r.date)}</span><span class="rev-note">${r.label === '1일' ? '가볍게 다시 보기' : r.label === '3일' ? '확인 문제 다시 풀기' : '한 문장으로 설명해 보기'}</span></div>`).join('')}
      </div>
      ${rec && rec.reflection ? `<div class="reflect-summary"><b>내 한 문장 · 이 기기에만 저장됨</b>${esc(rec.reflection)}</div>` : ''}
    </div>`;
}

/* ------------------------------------------------------------------ *
 * 10. 음악 (MP3 3곡 + Web Audio 앰비언트) & 미니 플레이어
 * ------------------------------------------------------------------ */
/* ---- ③ 집중/휴식 자동 크로스페이드 음악 모드 ----
 * 플레이어 2대(audioEl, audioElB)로 진짜 크로스페이드(약 1.5초 볼륨 램프)를 하고,
 * 집중 구간 → 'introFull'(모던록 피아노 인트로, 재생이 막히면 ambient),
 * 휴식 구간 → 'song'(모찌 모던록 송)으로 자동 전환한다.
 * 그날 직접 곡을 고르면(localStorage 'music_auto_off_date' = YYYY-MM-DD) 그날은 수동 모드. */
const audioEl = new Audio();
const audioElB = new Audio();
const players = [audioEl, audioElB];
let activePlayer = 0;      // 지금 state.musicTrack(MP3)을 담당하는 플레이어 슬롯
let mix = null;            // 진행 중인 크로스페이드 { t0, dur, fromPlayer, toPlayer, targetId }
const MUSIC_AUTO_OFF_KEY = 'music_auto_off_date';
const MUSIC_AUTO_FADE = 1.5;
players.forEach((p, idx) => {
  p.preload = 'auto';
  p.loop = true;
  p.volume = 0;
  p.addEventListener('error', () => {
    if (state.musicTrack && state.musicTrack !== 'ambient' && activePlayer === idx) showToast('음악 파일을 불러오지 못했어요');
  });
});
function musicToday() { const d = new Date(); return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); }
function isAutoMusicOn() { return load(MUSIC_AUTO_OFF_KEY, '') !== musicToday(); }
function autoTrackFor(isFocus) { return isFocus ? 'introFull' : 'song'; }
function musicModeInfo() {
  const info = rhythmInfo();
  const phase = info.isFocus ? 'focus' : 'break';
  if (!isAutoMusicOn()) return { auto: false, phase, label: '수동 모드', target: null };
  return { auto: true, phase, label: info.isFocus ? '자동 · 집중 모드' : '자동 · 휴식 모드', target: autoTrackFor(info.isFocus) };
}
function markManualMode() {
  // 곡을 직접 고르면 그날은 자동 전환을 끈다 (수동 모드)
  save(MUSIC_AUTO_OFF_KEY, musicToday());
}
function setAutoMusicEnabled(on) {
  if (on) save(MUSIC_AUTO_OFF_KEY, '');
  else save(MUSIC_AUTO_OFF_KEY, musicToday());
  if (on && state.musicTrack && state.musicPlaying) applyAutoMusic(rhythmInfo().isFocus, MUSIC_AUTO_FADE);
  syncMusicUI();
  showToast(on ? '음악 자동 모드 — 집중엔 피아노, 힐링엔 모찌 송 ♪' : '오늘은 음악을 직접 골라요 · 수동 모드');
}
const ambient = { ctx: null, master: null, nodes: [], started: false };
function startAmbient(rampSec) {
  try {
    if (!ambient.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      ambient.ctx = new AC();
      const ctx = ambient.ctx;
      ambient.master = ctx.createGain(); ambient.master.gain.value = 0; ambient.master.connect(ctx.destination);
      // 3초 핑크빛 노이즈 버퍼
      const len = ctx.sampleRate * 3;
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const d = buf.getChannelData(0);
      let b0 = 0, b1 = 0, b2 = 0;
      for (let i = 0; i < len; i++) {
        const w = Math.random() * 2 - 1;
        b0 = 0.99765 * b0 + w * 0.0990460;
        b1 = 0.96300 * b1 + w * 0.2965164;
        b2 = 0.57000 * b2 + w * 1.0526913;
        d[i] = (b0 + b1 + b2 + w * 0.1848) * 0.14;
      }
      const mkNoise = (filterType, freq, q, gainVal) => {
        const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
        const f = ctx.createBiquadFilter(); f.type = filterType; f.frequency.value = freq; f.Q.value = q;
        const g = ctx.createGain(); g.gain.value = gainVal;
        src.connect(f); f.connect(g); g.connect(ambient.master);
        src.start();
        ambient.nodes.push({ src, g });
      };
      mkNoise('lowpass', 420, 0.5, 0.55);     // 도서관 공기
      mkNoise('bandpass', 1500, 0.45, 0.26);  // 잔잔한 비느낌
      // 따뜻한 패드 (C3, G3, E4)
      [[130.81, 0.030], [196.0, 0.022], [329.63, 0.016], [261.63, 0.012]].forEach(([freq, gv], i) => {
        const osc = ctx.createOscillator(); osc.type = 'sine'; osc.frequency.value = freq;
        const g = ctx.createGain(); g.gain.value = gv;
        const lfo = ctx.createOscillator(); lfo.frequency.value = 0.07 + i * 0.03;
        const lfoG = ctx.createGain(); lfoG.gain.value = gv * 0.45;
        lfo.connect(lfoG); lfoG.connect(g.gain);
        osc.connect(g); g.connect(ambient.master);
        osc.start(); lfo.start();
        ambient.nodes.push({ src: osc, lfo });
      });
      ambient.nodes.push({ src: { stop() {} } });
      ambient.started = true;
    }
    if (ambient.ctx.state === 'suspended') ambient.ctx.resume();
    const t = ambient.ctx.currentTime;
    ambient.master.gain.cancelScheduledValues(t);
    ambient.master.gain.setValueAtTime(ambient.master.gain.value, t);
    ambient.master.gain.linearRampToValueAtTime(1.0, t + (rampSec || 1.1));
  } catch (err) { showToast('앰비언트 사운드를 시작할 수 없어요'); }
}
function stopAmbient(suspend, rampSec) {
  if (!ambient.ctx) return;
  try {
    const t = ambient.ctx.currentTime;
    const d = rampSec || 0.35;
    ambient.master.gain.cancelScheduledValues(t);
    ambient.master.gain.setValueAtTime(ambient.master.gain.value, t);
    ambient.master.gain.linearRampToValueAtTime(0, t + d);
    if (suspend) setTimeout(() => { if (ambient.ctx && state.musicTrack !== 'ambient') ambient.ctx.suspend(); }, Math.round(d * 1000) + 80);
  } catch (e) {}
}
function finishMix() {
  if (!mix) return;
  if (mix.fromPlayer >= 0 && mix.fromPlayer !== mix.toPlayer) {
    const p = players[mix.fromPlayer];
    try { p.pause(); p.currentTime = 0; } catch (e) {}
    p.volume = 0;
  }
  if (mix.toPlayer >= 0) players[mix.toPlayer].volume = 1;
  mix = null;
}
function updateAudioMix(now) {
  if (!mix) return;
  const k = clamp((now - mix.t0) / (mix.dur * 1000), 0, 1);
  const e = k * k * (3 - 2 * k);
  if (mix.fromPlayer >= 0) players[mix.fromPlayer].volume = 1 - e;
  if (mix.toPlayer >= 0) players[mix.toPlayer].volume = e;
  if (k >= 1) finishMix();
}
function playerHasFile(p, file) {
  try { return (p.src || '').split('/').pop().split('?')[0] === file.split('/').pop() && p.readyState >= 1; } catch (e) { return false; }
}
function startPlayersTrack(idx, id, volume) {
  const tr = TRACKS.find((t) => t.id === id);
  const p = players[idx];
  if (!tr || !tr.file) return;
  // 같은 곡이 이미 이 플레이어에 로드돼 있으면 다시 받지 않고 이어 쓴다
  if (!playerHasFile(p, tr.file)) {
    try { p.pause(); } catch (e) {}
    p.src = tr.file;
    p.loop = true;
  }
  try { p.currentTime = 0; } catch (e) {}
  p.volume = volume === undefined ? 1 : volume;
  let pr = null;
  try { pr = p.play(); } catch (e) {}
  if (pr && pr.catch) pr.catch(() => { showToast('재생 버튼을 한 번 더 눌러 주세요'); });
}
function playTrack(id) {
  // 사용자가 목록에서 직접 고르는 수동 선택
  const tr = TRACKS.find((t) => t.id === id);
  if (!tr) return;
  state.soundOff = false;   // 곡을 고르면 '소리 끄기' 해제 (모닥불 소리도 다시)
  if (state.musicTrack === id && state.musicPlaying) { markManualMode(); pauseMusic(); return; }
  if (state.musicTrack === id && !state.musicPlaying) { markManualMode(); resumeMusic(); return; }
  markManualMode();
  finishMix();
  // 이전 소리 정지 (지난 곡이 담긴 플레이어는 조용히 멈추기만 한다)
  const prevTrack = state.musicTrack;
  players.forEach((p, i) => {
    if (i !== activePlayer) { try { p.pause(); } catch (e) {} p.volume = 0; return; }
    if (prevTrack !== 'ambient') { try { p.pause(); } catch (e) {} }
    p.volume = 0;
  });
  stopAmbient(true);
  state.musicTrack = id;
  state.musicPlaying = true;
  if (id === 'ambient') {
    players.forEach((p) => { try { p.pause(); p.currentTime = 0; } catch (e) {} p.volume = 0; });
    startAmbient();
  } else {
    // 다른 플레이어 슬롯을 쓴다 (그 슬롯에 같은 곡이 이미 로드돼 있으면 다시 받지 않고 이어 쓴다)
    activePlayer = 1 - activePlayer;
    startPlayersTrack(activePlayer, id, 1);
  }
  syncMusicUI();
}
function pauseMusic() {
  if (!state.musicTrack) return;
  state.musicPlaying = false;
  if (mix) finishMix();
  if (state.musicTrack === 'ambient') { if (ambient.ctx) ambient.ctx.suspend(); }
  else players[activePlayer].pause();
  syncMusicUI();
}
function resumeMusic() {
  if (!state.musicTrack) return;
  state.soundOff = false;
  state.musicPlaying = true;
  if (state.musicTrack === 'ambient') {
    if (ambient.ctx) {
      ambient.ctx.resume();
      if (ambient.master) {
        const t = ambient.ctx.currentTime;
        ambient.master.gain.cancelScheduledValues(t);
        ambient.master.gain.setValueAtTime(ambient.master.gain.value, t);
        ambient.master.gain.linearRampToValueAtTime(1, t + 0.25);
      }
    }
  } else {
    const p = players[activePlayer]; p.volume = 1;
    const pr = p.play(); if (pr && pr.catch) pr.catch(() => {});
  }
  syncMusicUI();
}
function stopMusic() {
  finishMix();
  players.forEach((p) => { try { p.pause(); p.currentTime = 0; } catch (e) {} p.volume = 0; });
  stopAmbient(true);
  state.musicTrack = null;
  state.musicPlaying = false;
  state.soundOff = true;   // ③ '소리 끄기' — 모닥불·빈벌레 소리도 함께 잠잠해진다
  syncMusicUI();
  showToast('음악을 껐어요');
}
/* '소리 끄기' 토글: 음악이 재생 중이면 멈추고, 모닥불 앰비언트도 함께 잠재운다 */
function setSoundOff(on) {
  if (on) {
    if (state.musicTrack) { stopMusic(); showToast('소리를 꼈어요 · 모닥불·빈벌레 소리도 잠시 조용히', 2600); }
    else { state.soundOff = true; syncMusicUI(); showToast('소리를 꼈어요 · 모닥불·빈벌레 소리도 잠시 조용히', 2600); }
  } else {
    state.soundOff = false;
    syncMusicUI();
    showToast('소리를 켰어요');
  }
}
/* 자동 모드일 때만, 사용자가 이미 음악을 시작(제스처)한 뒤에만 크로스페이드한다. */
function applyAutoMusic(isFocus, dur) {
  if (!isAutoMusicOn()) return false;
  if (!state.musicTrack || !state.musicPlaying) return false;      // 제스처 전 자동 재생 금지
  const target = autoTrackFor(isFocus);
  if (state.musicTrack === target) return false;
  return crossfadeTo(target, dur || MUSIC_AUTO_FADE, true);
}
function crossfadeTo(id, dur, allowAmbientFallback) {
  dur = dur || MUSIC_AUTO_FADE;
  const tr = TRACKS.find((t) => t.id === id);
  if (!tr || !state.musicTrack || state.musicTrack === id) return false;
  if (mix) finishMix();
  const prev = state.musicTrack;
  const prevPlayer = activePlayer;
  const fromAmbient = prev === 'ambient';
  const toAmbient = id === 'ambient';
  const fromPlayer = fromAmbient ? -1 : prevPlayer;
  const toPlayer = toAmbient ? -1 : 1 - prevPlayer;
  if (toPlayer >= 0) {
    const p = players[toPlayer];
    if (!playerHasFile(p, tr.file)) {
      try { p.pause(); } catch (e) {}
      p.src = tr.file; p.loop = true;
    }
    try { p.currentTime = 0; } catch (e) {}
    p.volume = 0;
    let pr = null;
    try { pr = p.play(); } catch (e) {}
    if (pr && pr.catch) pr.catch(() => {
      if (state.musicTrack !== id) return;
      // 재생이 막히면 이전 상태로 되돌리고, 집중 곡이면 앰비언트로 대체
      mix = null;
      try { p.pause(); } catch (e) {}
      p.volume = 0;
      activePlayer = prevPlayer;
      state.musicTrack = prev;
      if (fromPlayer >= 0) { const fp = players[fromPlayer]; fp.volume = 1; const q = fp.play(); if (q && q.catch) q.catch(() => {}); }
      else if (fromAmbient) startAmbient(0.3);
      if (allowAmbientFallback !== false && id === 'introFull' && prev !== 'ambient') crossfadeTo('ambient', dur, false);
      syncMusicUI();
    });
  }
  if (fromPlayer >= 0) players[fromPlayer].volume = 1;
  if (toAmbient) startAmbient(dur);
  else if (fromAmbient) stopAmbient(false, dur);
  if (toPlayer >= 0) activePlayer = toPlayer;
  state.musicTrack = id;
  state.musicPlaying = true;
  mix = { t0: performance.now(), dur, fromPlayer, toPlayer, targetId: id };
  syncMusicUI();
  return true;
}
function renderTrackList(container, compact) {
  if (!container) return;
  container.innerHTML = TRACKS.map((t) => {
    const cur = state.musicTrack === t.id;
    const playing = cur && state.musicPlaying;
    return `<div class="track ${cur ? 'playing' : ''}" data-track-row="${t.id}">
      <div class="track-ico">${t.icon}</div>
      <div class="track-meta"><b>${esc(t.title)}</b><span>${esc(t.sub)}</span></div>
      <button class="track-play" data-track="${t.id}" type="button">${playing ? '⏸ 일시정지' : (cur ? '▶ 계속' : '▶ 재생')}</button>
    </div>`;
  }).join('');
}
function bindTrackListHandlers() {
  document.querySelectorAll('.track-list').forEach((list) => {
    list.addEventListener('click', (e) => {
      const b = e.target.closest('[data-track]');
      if (!b) return;
      playTrack(b.getAttribute('data-track'));
    });
  });
}
function syncMusicUI() {
  // 시트 목록 갱신
  renderTrackList($('#trackList'), false);
  renderTrackList($('#healTrackList'), true);
  // 미니 플레이어
  const mp = $('#miniPlayer');
  const show = !!state.musicTrack && !state.musicPanelOpen && !anySheetBlockingMini();
  mp.classList.toggle('hidden', !show);
  if (state.musicTrack) {
    const tr = TRACKS.find((t) => t.id === state.musicTrack);
    $('#mpTitle').textContent = tr ? tr.title : '';
    $('#mpToggle').textContent = state.musicPlaying ? '⏸' : '▶';
    $('#mpEq').classList.toggle('paused', !state.musicPlaying);
  }
  // ③ 음악 모드 배지 (미니 플레이어 · 음악 코너 드로어)
  const mode = musicModeInfo();
  const modeCls = mode.auto ? mode.phase : 'manual';
  const mpMode = $('#mpMode'), badge = $('#musicModeBadge'), chip = $('#musicAutoChip');
  if (mpMode) { mpMode.textContent = mode.label; mpMode.className = 'mp-mode ' + modeCls; }
  if (badge) { badge.textContent = mode.label; badge.className = 'music-mode-badge ' + modeCls; }
  if (chip) {
    chip.textContent = mode.auto ? '자동 모드 켜짐 ✓' : '자동 모드 켜기';
    chip.classList.toggle('on', mode.auto);
    chip.setAttribute('aria-pressed', mode.auto ? 'true' : 'false');
  }
  // ③ '소리 끄기' 칩 (모닥불 앰비언트까지 함께 잠금)
  const sm = $('#soundMuteChip');
  if (sm) {
    sm.textContent = state.soundOff ? '🔊 소리 켜기' : '🔇 소리 끄기';
    sm.classList.toggle('on', !state.soundOff);
    sm.setAttribute('aria-pressed', state.soundOff ? 'true' : 'false');
  }
  layoutMiniPlayer();
}
function anySheetBlockingMini() {
  return openSheetId === 'musicSheet' || openSheetId === 'cheerSheet' || openSheetId === 'lessonModal' || openSheetId === 'settingsSheet' || openSheetId === 'decorSheet';
}
function layoutMiniPlayer() {
  const mp = $('#miniPlayer');
  if (!mp) return;
  const open = !mp.classList.contains('hidden');
  $('#toast').style.top = open ? 'calc(env(safe-area-inset-top,0px) + 182px)' : '';
}
$('#mpToggle').addEventListener('click', () => { if (state.musicPlaying) pauseMusic(); else resumeMusic(); });
$('#musicAutoChip').addEventListener('click', () => setAutoMusicEnabled(!isAutoMusicOn()));
$('#soundMuteChip').addEventListener('click', () => setSoundOff(!state.soundOff));
$('#mpClose').addEventListener('click', stopMusic);
$('#mpOpen').addEventListener('click', () => openSheet('musicSheet'));
$('#musicCloseKeep').addEventListener('click', () => closeSheet('musicSheet'));
bindTrackListHandlers();

/* ------------------------------------------------------------------ *
 * 11. 시간대(낮 · 노을 · 밤)
 * ------------------------------------------------------------------ */
function autoTimeKey() {
  const now = new Date();
  const h = now.getHours() + now.getMinutes() / 60;
  if (h >= 6 && h < 17) return 'day';
  if (h >= 17 && h < 20) return 'sunset';
  return 'night';
}
function effectiveTime() { return state.timeMode === 'auto' ? autoTimeKey() : state.timeMode; }
function timeLabel(t) { return t === 'day' ? '낮' : t === 'sunset' ? '노을' : '밤'; }
const TIME_PRESET = {
  day: { hemiSky: 0xFFF2DC, hemiGround: 0x6E533C, hemiInt: 0.5, dir: 0xFFEBCF, dirInt: 0.52, amb: 0.11, bg: 0xBFD3E6, backTint: 0xFFFFFF, lightsOp: 0.0, pendant: 1.05, lamp: 1.0, glassOp: 0.09, skyDay: 1, skySunset: 0, skyNight: 0, fire: 0.72, fireLight: 0.5, fireCol: 0xFFB570, circleMul: 1.0, shelf: 1.0, cricket: 0.0 },
  sunset: { hemiSky: 0xFFBE85, hemiGround: 0x5E4132, hemiInt: 0.5, dir: 0xFF9455, dirInt: 0.85, amb: 0.1, bg: 0xE3A070, backTint: 0xFFB98C, lightsOp: 0.32, pendant: 1.8, lamp: 1.2, glassOp: 0.08, skyDay: 0, skySunset: 1, skyNight: 0, fire: 0.88, fireLight: 0.95, fireCol: 0xFF9A4E, circleMul: 0.86, shelf: 0.86, cricket: 0.4 },
  night: { hemiSky: 0x3C4C78, hemiGround: 0x1E1610, hemiInt: 0.33, dir: 0x9DB2EE, dirInt: 0.26, amb: 0.085, bg: 0x111829, backTint: 0x50609A, lightsOp: 0.95, pendant: 2.4, lamp: 1.5, glassOp: 0.11, skyDay: 0, skySunset: 0, skyNight: 1, fire: 1.1, fireLight: 1.95, fireCol: 0xFF8A3A, circleMul: 0.38, shelf: 0.58, cricket: 1.0 },
};
const timeState = { cur: null, target: null };
function clonePreset(p) {
  return {
    hemiInt: p.hemiInt, dirInt: p.dirInt, amb: p.amb, lightsOp: p.lightsOp, pendant: p.pendant, lamp: p.lamp,
    glassOp: p.glassOp, skyDay: p.skyDay, skySunset: p.skySunset, skyNight: p.skyNight,
    fire: p.fire, fireLight: p.fireLight, circleMul: p.circleMul, shelf: p.shelf, cricket: p.cricket,
    hemiSky: new THREE.Color(p.hemiSky), hemiGround: new THREE.Color(p.hemiGround), dir: new THREE.Color(p.dir),
    bg: new THREE.Color(p.bg), backTint: new THREE.Color(p.backTint), fireCol: new THREE.Color(p.fireCol),
  };
}
function applyTimeTarget(instant) {
  const key = effectiveTime();
  timeState.target = clonePreset(TIME_PRESET[key]);
  if (instant || !timeState.cur) timeState.cur = clonePreset(TIME_PRESET[key]);
  if (instant) applyTimeToScene();
}
function applyTimeToScene() {
  const c = timeState.cur; if (!c) return;
  const L = world.lights; if (!L) return;
  L.hemi.color.copy(c.hemiSky); L.hemi.groundColor.copy(c.hemiGround); L.hemi.intensity = c.hemiInt;
  L.dir.color.copy(c.dir); L.dir.intensity = c.dirInt;
  L.amb.intensity = c.amb;
  L.circleLight.intensity = (0.22 + c.lamp * 0.42) * c.circleMul;
  L.musicLight.intensity = 0.24 + c.lamp * 0.3;
  L.boardLight.intensity = 0.22 + c.lamp * 0.25;
  // ④ 모닥불 색·세기와 밤에 가라앉는 책장 (불꽃 크기·깜빡임은 updateCampfire 가 매 프레임)
  if (world.campfire && world.campfire.light) {
    world.campfire.light.color.copy(c.fireCol);
    world.campfire.light.intensity = c.fireLight;
  }
  for (const sm of world.shelfMats) if (sm.color) sm.color.setScalar(c.shelf);
  scene.background = c.bg;
  for (const b of world.backdropMats) {
    b.mat.color.copy(c.backTint);
    b.lightsMat.opacity = c.lightsOp;
  }
  // 밤: 지금 창밖 배경의 야경 파노라마를 교차 페이드로 덮고, 위에 겹치던 밤 불빛 보케는 살짝 줄인다
  for (const id in world.windowNights) {
    const n = world.windowNights[id];
    n.mat.opacity = n.cur;
    n.mesh.visible = n.cur > 0.003;
    if (n.spark) { n.spark.visible = n.cur > 0.003; n.sparkMat.opacity = n.cur * 0.55; }
  }
  const curNight = world.windowNights[state.windowId];
  if (curNight && world.backdropMats[0]) world.backdropMats[0].lightsMat.opacity = c.lightsOp * (1 - 0.8 * curNight.cur);
  for (const pm of world.pendants) pm.emissiveIntensity = c.pendant;
  world.timeLamp = c.lamp;
  // 유리 천장 스카이라이트: 유리 광택 + 하늘 돔(낮·노을·밤) 교차 페이드
  const sk = world.skylight;
  if (sk) {
    sk.glassMat.opacity = c.glassOp;
    sk.skyMats.day.opacity = c.skyDay;
    sk.skyMats.sunset.opacity = c.skySunset;
    sk.skyMats.night.opacity = c.skyNight;
  }
}
function updateTimeLerp(dt) {
  if (!timeState.cur || !timeState.target) return;
  const c = timeState.cur, t = timeState.target;
  const k = Math.min(1, dt * 2.4);
  let changed = false;
  for (const key of ['hemiInt', 'dirInt', 'amb', 'lightsOp', 'pendant', 'lamp', 'glassOp', 'skyDay', 'skySunset', 'skyNight', 'fire', 'fireLight', 'circleMul', 'shelf', 'cricket']) {
    if (Math.abs(c[key] - t[key]) > 0.001) { c[key] = lerp(c[key], t[key], k); changed = true; }
  }
  for (const key of ['hemiSky', 'hemiGround', 'dir', 'bg', 'backTint', 'fireCol']) {
    if (!c[key].equals(t[key])) { c[key].lerp(t[key], k); changed = true; }
  }
  // 현재 창밖 배경의 야경 파노라마 교차 페이드 (나머지 배경은 0으로)
  for (const id in world.windowNights) {
    const n = world.windowNights[id];
    const want = (state.windowId === id && effectiveTime() === 'night') ? 1 : 0;
    if (Math.abs(n.cur - want) > 0.001) {
      n.cur = lerp(n.cur, want, k);
      if (Math.abs(n.cur - want) < 0.004) n.cur = want;
      changed = true;
    }
  }
  if (changed) applyTimeToScene();
}

/* ---- 밤 야경 오버레이 (지금 고른 창밖 배경 것 하나만 유지) ----
 * 낮·노을 사진 위에 같은 원호·같은 비율(2400×1088)의 야경 파노라마를 겹쳐 두고
 * 밤이 되면 교차 페이드로 밝힌다. 배경을 바꾸면 이전 배경의 야경 텍스처는 정리한다.
 * 야경 사진이 없으면 조용히 건너뛰고 낮 사진을 그대로 쓴다. */
const nightOverlay = { id: null, failed: {} };
function buildNightOverlay(id, rec) {
  const nMat = new THREE.MeshBasicMaterial({ map: rec.tex, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide });
  const nMesh = new THREE.Mesh(backdropArcGeometry(BACKDROP.radius - 0.10, BACKDROP.halfAngle, BACKDROP.y0, BACKDROP.y1, BACKDROP.segs), nMat);
  nMesh.position.set(0, 0, BACKDROP.cz);
  nMesh.frustumCulled = false;
  nMesh.visible = false;
  nMesh.renderOrder = 0;
  scene.add(nMesh);
  const nRec = { mesh: nMesh, mat: nMat, tex: rec, cur: 0 };
  if (id === 'paris') {
    // 파리: 에펠탑 실루엣을 따라 아주 은은하게 반짝이는 금빛 불빛 입자 (밤에만)
    const sPos = [];
    const uT = 0.3796, sR = BACKDROP.radius - 0.28;
    let sd = 20261231;
    const rnd = () => { sd = (sd * 1103515245 + 12345) & 0x7fffffff; return sd / 0x7fffffff; };
    for (let i = 0; i < 40; i++) {
      const t = i / 39;
      const yT = 3.15 + t * 3.95;                     // 탑 아래(3.15m) ~ 꼭대기(7.10m)
      const spread = (1 - t) * 0.036 + 0.005;          // 꼭대기로 갈수록 좁아지는 탑 실루엣
      const uu = uT + (rnd() - 0.5) * 2 * spread;
      const th = -BACKDROP.halfAngle + uu * 2 * BACKDROP.halfAngle;
      sPos.push(Math.sin(th) * sR, yT + (rnd() - 0.5) * 0.06, -Math.cos(th) * sR + BACKDROP.cz);
    }
    const sGeo = new THREE.BufferGeometry();
    sGeo.setAttribute('position', new THREE.Float32BufferAttribute(sPos, 3));
    // 부드러운 원형 글로우 스프라이트(캔버스) — 각진 점이 아니라 은은한 금빛 반짝임
    const sCv = makeCanvas(64, 64), sg = sCv.getContext('2d');
    const srg = sg.createRadialGradient(32, 32, 0, 32, 32, 32);
    srg.addColorStop(0, 'rgba(255,250,220,1)'); srg.addColorStop(0.3, 'rgba(255,232,150,0.8)'); srg.addColorStop(0.6, 'rgba(255,220,120,0)');
    sg.fillStyle = srg; sg.fillRect(0, 0, 64, 64);
    const sTex = new THREE.CanvasTexture(sCv); sTex.encoding = THREE.sRGBEncoding;
    const sMat = new THREE.PointsMaterial({ map: sTex, color: 0xFFF0C0, size: 0.24, sizeAttenuation: true, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
    const sPts = new THREE.Points(sGeo, sMat);
    sPts.frustumCulled = false; sPts.visible = false; sPts.renderOrder = 3;
    scene.add(sPts);
    nRec.spark = sPts; nRec.sparkMat = sMat;
    world.parisNight = nRec;
  }
  world.windowNights[id] = nRec;
  // 야경 파노라마는 낮 사진과 같은 비율(2400×1088)이라 UV 를 1:1 로 맞춘다
  const nt = rec.tex;
  nt.wrapS = nt.wrapT = THREE.ClampToEdgeWrapping;
  nt.repeat.set(1, 1); nt.offset.set(0, 0);
  nt.encoding = THREE.sRGBEncoding; nt.anisotropy = MAX_ANISO;
  nt.minFilter = THREE.LinearMipmapLinearFilter; nt.magFilter = THREE.LinearFilter; nt.generateMipmaps = true;
  nt.needsUpdate = true;
  return nRec;
}
function disposeNightOverlay(id) {
  const n = world.windowNights[id];
  if (!n) return;
  scene.remove(n.mesh);
  n.mat.dispose();
  if (n.tex && n.tex.tex) n.tex.tex.dispose();
  if (n.spark) {
    scene.remove(n.spark);
    if (n.spark.geometry) n.spark.geometry.dispose();
    if (n.sparkMat) { if (n.sparkMat.map) n.sparkMat.map.dispose(); n.sparkMat.dispose(); }
  }
  delete world.windowNights[id];
  delete world.windowNightTex[id];
  if (world.parisNight === n) world.parisNight = null;
}
function ensureNightOverlay() {
  const id = state.windowId;
  if (nightOverlay.id === id && (world.windowNights[id] || nightOverlay.failed[id])) return Promise.resolve(world.windowNights[id] || null);
  for (const k of Object.keys(world.windowNights)) disposeNightOverlay(k);
  for (const k of Object.keys(world.windowNightTex)) { if (world.windowNightTex[k] && world.windowNightTex[k].tex) world.windowNightTex[k].tex.dispose(); delete world.windowNightTex[k]; }
  nightOverlay.id = id;
  if (nightOverlay.failed[id]) return Promise.resolve(null);
  return loadImageTexture('assets/windows/' + id + '_night_pano.jpg').then((r) => {
    if (state.windowId !== id) { if (r && r.tex) r.tex.dispose(); return null; }   // 그새 다른 배경으로 바뀜
    if (!r) { nightOverlay.failed[id] = true; return null; }                        // 야경 사진 없음 → 낮 사진 그대로
    world.windowNightTex[id] = r;
    const n = buildNightOverlay(id, r);
    applyTimeToScene();
    return n;
  });
}

/* ---- 창밖 배경 적용 ----
 * 파노라마 한 장을 원호 전체에 펼친다. 사진 비율이 원호 비율과 달라도
 * 늘어나거나 가장자리가 번지지 않도록 cover 프레이밍으로 repeat/offset 을 계산하고
 * 0 <= ox, 0 <= oy, ox + rx <= 1, oy + ry <= 1 을 항상 지킨다. */
let backdropUV = { rx: 1, ry: 1, ox: 0, oy: 0, planeAspect: 0, imgAspect: 0 };
function applyWindowBackdrop() {
  const base = world.windowBaseTex[state.windowId];
  if (!base || !world.backdropMats.length) return;
  const b = world.backdropMats[0];
  const arcLen = BACKDROP.radius * BACKDROP.halfAngle * 2;
  const planeAspect = arcLen / (BACKDROP.y1 - BACKDROP.y0);
  const imgAspect = base.w / base.h;
  let rx = 1, ry = 1, ox = 0, oy = 0;
  if (imgAspect > planeAspect) {
    // 사진이 더 넓다 → 높이에 맞추고 좌우를 크롭
    rx = planeAspect / imgAspect; ry = 1;
    const fx = base.focusX !== undefined ? base.focusX : 0.5;
    ox = clamp(fx - rx / 2, 0, 1 - rx);
  } else {
    // 사진이 더 세로로 길다 → 너비에 맞추고 위아래를 크롭
    ry = imgAspect / planeAspect; rx = 1;
    const fy = base.focusY !== undefined ? base.focusY : 0.5;
    oy = clamp(fy - ry / 2, 0, 1 - ry);
  }
  const t = base.tex;
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  t.repeat.set(rx, ry);
  t.offset.set(ox, oy);
  t.encoding = THREE.sRGBEncoding;
  t.anisotropy = MAX_ANISO;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.magFilter = THREE.LinearFilter;
  t.generateMipmaps = true;
  t.needsUpdate = true;
  if (b.mat.map && b.mat.map !== t) b.mat.map.dispose();
  b.mat.map = t; b.mat.needsUpdate = true;
  // 밤 야경 파노라마는 낮 사진과 같은 비율(2400×1088)이라 UV 를 1:1 로 맞춘다
  for (const id in world.windowNights) {
    const n = world.windowNights[id];
    const nt = n.tex.tex;
    nt.wrapS = nt.wrapT = THREE.ClampToEdgeWrapping;
    nt.repeat.set(1, 1); nt.offset.set(0, 0);
    nt.encoding = THREE.sRGBEncoding; nt.anisotropy = MAX_ANISO;
    nt.minFilter = THREE.LinearMipmapLinearFilter; nt.magFilter = THREE.LinearFilter; nt.generateMipmaps = true;
    nt.needsUpdate = true;
    if (state.windowId !== id) { n.cur = 0; n.mat.opacity = 0; n.mesh.visible = false; if (n.spark) n.spark.visible = false; }
  }
  // 밤 불빛 오버레이도 같은 원호 위에 한 장으로 펼친다 (조각·이음새 없음)
  const lt = lightsBaseTex();
  lt.wrapS = lt.wrapT = THREE.ClampToEdgeWrapping;
  lt.repeat.set(1, 1); lt.offset.set(0, 0);
  lt.encoding = THREE.sRGBEncoding;
  b.lightsMat.map = lt; b.lightsMat.needsUpdate = true;
  backdropUV = { rx: +rx.toFixed(6), ry: +ry.toFixed(6), ox: +ox.toFixed(6), oy: +oy.toFixed(6), planeAspect: +planeAspect.toFixed(4), imgAspect: +imgAspect.toFixed(4), w: base.w, h: base.h };
}

/* ------------------------------------------------------------------ *
 * 12. 가림 투명화 (Occlusion fading)
 * ------------------------------------------------------------------ */
function registerOccluder(group) {
  const meshes = [];
  const mats = [];
  group.traverse((o) => {
    if (o.isMesh && o.material && o.material !== hitMat() && !o.material.transparent && o.material.opacity >= 0.99) {
      if (!o.userData._occMat) {
        const m = o.material.clone();
        m.transparent = false;
        o.material = m;
        o.userData._occMat = m;
      }
      meshes.push(o);
      mats.push(o.userData._occMat);
    }
  });
  occluders.push({ group, meshes, mats, fade: 1, target: 1 });
}
const occRay = new THREE.Raycaster();
const occDir = new THREE.Vector3();
let occludedCount = 0;
function updateOcclusion(dt) {
  if (!camera) return;
  // 카메라 → 플레이어 머리
  const headY = state.mode === 'seated' || state.mode === 'deskZoom' ? 1.05 : (state.mode === 'rest' ? 0.9 : 1.0);
  const px = player.pos.x, py = (state.mode === 'seated' || state.mode === 'deskZoom') ? SEAT_Y + 0.5 : (state.mode === 'rest' ? 0.17 + 0.5 : 0.55), pz = player.pos.z;
  occDir.set(px - camState.pos.x, py - camState.pos.y, pz - camState.pos.z);
  const dist = occDir.length();
  occDir.normalize();
  occRay.set(camState.pos, occDir);
  occRay.near = 0.2; occRay.far = Math.max(0.3, dist - 0.75);
  const hitIds = new Set();
  for (let idx = 0; idx < occluders.length; idx++) {
    const oc = occluders[idx];
    const hits = occRay.intersectObjects(oc.meshes, false);
    if (hits.length) hitIds.add(idx);
  }
  occludedCount = hitIds.size;
  for (let idx = 0; idx < occluders.length; idx++) {
    const oc = occluders[idx];
    const target = hitIds.has(idx) ? 0.16 : 1.0;
    oc.fade = damp(oc.fade, target, 9, dt);
    if (Math.abs(oc.fade - target) < 0.01) oc.fade = target;
    const op = oc.fade;
    for (const m of oc.mats) {
      m.opacity = op;
      const tr = op < 0.995;
      if (m.transparent !== tr) { m.transparent = tr; m.needsUpdate = true; }
      m.depthWrite = op > 0.55;
    }
  }
}

/* ------------------------------------------------------------------ *
 * 12.5 ① 입장 시네마틱 · 빈자리 안내등
 * ------------------------------------------------------------------ */
const CINE_KEY = 'seen_cinematic_v1';
const CINE_SEG = [1.6, 1.9, 2.0, 1.8, 1.7];
const CINE_HOLD = 0.5;
const CINE_FULL_DUR = CINE_SEG.reduce((a, b) => a + b, 0) + CINE_HOLD;
const cine = { active: false, kind: null, t0: 0, dur: CINE_FULL_DUR, booth: 2, keys: null, returnT: -1, returnFrom: null, frozenT: null };
const guideCol = { dim: new THREE.Color(0x9A8E7A), warm: new THREE.Color(0xFFE6B4) };

function cineParam() {
  try { return new URLSearchParams(window.location.search).get('cine'); } catch (e) { return null; }
}
function computeGuideBooth() {
  if (state.mode === 'seated' || state.mode === 'deskZoom') return null;
  if (state.seat !== null && !friendSeatedAt(state.seat)) return state.seat;
  const idx = [3, 2, 4, 1, 5, 0, 6].find((i) => !friendSeatedAt(i));
  return idx === undefined ? 2 : idx;
}
function cineKeysFor(booth) {
  const bx = BOOTH_X[booth];
  const s = bx < 0 ? 1 : -1;   // 방 가운데 쪽에서 빈자리로 다가간다 (나무를 피해 옆으로 돌아서)
  return [
    { p: [0.0, 3.1, 14.6], l: [0.0, 1.7, 4.0] },                     // 입구
    { p: [s * 3.4, 3.2, 10.6], l: [0.0, 1.4, 2.6] },                 // 읽기 데스크 옆을 돌아
    { p: [s * 4.3, 3.0, 5.0], l: [0.0, 1.1, 0.5] },                  // 힐링 서클을 옆에서 지나
    { p: [s * 2.9, 2.85, 0.2], l: [s * 2.6, 1.1, -6.5] },            // 나무 옆으로 빠져 창가 쪽으로
    { p: [bx + s * 4.4, 2.3, -5.4], l: [bx, 1.05, -12.0] },          // 빈 창가 자리로 활공
    { p: [bx + s * 1.05, 1.8, -7.7], l: [bx + s * 0.18, 1.02, -12.08] }, // 빈자리 스탠드를 프레임
  ];
}
function cineEval(t) {
  const keys = cine.keys || cineKeysFor(cine.booth);
  const total = CINE_SEG.reduce((a, b) => a + b, 0);
  t = clamp(t, 0, total);
  let acc = 0;
  for (let i = 0; i < CINE_SEG.length; i++) {
    const d = CINE_SEG[i];
    if (t <= acc + d || i === CINE_SEG.length - 1) {
      const k = clamp((t - acc) / d, 0, 1);
      const e = k * k * k * (k * (k * 6 - 15) + 10); // smootherstep
      const a = keys[i], b = keys[i + 1];
      return {
        pos: [lerp(a.p[0], b.p[0], e), lerp(a.p[1], b.p[1], e), lerp(a.p[2], b.p[2], e)],
        look: [lerp(a.l[0], b.l[0], e), lerp(a.l[1], b.l[1], e), lerp(a.l[2], b.l[2], e)],
      };
    }
    acc += d;
  }
  const last = keys[keys.length - 1];
  return { pos: last.p.slice(), look: last.l.slice() };
}
function applyCineCamera(t) {
  const s = cineEval(t);
  camState.pos.set(s.pos[0], s.pos[1], s.pos[2]);
  camState.look.set(s.look[0], s.look[1], s.look[2]);
  camera.position.copy(camState.pos);
  camera.lookAt(camState.look);
}
function startFullCinematic() {
  cine.kind = 'full';
  cine.active = true;
  cine.t0 = performance.now();
  cine.dur = CINE_FULL_DUR;
  cine.returnT = -1;
  cine.returnFrom = null;
  const g = computeGuideBooth();
  cine.booth = g === null ? 2 : g;
  cine.keys = cineKeysFor(cine.booth);
  document.body.classList.add('cinematic');
  $('#cineSkip').classList.remove('hidden');
  $('#cineVignette').classList.remove('hidden');
  applyCineCamera(0);
  updateLampStates();
}
function endCinematic(skipped) {
  if (!cine.active) return;
  cine.active = false;
  save(CINE_KEY, true);
  document.body.classList.remove('cinematic');
  $('#cineSkip').classList.add('hidden');
  $('#cineVignette').classList.add('hidden');
  if (skipped) {
    computeDesiredCamera();
    camState.pos.copy(camState.desiredPos);
    camState.look.copy(camState.desiredLook);
    camera.position.copy(camState.pos);
    camera.lookAt(camState.look);
    cine.returnT = -1;
    showToast('빛나는 창가 자리를 탭하면 앉아요 ✦', 3000);
  } else {
    cine.returnT = 0;
    cine.returnFrom = { pos: camState.pos.clone(), look: camState.look.clone() };
  }
  cine.kind = null;
  updateLampStates();
  /* '기다리는 모찌' ① 시네마틱이 끝나거나 건너뛰면 모찌가 다가와 먼저 인사한다 */
  if (window.LoungeWaiting && window.LoungeWaiting.onEntry) { try { window.LoungeWaiting.onEntry(!!skipped); } catch (err) { /* noop */ } }
}
function interruptCinematic() { if (cine.active) endCinematic(true); }
function playSoftSettle() {
  cine.kind = 'soft';
  cine.softAt = performance.now();
  const fade = $('#cineFade');
  if (fade) { fade.classList.remove('play'); void fade.offsetWidth; fade.classList.add('play'); }
  // 살짝 멀리서 시작해 부드럽게 자리 잡는 카메라 (1.7초 페이드와 함께)
  orbit.theta = orbitT.theta - 0.32;
  orbit.radius = orbitT.radius + 1.6;
  orbit.phi = clamp(orbitT.phi - 0.06, 0.45, 1.42);
  setTimeout(() => { if (cine.kind === 'soft') cine.kind = null; }, 1800);
}
function startEntranceCinematic() {
  const q = cineParam();
  const seen = !!load(CINE_KEY, false);
  if (q === '0') return null;                   // 디버그/테스트: 끄기
  if (q === '1' || !seen) { startFullCinematic(); return 'full'; } // 첫 방문: ~10초 시네마틱
  return 'soft';                                // 재방문: 로더가 걷힐 때 1.7초 페이드
}
function updateGuideLampPulse(t) {
  const g = world.guideBooth;
  const gs = world.guideLampSpot;
  if (g === null || g === undefined) { if (gs) gs.intensity = 0; return; }
  const h = 0.5 + 0.5 * Math.sin(t * 2.6);
  const shadeM = world.boothLampMats[g];
  const bulbM = world.boothBulbs[g];
  if (shadeM) shadeM.emissiveIntensity = 0.5 + 0.7 * h;
  if (bulbM) bulbM.color.copy(guideCol.dim).lerp(guideCol.warm, 0.35 + 0.65 * h);
  if (gs) {
    const bx = BOOTH_X[g];
    gs.position.set(bx + 0.66, 1.5, -12.06);
    gs.target.position.set(bx + 0.0, 0.8, -11.86);
    gs.target.updateMatrixWorld();
    gs.intensity = (0.45 + 0.5 * h) * (world.timeLamp || 1);
  }
}
$('#cineSkip').addEventListener('click', (e) => { e.stopPropagation(); endCinematic(true); });
// 시네마틱 중에는 화면 어디를 눌러도(바닥 탭 · 조이스틱 · 칩) 바로 건너뛴다
window.addEventListener('pointerdown', (e) => {
  if (!cine.active) return;
  if (e.target && e.target.closest && e.target.closest('#cineSkip')) return;
  interruptCinematic();
}, true);

/* ------------------------------------------------------------------ *
 * 12.6 ③ 모닥불 앰비언트 (장작 타는 소리 · 밤 벌레 소리 · Web Audio 절차 합성)
 *   ⑤ 휴식 시간 한정 '불멍 모드' (불멍 칩 · 카메라 줌인 · 마시멜로 굽기)
 * ------------------------------------------------------------------ */
const campAudio = {
  ctx: null, master: null, fireGain: null, cricketGain: null, rumbleGain: null, noise: null,
  level: 0, want: false, crackles: 0, chirps: 0, crackleT: 0.35, chirpT: 0.6, err: null,
};

function ensureCampAudio() {
  if (campAudio.ctx) {
    if (campAudio.ctx.state === 'suspended') { try { campAudio.ctx.resume(); } catch (e) {} }
    return;
  }
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const ctx = new AC();
    campAudio.ctx = ctx;
    const master = ctx.createGain(); master.gain.value = 0; master.connect(ctx.destination);
    campAudio.master = master;
    // 2초 화이트 노이즈 버퍼 (장작 우르르 + 타닥타닥)
    const len = Math.floor(ctx.sampleRate * 2);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const dd = buf.getChannelData(0);
    for (let i = 0; i < len; i++) dd[i] = Math.random() * 2 - 1;
    campAudio.noise = buf;
    const fireBus = ctx.createGain(); fireBus.gain.value = 1; fireBus.connect(master);
    campAudio.fireGain = fireBus;
    // 낮게 우르르 타는 소리: 저역 통과 노이즈 + 느린 일렁임
    const ns = ctx.createBufferSource(); ns.buffer = buf; ns.loop = true;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 300; lp.Q.value = 0.4;
    const rg = ctx.createGain(); rg.gain.value = 0.30;
    const lfo = ctx.createOscillator(); lfo.type = 'sine'; lfo.frequency.value = 0.37;
    const lfoG = ctx.createGain(); lfoG.gain.value = 0.09;
    lfo.connect(lfoG); lfoG.connect(rg.gain);
    ns.connect(lp); lp.connect(rg); rg.connect(fireBus);
    ns.start(); lfo.start();
    campAudio.rumbleGain = rg;
    // 밤 벌레 소리 버스
    const cricketBus = ctx.createGain(); cricketBus.gain.value = 0; cricketBus.connect(master);
    campAudio.cricketGain = cricketBus;
    if (ctx.state === 'suspended') { try { ctx.resume(); } catch (e) {} }
  } catch (e) { campAudio.err = String((e && e.message) || e); }
}

function spawnCampCrackle(strength) {
  const a = campAudio, ctx = a.ctx;
  if (!ctx || !a.noise || !a.fireGain) return;
  try {
    const t0 = ctx.currentTime + 0.008;
    const big = Math.random() < 0.16;
    const dur = big ? 0.06 + Math.random() * 0.05 : 0.012 + Math.random() * 0.028;
    const src = ctx.createBufferSource(); src.buffer = a.noise;
    const off = Math.random() * Math.max(0.05, a.noise.duration - dur - 0.03);
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass';
    bp.frequency.value = big ? 520 + Math.random() * 700 : 1100 + Math.random() * 2600;
    bp.Q.value = 1.1 + Math.random() * 2.6;
    const g = ctx.createGain();
    const peak = (big ? 0.46 : 0.14 + Math.random() * 0.2) * clamp(strength, 0.25, 1.2);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(peak, t0 + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur + 0.03);
    src.connect(bp); bp.connect(g); g.connect(a.fireGain);
    src.start(t0, off, dur + 0.05);
    a.crackles++;
  } catch (e) {}
}

function spawnCampChirp() {
  const a = campAudio, ctx = a.ctx;
  if (!ctx || !a.cricketGain) return;
  try {
    const t0 = ctx.currentTime + 0.02;
    const base = Math.random() < 0.5 ? 4180 : 4560;
    const pulses = 3 + Math.floor(Math.random() * 2);
    for (let i = 0; i < pulses; i++) {
      const osc = ctx.createOscillator(); osc.type = 'sine'; osc.frequency.value = base + (Math.random() - 0.5) * 90;
      const g = ctx.createGain();
      const s = t0 + i * 0.048;
      g.gain.setValueAtTime(0.0001, s);
      g.gain.linearRampToValueAtTime(0.15, s + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, s + 0.038);
      osc.connect(g); g.connect(a.cricketGain);
      osc.start(s); osc.stop(s + 0.05);
    }
    a.chirps++;
  } catch (e) {}
}

/* 매 프레임: 빈백에 앉으면 부드럽게 스며들고, 일어나거나 '소리 끄기'면 잦아든다 */
function updateCampAudio(dt) {
  const a = campAudio;
  const c = timeState.cur || timeState.target;
  const wantOn = a.want && !state.soundOff && state.mode === 'rest';
  const target = wantOn ? 1 : 0;
  a.level = damp(a.level, target, wantOn ? 1.9 : 1.5, dt);
  if (target === 0 && a.level < 0.004) a.level = 0;
  if (!a.ctx) return;
  if (a.master) a.master.gain.value = a.level;
  const cric = c ? c.cricket : 0.4;
  if (a.cricketGain) a.cricketGain.gain.value = cric;
  if (a.ctx.state !== 'running') { if (target > 0) { try { a.ctx.resume(); } catch (e) {} } return; }
  if (a.level < 0.03) return;
  const fireAmt = c ? c.fire : 0.9;
  a.crackleT -= dt;
  if (a.crackleT <= 0) {
    a.crackleT = (0.05 + Math.random() * 0.42) / clamp(0.45 + fireAmt * 0.7, 0.4, 1.5);
    spawnCampCrackle(clamp(0.45 + fireAmt * 0.6, 0.3, 1.25));
  }
  if (cric > 0.03) {
    a.chirpT -= dt;
    if (a.chirpT <= 0) { a.chirpT = 0.42 + Math.random() * 0.6; if (Math.random() < 0.82) spawnCampChirp(); }
  }
}
function campAudioState() {
  const a = campAudio, c = timeState.cur || timeState.target;
  return {
    created: !!a.ctx, ctxState: a.ctx ? a.ctx.state : 'none', want: a.want, soundOff: !!state.soundOff,
    level: +a.level.toFixed(3), masterGain: a.master ? +a.master.gain.value.toFixed(3) : 0,
    fireGain: a.fireGain ? +a.fireGain.gain.value.toFixed(2) : 0,
    cricketGain: a.cricketGain ? +a.cricketGain.gain.value.toFixed(2) : 0,
    cricketTarget: c ? +c.cricket.toFixed(2) : null, crackles: a.crackles, chirps: a.chirps, err: a.err,
  };
}

/* ①~⑤ 모닥불 · 빈백 · 불멍 모드 통합 진단 스냅숏 */
function campfireState() {
  const cf = world.campfire;
  const c = timeState.cur || timeState.target;
  const cu = world.cushionSquish || [];
  let sparkActive = 0, sparkMaxY = 0;
  if (cf) {
    for (let i = 0; i < SPARK_N; i++) {
      if (cf.spark.life[i] > 0) { sparkActive++; if (cf.spark.y[i] > sparkMaxY) sparkMaxY = cf.spark.y[i]; }
    }
  }
  const occ = [];
  for (let i = 0; i < 8; i++) occ.push(cushionOccupant(i));
  const R = playerDoll && playerDoll.rest ? playerDoll.rest : null;
  const domInfo = (sel) => {
    const n = $(sel);
    if (!n) return null;
    const cs = getComputedStyle(n);
    return { hidden: n.classList.contains('hidden'), opacity: +parseFloat(cs.opacity).toFixed(2), display: cs.display, visibility: cs.visibility };
  };
  return {
    time: effectiveTime(),
    flame: cf ? { scale: +cf.flames.scale.x.toFixed(2), layers: cf.flameMats.length, shaderTime: +cf.flameMats[0].uniforms.uTime.value.toFixed(2) } : null,
    light: cf ? { intensity: +cf.light.intensity.toFixed(3), color: cf.light.color.getHexString(), base: c ? +c.fireLight.toFixed(2) : null, flicker: +cf.flick.toFixed(2) } : null,
    sparks: { total: SPARK_N, active: sparkActive, maxY: +sparkMaxY.toFixed(2) },
    glowOpacity: cf ? +cf.glowMat.opacity.toFixed(2) : null,
    emberOpacity: cf ? +cf.emberMat.opacity.toFixed(2) : null,
    time01: c ? {
      fire: +c.fire.toFixed(2), fireLight: +c.fireLight.toFixed(2), fireCol: c.fireCol.getHexString(), circleMul: +c.circleMul.toFixed(2),
      circleLight: +world.lights.circleLight.intensity.toFixed(3), hemi: +world.lights.hemi.intensity.toFixed(3),
      shelf: +c.shelf.toFixed(2), shelfColor: world.shelfMats[0] ? +world.shelfMats[0].color.r.toFixed(2) : null,
    } : null,
    squish: cu.map((s) => +s.x.toFixed(2)),
    squishVel: cu.map((s) => +s.v.toFixed(2)),
    occupied: occ,
    playerRest: R ? {
      on: !!R.on, amt: +R.amt.toFixed(2), kind: R.kind || null, kt: +R.kt.toFixed(2), kdur: +R.kdur.toFixed(2), next: +R.next.toFixed(2),
      leanBack: +R.leanBack.toFixed(2), armsFwd: +R.armsFwd.toFixed(2), armsUp: +R.armsUp.toFixed(2), tilt: +R.tilt.toFixed(2), sleepy: +R.sleepy.toFixed(2),
    } : null,
    audio: campAudioState(),
    gaze: {
      active: state.fireGaze, debugForceChip: fireGazeDebugForce, glideOn: gazeGlide.on,
      chip: domInfo('#fireGazeChip'), chipText: $('#fireGazeChip') ? $('#fireGazeChip').textContent.replace(/\s+/g, ' ').trim() : null, chipBreak: !rhythmInfo().isFocus,
      ui: domInfo('#fireGazeUI'), exitText: $('#gazeExit') ? $('#gazeExit').textContent.trim() : null,
      cheerIdx: gaze.cheerIdx, cheerText: $('#gazeCheerText') ? $('#gazeCheerText').textContent : null,
      msg: gaze.msg, msgVisible: $('#gazeMsg') ? $('#gazeMsg').classList.contains('show') : false,
      marsh: {
        level: marsh.level, roasts: marsh.roasts, shakes: marsh.shakes, stage: marsh.stage, text: marsh.text,
        fill: $('#gazeGaugeFill') ? $('#gazeGaugeFill').style.width : null, stageText: $('#gazeStage') ? $('#gazeStage').textContent : null,
        mallowStage: $('#gazeMallow') ? $('#gazeMallow').getAttribute('data-stage') : null,
      },
      camDistToFire: +Math.hypot(camState.pos.x - CIRCLE.x, camState.pos.z - CIRCLE.z).toFixed(2),
      camPos: { x: +camState.pos.x.toFixed(2), y: +camState.pos.y.toFixed(2), z: +camState.pos.z.toFixed(2) },
      camLook: { x: +camState.look.x.toFixed(2), y: +camState.look.y.toFixed(2), z: +camState.look.z.toFixed(2) },
    },
  };
}

/* ---- ⑤ 휴식 시간 한정 '불멍 모드' ---- */
const GAZE_CHEERS = [
  '타닥타닥… 지금은 아무것도 안 해도 괜찮아',
  '쉬는 것도 공부의 일부야 — 불빛만 봐요',
  '숨 한 번 크게 쉬고, 따뜻한 불빛을 바라봐요',
  '오늘 한 만큼 충분히 잘했어',
  '천천히 — 불꽃도 그렇게 타올라',
];
let fireGazeDebugForce = false;
const gazeGlide = { on: false, t: 0, dur: 1.15, from: null };
const gaze = { cheerIdx: 0, msg: '', msgAt: 0, msgTimer: null };
const marsh = { level: 0, roasts: 0, shakes: 0, stage: 'white', text: '아직 하얗고 말랑해요' };

function marshStage(lv) {
  if (lv < 22) return { key: 'white', text: '아직 하얗고 말랑해요' };
  if (lv < 50) return { key: 'cream', text: '가장자리가 살짝 노릇노릇!' };
  if (lv < 78) return { key: 'golden', text: '황금빛 마시멜로 — 딱 먹기 좋아요' };
  if (lv < 105) return { key: 'toasted', text: '바삭하게 구워졌어요 🔥' };
  return { key: 'charred', text: '앗, 살짝 탔어요! 그래도 괜찮아' };
}
function hideGazeMsg() {
  const m = $('#gazeMsg');
  if (m) m.classList.remove('show');
  clearTimeout(gaze.msgTimer);
}
function gazeSay(text, ms) {
  const m = $('#gazeMsg');
  if (!m) return;
  gaze.msg = text; gaze.msgAt = Date.now();
  m.textContent = text;
  m.classList.remove('hidden');
  requestAnimationFrame(() => m.classList.add('show'));
  clearTimeout(gaze.msgTimer);
  gaze.msgTimer = setTimeout(() => { m.classList.remove('show'); }, ms || 1700);
}
function updateMarshUI() {
  const st = marshStage(marsh.level);
  marsh.stage = st.key; marsh.text = st.text;
  const m = $('#gazeMallow'), g = $('#gazeGaugeFill'), s = $('#gazeStage');
  if (m) m.setAttribute('data-stage', st.key);
  if (g) g.style.width = Math.round(clamp(marsh.level / 105, 0, 1) * 100) + '%';
  if (s) s.textContent = st.text;
}
function marshReset() {
  marsh.level = 0; marsh.roasts = 0; marsh.shakes = 0;
  updateMarshUI();
}
function gazeRoast() {
  if (!state.fireGaze) return;
  marsh.roasts++;
  marsh.level = Math.min(140, marsh.level + 16);
  updateMarshUI();
  const btn = $('#gazeRoast');
  if (btn) { btn.classList.remove('pop'); void btn.offsetWidth; btn.classList.add('pop'); }
  if (campAudio.ctx && state.mode === 'rest' && !state.soundOff) spawnCampCrackle(1.1);
  gazeSay('🔥 ' + marsh.text, 1900);
}
function gazeShake() {
  if (!state.fireGaze) return;
  marsh.shakes++;
  marsh.level = Math.min(140, marsh.level + 3);
  updateMarshUI();
  const stick = $('#gazeStick');
  if (stick) { stick.classList.remove('wiggle'); void stick.offsetWidth; stick.classList.add('wiggle'); }
  gazeSay('빙글~ 마시멜로를 골고루 돌렸어', 1700);
}
function renderGazeCheer() {
  const t = $('#gazeCheerText');
  if (t) t.textContent = GAZE_CHEERS[gaze.cheerIdx % GAZE_CHEERS.length];
}
function updateFireGazeChip() {
  const chip = $('#fireGazeChip');
  if (!chip) return;
  const breakNow = !rhythmInfo().isFocus;
  const show = !state.fireGaze && !cine.active && !anySheetOpen() && state.mode === 'rest' && state.cushion !== null && (breakNow || fireGazeDebugForce);
  chip.classList.toggle('hidden', !show);
  if (show) {
    const bar = $('#bottombar');
    if (bar) {
      const r = bar.getBoundingClientRect();
      chip.style.bottom = Math.round(Math.max(16, window.innerHeight - r.top + 10)) + 'px';
    }
    chip.classList.toggle('debug-on', !breakNow);
  }
}
function enterFireGaze() {
  if (state.fireGaze) return false;
  if (cine.active) return false;
  if (state.mode !== 'rest' || state.cushion === null) { showToast('힐링 서클 빈백에 앉았을 때 불멍 모드를 켤 수 있어요'); return false; }
  if (anySheetOpen()) closeAllSheets();
  state.fireGaze = true;
  // 지금 카메라 위치에서 모닥불을 빙 돌아 들어가는 궤도 글라이드 시작
  gazeGlide.on = true; gazeGlide.t = 0;
  gazeGlide.from = { x: camState.pos.x, y: camState.pos.y, z: camState.pos.z, lx: camState.look.x, ly: camState.look.y, lz: camState.look.z };
  document.body.classList.add('fire-gaze');
  if (bubbleSprite) bubbleSprite.visible = false;
  $('#fireGazeChip').classList.add('hidden');
  $('#fireGazeUI').classList.remove('hidden');
  marshReset();
  gaze.cheerIdx = 0; renderGazeCheer();
  const exit = $('#gazeExit'); if (exit) exit.blur();
  gazeSay('모닥불 앞에 딱 자리 잡았어요 🔥', 2200);
  return true;
}
function exitFireGaze() {
  if (!state.fireGaze) return;
  state.fireGaze = false;
  document.body.classList.remove('fire-gaze');
  $('#fireGazeUI').classList.add('hidden');
  hideGazeMsg();
  setCameraPreset();
  updateFireGazeChip();
}
$('#fireGazeChip').addEventListener('click', () => enterFireGaze());
$('#gazeExit').addEventListener('click', () => exitFireGaze());
$('#gazeRoast').addEventListener('click', () => gazeRoast());
$('#gazeShake').addEventListener('click', () => gazeShake());
$('#gazeCheer').addEventListener('click', () => { gaze.cheerIdx++; renderGazeCheer(); });
// 모바일 브라우저 정책: 오디오 컨텍스트가 잠들어 있으면 다음 터치에 깨운다
window.addEventListener('pointerdown', () => {
  if (campAudio.ctx && campAudio.ctx.state === 'suspended') { try { campAudio.ctx.resume(); } catch (e) {} }
}, true);

/* ------------------------------------------------------------------ *
 * 13. 스탠드 & 램프 상태
 * ------------------------------------------------------------------ */
function updateLampStates() {
  const seated = state.mode === 'seated' || state.mode === 'deskZoom';
  const info = rhythmInfo();
  const guide = computeGuideBooth();
  world.guideBooth = guide;
  for (let i = 0; i < 7; i++) {
    const isPlayer = seated && state.seat === i;
    const friendHere = friends.find((f) => f.booth === i);
    let on = false;
    const isGuide = !seated && guide === i;
    if (isPlayer) on = true;
    else if (friendHere) on = (info.isFocus && (friendHere.state === 'seat' || friendHere.state === 'toDesk'));
    const shadeM = world.boothLampMats[i];
    const bulbM = world.boothBulbs[i];
    if (shadeM) shadeM.emissiveIntensity = on ? 1.5 : (isGuide ? 0.85 : 0.12);
    if (bulbM) { bulbM.color.setHex(on ? 0xFFF0CB : (isGuide ? 0xFFE3B0 : 0x8C8272)); }
  }
  const sp = world.playerLampSpot;
  if (sp) {
    if (seated && state.seat !== null) {
      const bx = BOOTH_X[state.seat];
      sp.position.set(bx + 0.66, 1.5, -12.06);
      sp.target.position.set(bx + 0.0, 0.8, -11.86);
      sp.target.updateMatrixWorld();
      sp.intensity = 1.6 * (world.timeLamp || 1);
    } else {
      sp.intensity = 0;
    }
  }
  const gs = world.guideLampSpot;
  if (gs) {
    if (guide !== null && guide !== undefined) {
      const bx = BOOTH_X[guide];
      gs.position.set(bx + 0.66, 1.5, -12.06);
      gs.target.position.set(bx + 0.0, 0.8, -11.86);
      gs.target.updateMatrixWorld();
      gs.intensity = 0.7 * (world.timeLamp || 1);
    } else {
      gs.intensity = 0;
    }
  }
}
function onRhythmChange(isFocus) {
  if (isFocus) {
    showToast('집중 시간이에요! 15분 같이 집중해요 ✦');
  } else {
    showToast('2분 힐링 시간이에요. 친구들이 힐링 서클로 모여요 ✿', 3800);
  }
  syncFriendsToRhythm(false);
  updateLampStates();
  // ③ 집중↔휴식 자동 크로스페이드 (수동 모드·재생 전이면 아무것도 하지 않는다)
  applyAutoMusic(isFocus, MUSIC_AUTO_FADE);
  syncMusicUI();
  // ⑤ 불멍 모드는 휴식 시간 한정 — 집중 시간이 돌아오면 좀처럼 나와 준다
  if (!isFocus) {
    updateFireGazeChip();
  } else if (state.fireGaze) {
    exitFireGaze();
    showToast('집중 시간이 시작됐어요 · 불멍 모드에서 나왔어요', 3200);
  }
  updateFireGazeChip();
}

/* ------------------------------------------------------------------ *
 * 14. 메인 루프
 * ------------------------------------------------------------------ */
let elapsed = 0;
let lastCamMode = '';
function animate(now) {
  requestAnimationFrame(animate);
  const dt = Math.min(0.05, (now - clockLast) / 1000 || 0.016);
  clockLast = now;
  elapsed += dt;

  // 궤도 보간
  orbit.theta = damp(orbit.theta, orbitT.theta, 8, dt);
  orbit.phi = damp(orbit.phi, orbitT.phi, 8, dt);
  orbit.radius = damp(orbit.radius, orbitT.radius, 6, dt);
  orbit.lift = damp(orbit.lift, orbitT.lift, 8, dt);

  // 플레이어 이동
  updatePlayerMovement(dt);

  // ② 빈백 스프링 (앉으면 푹 꺼지고 일어나면 부풀어 오름)
  updateCushionSquish(dt);

  // 플레이어 인형 위치/애니
  if (playerDoll) {
    playerDoll.root.visible = state.mode !== 'deskZoom';
    const restSq = (state.mode === 'rest' && state.cushion !== null && world.cushionSquish[state.cushion]) ? clamp(world.cushionSquish[state.cushion].x, 0, 1.2) : 0;
    const baseY = (state.mode === 'seated' || state.mode === 'deskZoom') ? SEAT_Y : state.mode === 'rest' ? (0.30 + 0.06 * restSq) : 0;
    playerDoll.root.position.x = player.pos.x;
    playerDoll.root.position.z = player.pos.z;
    playerDoll.root.position.y = damp(playerDoll.root.position.y, baseY, 12, dt);
    // 회전 보간 (ry는 updatePlayerMovement에서 보간)
    playerDoll.root.rotation.y = player.ry;
    // ② 빈백에 앉아 있으면 기대어 앉는 자세 + 잔잔한 휴식 마이크로 모션
    playerDoll.rest.on = state.mode === 'rest';
    animateDoll(playerDoll, elapsed, dt, player.moving);
    if (player.label) {
      const bobHide = state.mode === 'seated' || state.mode === 'deskZoom' || state.fireGaze || state.mode === 'rest';
      player.label.visible = !bobHide;
      player.label.position.set(player.pos.x, playerDoll.root.position.y + 1.42, player.pos.z);
    }
    if (bubbleSprite) {
      bubbleSprite.position.set(player.pos.x, playerDoll.root.position.y + 1.72, player.pos.z);
    }
  }

  updateFriends(dt, elapsed);

  // ① 빈백 스프링·불꽃·불티·불빛과 ③ 장작·밤벌레 소리는 시간대 보간 뒤에 갱신한다(아래)

  // ① 입장 시네마틱 (첫 방문 ~10초 투어)
  if (cine.active) {
    if (cine.frozenT !== null) { applyCineCamera(cine.frozenT); }
    else {
      const ct = (performance.now() - cine.t0) / 1000;
      if (ct >= cine.dur) endCinematic(false);
      else applyCineCamera(ct);
    }
  }

  // 카메라
  computeDesiredCamera();
  if (cine.returnT >= 0 && !cine.active) {
    // 시네마틱이 끝난 뒤 원래 시점으로 부드럽게 복귀
    cine.returnT += dt;
    const k = clamp(cine.returnT / 1.6, 0, 1);
    const e = k * k * (3 - 2 * k);
    camState.pos.lerpVectors(cine.returnFrom.pos, camState.desiredPos, e);
    camState.look.lerpVectors(cine.returnFrom.look, camState.desiredLook, e);
    if (k >= 1) { cine.returnT = -1; cine.returnFrom = null; }
  } else if (!cine.active) {
    camState.pos.x = damp(camState.pos.x, camState.desiredPos.x, 6.5, dt);
    camState.pos.y = damp(camState.pos.y, camState.desiredPos.y, 6.5, dt);
    camState.pos.z = damp(camState.pos.z, camState.desiredPos.z, 6.5, dt);
    camState.look.x = damp(camState.look.x, camState.desiredLook.x, 7.5, dt);
    camState.look.y = damp(camState.look.y, camState.desiredLook.y, 7.5, dt);
    camState.look.z = damp(camState.look.z, camState.desiredLook.z, 7.5, dt);
  }
  camera.position.copy(camState.pos);
  camera.lookAt(camState.look);

  // FOV (책상 확대는 살짝 좌은 화각)
  const fovTarget = state.mode === 'deskZoom' ? 46 : 55;
  if (Math.abs(camera.fov - fovTarget) > 0.05) {
    camera.fov = damp(camera.fov, fovTarget, 9, dt);
    camera.updateProjectionMatrix();
  }

  // 가림 투명화
  updateOcclusion(dt);

  // ① 빈자리 안내등 따뜻한 맥박 · ③ 음악 크로스페이드 진행
  updateGuideLampPulse(elapsed);
  updateAudioMix(now);

  // 시간대 보간
  updateTimeLerp(dt);
  // ①·④ 모닥불 불꽃 · 불티 · 깜빡이는 불빛 (시간대 보간이 끝난 뒤에 덮어써야 깜빡임이 살아 있다) + ③ 소리
  updateCampfire(dt, elapsed);
  updateCampAudio(dt);
  // ⑤ 불멍 모드 궤도 글라이드 진행
  if (gazeGlide.on) {
    gazeGlide.t += dt;
    if (gazeGlide.t >= gazeGlide.dur) gazeGlide.on = false;
  }
  // 파리 밤: 에펠탑 금빛 불빛 입자가 아주 천천히 반짝임
  if (world.parisNight && world.parisNight.spark) {
    world.parisNight.sparkMat.opacity = world.parisNight.cur * (0.36 + 0.22 * Math.sin(elapsed * 2.3));
  }

  // 음악 노트
  for (const n of world.bubbles) {
    const b = n.base;
    n.sprite.position.y = b.y + Math.sin(elapsed * 1.3 + b.ph) * 0.16;
    n.sprite.position.x = b.x + Math.sin(elapsed * 0.7 + b.ph) * 0.12;
    n.sprite.material.opacity = 0.55 + Math.sin(elapsed * 1.7 + b.ph) * 0.3;
  }

  // 구역 안(힐링 서클) 판정 변동 시 하단 바 갱신
  const nearCircleNow = state.mode === 'walk' && Math.hypot(player.pos.x - CIRCLE.x, player.pos.z - CIRCLE.z) < 3.4;
  const barKey = state.mode + (nearCircleNow ? ':c' : '');
  if (barKey !== lastBarKey) { lastBarKey = barKey; renderBottombar(); }

  /* '기다리는 모찌' 5종(인사·기다림·선물·하루·이름표) 갱신 */
  if (window.LoungeWaiting && window.LoungeWaiting.update) { try { window.LoungeWaiting.update(dt); } catch (err) { /* noop */ } }

  renderer.render(scene, camera);
}
let lastBarKey = '';

/* ------------------------------------------------------------------ *
 * 15. 초기화
 * ------------------------------------------------------------------ */
function onResize() {
  const w = window.innerWidth, h = window.innerHeight;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h, false);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  layoutMiniPlayer();
  if (typeof updateFireGazeChip === 'function') updateFireGazeChip();
}

function loadImageTexture(url) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const tex = new THREE.Texture(img);
      tex.encoding = THREE.sRGBEncoding;
      tex.anisotropy = MAX_ANISO;
      tex.needsUpdate = true;
      resolve({ tex, w: img.naturalWidth, h: img.naturalHeight });
    };
    img.onerror = () => resolve(null);
    img.src = url;
  });
}

/* ---- WebGL 컨텍스트 손실/복구 대응 (모바일 백그라운드·GPU 리셋 등) ---- */
function setupContextRecovery() {
  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    try { sessionStorage.setItem('lounge15_ctxlost', '1'); } catch (err) {}
    showToast('화면을 다시 준비하고 있어요…', 4000);
  }, false);
  canvas.addEventListener('webglcontextrestored', () => {
    // 텍스처 표시가 깨지는 경우가 있어, 저장된 상태 그대로 페이지를 다시 불러와 깨끗하게 복구한다.
    try { window.location.reload(); } catch (err) {}
  }, false);
}

async function init() {
  const fill = $('#loaderFill');
  let prog = 0;
  const bump = (p) => { prog = Math.max(prog, p); fill.style.width = Math.round(prog * 100) + '%'; };

  canvas = $('#glcanvas');
  // WebGL 지원 확인
  let gl = null;
  try { gl = canvas.getContext('webgl2') || canvas.getContext('webgl'); } catch (e) { gl = null; }
  if (!gl || !window.THREE) {
    $('#loader').classList.add('hidden');
    $('#webglError').classList.remove('hidden');
    return;
  }
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  } catch (e) {
    $('#loader').classList.add('hidden');
    $('#webglError').classList.remove('hidden');
    return;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.toneMapping = THREE.NoToneMapping;
  MAX_ANISO = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  bump(0.12);

  scene = new THREE.Scene();
  scene.background = new THREE.Color(0xBFD3E6);
  camera = new THREE.PerspectiveCamera(55, window.innerWidth / window.innerHeight, 0.1, 120);
  camera.position.set(0, 3, 18);

  initMaterials();
  bump(0.2);

  // 창밖 파노라마 사진 5장 로드 (없으면 원본 jpg로 대체)
  const winLoad = WINDOWS.map((w) => loadImageTexture('assets/windows/' + w.id + '_pano.jpg').then((r) => r || loadImageTexture('assets/windows/' + w.id + '.jpg')));
  let done = 0;
  winLoad.forEach((p) => p.then((res) => { done++; bump(0.2 + 0.45 * (done / 5)); if (res) world.windowBaseTex[res.id || ''] = res; }));
  const results = await Promise.all(winLoad);
  WINDOWS.forEach((w, i) => { if (results[i]) world.windowBaseTex[w.id] = results[i]; });
  bump(0.68);

  buildWorld();
  bump(0.82);
  setupContextRecovery();
  await ensureNightOverlay();   // 지금 배경의 밤 야경 파노라마 (없으면 조용히 건너뛰고 낮 사진을 그대로 쓴다)
  applyWindowBackdrop();
  applyTimeTarget(true);
  drawPostit();
  updateDeskPositions();
  applyDecorVisibility();
  updateLampStates();
  setupInput();
  bindSettings();
  syncMusicUI();
  tickRhythm();
  setInterval(tickRhythm, 500);
  setInterval(() => { updateLampStates(); }, 2000);
  // 초기 리듬 상태 반영
  lastRhythmFocus = rhythmInfo().isFocus;
  syncFriendsToRhythm(true);
  renderBottombar();

  // 플레이어 초기 위치: 입구 앞
  player.pos.set(0, 0, 10.4);
  player.ry = Math.PI; player.targetRy = Math.PI;
  orbit.theta = orbitT.theta = -0.5; orbit.phi = orbitT.phi = 1.05; orbit.radius = orbitT.radius = 7.4; orbit.lift = orbitT.lift = 0;

  // 첫 카메라 세팅
  computeDesiredCamera();
  camState.pos.copy(camState.desiredPos); camState.look.copy(camState.desiredLook);
  camera.position.copy(camState.pos); camera.lookAt(camState.look);

  // ① 입장 시네마틱: 첫 방문이면 ~10초 투어(로더 뒤에서 바로 시작), 재방문이면 로더가 걷힐 때 1.7초 페이드
  const startCine = startEntranceCinematic();
  refreshReviewUI();

  bump(0.95);
  renderer.render(scene, camera);
  bump(1);
  requestAnimationFrame((t) => { clockLast = t; animate(t); });

  setTimeout(() => {
    $('#loader').classList.add('fade');
    setTimeout(() => $('#loader').classList.add('hidden'), 500);
    if (startCine === 'soft') playSoftSettle();
    if (cine.active) {
      // 시네마틱 중에는 안내 토스트 없이 ‘건너뛰기’만 보여준다
    } else if (state.seat === null) {
      showToast('바닥을 탭하거나 오른쪽 조이스틱으로 걸어 보세요 · 빈 창가 자리에 앉을 수 있어요', 4200);
    } else {
      showToast(`다시 오셨네요! 창가 ${state.seat + 1}번 내 자리를 저장해 두었어요`, 3600);
    }
    try {
      if (sessionStorage.getItem('lounge15_ctxlost')) {
        sessionStorage.removeItem('lounge15_ctxlost');
        showToast('화면이 다시 준비됐어요 · 있던 자리와 꾸밈은 그대로예요', 3600);
      }
    } catch (err) {}
    /* '기다리는 모찌' ① 시네마틱이 없는 입장(재방문·?cine=0)에서도 로더가 걷힌 뒤 모찌가 먼저 인사 */
    if (!cine.active && window.LoungeWaiting && window.LoungeWaiting.onEntry) {
      setTimeout(() => { if (!cine.active) { try { window.LoungeWaiting.onEntry(false); } catch (err) { /* noop */ } } }, startCine === 'soft' ? 1300 : 400);
    }
  }, 350);

  // '기다리는 모찌'(waiting.js)가 장면·플레이어·앉기 기능을 안전하게 빌려 쓰는 최소 다리
  window.__lounge15Bridge = {
    THREE, scene, camera, renderer, state, world, player, friends, interactables,
    CIRCLE, BOOTH_X, SEAT_Z, SEAT_Y, cushionPos,
    buildDoll, startDollIdle, animateDoll, showBubble, showToast,
    sitAt, standUp, sitCushion, standFromCushion, enterDeskZoom, exitDeskZoom, setCameraPreset,
    std, blobShadow, makeCanvas, canvasTex,
  };

  // 디버그/테스트 훅
  window.__lounge = {
    state,
    getState() {
      const info = rhythmInfo();
      return {
        character: state.character, windowId: state.windowId, timeMode: state.timeMode, effectiveTime: effectiveTime(),
        seat: state.seat, props: Object.assign({}, state.props), postitColor: state.postitColor, postitIdx: state.postitIdx,
        nickname: state.nickname, mode: state.mode, cushion: state.cushion, focusMode: state.focusMode,
        lessons: JSON.parse(JSON.stringify(state.lessons)),
        musicTrack: state.musicTrack, musicPlaying: state.musicPlaying,
        miniPlayerVisible: !$('#miniPlayer').classList.contains('hidden'),
        barMode: barModeCache,
        playerPos: { x: +player.pos.x.toFixed(2), z: +player.pos.z.toFixed(2), ry: +player.ry.toFixed(2) },
        cameraPos: { x: +camState.pos.x.toFixed(2), y: +camState.pos.y.toFixed(2), z: +camState.pos.z.toFixed(2) },
        orbit: { theta: +orbit.theta.toFixed(3), phi: +orbit.phi.toFixed(3), radius: +orbit.radius.toFixed(2), lift: +orbit.lift.toFixed(2) },
        rhythm: { isFocus: info.isFocus, remain: Math.round(info.remain) },
        friends: friends.map((f) => ({ type: f.doll.id, state: f.state, booth: f.booth, cushion: f.cushion, x: +f.pos.x.toFixed(2), z: +f.pos.z.toFixed(2) })),
        occludedCount,
        audio: (() => { const ap = players[activePlayer]; return { paused: ap.paused, src: ap.currentSrc || ap.src, time: +ap.currentTime.toFixed(2), loop: ap.loop, readyState: ap.readyState, volume: +ap.volume.toFixed(2) }; })(),
        audioVolumes: players.map((p) => +p.volume.toFixed(2)),
        musicAuto: (() => {
          const m = musicModeInfo();
          return { enabled: m.auto, phase: m.phase, label: m.label, target: m.target, offDate: load(MUSIC_AUTO_OFF_KEY, ''), offToday: !m.auto, mixing: !!mix, mixTarget: mix ? mix.targetId : null, mixK: mix ? +clamp((performance.now() - mix.t0) / (mix.dur * 1000), 0, 1).toFixed(2) : null };
        })(),
        ambientState: ambient.ctx ? ambient.ctx.state : 'none',
        ambientGain: ambient.master ? +ambient.master.gain.value.toFixed(2) : 0,
        sheetsOpen: openSheetId,
        lessonUI: { subject: lessonUI.subject, view: lessonUI.view, step: lessonUI.step, guidedIdx: lessonUI.guidedIdx, reflection: lessonUI.reflection },
        cinematic: { active: cine.active, kind: cine.kind, elapsed: cine.active ? +((cine.frozenT !== null ? cine.frozenT : (performance.now() - cine.t0) / 1000)).toFixed(2) : 0, dur: cine.dur, booth: cine.booth, seen: !!load(CINE_KEY, false), skipVisible: !$('#cineSkip').classList.contains('hidden'), returning: cine.returnT >= 0, softSettle: cine.softAt ? +((performance.now() - cine.softAt) / 1000).toFixed(2) : null },
        guideBooth: world.guideBooth === undefined ? null : world.guideBooth,
        guideLamp: world.guideBooth !== null && world.guideBooth !== undefined ? { emissive: +world.boothLampMats[world.guideBooth].emissiveIntensity.toFixed(2), spot: world.guideLampSpot ? +world.guideLampSpot.intensity.toFixed(2) : 0 } : null,
        reviewQueue: JSON.parse(JSON.stringify(reviewQueue)),
        dueReviews: dueReviewItems().map((it) => ({ id: it.id, subject: it.subject, step: it.step, idx: it.idx, label: it.label, stage: it.stage, badge: reviewBadgeOf(it.stage), due: it.due })),
        reviewBannerVisible: $('#reviewBanner') ? !$('#reviewBanner').classList.contains('hidden') : false,
        reviewBannerText: $('#reviewBanner') ? ($('#reviewBanner').textContent || '').replace(/\s+/g, ' ').trim() : '',
        webglInfo: renderer.info.render,
        campfire: campfireState(),
      };
    },
    setCamera(theta, phi, radius, lift) { orbitT.theta = orbit.theta = theta; orbitT.phi = orbit.phi = phi; if (radius) orbitT.radius = orbit.radius = radius; if (lift !== undefined) orbitT.lift = orbit.lift = lift; },
    orbitTo(theta, phi, radius, lift) { if (theta !== undefined) orbitT.theta = theta; if (phi !== undefined) orbitT.phi = phi; if (radius !== undefined) orbitT.radius = radius; if (lift !== undefined) orbitT.lift = lift; },
    teleport(x, z, ry) { player.pos.set(x, 0, z); player.path = []; player.pending = null; if (ry !== undefined) { player.ry = player.targetRy = ry; } resolveCollisions(player.pos); },
    setRhythmOffset(sec) { rhythmOffset.sec = sec; lastRhythmFocus = rhythmInfo().isFocus; syncFriendsToRhythm(true); updateLampStates(); tickRhythm(); },
    snapCamera() { computeDesiredCamera(); camState.pos.copy(camState.desiredPos); camState.look.copy(camState.desiredLook); camera.position.copy(camState.pos); camera.lookAt(camState.look); },
    cinematic: {
      skip() { endCinematic(true); },
      start() { startFullCinematic(); },
      setTime(sec) { if (cine.active) { cine.t0 = performance.now() - sec * 1000; applyCineCamera(sec); } },
      freeze(sec) { if (cine.active) { cine.frozenT = clamp(sec, 0, CINE_FULL_DUR - 0.05); applyCineCamera(cine.frozenT); } },
      unfreeze() { cine.frozenT = null; if (cine.active) cine.t0 = performance.now(); },
      state() { return { active: cine.active, kind: cine.kind, elapsed: cine.active ? +((performance.now() - cine.t0) / 1000).toFixed(2) : 0, dur: cine.dur, booth: cine.booth, returning: cine.returnT >= 0, seen: !!load(CINE_KEY, false) }; },
    },
    review: {
      queue() { return JSON.parse(JSON.stringify(reviewQueue)); },
      due() { return dueReviewItems(); },
      seedDue(itemId, stage) { const it = reviewQueue.find((x) => x.id === itemId); if (it) { it.stage = stage === undefined ? 0 : stage; it.due = dayKey(); saveReviewQueue(); } return JSON.parse(JSON.stringify(reviewQueue)); },
      clear() { reviewQueue = []; saveReviewQueue(); },
    },
    music: {
      autoState() { return musicModeInfo(); },
      setAuto(on) { setAutoMusicEnabled(!!on); },
      crossfade(id, dur) { return crossfadeTo(id, dur || MUSIC_AUTO_FADE, true); },
    },
    jumpFriendsToRhythm() { syncFriendsToRhythm(true); updateLampStates(); },
    campfire: {
      state() { return campfireState(); },
      triggerIdle(kind, dur) { return playerDoll ? startDollIdle(playerDoll, kind, dur) : null; },
      setForceChip(on) { fireGazeDebugForce = !!on; updateFireGazeChip(); return fireGazeDebugForce; },
      gaze: {
        enter() { return enterFireGaze(); },
        exit() { exitFireGaze(); return state.fireGaze; },
        roast() { gazeRoast(); return Object.assign({}, marsh); },
        shake() { gazeShake(); return Object.assign({}, marsh); },
        setCheer(i) { gaze.cheerIdx = i; renderGazeCheer(); return gaze.cheerIdx; },
      },
      audio: { ensure() { ensureCampAudio(); return campAudioState(); }, state() { return campAudioState(); }, setMuted(on) { setSoundOff(!!on); return state.soundOff; } },
    },
    project(x, y, z) {
      const v = new THREE.Vector3(x, y, z).project(camera);
      return { x: (v.x * 0.5 + 0.5) * window.innerWidth, y: (-v.y * 0.5 + 0.5) * window.innerHeight, visible: v.z < 1 };
    },
    sceneCount() { return scene.children.length; },
    skyPng(kind) { return skyCanvas(kind).toDataURL('image/jpeg', 0.82); },
    sceneChildInfo(i) {
      const o = scene.children[i];
      return { i, type: o.type, geo: o.geometry ? o.geometry.type : '', pos: o.position.toArray().map((v) => +v.toFixed(2)), scale: o.scale.toArray().map((v) => +v.toFixed(2)), children: o.children.length, mat: o.material ? o.material.type : '', col: o.material && o.material.color ? o.material.color.getHexString() : null, op: o.material ? o.material.opacity : null, vis: o.visible };
    },
    sceneMask(from, to, vis) {
      for (let i = from; i < to && i < scene.children.length; i++) scene.children[i].visible = vis;
    },
    debugFindDark(px, py) {
      const gl = renderer.getContext();
      const w = gl.drawingBufferWidth, h = gl.drawingBufferHeight;
      const sx = Math.round((px / window.innerWidth) * w), sy = Math.round((1 - py / window.innerHeight) * h);
      const buf = new Uint8Array(4);
      const lum = () => { renderer.render(scene, camera); gl.readPixels(sx, sy, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, buf); return buf[0] + buf[1] + buf[2]; };
      const base = lum();
      const n = scene.children.length;
      const saved = scene.children.map((o) => o.visible);
      const setRange = (a, b, v) => { for (let i = a; i < b && i < n; i++) scene.children[i].visible = v; };
      const test = (a, b) => { setRange(a, b, false); const l = lum(); setRange(a, b, saved.slice(a, b)); return l - base; };
      if (test(0, n) < 40) return { base, found: -1 };
      let a = 0, b = n;
      while (b - a > 1) {
        const mid = (a + b) >> 1;
        if (test(a, mid) >= 40) b = mid; else a = mid;
      }
      setRange(0, n, saved[0]); for (let i = 0; i < n; i++) scene.children[i].visible = saved[i];
      const o = scene.children[a];
      let parent = o.parent, chain = [];
      while (parent && parent !== scene) { chain.push(parent.type + (parent.name ? ':' + parent.name : '') + ' kids=' + parent.children.length); parent = parent.parent; }
      return { base, found: a, type: o.type, geo: o.geometry ? o.geometry.type : '', pos: o.position.toArray().map((v) => +v.toFixed(2)), scale: o.scale.toArray().map((v) => +v.toFixed(2)), mat: o.material ? o.material.type : '', col: o.material && o.material.color ? o.material.color.getHexString() : null, op: o.material ? o.material.opacity : null, kids: o.children.length, chain };
    },
    debugObjects(cx, cy) {
      const out = [];
      scene.traverse((o) => {
        if (!o.isMesh && !o.isSprite) return;
        const wp = o.getWorldPosition(new THREE.Vector3());
        const p = wp.clone().project(camera);
        const sx = (p.x * 0.5 + 0.5) * window.innerWidth, sy = (-p.y * 0.5 + 0.5) * window.innerHeight;
        if (p.z < 1 && Math.abs(sx - cx) < 170 && Math.abs(sy - cy) < 320) {
          out.push({ t: o.type, g: o.geometry ? o.geometry.type : '', wp: wp.toArray().map((v) => +v.toFixed(1)), sc: o.scale.toArray().map((v) => +v.toFixed(2)), sx: Math.round(sx), sy: Math.round(sy), vis: o.visible, m: o.material ? o.material.type : '', col: o.material && o.material.color ? o.material.color.getHexString() : null, op: o.material ? o.material.opacity : null, tr: o.material ? !!o.material.transparent : null });
        }
      });
      return out;
    },
    decorVis() {
      const p = world.decorParts || {};
      return { holder: !!(p.holder && p.holder.visible), plant: !!(p.plant && p.plant.visible), mug: !!(p.mug && p.mug.visible), stars: !!(p.stars && p.stars.visible), light: !!(p.miniLight && p.miniLight.visible), postit: !!(world.postitGroup && world.postitGroup.visible), postitX: world.postitGroup ? world.postitGroup.position.x : null };
    },
    frameStats() {
      renderer.render(scene, camera);
      const gl = renderer.getContext();
      const w = gl.drawingBufferWidth, h = gl.drawingBufferHeight;
      const buf = new Uint8Array(4);
      let sum = 0, sum2 = 0, n = 0, dark = 0;
      for (let gy = 1; gy <= 14; gy++) for (let gx = 1; gx <= 14; gx++) {
        const px = Math.round(w * gx / 15), py = Math.round(h * (0.22 + 0.56 * gy / 15));
        gl.readPixels(px, py, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, buf);
        const l = 0.299 * buf[0] + 0.587 * buf[1] + 0.114 * buf[2];
        sum += l; sum2 += l * l; n++; if (l < 95) dark++;
      }
      const mean = sum / n;
      return { mean: +mean.toFixed(1), std: +Math.sqrt(Math.max(0, sum2 / n - mean * mean)).toFixed(1), darkFrac: +(dark / n).toFixed(3), w, h };
    },
    pixelStats(x0, y0, x1, y1) {
      renderer.render(scene, camera);
      const gl = renderer.getContext();
      const w = gl.drawingBufferWidth, h = gl.drawingBufferHeight;
      const sx = Math.max(0, Math.round((x0 / window.innerWidth) * w));
      const syTop = Math.max(0, Math.round((y0 / window.innerHeight) * h));
      const sw = Math.min(w - sx, Math.max(1, Math.round(((x1 - x0) / window.innerWidth) * w)));
      const sh = Math.min(h - syTop, Math.max(1, Math.round(((y1 - y0) / window.innerHeight) * h)));
      const glY = h - syTop - sh;
      const buf = new Uint8Array(sw * sh * 4);
      gl.readPixels(sx, glY, sw, sh, gl.RGBA, gl.UNSIGNED_BYTE, buf);
      let sum = 0, sum2 = 0, n = 0, dark = 0;
      for (let i = 0; i < buf.length; i += 4) {
        const l = 0.299 * buf[i] + 0.587 * buf[i + 1] + 0.114 * buf[i + 2];
        sum += l; sum2 += l * l; n++; if (l < 110) dark++;
      }
      const mean = sum / n;
      return { mean: +mean.toFixed(1), std: +Math.sqrt(Math.max(0, sum2 / n - mean * mean)).toFixed(1), darkFrac: +(dark / n).toFixed(3), w: sw, h: sh };
    },
    debugInfo() {
      const L = world.lights || {};
      return {
        lights: {
          hemi: L.hemi ? [L.hemi.intensity, L.hemi.color.getHexString()] : null,
          dir: L.dir ? [L.dir.intensity, L.dir.color.getHexString(), L.dir.position.toArray()] : null,
          amb: L.amb ? L.amb.intensity : null,
          spot: L.spot ? L.spot.intensity : null,
          circle: L.circleLight ? L.circleLight.intensity : null,
        },
        timeState: timeState.cur ? { hemiInt: timeState.cur.hemiInt, dirInt: timeState.cur.dirInt, amb: timeState.cur.amb, lamp: timeState.cur.lamp, lightsOp: timeState.cur.lightsOp, bg: timeState.cur.bg.getHexString() } : null,
        timeTarget: timeState.target ? { hemiInt: timeState.target.hemiInt, dirInt: timeState.target.dirInt, amb: timeState.target.amb } : null,
        effTime: effectiveTime(), timeMode: state.timeMode,
        skylight: world.skylight ? {
          glassOp: +world.skylight.glassMat.opacity.toFixed(3),
          sky: { day: +world.skylight.skyMats.day.opacity.toFixed(3), sunset: +world.skylight.skyMats.sunset.opacity.toFixed(3), night: +world.skylight.skyMats.night.opacity.toFixed(3) },
          glassVisible: world.skylight.glass.visible,
        } : null,
        backdrop: Object.assign({}, backdropUV, { meshes: world.backdropMats.length }),
        parisNight: world.parisNight ? { cur: +world.parisNight.cur.toFixed(3), opacity: +world.parisNight.mat.opacity.toFixed(3), visible: world.parisNight.mesh.visible, spark: !!(world.parisNight.spark && world.parisNight.spark.visible) } : null,
        windowNights: Object.keys(world.windowNights).reduce((acc, id) => { const n = world.windowNights[id]; acc[id] = { cur: +n.cur.toFixed(3), opacity: +n.mat.opacity.toFixed(3), visible: n.mesh.visible, hasNight: true }; return acc; }, {}),
        nightLoaded: Object.keys(world.windowNightTex),
        floor: { color: floorMesh.material.color.getHexString(), hasMap: !!floorMesh.material.map, mapIsImage: floorMesh.material.map ? !!floorMesh.material.map.image : null, opacity: floorMesh.material.opacity, transparent: floorMesh.material.transparent },
        occFaded: occluders.filter((o) => o.fade < 0.9).map((o) => ({ fade: +o.fade.toFixed(2), mats: o.mats.length })),
        memory: renderer.info.memory, programs: renderer.info.programs ? renderer.info.programs.length : null,
        bg: scene.background && scene.background.getHexString ? scene.background.getHexString() : String(scene.background),
      };
    },
    debugPick(cx, cy) {
      const rect = canvas.getBoundingClientRect();
      const v2 = new THREE.Vector2(((cx - rect.left) / rect.width) * 2 - 1, -((cy - rect.top) / rect.height) * 2 + 1);
      raycaster.setFromCamera(v2, camera);
      const hits = raycaster.intersectObjects(scene.children, true);
      return hits.slice(0, 5).map((h) => ({
        type: h.object.type, geo: h.object.geometry ? h.object.geometry.type : '',
        mat: h.object.material ? h.object.material.type : '',
        color: h.object.material && h.object.material.color ? h.object.material.color.getHexString() : null,
        opacity: h.object.material ? +h.object.material.opacity.toFixed(2) : null,
        transp: h.object.material ? !!h.object.material.transparent : null,
        dist: +h.distance.toFixed(2),
        worldPos: h.object.getWorldPosition(new THREE.Vector3()).toArray().map((v) => +v.toFixed(2)),
        scale: h.object.scale.toArray().map((v) => +v.toFixed(2)),
      }));
    },
  };
}

window.addEventListener('DOMContentLoaded', () => {
  init().catch((err) => {
    console.error(err);
    $('#loader').classList.add('hidden');
    $('#webglError').classList.remove('hidden');
  });
});

})();
