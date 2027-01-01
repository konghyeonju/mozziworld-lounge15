/* =========================================================================
   💌 나를 기다리는 모찌월드 3종 (waiting.js)
   ① 혼자 다녀온 여행 엽서 & 기념품   — mw_waiting_postcard_v1
   ② 시간대별 '오늘의 작은 사건'        — mw_waiting_timeevent_v1
   ③ 어제의 나를 기억하는 한마디        — mw_waiting_visit_v1 (+ mw_wrong_notes)

   - 서버·AI 호출 없음: localStorage + new Date() + 정적 템플릿만 사용 (0원)
   - app.js / rollercoaster.js / lounge15 는 건드리지 않고
     홈(.pane-home)에 compact 진입 스트립을 끼워 넣고, #phone 안에 전체 오버레이를 연다.
   ========================================================================= */
(function () {
  'use strict';

  var K = { postcard: 'mw_waiting_postcard_v1', timeevent: 'mw_waiting_timeevent_v1', visit: 'mw_waiting_visit_v1' };
  var WRONG_KEY = 'mw_wrong_notes';
  var USER_NAME = '현주';

  /* ---------- 저장/공통 유틸 (app.js 와 같은 JSON 규칙) ---------- */
  function lsGet(key, fb) { try { var raw = localStorage.getItem(key); if (raw === null) return fb; return JSON.parse(raw); } catch (e) { return fb; } }
  function lsSet(key, val) { try { localStorage.setItem(key, JSON.stringify(val)); return true; } catch (e) { return false; } }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]); }); }
  function pad2(n) { return String(n).padStart(2, '0'); }
  function ymd(d) { d = d || new Date(); return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); }
  function parseYmd(s) { var p = String(s || '').split('-'); if (p.length < 3) return null; var d = new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2])); return isNaN(d.getTime()) ? null : d; }
  function daysBetween(a, b) { var da = parseYmd(a), db = parseYmd(b); if (!da || !db) return 0; return Math.round((db - da) / 86400000); }
  function ymdOffset(days) { var d = new Date(); d.setDate(d.getDate() + days); return ymd(d); }
  function hashSeed(str) {
    var h = 2166136261;
    for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  function br() { return window.__mozziCoasterBridge || null; }
  function toast(msg) { var b = br(); if (b && b.toast) { b.toast(msg); return; } var t = document.getElementById('toast'); if (t) { t.textContent = msg; t.classList.add('show'); setTimeout(function () { t.classList.remove('show'); }, 2300); } }
  function confetti(n) { var b = br(); if (b && b.confetti) { try { b.confetti(n); } catch (e) { /* noop */ } } }
  function refreshApp() { var b = br(); if (b && b.refresh) { try { b.refresh(); } catch (e) { /* noop */ } } }
  function getCoins() { var b = br(); if (b && b.getWallet) { try { return b.getWallet().coins; } catch (e) { /* noop */ } } var v = Number(lsGet('mozzi_pet_coins', 120)); return isFinite(v) ? Math.max(0, Math.round(v)) : 120; }
  function addCoins(n) {
    var b = br();
    if (b && b.addCoins) { try { b.addCoins(n); return; } catch (e) { /* noop */ } }
    lsSet('mozzi_pet_coins', Math.max(0, Math.round(getCoins() + n)));
  }

  /* ---------- 날짜·시간 ---------- */
  var DAY_KO = ['일', '월', '화', '수', '목', '금', '토'];
  function weekdayKo(d) { return DAY_KO[d.getDay()]; }
  function h12(d) { return ((d.getHours() + 11) % 12) + 1; }
  function fmtHM(d) { return h12(d) + ':' + pad2(d.getMinutes()); }
  function dateLong(d) { return (d.getMonth() + 1) + '월 ' + d.getDate() + '일 ' + weekdayKo(d) + '요일 · ' + periodOf(d.getHours()).label + ' ' + fmtHM(d); }
  function dateDot(d) { return d.getMonth() + 1 + '.' + d.getDate(); }
  function dateDotWd(d) { return pad2(d.getMonth() + 1) + '.' + pad2(d.getDate()) + ' ' + weekdayKo(d); }
  function dateFull(d) { return d.getFullYear() + '. ' + pad2(d.getMonth() + 1) + '. ' + pad2(d.getDate()); }
  function periodOf(h) {
    if (h >= 5 && h <= 11) return { label: '아침', emoji: '🌅' };
    if (h >= 12 && h <= 17) return { label: '오후', emoji: '☀️' };
    if (h >= 18 && h <= 21) return { label: '저녁', emoji: '🌇' };
    return { label: '밤', emoji: '🌙' };
  }

  /* ---------- ② 시간대 칸 ---------- */
  var SLOTS = {
    morning: { key: 'morning', label: '아침', range: '07–11', start: 7, em: '🌅', ic: '🍙' },
    afternoon: { key: 'afternoon', label: '오후', range: '12–18', start: 12, em: '☀️', ic: '📝' },
    night: { key: 'night', label: '밤', range: '19–24', start: 19, em: '🌙', ic: '🔥' }
  };
  var SLOT_ORDER = ['morning', 'afternoon', 'night'];
  function slotOfHour(h) { if (h >= 7 && h <= 11) return 'morning'; if (h >= 12 && h <= 18) return 'afternoon'; return 'night'; }
  /* 오늘 이미 도래한 시간대인지: 아침 7시 · 오후 12시 · 밤 19시(새벽 0~6시는 밤이 이어지는 중) */
  function slotArrived(slot, h) {
    if (slot === 'morning') return h >= 7;
    if (slot === 'afternoon') return h >= 12;
    return h >= 19 || h <= 6;
  }

  /* ---------- ① 여행지 · 기념품 · 편지 템플릿 (실제 assets/bg 이미지 재사용) ---------- */
  var DESTS = [
    { key: 'paris', name: '파리', loc: 'Paris', img: 'assets/bg/bg_france.jpg', stampEm: '🗼', stampT: 'PARIS', stampP: '5€',
      caption: '에펠탑이 반짝이는 파리 ✨',
      letter: USER_NAME + '야, 나 오늘 잠깐 파리에 다녀왔어! 에펠탑이 반짝이는 걸 보고 네 생각이 나서 작은 <b>{sv}</b> 챙겨 왔지 ✨',
      souvenirs: [{ em: '🔑', name: '별 열쇠고리', desc: '파리에서 챙겨 온 작은 별 열쇠고리' }, { em: '🗼', name: '에펠탑 미니 피규어', desc: '손바닥만 한 에펠탑 미니 피규어' }] },
    { key: 'tokyo', name: '도쿄', loc: 'Tokyo', img: 'assets/bg/bg_japan.jpg', stampEm: '🌸', stampT: 'TOKYO', stampP: '¥500',
      caption: '벚꽃 흩날리는 도쿄 🌸',
      letter: USER_NAME + '야, 오늘은 벚꽃 흩날리는 도쿄에 다녀왔어! 골목 끝에서 <b>{sv}</b> 발견하고 얼른 담아 왔지 🌸',
      souvenirs: [{ em: '🪭', name: '벚꽃 부채', desc: '벚꽃 무늬가 그려진 작은 부채' }, { em: '🍡', name: '벚꽃 모찌 인형', desc: '분홍빛 모찌 모양 인형' }] },
    { key: 'galaxy', name: '은하수', loc: 'Milky Way', img: 'assets/bg/bg_galaxy.jpg', stampEm: '🌌', stampT: 'GALAXY', stampP: '★',
      caption: '별이 쏟아지는 은하수 🌌',
      letter: USER_NAME + '야, 오늘은 은하수 건너까지 산책했어! 별이 쏟아지는 길에서 <b>{sv}</b> 주워 왔지 🌌',
      souvenirs: [{ em: '🔮', name: '별가루 스노우볼', desc: '흔들면 별가루가 내리는 스노우볼' }, { em: '🌠', name: '별똥별 유리병', desc: '별똥별을 한 줌 담은 유리병' }] },
    { key: 'maldives', name: '몰디브', loc: 'Maldives', img: 'assets/bg/bg_maldives.jpg', stampEm: '🐚', stampT: 'MALDIVES', stampP: '$2',
      caption: '푸른 바다의 몰디브 🏝️',
      letter: USER_NAME + '야, 오늘은 푸른 바다의 몰디브에 다녀왔어! 파도가 밀려온 자리에서 <b>{sv}</b> 찾아 왔지 🌊',
      souvenirs: [{ em: '🐚', name: '조개 껍데기 목걸이', desc: '파도 소리가 들릴 것 같은 조개 목걸이' }, { em: '🥥', name: '코코넛 미니 등불', desc: '은은한 불빛이 새어 나오는 코코넛 등불' }] },
    { key: 'singapore', name: '싱가포르', loc: 'Singapore', img: 'assets/bg/bg_singapore.jpg', stampEm: '🦁', stampT: 'SINGAPORE', stampP: 'S$2',
      caption: '불빛 가득한 싱가포르 🌃',
      letter: USER_NAME + '야, 오늘은 반짝이는 싱가포르 야경을 보고 왔어! 마리나 베이 앞에서 <b>{sv}</b> 챙겨 왔지 🌃',
      souvenirs: [{ em: '🦁', name: '머라이언 미니 피규어', desc: '물을 뿜는 머라이언 미니 피규어' }, { em: '🏮', name: '호커센터 등불', desc: '야시장 불빛을 닮은 작은 등불' }] },
    { key: 'seoul', name: '서울', loc: 'Seoul', img: 'assets/bg/bg_seoul_night.jpg', stampEm: '🌃', stampT: 'SEOUL', stampP: '₩500',
      caption: '한강 위로 별이 뜬 서울 ✨',
      letter: USER_NAME + '야, 오늘은 서울의 밤거리를 걷다 왔어! 한강 불빛 아래에서 <b>{sv}</b> 사 왔지 ✨',
      souvenirs: [{ em: '🌉', name: '한강 야경 자석', desc: '한강 다리 불빛이 담긴 자석' }, { em: '🚇', name: '지하철 미니 열차', desc: '손바닥만 한 지하철 미니 열차' }] },
    { key: 'gyeongbokgung', name: '경복궁', loc: 'Gyeongbokgung', img: 'assets/bg/bg_gyeongbokgung.jpg', stampEm: '🏯', stampT: 'SEOUL', stampP: '₩300',
      caption: '고즈넉한 경복궁 산책 🏯',
      letter: USER_NAME + '야, 오늘은 고즈넉한 경복궁을 산책했어! 처마 끝 바람 소리와 함께 <b>{sv}</b> 담아 왔지 🏯',
      souvenirs: [{ em: '📿', name: '단청 책갈피', desc: '단청 무늬를 그대로 담은 책갈피' }, { em: '🏮', name: '궁궐 청사초롱', desc: '궁궐 밤길을 밝히던 작은 초롱' }] },
    { key: 'space', name: '우주', loc: 'Space', img: 'assets/bg/bg_space.jpg', stampEm: '🚀', stampT: 'SPACE', stampP: '∞',
      caption: '별 사이 우주 정거장 🚀',
      letter: USER_NAME + '야, 오늘은 우주 정거장까지 다녀왔어! 별 사이를 떠다니며 <b>{sv}</b> 챙겨 왔지 🚀',
      souvenirs: [{ em: '🚀', name: '미니 로켓 키링', desc: '반짝이는 미니 로켓 키링' }, { em: '🪐', name: '토성 고리 목걸이', desc: '고리가 살랑거리는 토성 목걸이' }] }
  ];
  function destByKey(k) { for (var i = 0; i < DESTS.length; i++) if (DESTS[i].key === k) return DESTS[i]; return DESTS[0]; }

  /* ---------- ② 오후 쪽지 문구 ---------- */
  var AFTERNOON_NOTES = [
    "인절미가 네 수학 노트를 엿보다가 '이 문제 진짜 어렵다!' 하고 도망갔어 ㅋㅋ 오늘도 화이팅! 📝",
    "방울이가 창가에 앉아서 네가 올 때까지 노래를 불렀대 🎵 오늘 하루도 반짝반짝 빛나길!",
    "인절미랑 방울이가 간식 봉지를 반만 먹고 반은 남겨 뒀어 🍪 남은 건 네 거래!",
    "방울이: '오늘은 어제보다 한 문제 더 풀어 볼래?' 인절미: '난 옆에서 구경할게!' 📝",
    "인절미가 네 책상 위에 쪽지를 숨겼다는데… 찾았어? '오늘 한 문제만 더!' 📝",
    "방울이가 네 자리에 앉아서 책을 읽는 척하다가 꾸벅 졸았대 ㅎㅎ 오늘도 천천히 가도 돼! 🌤️"
  ];

  /* ---------- ③ 방문 간격별 인사 ---------- */
  var GREET_KINDS = {
    first: { k: '첫 방문', v: '“처음 만나! 👋”' },
    daily: { k: '매일 올 때', v: '“또 왔어! 😆”' },
    short: { k: '2~3일 만', v: '“별 세며 기다렸어 🌙”' },
    long: { k: '4일 이상', v: '“보고 싶었어 💌”' }
  };
  function isExamEve() {
    var ex = lsGet('examDates', null); var tm = ymdOffset(1);
    if (Array.isArray(ex)) return ex.indexOf(tm) >= 0;
    if (ex && typeof ex === 'object') return !!ex[tm];
    return false;
  }
  function greetingFor(v) {
    var gap = Number(v.todayGap) || 0;
    var seed = hashSeed(ymd() + '|greet');
    var kind, tag, lines;
    if (v.visits <= 1 && !v.prevVisit) {
      kind = 'first';
      tag = '👋 처음 만났어!';
      lines = ['안녕! 나는 모찌야 🌱', '오늘부터 매일', '너를 기다릴게!'];
    } else if (gap >= 4) {
      kind = 'long';
      tag = '💌 오랜만이야!';
      lines = [gap + '일 만이야!', '보고 싶었어 💌', '그동안 무슨 일 있었어?'];
    } else if (gap >= 2) {
      kind = 'short';
      tag = '🌙 ' + gap + '일 만에 다시 왔어!';
      lines = [gap + '일 만이네!', '그동안 창밖 별 세면서', '기다렸어 🌙'];
    } else {
      kind = 'daily';
      var dailyLines = [
        ['또 왔어! 😆', '어제도 오늘도 만났다!', '오늘도 같이 공부하자'],
        ['또 왔어! 😆', '네 자리 창밖으로', '햇살이 제일 먼저 들어와 ☀️'],
        ['매일 와 줘서 고마워!', '어제 푼 문제', '내가 다 기억하고 있어 ✨']
      ];
      tag = '☀️ 매일 와 주는구나!';
      lines = dailyLines[seed % dailyLines.length];
    }
    if (isExamEve()) { kind = 'exam'; tag = '💪 내일이 시험 전날!'; lines = ['내일 시험이지?', '모찌가 옆에서 응원할게 💪', '한 문제만 더 보고 자자!']; }
    return { kind: kind, tag: tag, lines: lines, gap: gap };
  }

  /* ======================================================================
     상태 — ① 엽서 & 기념품
     ====================================================================== */
  function ensurePostcard() {
    var today = ymd();
    var pc = lsGet(K.postcard, null);
    if (!pc || typeof pc !== 'object') pc = { album: [], received: 0 };
    if (!Array.isArray(pc.album)) pc.album = [];
    if (!pc.date || pc.date !== today) {
      var seed = hashSeed(today.replace(/-/g, ''));
      var dest = DESTS[seed % DESTS.length];
      var svIdx = (seed >>> 5) % dest.souvenirs.length;
      pc.date = today; pc.dest = dest.key; pc.souvenir = svIdx; pc.coins = 20;
      pc.claimed = false; pc.kept = false; pc.createdAt = Date.now();
      pc.received = (Number(pc.received) || 0) + 1;
      lsSet(K.postcard, pc);
    }
    if (typeof pc.coins !== 'number') pc.coins = 20;
    return pc;
  }
  function postcardSouvenir(pc) {
    var dest = destByKey(pc.dest);
    var idx = clampIdx(pc.souvenir, dest.souvenirs.length);
    return dest.souvenirs[idx];
  }
  function clampIdx(i, n) { i = Number(i); if (!isFinite(i) || i < 0) i = 0; return i % n; }
  function claimPostcard() {
    var pc = ensurePostcard();
    if (pc.claimed) { toast('🎁 오늘 기념품은 이미 받았어!'); return; }
    pc.claimed = true; lsSet(K.postcard, pc);
    addCoins(pc.coins || 20);
    confetti(16);
    toast('🎁 기념품 받았어요! +' + (pc.coins || 20) + ' 🪙');
    refreshApp(); renderAll();
  }
  function keepPostcard() {
    var pc = ensurePostcard();
    if (pc.kept) { toast('📮 이미 엽서첩에 보관했어!'); return; }
    pc.kept = true;
    if (!pc.album.some(function (a) { return a && a.date === pc.date; })) {
      pc.album.unshift({ date: pc.date, dest: pc.dest, souvenir: pc.souvenir });
    }
    lsSet(K.postcard, pc);
    toast('📮 엽서첩에 보관했어요!');
    refreshApp(); renderAll();
  }

  /* ======================================================================
     상태 — ② 시간대별 오늘의 작은 사건
     ====================================================================== */
  function ensureTimeEvent() {
    var today = ymd();
    var te = lsGet(K.timeevent, null);
    if (!te || typeof te !== 'object' || te.date !== today || !te.granted) {
      te = { date: today, granted: { morning: false, afternoon: false, night: false } };
      lsSet(K.timeevent, te);
    }
    return te;
  }
  function afternoonNoteForToday() { return AFTERNOON_NOTES[hashSeed(ymd() + '|afternoon') % AFTERNOON_NOTES.length]; }
  function grantMorning() {
    var te = ensureTimeEvent();
    var h = new Date().getHours();
    if (!slotArrived('morning', h)) { toast('⏳ 아침 7시부터 받을 수 있어요'); return; }
    if (te.granted.morning) { toast('🍙 오늘 응원 간식은 이미 받았어!'); return; }
    te.granted.morning = true; lsSet(K.timeevent, te);
    addCoins(10);
    confetti(12);
    toast('🍙 응원 간식 받았어요! +10 🪙');
    refreshApp(); renderAll();
  }

  /* ======================================================================
     상태 — ③ 어제의 나를 기억하는 한마디
     ====================================================================== */
  function ensureVisit() {
    var today = ymd();
    var v = lsGet(K.visit, null);
    if (!v || typeof v !== 'object' || !v.lastVisit) {
      v = { firstDate: today, lastVisit: today, prevVisit: '', daysTogether: 1, todayGap: 0, visits: 1, todayFirstAt: Date.now() };
      lsSet(K.visit, v); return v;
    }
    if (v.lastVisit !== today) {
      var gap = daysBetween(v.lastVisit, today);
      if (!(gap >= 1)) gap = 1;
      v.prevVisit = v.lastVisit; v.todayGap = gap; v.lastVisit = today;
      v.daysTogether = (Number(v.daysTogether) || 1) + 1;
      v.visits = (Number(v.visits) || 1) + 1;
      v.todayFirstAt = Date.now();
      lsSet(K.visit, v);
    }
    if (!v.todayFirstAt) { v.todayFirstAt = Date.now(); lsSet(K.visit, v); }
    if (typeof v.daysTogether !== 'number') v.daysTogether = 1;
    return v;
  }

  function wrongNotes() { var arr = lsGet(WRONG_KEY, []); return Array.isArray(arr) ? arr : []; }
  function subjectLabel(k) { return ({ math: '📐 수학', english: '🔤 영어', science: '🔬 과학', social: '🗺️ 사회', economy: '💰 경제', coding: '💻 코딩' })[k] || '🎓 퀴즈'; }
  var CIRCLED = ['①', '②', '③', '④', '⑤', '⑥'];

  /* 오늘의 추천 1문제 (오답이 없을 때 폴백) — rollercoaster 와 같은 실제 문제 은행(bridge.quizBank) 사용 */
  function recommendQuestion() {
    var b = br();
    var bank = (b && b.quizBank) ? b.quizBank : null;
    if (!bank) return null;
    var keys = Object.keys(bank).filter(function (k) { return Array.isArray(bank[k]) && bank[k].length; });
    if (!keys.length) return null;
    var seed = hashSeed(ymd() + '|recommend');
    var sk = keys[seed % keys.length];
    var arr = bank[sk];
    var q = arr[(seed >>> 4) % arr.length];
    if (!q || !Array.isArray(q.opts)) return null;
    return {
      subjectKey: sk, q: q.q, opts: q.opts.slice(), a: q.a, ex: q.ex,
      unitName: '오늘의 추천', wrongKey: null,
      hint: '오늘도 딱 한 문제! 40초면 충분해. 틀려도 오답노트가 기억해 줄게 ✨'
    };
  }
  function questionFromWrong(w) {
    return {
      subjectKey: w.subject, q: w.q, opts: (w.opts || []).slice(), a: Number(w.answer) || 0, ex: w.explain || '',
      unitName: '헷갈렸던 문제', wrongKey: w.key,
      hint: w.explain || '천천히 다시 읽어 보면 답이 보일 거야!'
    };
  }
  /* 지금 기억 카드에 보여 줄 문제 (오답 우선, 없으면 추천) */
  function memoryPick() {
    var all = wrongNotes();
    var pending = all.filter(function (w) { return w && !w.reviewDone; });
    if (pending.length) {
      pending.sort(function (a, b) { return (Number(b.at) || 0) - (Number(a.at) || 0); });
      return { source: 'wrong', w: pending[0], pending: pending.length, total: all.length };
    }
    var rec = recommendQuestion();
    if (rec) return { source: 'rec', q: rec, pending: 0, total: all.length };
    return { source: 'none', pending: 0, total: all.length };
  }

  /* ======================================================================
     SVG — 시안 그대로 옮긴 모찌(손 흔들기) · 밤 장면 · 인절미/방울이 · 우체통
     ====================================================================== */
  function mozziWaitSVG(opt) {
    opt = opt || {};
    var arm = opt.wave
      ? '<g class="mz-arm mz-arm-up"><ellipse cx="88" cy="41" rx="6.8" ry="9.6" fill="url(#gMozziLim)" stroke="#BCAADB" stroke-width="2.1" transform="rotate(28 88 41)"/>' +
          '<ellipse cx="89.6" cy="37" rx="2.5" ry="3.3" fill="#fff" opacity=".8" transform="rotate(28 89.6 37)"/></g>' +
          '<path d="M96 26 q2.5 4.5 0 9 M99 22 q4 7 0 14" fill="none" stroke="#FF9DBB" stroke-width="2" stroke-linecap="round" opacity=".9"/>'
      : '<g class="mz-arm"><ellipse cx="82.5" cy="63" rx="6.8" ry="9.6" fill="url(#gMozziLim)" stroke="#BCAADB" stroke-width="2.1" transform="rotate(18 82.5 63)"/><ellipse cx="84" cy="58.5" rx="2.6" ry="3.4" fill="#fff" opacity=".75" transform="rotate(18 84 58.5)"/></g>';
    return '<svg viewBox="0 0 100 112" class="mz3d ' + (opt.cls || '') + '" aria-hidden="true">' +
      '<ellipse cx="50" cy="103.5" rx="31" ry="6.5" fill="url(#gGroundShadow)"/>' +
      '<g class="mz-body">' +
        '<g class="mz-sprout">' +
          '<path d="M50 31 C50 25 50 19 50.6 14" stroke="#4E9944" stroke-width="4.2" fill="none" stroke-linecap="round"/>' +
          '<path d="M48.6 30 C48.6 25 48.6 20 49.2 15" stroke="#9BE076" stroke-width="1.4" fill="none" stroke-linecap="round" opacity=".85"/>' +
          '<path d="M50.6 14.5 C45 4.5 34 4.2 29.5 9.8 C35 17.2 44.5 19.6 50.6 14.5 Z" fill="url(#gLeafL)" stroke="#4C8F44" stroke-width="2" stroke-linejoin="round"/>' +
          '<path d="M50.6 14.5 C56.2 4.5 67.2 4.2 71.7 9.8 C66.2 17.2 56.7 19.6 50.6 14.5 Z" fill="url(#gLeafR)" stroke="#4C8F44" stroke-width="2" stroke-linejoin="round"/>' +
          '<ellipse cx="37" cy="9.4" rx="5" ry="2" fill="#FFFFFF" opacity=".55" transform="rotate(-18 37 9.4)"/>' +
          '<ellipse cx="63.5" cy="9.4" rx="5" ry="2" fill="#FFFFFF" opacity=".5" transform="rotate(18 63.5 9.4)"/>' +
        '</g>' +
        '<ellipse class="mz-leg-l" cx="39.5" cy="91.5" rx="10" ry="6.6" fill="url(#gMozziLim)" stroke="#BCAADB" stroke-width="2.2"/>' +
        '<ellipse class="mz-leg-r" cx="60.5" cy="91.5" rx="10" ry="6.6" fill="url(#gMozziLim)" stroke="#BCAADB" stroke-width="2.2"/>' +
        arm +
        '<ellipse cx="17.5" cy="63" rx="6.8" ry="9.6" fill="url(#gMozziLim)" stroke="#BCAADB" stroke-width="2.1" transform="rotate(-18 17.5 63)"/>' +
        '<ellipse cx="50" cy="58" rx="35" ry="32" fill="url(#gMozziSkin)"/>' +
        '<g clip-path="url(#mzBodyClip)">' +
          '<ellipse cx="76" cy="90" rx="34" ry="26" fill="#9B86D6" opacity=".26"/>' +
          '<ellipse cx="26" cy="86" rx="20" ry="12" fill="#B7A4E6" opacity=".16"/>' +
          '<ellipse cx="33" cy="35" rx="17" ry="9" fill="#FFFFFF" opacity=".7" transform="rotate(-22 33 35)"/>' +
          '<ellipse cx="47" cy="36.5" rx="4.5" ry="2.2" fill="#FFFFFF" opacity=".65" transform="rotate(-10 47 36.5)"/>' +
          '<ellipse cx="29.5" cy="67" rx="8.4" ry="5" fill="url(#gBlush)"/>' +
          '<ellipse cx="70.5" cy="67" rx="8.4" ry="5" fill="url(#gBlush)"/>' +
        '</g>' +
        '<ellipse cx="50" cy="58" rx="35" ry="32" fill="none" stroke="#B9A7DA" stroke-width="2.3"/>' +
        '<ellipse cx="38" cy="56.5" rx="4.2" ry="4.6" fill="#4A3A3D"/>' +
        '<ellipse cx="62" cy="56.5" rx="4.2" ry="4.6" fill="#4A3A3D"/>' +
        '<circle cx="39.6" cy="54.6" r="1.5" fill="#fff"/><circle cx="63.6" cy="54.6" r="1.5" fill="#fff"/>' +
        '<circle cx="36.8" cy="58.4" r=".75" fill="#fff" opacity=".75"/><circle cx="60.8" cy="58.4" r=".75" fill="#fff" opacity=".75"/>' +
        '<path class="mz-mouth" d="M45 65 Q50 70.4 55 65" stroke="#4A3A3D" stroke-width="2.4" fill="none" stroke-linecap="round"/>' +
      '</g>' +
    '</svg>';
  }

  /* 밤 메인 카드 장면 — 라운지 15 아치 창 파리 야경 + 모닥불 + 마시멜로 굽는 모찌 */
  function nightSceneHTML() {
    var s = [];
    var i;
    s.push('<svg viewBox="0 0 362 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true">');
    s.push('<defs>');
    s.push('<linearGradient id="ncSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#140F2F"/><stop offset=".52" stop-color="#2A1F52"/><stop offset="1" stop-color="#3D2B5C"/></linearGradient>');
    s.push('<linearGradient id="ncFloor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5B3C2C"/><stop offset="1" stop-color="#2E1C14"/></linearGradient>');
    s.push('<radialGradient id="ncGlow" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#FFC46E" stop-opacity=".9"/><stop offset=".42" stop-color="#FF9A45" stop-opacity=".42"/><stop offset="1" stop-color="#FF8A3C" stop-opacity="0"/></radialGradient>');
    s.push('<radialGradient id="ncMallow" cx="34%" cy="28%" r="82%"><stop offset="0" stop-color="#FFFEF7"/><stop offset=".58" stop-color="#FCEDCB"/><stop offset="1" stop-color="#EFC889"/></radialGradient>');
    s.push('<linearGradient id="ncWinShade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1B1540" stop-opacity=".36"/><stop offset=".42" stop-color="#1B1540" stop-opacity="0"/><stop offset="1" stop-color="#1B1540" stop-opacity=".28"/></linearGradient>');
    s.push('<linearGradient id="ncVig" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2E2044" stop-opacity="0"/><stop offset="1" stop-color="#33213C" stop-opacity=".92"/></linearGradient>');
    s.push('<clipPath id="ncWinClip"><path d="M86 148 L86 72 A95 58 0 0 1 276 72 L276 148 Z"/></clipPath>');
    s.push('<mask id="ncMoonMask" maskUnits="userSpaceOnUse" x="18" y="22" width="52" height="50"><circle cx="42" cy="46" r="15" fill="#fff"/><circle cx="50" cy="41" r="12.5" fill="#000"/></mask>');
    s.push('</defs>');
    s.push('<rect width="362" height="300" fill="url(#ncSky)"/>');
    var stars = [[16, 26, 1.4], [44, 14, 1.0], [64, 40, 1.1], [18, 72, 0.8], [70, 88, 1.2], [10, 106, 0.9], [56, 122, 0.8], [292, 20, 1.2], [318, 80, 1.0], [340, 30, 1.3], [352, 98, 0.9], [300, 120, 0.8], [330, 134, 0.9], [344, 58, 0.8], [22, 134, 0.9]];
    for (i = 0; i < stars.length; i++) {
      var st = stars[i];
      s.push('<circle cx="' + st[0] + '" cy="' + st[1] + '" r="' + st[2] + '" fill="#FFF7DC" opacity="' + (0.45 + st[2] * 0.32).toFixed(2) + '"/>');
    }
    s.push('<circle cx="42" cy="46" r="15" fill="#FFEFB5" mask="url(#ncMoonMask)"/>');
    s.push('<g clip-path="url(#ncWinClip)">');
    s.push('<image href="assets/waiting/night_paris_pano.jpg" x="86" y="14" width="190" height="136" preserveAspectRatio="xMidYMid slice"/>');
    s.push('<rect x="86" y="14" width="190" height="136" fill="url(#ncWinShade)"/>');
    s.push('</g>');
    s.push('<path d="M86 148 L86 72 A95 58 0 0 1 276 72 L276 148" fill="none" stroke="#6F5D9E" stroke-width="5" stroke-linejoin="round"/>');
    s.push('<path d="M148.7 19 L148.7 148 M213.3 19 L213.3 148 M86 104 L276 104" fill="none" stroke="#5B4A88" stroke-width="3.5"/>');
    s.push('<rect x="78" y="145" width="206" height="8" rx="4" fill="#7E6AAC"/>');
    s.push('<rect x="0" y="153" width="362" height="147" fill="url(#ncFloor)"/>');
    s.push('<rect x="0" y="152" width="362" height="5" fill="#160F2C" opacity=".55"/>');
    for (i = 0; i < 5; i++) s.push('<line x1="0" y1="' + (182 + i * 26) + '" x2="362" y2="' + (182 + i * 26) + '" stroke="#000" stroke-opacity=".10" stroke-width="1.5"/>');
    s.push('<ellipse cx="212" cy="260" rx="146" ry="37" fill="#F4E3C5"/>');
    s.push('<ellipse cx="212" cy="260" rx="146" ry="37" fill="none" stroke="#D98B4E" stroke-width="5" opacity=".9"/>');
    s.push('<ellipse cx="212" cy="260" rx="128" ry="30" fill="none" stroke="#E39B5C" stroke-width="4.5" stroke-dasharray="1 12" stroke-linecap="round" opacity=".85"/>');
    s.push('<ellipse cx="212" cy="260" rx="92" ry="21" fill="#EBCB9C" opacity=".5"/>');
    s.push('<circle cx="234" cy="238" r="104" fill="url(#ncGlow)"/>');
    var rockCols = ['#8E8A9C', '#777287', '#9A96A8'];
    for (i = 0; i < 9; i++) {
      var a = i * 40 * Math.PI / 180;
      var rx = 236 + 42 * Math.cos(a), ry = 266 + 11 * Math.sin(a);
      s.push('<ellipse cx="' + rx.toFixed(1) + '" cy="' + ry.toFixed(1) + '" rx="9.5" ry="6.4" fill="' + rockCols[i % 3] + '"/>');
      s.push('<ellipse cx="' + (rx - 2).toFixed(1) + '" cy="' + (ry - 1.8).toFixed(1) + '" rx="4" ry="2.2" fill="#C4C0D0" opacity=".45"/>');
    }
    s.push('<rect x="204" y="252" width="64" height="11" rx="5.5" fill="#9A6435" stroke="#5C3A1E" stroke-width="1.5" transform="rotate(-16 236 258)"/>');
    s.push('<rect x="206" y="259" width="60" height="10" rx="5" fill="#7E5029" stroke="#5C3A1E" stroke-width="1.5" transform="rotate(14 236 264)"/>');
    s.push('<rect x="216" y="245" width="40" height="9" rx="4.5" fill="#AE7441" stroke="#5C3A1E" stroke-width="1.5" transform="rotate(4 236 250)"/>');
    s.push('<path d="M214 230 C220 238 221 246 218 253 C216 257 213 258 211 255 C207 248 208 238 214 230 Z" fill="#FF9440" opacity=".9"/>');
    s.push('<path d="M236 192 C250 212 254 230 248 244 C244 254 240 260 236 262 C232 260 228 254 224 244 C218 230 222 212 236 192 Z" fill="#FF7C2E"/>');
    s.push('<path d="M236 208 C245 222 248 234 244 245 C241 253 238 258 236 259 C234 258 231 253 228 245 C224 234 227 222 236 208 Z" fill="#FFB13E"/>');
    s.push('<path d="M236 224 C241 234 243 242 240 250 C239 254 237 257 236 258 C235 257 233 254 232 250 C229 242 231 234 236 224 Z" fill="#FFF0A6"/>');
    var sparks = [[224, 176, 2], [248, 166, 1.6], [236, 158, 1.3], [210, 196, 1.5], [258, 186, 1.8], [230, 146, 1.2], [244, 138, 1.0], [220, 208, 1.2], [252, 204, 1.4], [240, 124, 0.9]];
    for (i = 0; i < sparks.length; i++) s.push('<circle cx="' + sparks[i][0] + '" cy="' + sparks[i][1] + '" r="' + sparks[i][2] + '" fill="#FFD27A" opacity=".9"/>');
    s.push('<ellipse cx="318" cy="283" rx="26" ry="6" fill="#000" opacity=".28"/>');
    s.push('<rect x="305" y="244" width="12" height="13" rx="5" fill="#FFF8E8" stroke="#E2B36A" stroke-width="1.3" transform="rotate(-10 311 250)"/>');
    s.push('<rect x="317" y="240" width="12" height="13" rx="5" fill="#FFF8E8" stroke="#E2B36A" stroke-width="1.3"/>');
    s.push('<rect x="329" y="245" width="11" height="12" rx="5" fill="#FFF8E8" stroke="#E2B36A" stroke-width="1.3" transform="rotate(10 334 251)"/>');
    s.push('<path d="M296 262 Q318 256 340 262 L334 282 Q318 288 302 282 Z" fill="#C98A52" stroke="#9C6636" stroke-width="1.8" stroke-linejoin="round"/>');
    s.push('<path d="M300 268 Q318 274 336 268" stroke="#9C6636" stroke-width="1.5" fill="none"/>');
    s.push('<svg x="92" y="168" width="88" height="98" viewBox="0 0 100 112">' + mozziWaitSVG({}).replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '') + '</svg>');
    s.push('<line x1="162" y1="223" x2="216" y2="240" stroke="#A9713F" stroke-width="4" stroke-linecap="round"/>');
    s.push('<line x1="165" y1="222" x2="214" y2="238" stroke="#D9A46A" stroke-width="1.3" stroke-linecap="round" opacity=".7"/>');
    s.push('<circle cx="219" cy="241" r="23" fill="url(#ncGlow)" opacity=".65"/>');
    s.push('<g transform="rotate(-8 219 241)">');
    s.push('<rect x="208" y="231" width="22" height="20" rx="7" fill="url(#ncMallow)" stroke="#E2B36A" stroke-width="1.6"/>');
    s.push('<ellipse cx="215" cy="236" rx="5" ry="3" fill="#fff" opacity=".75"/>');
    s.push('<rect x="212" y="246" width="14" height="4" rx="2" fill="#E0A45A" opacity=".55"/>');
    s.push('</g>');
    s.push('<rect x="0" y="252" width="362" height="48" fill="url(#ncVig)"/>');
    s.push('</svg>');
    return s.join('');
  }

  var AV_INJEOLMI = '<svg viewBox="0 0 100 100" aria-hidden="true"><ellipse cx="50" cy="56" rx="40" ry="36" fill="#F4E1BE" stroke="#C9A66E" stroke-width="4"/><g fill="#B07C42" opacity=".85"><circle cx="34" cy="42" r="3"/><circle cx="56" cy="34" r="2.8"/><circle cx="68" cy="48" r="3"/><circle cx="44" cy="52" r="2.4"/><circle cx="62" cy="38" r="2.2"/></g><circle cx="39" cy="58" r="4.4" fill="#3B2A20"/><circle cx="61" cy="58" r="4.4" fill="#3B2A20"/><ellipse cx="29" cy="68" rx="7" ry="4" fill="#FFB3C7" opacity=".85"/><ellipse cx="71" cy="68" rx="7" ry="4" fill="#FFB3C7" opacity=".85"/><path d="M45 69 q5 5 10 0" stroke="#3B2A20" stroke-width="3" fill="none" stroke-linecap="round"/></svg>';
  var AV_BANGUL = '<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M50 14 C57 31 78 44 78 62 A28 28 0 0 1 22 62 C22 44 43 31 50 14 Z" fill="#9ED4F6" stroke="#5FA6D8" stroke-width="4"/><ellipse cx="37" cy="48" rx="5" ry="8" fill="#fff" opacity=".55" transform="rotate(-22 37 48)"/><circle cx="41" cy="62" r="3.4" fill="#2B4A66"/><circle cx="59" cy="62" r="3.4" fill="#2B4A66"/><ellipse cx="33" cy="70" rx="4.8" ry="2.8" fill="#FFB3C7" opacity=".8"/><ellipse cx="67" cy="70" rx="4.8" ry="2.8" fill="#FFB3C7" opacity=".8"/><path d="M46 71 q4 4 8 0" stroke="#2B4A66" stroke-width="2.6" fill="none" stroke-linecap="round"/></svg>';

  var MAILBOX_SVG = '<svg viewBox="0 0 64 66">' +
    '<defs><linearGradient id="wMbG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFA2C0"/><stop offset="1" stop-color="#EE6A93"/></linearGradient></defs>' +
    '<ellipse cx="32" cy="61" rx="20" ry="4" fill="#E8C9D5" opacity=".55"/>' +
    '<rect x="15" y="50" width="7" height="10" rx="3" fill="#C74E76"/><rect x="42" y="50" width="7" height="10" rx="3" fill="#C74E76"/>' +
    '<rect x="7" y="17" width="50" height="37" rx="12" fill="url(#wMbG)"/>' +
    '<rect x="12" y="21" width="11" height="13" rx="5.5" fill="#fff" opacity=".26"/>' +
    '<g transform="rotate(-6 32 26)"><rect x="20" y="8" width="27" height="20" rx="3.5" fill="#FFFDF7" stroke="#E9D6C7" stroke-width="1.2"/><path d="M20.5 10 L33.5 19 L46.5 10" fill="none" stroke="#EFB9C9" stroke-width="1.6" stroke-linejoin="round"/><circle cx="33.5" cy="19" r="3.3" fill="#FF8FB1" stroke="#D9527F" stroke-width="1"/></g>' +
    '<rect x="16" y="28" width="32" height="5.5" rx="2.75" fill="#8E2F55"/>' +
    '<circle cx="21" cy="43" r="2.1" fill="#fff" opacity=".55"/><circle cx="43" cy="43" r="2.1" fill="#fff" opacity=".55"/>' +
    '<path d="M57 24 L57 7 L63 10 L57 14" fill="#FFD36E" stroke="#E0A82E" stroke-width="1.5" stroke-linejoin="round"/></svg>';

  function postmarkSVG(d) {
    var txt = pad2(d.getMonth() + 1) + '·' + pad2(d.getDate());
    return '<svg class="w-pc-post" viewBox="0 0 88 42" aria-hidden="true">' +
      '<g stroke="rgba(255,247,225,.86)" fill="none" stroke-width="1.5">' +
        '<circle cx="20" cy="21" r="15"/><circle cx="20" cy="21" r="11" stroke-width="1" stroke-dasharray="2 3"/>' +
        '<path d="M42 13 q6 -4 12 0 t12 0 t12 0"/><path d="M42 21 q6 -4 12 0 t12 0 t12 0"/><path d="M42 29 q6 -4 12 0 t12 0 t12 0"/>' +
      '</g>' +
      '<text x="20" y="24.4" text-anchor="middle" font-size="8.4" font-weight="800" fill="rgba(255,247,225,.92)">' + txt + '</text></svg>';
  }

  /* ======================================================================
     화면 — 홈 진입 스트립
     ====================================================================== */
  function stripSig() {
    var pc = ensurePostcard(); var te = ensureTimeEvent(); var v = ensureVisit(); var d = new Date();
    var pending = wrongNotes().filter(function (w) { return w && !w.reviewDone; }).length;
    return [ymd(), d.getHours(), d.getMinutes(), pc.claimed ? 1 : 0, pc.kept ? 1 : 0, te.granted && te.granted.morning ? 1 : 0, v.todayGap, v.visits, pending].join('.');
  }
  function stripHTML() {
    var pc = ensurePostcard(); var te = ensureTimeEvent(); var v = ensureVisit();
    var d = new Date(); var h = d.getHours(); var cur = slotOfHour(h);
    var g = greetingFor(v);
    var pending = wrongNotes().filter(function (w) { return w && !w.reviewDone; }).length;
    var arrivedM = slotArrived('morning', h); var grantedM = !!(te.granted && te.granted.morning);
    var pcSub, pcDot = !pc.claimed || !pc.kept;
    if (!pc.claimed) pcSub = '새 엽서 · +' + (pc.coins || 20) + '🪙';
    else if (!pc.kept) pcSub = '엽서첩에 보관하기';
    else pcSub = '오늘 엽서 ✓';
    var teSub, teDot = arrivedM && !grantedM;
    if (cur === 'morning') teSub = grantedM ? '응원 간식 ✓' : '응원 간식 두고 갔어';
    else if (cur === 'afternoon') teSub = '인절미·방울이 쪽지';
    else teSub = '마시멜로 구워 뒀어';
    var hmSub;
    if (g.kind === 'first') hmSub = '처음 만났어! 👋';
    else if (g.kind === 'exam') hmSub = '내일 시험 응원 💪';
    else if (g.kind === 'daily') hmSub = '또 왔어! 😆';
    else if (g.kind === 'short') hmSub = g.gap + '일 만이네 🌙';
    else hmSub = g.gap + '일 만이야 💌';
    var hmDot = pending > 0;
    var period = periodOf(h);
    var slot = SLOTS[cur];
    return '<div id="waitingStrip" data-sig="' + stripSig() + '">' +
      '<div class="ws-head"><span class="ws-title">💌 모찌가 기다리고 있어요</span><span class="ws-time">' + slot.em + ' 지금 · ' + slot.label + ' ' + fmtHM(d) + '</span></div>' +
      '<div class="ws-row">' +
        '<button class="ws-tile pc" type="button" data-wait-open="postcard" aria-label="여행 엽서와 기념품 열기"><span class="ws-ic">📮</span><b>우체통</b><small>' + esc(pcSub) + '</small>' + (pcDot ? '<i class="ws-dot"></i>' : '') + '</button>' +
        '<button class="ws-tile te" type="button" data-wait-open="timeevent" aria-label="오늘의 작은 사건 열기"><span class="ws-ic">' + slot.em + '</span><b>작은 사건</b><small>' + esc(teSub) + '</small>' + (teDot ? '<i class="ws-dot"></i>' : '') + '</button>' +
        '<button class="ws-tile hm" type="button" data-wait-open="memory" aria-label="어제의 나를 기억하는 한마디 열기"><span class="ws-ic">💬</span><b>기억 한마디</b><small>' + esc(hmSub) + '</small>' + (hmDot ? '<i class="ws-dot"></i>' : '') + '</button>' +
      '</div>' +
    '</div>';
  }
  function ensureStrip() {
    var pane = document.querySelector('#view .pane-home'); if (!pane) return;
    var ex = pane.querySelector('#waitingStrip');
    var sig = stripSig();
    if (ex) {
      if (ex.getAttribute('data-sig') === sig) return;
      ex.outerHTML = stripHTML();
      return;
    }
    pane.insertAdjacentHTML('afterbegin', stripHTML());
  }

  /* ======================================================================
     화면 — ① 엽서 & 기념품 패널
     ====================================================================== */
  function postcardPaneHTML() {
    var pc = ensurePostcard(); var d = new Date(); var h = d.getHours();
    var dest = destByKey(pc.dest); var sv = postcardSouvenir(pc);
    var created = new Date(Number(pc.createdAt) || Date.now());
    var slot = SLOTS[slotOfHour(h)];
    var letter = dest.letter.replace('{sv}', '<b>' + esc(sv.name) + '</b>');
    var mailTitle = pc.kept ? '우체통을 확인했어요 · 엽서첩에 보관됨' : (pc.claimed ? '기념품은 받았어요 · 엽서를 다시 펼쳐 보기' : '우체통에 모찌의 편지가 1통!');
    var mailSub = pc.kept ? '보관한 엽서는 아래 엽서첩에서 다시 볼 수 있어요' : '어디론가 다녀온 흔적이에요 · 펼쳐서 확인해 보세요';

    var album = pc.album.slice(0, 3);
    var thumbs = '';
    for (var i = 0; i < 3; i++) {
      if (album[i]) {
        var ad = destByKey(album[i].dest);
        var lab = album[i].date === pc.date ? '오늘 · ' + ad.name : dateDot(parseYmd(album[i].date) || d) + ' · ' + ad.name;
        thumbs += '<div class="w-thumb' + (i === 0 ? ' on' : '') + '"><img src="' + ad.img + '" alt="' + esc(ad.name) + ' 엽서" loading="lazy"><span class="w-th-lab">' + esc(lab) + '</span></div>';
      } else {
        thumbs += '<div class="w-thumb w-empty"><span>' + (i === 0 ? '보관하면<br>여기에!' : '＋') + '</span></div>';
      }
    }

    var claimBtn = pc.claimed
      ? '<button class="w-btn w-btn-primary" type="button" disabled>✓ 기념품 받았어요</button>'
      : '<button class="w-btn w-btn-primary" type="button" data-wact="claim-pc">🎁 기념품 받기 <small>+' + (pc.coins || 20) + ' 🪙</small></button>';
    var keepBtn = pc.kept
      ? '<button class="w-btn w-btn-ghost" type="button" disabled>✓ 엽서첩에 보관됨</button>'
      : '<button class="w-btn w-btn-ghost" type="button" data-wact="keep-pc">📮 엽서첩에 보관</button>';

    return '' +
      '<div class="w-arrive-row">' +
        '<div class="w-arrive-badge"><span class="w-ab-ic">💌</span><span>모찌가 나 없는 사이에 다녀왔어요!</span></div>' +
        '<span class="w-arrive-time">오늘 ' + fmtHM(created) + '</span>' +
      '</div>' +
      '<button class="w-mailbox" type="button" data-wact="scroll-pc">' +
        '<div class="w-mb-art" aria-hidden="true">' + MAILBOX_SVG + '</div>' +
        '<div class="w-mb-tx"><b>' + esc(mailTitle) + '</b><small>' + esc(mailSub) + '</small></div>' +
        '<span class="w-mb-arrow">▸</span>' +
      '</button>' +
      '<div class="w-postcard" id="wPostcard">' +
        '<span class="w-pc-tape" aria-hidden="true"></span>' +
        '<div class="w-pc-photo">' +
          '<img src="' + dest.img + '" alt="' + esc(dest.caption) + '">' +
          postmarkSVG(d) +
          '<div class="w-pc-stamp"><div class="w-st-in"><span class="w-st-em">' + dest.stampEm + '</span><span class="w-st-t">' + esc(dest.stampT) + '</span><span class="w-st-p">' + esc(dest.stampP) + '</span></div></div>' +
          '<span class="w-pc-loc">📍 ' + esc(dest.loc) + ' · ' + slot.label + ' ' + fmtHM(d) + '</span>' +
        '</div>' +
        '<div class="w-pc-cap"><span class="w-pc-hand">' + esc(dest.caption) + '</span><span class="w-pc-date">' + dateFull(d) + '</span></div>' +
      '</div>' +
      '<div class="w-letter">' +
        '<div class="w-l-head"><span class="w-l-from">🍡 모찌의 짧은 편지</span><span class="w-l-to">To. ' + USER_NAME + '</span></div>' +
        '<p class="w-l-body">' + letter + '</p>' +
      '</div>' +
      '<div class="w-souvenir">' +
        '<div class="w-sv-art" aria-hidden="true">' + sv.em + '</div>' +
        '<div class="w-sv-tx">' +
          '<span class="w-sv-new">' + (pc.claimed ? '🎁 받은 기념품' : '✨ 새 기념품') + ' · ' + (pc.received || 1) + '번째</span>' +
          '<b>' + esc(sv.name) + '</b>' +
          '<small>' + esc(sv.desc) + '</small>' +
        '</div>' +
        '<div class="w-sv-coin"><b>+' + (pc.coins || 20) + '</b><span>🪙 코인</span></div>' +
      '</div>' +
      '<div class="w-btn-row">' + claimBtn + keepBtn + '</div>' +
      '<div class="w-album">' +
        '<div class="w-album-head"><b>🗂 엽서첩</b><span>' + (pc.album.length ? '보관한 엽서 ' + pc.album.length + '장' : '아직 비어 있어요') + '</span></div>' +
        '<div class="w-album-row">' + thumbs + '</div>' +
      '</div>';
  }

  /* ======================================================================
     화면 — ② 시간대별 작은 사건 패널
     ====================================================================== */
  var teSlot = null;

  function slotStatusText(slot, te, h) {
    var arrived = slotArrived(slot, h); var cur = slotOfHour(h); var isCur = cur === slot;
    if (slot === 'morning') {
      if (te.granted && te.granted.morning) return { text: '✓ 받음', cls: '', arrived: arrived, cur: isCur };
      if (arrived) return { text: isCur ? '🎁 지금 · 받기' : '🎁 받기', cls: '', arrived: arrived, cur: isCur };
      return { text: '⏳ 아직', cls: ' wait', arrived: false, cur: false };
    }
    if (slot === 'afternoon') {
      if (arrived) return { text: isCur ? '📝 지금 · 쪽지' : '📝 쪽지 도착', cls: '', arrived: arrived, cur: isCur };
      return { text: '⏳ 아직', cls: ' wait', arrived: false, cur: false };
    }
    if (arrived) return { text: isCur ? '🔥 지금 · 불멍' : '🔥 불멍 준비됨', cls: '', arrived: arrived, cur: isCur };
    return { text: '⏳ 아직', cls: ' wait', arrived: false, cur: false };
  }

  function miniHTML(slot) {
    var te = ensureTimeEvent(); var h = new Date().getHours();
    var st = slotStatusText(slot, te, h);
    var s = SLOTS[slot];
    var timeLabel = s.em + ' ' + pad2(s.start) + ':00 ' + s.label;
    var body;
    if (slot === 'morning') {
      body = '<span class="w-m-ic">🍙</span><p>등교·출근 응원 간식 두고 갔어 🍙</p>';
    } else if (slot === 'afternoon') {
      body = '<span class="w-m-avs" aria-hidden="true">' + AV_INJEOLMI + AV_BANGUL + '</span><p>인절미·방울이가 놀러 와서 쪽지 남겼어요 📝</p>';
    } else {
      body = '<span class="w-m-ic">🔥</span><p>모닥불 앞에서 마시멜로 구워 두고 기다렸어</p>';
    }
    var cls = slot === 'morning' ? 'morn' : slot === 'afternoon' ? 'after' : 'night';
    return '<button class="w-tmini ' + cls + '" type="button" data-wslot="' + slot + '" aria-label="' + s.label + ' 사건 보기">' +
      '<div class="w-m-top"><span class="w-m-time">' + timeLabel + '</span><span class="w-m-st">' + st.text + '</span></div>' +
      '<div class="w-m-body">' + body + '</div></button>';
  }

  function morningCardHTML(te, h) {
    var st = slotStatusText('morning', te, h);
    var granted = !!(te.granted && te.granted.morning); var arrived = slotArrived('morning', h);
    var btn;
    if (granted) btn = '<button class="w-dc-btn" type="button" disabled>✓ 오늘 응원 간식 받았어</button>';
    else if (arrived) btn = '<button class="w-dc-btn" type="button" data-wact="grant-morning">🍙 응원 간식 받기 +10 🪙</button>';
    else btn = '<button class="w-dc-btn" type="button" disabled>⏳ 아침 7시부터 받을 수 있어요</button>';
    return '<div class="w-day-card morn">' +
      '<div class="w-dc-top"><span class="w-dc-time">🌅 07:00 아침</span><span class="w-dc-st' + st.cls + '">' + (granted ? '✓ 받음' : (arrived ? '🎁 준비됨' : '⏳ 아직 아침 전')) + '</span></div>' +
      '<div class="w-dc-art"><div class="w-dc-steam" aria-hidden="true"><i></i><i></i><i></i></div><div class="big">🍙</div></div>' +
      '<p class="w-dc-title">등교·출근 응원 간식<br>두고 갔어 🍙</p>' +
      '<p class="w-dc-sub">아침 일찍 문 열고 나가는 너를 위해 모찌가 따뜻한 간식을 준비했어.</p>' +
      '<div class="w-dc-note">🍡 간식 대신 <b>+10 🪙</b> 코인으로 받을 수 있어! 하루에 한 번만.</div>' +
      btn +
    '</div>';
  }

  function afternoonCardHTML(te, h) {
    var arrived = slotArrived('afternoon', h);
    var st = slotStatusText('afternoon', te, h);
    var note = arrived ? afternoonNoteForToday() : '⏳ 오후 12시가 되면 인절미와 방울이가 놀러 와서 쪽지를 남길 거야!';
    return '<div class="w-day-card after">' +
      '<div class="w-dc-top"><span class="w-dc-time">☀️ 12:00 오후</span><span class="w-dc-st' + st.cls + '">' + (arrived ? '📝 쪽지 도착' : '⏳ 아직 오후 전') + '</span></div>' +
      '<div class="w-dc-art"><div class="big">📝</div></div>' +
      '<div class="w-dc-avs" aria-hidden="true">' + AV_INJEOLMI + AV_BANGUL + '<b>인절미 · 방울이</b></div>' +
      '<p class="w-dc-title">' + (arrived ? '인절미·방울이가 놀러 와서<br>쪽지를 남겼어요 📝' : '아직 오후가 오지 않았어 ⏳') + '</p>' +
      '<div class="w-dc-note">' + (arrived ? '“' + esc(note) + '”' : esc(note)) + '</div>' +
      '<p class="w-dc-sub">오후에 잠깐 들른 두 친구가 네 자리 위에 쪽지를 두고 갔어.</p>' +
    '</div>';
  }

  function nightCardHTML() {
    var h = new Date().getHours(); var cur = slotOfHour(h);
    var arrived = slotArrived('night', h);
    var eyebrow;
    if (arrived && cur === 'night') eyebrow = h < 7 ? '🌙 밤 · 별이 아직 보이는 시간' : '🌙 밤 19–24 · 지금 이 시간';
    else if (arrived) eyebrow = '🌙 밤 19–24 · 지난 밤';
    else eyebrow = '🌙 오늘 밤 19시에 열려요';
    return '<div class="w-night-card">' +
      '<div class="w-nc-scene">' + nightSceneHTML() +
        '<span class="w-nc-chip loc">📍 라운지 15 · 모닥불 앞</span>' +
        '<span class="w-nc-chip mallow">🍡 딱 오늘용 마시멜로</span>' +
      '</div>' +
      '<div class="w-nc-body">' +
        '<div class="w-nc-eyebrow">' + eyebrow + '</div>' +
        '<p class="w-nc-title">오늘 하루 고생했어!<br>이거 식기 전에 먹어</p>' +
        '<p class="w-nc-sub">모찌가 모닥불 앞에서 마시멜로 하나 구워 두고 기다렸어.</p>' +
        '<a class="w-nc-btn" href="lounge15/index.html">🔥 라운지 15 불멍 보러 가기</a>' +
      '</div>' +
    '</div>';
  }

  function timeeventPaneHTML() {
    var te = ensureTimeEvent(); var d = new Date(); var h = d.getHours(); var cur = slotOfHour(h);
    if (!teSlot || SLOT_ORDER.indexOf(teSlot) < 0) teSlot = cur;
    var sel = teSlot;
    var seg = SLOT_ORDER.map(function (k) {
      var s = SLOTS[k];
      return '<button class="w-te-b ' + k + (sel === k ? ' on' : '') + '" type="button" data-wslot="' + k + '" role="tab" aria-selected="' + (sel === k ? 'true' : 'false') + '">' +
        '<span class="w-tb-ic">' + s.em + '</span>' + s.label + '<small>' + s.range + '</small></button>';
    }).join('');
    var others = SLOT_ORDER.filter(function (k) { return k !== sel; });
    var main = sel === 'morning' ? morningCardHTML(te, h) : sel === 'afternoon' ? afternoonCardHTML(te, h) : nightCardHTML();
    return '' +
      '<div class="w-te-seg" role="tablist" aria-label="시간대">' + seg + '</div>' +
      '<div class="w-te-head"><b>오늘의 작은 사건</b><span class="w-te-now">' + SLOTS[cur].em + ' 지금 · ' + SLOTS[cur].label + ' ' + fmtHM(d) + '</span></div>' +
      '<div class="w-te-minis">' + others.map(miniHTML).join('') + '</div>' +
      main +
      '<div class="w-te-note">⏰ 아침·오후·밤, 하루 세 번 모찌가 새로 준비해요</div>';
  }

  /* ======================================================================
     화면 — ③ 어제의 나를 기억하는 한마디 패널
     ====================================================================== */
  function memoryCardHTML(pick, d) {
    if (pick.source === 'wrong') {
      var w = pick.w;
      var when = new Date(Number(w.at) || Date.now());
      var atYmd = ymd(when), today = ymd(d), yest = ymdOffset(-1);
      var dateChip, lead;
      if (atYmd === today) { dateChip = '오늘 · ' + dateDotWd(when); lead = '조금 전 헷갈렸던 문제, 내가 <mark>힌트 하나</mark> 챙겨 뒀어!'; }
      else if (atYmd === yest) { dateChip = '어제 · ' + dateDotWd(when); lead = '어제 헷갈렸던 문제, 내가 <mark>힌트 하나</mark> 챙겨 뒀어!'; }
      else { dateChip = '최근 오답 · ' + dateDotWd(when); lead = '저번에 헷갈렸던 문제, 내가 <mark>힌트 하나</mark> 챙겨 뒀어!'; }
      var opts = w.opts || [];
      var optHTML = opts.slice(0, 4).map(function (o, i) {
        return '<span class="w-mc-opt">' + (CIRCLED[i] || '') + ' ' + esc(o) + '</span>';
      }).join('');
      var pending = pick.pending;
      var dots = '';
      for (var k = 0; k < 3; k++) dots += '<i class="' + (k < pending ? 'on' : '') + '"></i>';
      var hint = String(w.explain || '천천히 다시 읽어 보면 답이 보일 거야!');
      if (hint.length > 92) hint = hint.slice(0, 90) + '…';
      return '<div class="w-mcard">' +
        '<div class="w-mc-head"><b>🧠 어제의 학습 기억</b><span class="w-mc-date">' + dateChip + '</span></div>' +
        '<p class="w-mc-lead">' + lead + '</p>' +
        '<div class="w-mc-q">' +
          '<div class="w-mc-subj"><span>' + subjectLabel(w.subject) + '</span><span>·</span><span>헷갈렸던 문제</span></div>' +
          '<div class="w-mc-q-t">' + esc(w.q) + '</div>' +
          '<div class="w-mc-opts">' + optHTML + '</div>' +
          '<div class="w-mc-hint"><span class="h-ic">💡</span><span>힌트: ' + esc(hint) + '</span></div>' +
        '</div>' +
        '<div class="w-mc-meta"><span>📝 오답노트 <b>' + pick.pending + '</b>개 대기</span><span class="dot">·</span><span>복습 완료 <b>' + Math.max(0, pick.total - pick.pending) + '</b>개</span><span class="w-mc-dots" aria-hidden="true">' + dots + '</span></div>' +
        '<button class="w-mc-btn" type="button" data-wact="quiz-open">✏️ 지금 딱 1문제만 풀기 <small>약 40초</small></button>' +
      '</div>';
    }
    if (pick.source === 'rec') {
      var q = pick.q; var ropts = q.opts.slice(0, 4).map(function (o, i) { return '<span class="w-mc-opt">' + (CIRCLED[i] || '') + ' ' + esc(o) + '</span>'; }).join('');
      return '<div class="w-mcard">' +
        '<div class="w-mc-head"><b>🧠 오늘의 추천 1문제</b><span class="w-mc-date">오늘 · ' + dateDotWd(d) + '</span></div>' +
        '<p class="w-mc-lead">푹 쉬었지? 오늘은 <mark>이 문제 하나</mark>만 풀어 볼까?</p>' +
        '<div class="w-mc-q">' +
          '<div class="w-mc-subj"><span>' + subjectLabel(q.subjectKey) + '</span><span>·</span><span>오늘의 추천</span></div>' +
          '<div class="w-mc-q-t">' + esc(q.q) + '</div>' +
          '<div class="w-mc-opts">' + ropts + '</div>' +
          '<div class="w-mc-hint"><span class="h-ic">💡</span><span>' + esc(q.hint) + '</span></div>' +
        '</div>' +
        '<div class="w-mc-meta"><span>📝 오답노트 <b>' + pick.pending + '</b>개 대기</span><span class="dot">·</span><span>복습 완료 <b>' + Math.max(0, pick.total - pick.pending) + '</b>개</span></div>' +
        '<button class="w-mc-btn" type="button" data-wact="quiz-open">✏️ 지금 딱 1문제만 풀기 <small>약 40초</small></button>' +
      '</div>';
    }
    return '<div class="w-mcard">' +
      '<div class="w-mc-head"><b>🧠 어제의 학습 기억</b><span class="w-mc-date">오늘 · ' + dateDotWd(d) + '</span></div>' +
      '<p class="w-mc-lead">아직 기억해 둔 문제가 없어. 오늘 한 문제 풀어 보면 내가 <mark>꼭 기억해 둘게</mark>!</p>' +
      '<button class="w-mc-btn" type="button" data-golearn="1">📚 학습 탭에서 문제 풀러 가기</button>' +
    '</div>';
  }

  function memoryPaneHTML() {
    var d = new Date(); var v = ensureVisit(); var g = greetingFor(v);
    var pick = memoryPick();
    var all = wrongNotes();
    var pc = ensurePostcard();
    var gapLine;
    if (v.visits <= 1 && !v.prevVisit) gapLine = '오늘 처음 만났어';
    else {
      var pv = parseYmd(v.prevVisit) || parseYmd(v.lastVisit) || d;
      var gap = Number(v.todayGap) || 0;
      gapLine = '마지막 방문 ' + dateDotWd(pv) + ' · <b>' + (gap === 1 ? '어제' : gap + '일 전') + '</b>';
    }
    var kinds = ['first', 'daily', 'short', 'long'];
    var isItems = kinds.map(function (k) {
      var o = GREET_KINDS[k];
      var on = (g.kind === k) || (k === 'short' && g.kind === 'short') ;
      return '<div class="w-is-item' + (on ? ' on' : '') + '"><span class="w-is-k">' + o.k + '</span><span class="w-is-v">' + o.v + '</span></div>';
    }).join('');
    if (isExamEve()) {
      isItems += '<div class="w-is-item on" style="grid-column:1/-1;flex-direction:row;gap:8px;justify-content:center"><span class="w-is-k">시험 전날</span><span class="w-is-v">“내가 응원할게 💪”</span></div>';
    }
    var lines = g.lines.map(function (l) { return esc(l); }).join('<br>');
    var slot = SLOTS[slotOfHour(d.getHours())];
    return '' +
      '<div class="w-hm-head">' +
        '<div class="w-hm-hi"><span class="w-hm-ico">🏠</span><div class="w-hm-txt"><b>모찌월드 홈</b><small>' + dateLong(d) + '</small></div></div>' +
        '<span class="w-hm-chip">' + slot.em + ' ' + slot.label + '</span>' +
      '</div>' +
      '<div class="w-greet">' +
        '<div class="w-greet-mz" aria-hidden="true">' + mozziWaitSVG({ wave: true }) + '</div>' +
        '<div class="w-greet-side">' +
          '<div class="w-greet-bubble"><span class="w-gb-tag">' + esc(g.tag) + '</span><p>' + lines + '</p></div>' +
          '<div class="w-greet-meta">🕘 ' + gapLine + '</div>' +
        '</div>' +
      '</div>' +
      '<div class="w-istrip">' +
        '<div class="w-is-cap"><b>방문 간격을 기억해요</b><span>상황마다 이렇게 말해요</span></div>' +
        '<div class="w-is-row">' + isItems + '</div>' +
      '</div>' +
      memoryCardHTML(pick, d) +
      '<div class="w-recap">' +
        '<div class="w-rc"><span class="w-rc-ic">💗</span><div class="w-rc-tx"><small>함께한 날</small><b>' + (v.daysTogether || 1) + '일</b></div></div>' +
        '<div class="w-rc"><span class="w-rc-ic">💌</span><div class="w-rc-tx"><small>받은 편지</small><b>' + (pc.received || 1) + '통</b></div></div>' +
        '<div class="w-rc"><span class="w-rc-ic">💡</span><div class="w-rc-tx"><small>기억한 힌트</small><b>' + all.length + '개</b></div></div>' +
      '</div>';
  }

  /* ======================================================================
     오버레이 렌더 & 조작
     ====================================================================== */
  var wtab = 'postcard';
  var waitingOpen = false;

  function ensureRoot() {
    var root = document.getElementById('waitingRoot');
    if (root) return root;
    var phone = document.getElementById('phone'); if (!phone) return null;
    root = document.createElement('div');
    root.id = 'waitingRoot';
    root.setAttribute('data-tab', wtab);
    root.innerHTML =
      '<div class="wr-bg">' +
        '<div class="wr-top">' +
          '<div class="wr-ttl"><b>💌 나를 기다리는 모찌월드</b><small>모찌가 오늘도 너를 기다리고 있어</small></div>' +
          '<div class="wr-top-right"><span class="wr-coin">🪙 <b id="wrCoin">' + getCoins() + '</b></span><button class="wr-close" type="button" data-wclose aria-label="닫기">✕</button></div>' +
        '</div>' +
        '<nav class="wr-seg" aria-label="기다리는 모찌 메뉴">' +
          '<button type="button" data-wtab="postcard">① 엽서·기념품</button>' +
          '<button type="button" data-wtab="timeevent">② 시간대 사건</button>' +
          '<button type="button" data-wtab="memory">③ 기억 한마디</button>' +
        '</nav>' +
        '<div class="wr-body" id="wrBody">' +
          '<section class="wr-pane" data-wpane="postcard"></section>' +
          '<section class="wr-pane" data-wpane="timeevent"></section>' +
          '<section class="wr-pane" data-wpane="memory"></section>' +
        '</div>' +
      '</div>' +
      '<div class="wq-root" id="wqRoot"></div>';
    phone.appendChild(root);
    root.addEventListener('click', onRootClick);
    return root;
  }

  function renderPanes() {
    var root = ensureRoot(); if (!root) return;
    root.setAttribute('data-tab', wtab);
    var segBtns = root.querySelectorAll('.wr-seg [data-wtab]');
    for (var i = 0; i < segBtns.length; i++) segBtns[i].classList.toggle('on', segBtns[i].getAttribute('data-wtab') === wtab);
    var panes = root.querySelectorAll('.wr-pane');
    for (var j = 0; j < panes.length; j++) {
      var k = panes[j].getAttribute('data-wpane');
      panes[j].classList.toggle('on', k === wtab);
    }
    var pp = root.querySelector('.wr-pane[data-wpane="postcard"]'); if (pp) pp.innerHTML = postcardPaneHTML();
    var tp = root.querySelector('.wr-pane[data-wpane="timeevent"]'); if (tp) tp.innerHTML = timeeventPaneHTML();
    var mp = root.querySelector('.wr-pane[data-wpane="memory"]'); if (mp) mp.innerHTML = memoryPaneHTML();
    var coin = root.querySelector('#wrCoin'); if (coin) coin.textContent = String(getCoins());
  }
  function renderAll() { if (waitingOpen) renderPanes(); ensureStrip(); }

  function openWaiting(tab) {
    var root = ensureRoot(); if (!root) return;
    if (tab && ['postcard', 'timeevent', 'memory'].indexOf(tab) >= 0) wtab = tab;
    if (wtab === 'timeevent') teSlot = slotOfHour(new Date().getHours());
    ensurePostcard(); ensureTimeEvent(); ensureVisit();
    waitingOpen = true;
    root.classList.add('open');
    renderPanes();
    var body = root.querySelector('#wrBody'); if (body) body.scrollTop = 0;
  }
  function closeWaiting() {
    var root = document.getElementById('waitingRoot'); if (!root) return;
    closeQuiz();
    root.classList.remove('open');
    waitingOpen = false;
    refreshApp(); ensureStrip();
  }
  function switchWaitTab(tab) {
    if (['postcard', 'timeevent', 'memory'].indexOf(tab) < 0) return;
    wtab = tab;
    if (tab === 'timeevent') teSlot = slotOfHour(new Date().getHours());
    renderPanes();
    var body = document.querySelector('#waitingRoot #wrBody'); if (body) body.scrollTop = 0;
  }

  function onRootClick(e) {
    var t = e.target;
    if (t.closest('[data-wclose]')) { closeWaiting(); return; }
    var tab = t.closest('[data-wtab]'); if (tab) { switchWaitTab(tab.getAttribute('data-wtab')); return; }
    var slot = t.closest('[data-wslot]'); if (slot) { teSlot = slot.getAttribute('data-wslot'); renderPanes(); return; }
    var act = t.closest('[data-wact]');
    if (act) {
      var a = act.getAttribute('data-wact');
      if (a === 'claim-pc') { claimPostcard(); return; }
      if (a === 'keep-pc') { keepPostcard(); return; }
      if (a === 'scroll-pc') { var pcEl = document.querySelector('#waitingRoot #wPostcard'); if (pcEl && pcEl.scrollIntoView) pcEl.scrollIntoView({ behavior: 'smooth', block: 'start' }); return; }
      if (a === 'grant-morning') { grantMorning(); return; }
      if (a === 'quiz-open') { openSingleQuiz(); return; }
    }
    var gl = t.closest('[data-golearn]');
    if (gl) { closeWaiting(); var b = br(); if (b && b.refresh) { /* app 탭 전환은 해시로 */ } location.hash = '#learn'; if (b && b.refresh) b.refresh(); return; }
    if (t.closest('[data-wqclose]') || (t.classList && t.classList.contains('wq-back'))) { closeQuiz(); return; }
    var wqo = t.closest('[data-wqopt]'); if (wqo) { answerSingleQuiz(Number(wqo.getAttribute('data-wqopt'))); return; }
    var wqd = t.closest('[data-wqdone]'); if (wqd) { closeQuiz(); renderPanes(); ensureStrip(); return; }
    var wqr = t.closest('[data-wqretry]'); if (wqr) { renderSingleQuiz(); return; }
  }

  /* ---------- 1문제만 풀기 ---------- */
  var quizQ = null, quizAnswered = false, quizPick = null;

  function currentQuestion() {
    var pick = memoryPick();
    if (pick.source === 'wrong') return questionFromWrong(pick.w);
    if (pick.source === 'rec') return pick.q;
    return null;
  }
  function openSingleQuiz() {
    var q = currentQuestion();
    if (!q) { toast('아직 풀 문제가 없어요'); return; }
    quizQ = q; quizAnswered = false; quizPick = null;
    renderSingleQuiz();
    var root = ensureRoot(); var r = root.querySelector('#wqRoot');
    r.classList.add('open');
  }
  function closeQuiz() {
    var root = document.getElementById('waitingRoot'); if (!root) return;
    var r = root.querySelector('#wqRoot'); if (!r) return;
    r.classList.remove('open'); r.innerHTML = '';
    quizQ = null; quizAnswered = false; quizPick = null;
  }
  function renderSingleQuiz() {
    var root = ensureRoot(); if (!root) return;
    var r = root.querySelector('#wqRoot'); if (!r || !quizQ) return;
    quizAnswered = false; quizPick = null;
    var q = quizQ;
    var opts = q.opts.map(function (o, i) {
      return '<button class="wq-opt" type="button" data-wqopt="' + i + '"><span class="wq-n">' + (CIRCLED[i] || (i + 1)) + '</span><span>' + esc(o) + '</span></button>';
    }).join('');
    r.innerHTML =
      '<div class="wq-back" data-wqclose></div>' +
      '<div class="wq-sheet" role="dialog" aria-label="딱 1문제 퀴즈">' +
        '<div class="wq-head"><span class="wq-badge">✏️ 딱 1문제 · 약 40초</span><button class="wq-x" type="button" data-wqclose aria-label="닫기">✕</button></div>' +
        '<div class="wq-subj">' + subjectLabel(q.subjectKey) + ' · ' + esc(q.unitName || '복습') + '</div>' +
        '<div class="wq-q">' + esc(q.q) + '</div>' +
        '<div class="wq-opts">' + opts + '</div>' +
        '<div class="wq-fb" id="wqFb"></div>' +
      '</div>';
  }
  function answerSingleQuiz(i) {
    if (!quizQ || quizAnswered) return;
    quizAnswered = true; quizPick = i;
    var q = quizQ; var root = ensureRoot(); var r = root && root.querySelector('#wqRoot'); if (!r) return;
    var btns = r.querySelectorAll('.wq-opt');
    for (var k = 0; k < btns.length; k++) {
      btns[k].disabled = true;
      if (k === q.a) btns[k].classList.add('ok');
      else if (k === i) btns[k].classList.add('no');
      else btns[k].classList.add('dim');
    }
    var fb = r.querySelector('#wqFb'); if (!fb) return;
    var b = br();
    if (i === q.a) {
      /* 오답노트였다면 복습 완료로 표시 */
      if (q.wrongKey) {
        var arr = wrongNotes();
        arr.forEach(function (w) { if (w && w.key === q.wrongKey) w.reviewDone = true; });
        lsSet(WRONG_KEY, arr);
      }
      var res = { xp: 0, snack: 0, coin: 0, stamp: 0, leveled: false, newLv: 0 };
      if (b && b.applyReward) { try { res = b.applyReward('quiz') || res; } catch (e) { /* noop */ } }
      var streakBonus = 0;
      if (b && b.recordActivityDay) { try { var act = b.recordActivityDay(); if (act && act.bonus) streakBonus = act.bonus; } catch (e) { /* noop */ } }
      if (b && b.playVoice) { try { b.playVoice('quiz_ok'); } catch (e) { /* noop */ } }
      confetti(14);
      toast('🎉 정답! ' + (q.wrongKey ? '오답노트 복습 완료' : '오늘의 1문제 완료'));
      fb.innerHTML =
        '<div class="wq-res ok">🎉 정답! 정답은 <b>' + esc(q.opts[q.a]) + '</b> 이에요.' +
          (q.ex ? '<br>💡 ' + esc(q.ex) : '') +
          '<span class="wq-reward">+' + (res.xp || 0) + ' XP · 🍡 간식 ' + (res.snack || 0) + ' · 🪙 코인 ' + (res.coin || 0) + ' · 🔖 도장 ' + (res.stamp || 0) + (streakBonus ? ' · 🔥 연승 보너스 +' + streakBonus + '🪙' : '') + '</span>' +
        '</div>' +
        '<button class="wq-btn" type="button" data-wqdone>✓ ' + (q.wrongKey ? '복습 완료! 확인' : '확인') + '</button>';
      refreshApp(); ensureStrip();
    } else {
      if (!q.wrongKey && b && b.addWrongNote) {
        try { b.addWrongNote(q.subjectKey, { q: q.q, opts: q.opts, a: q.a, ex: q.ex }, i); } catch (e) { /* noop */ }
      }
      if (b && b.playVoice) { try { b.playVoice('quiz_no'); } catch (e) { /* noop */ } }
      fb.innerHTML =
        '<div class="wq-res no">앗, 아깝다! 정답은 <b>' + esc(q.opts[q.a]) + '</b> 이에요.' +
          (q.ex ? '<br>💡 ' + esc(q.ex) : '') +
        '</div>' +
        '<div class="wq-btn-row">' +
          '<button class="wq-btn ghost" type="button" data-wqretry>🔁 다시 볼래</button>' +
          '<button class="wq-btn" type="button" data-wqdone>확인</button>' +
        '</div>';
      refreshApp(); ensureStrip();
    }
  }

  /* ======================================================================
     초기화
     ====================================================================== */
  function onViewClick(e) {
    var t = e.target.closest ? e.target.closest('[data-wait-open]') : null;
    if (t) { openWaiting(t.getAttribute('data-wait-open')); return; }
  }

  function onKeyDown(e) {
    if (e.key !== 'Escape') return;
    var root = document.getElementById('waitingRoot'); if (!root || !root.classList.contains('open')) return;
    var q = root.querySelector('#wqRoot');
    if (q && q.classList.contains('open')) { closeQuiz(); return; }
    closeWaiting();
  }

  function periodicCheck() {
    /* 날짜가 바뀌면(자정 넘김) 새 엽서·사건·방문 기록을 다시 계산 */
    try {
      ensurePostcard(); ensureTimeEvent(); ensureVisit();
      if (waitingOpen) renderPanes();
      ensureStrip();
    } catch (e) { /* noop */ }
  }

  function init() {
    ensurePostcard(); ensureTimeEvent(); ensureVisit();
    var view = document.getElementById('view');
    if (view) {
      view.addEventListener('click', onViewClick);
      var mo = new MutationObserver(function () { ensureStrip(); });
      mo.observe(view, { childList: true });
    }
    document.addEventListener('keydown', onKeyDown);
    ensureStrip();
    setInterval(periodicCheck, 30000);
    window.MozziWaiting = {
      open: openWaiting,
      close: closeWaiting,
      tab: switchWaitTab,
      slotOfHour: slotOfHour,
      slotArrived: slotArrived,
      greetingFor: function () { return greetingFor(ensureVisit()); },
      memoryPick: memoryPick,
      state: function () {
        return { postcard: ensurePostcard(), timeevent: ensureTimeEvent(), visit: ensureVisit(), coins: getCoins() };
      },
      refresh: function () { renderAll(); }
    };
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
