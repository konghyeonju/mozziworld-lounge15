/* =========================================================================
   🌀 라운지 15 — '기다리는 모찌' 5종 (waiting.js)
   ① 모찌가 먼저 말 걸기        — 입장(시네마틱 종료/건너뛰기) 직후 다가와 인사
   ② 기다리고 있는 모찌          — 비워 둔 빈백 옆에서 책 읽으며 기다림 → 앉으면 "왔구나!"
   ③ 준비해 둔 것               — 내 책상(또는 창가 3번) 위 선물 상자·코코아·편지 → 오늘의 편지 모달(날짜 시드)
   ④ 모찌의 하루                — 실제 시각(아침/오후/밤) + 날씨(날짜 시드 확률 + 맑음/비 토글)에 따라 자세·말풍선 변화
   ⑤ 흔적 남기기                — lounge15_last_seat_v1 · lounge15_nickname → 그 자리에 내 이름표, 모찌가 바라봄
   - 서버·AI 호출 없음: localStorage + new Date() + 정적 템플릿 (0원)
   - app.js 는 최소 훅만: window.__lounge15Bridge · update/onEntry/tapCheck
   ========================================================================= */
(function () {
  'use strict';

  var LS = {
    visit: 'lounge15_last_visit_v1',
    lastSeat: 'lounge15_last_seat_v1',
    weather: 'lounge15_waiting_weather_v1',
    letter: 'lounge15_waiting_letter_v1',
    review: 'lounge15_review_queue_v1',
    wrong: 'mw_wrong_notes',
    nickname: 'lounge15_nickname'
  };

  /* ---------- 저장/공통 유틸 ---------- */
  function lsGet(key, fb) { try { var raw = localStorage.getItem(key); if (raw === null) return fb; return JSON.parse(raw); } catch (e) { return fb; } }
  function lsSet(key, val) { try { localStorage.setItem(key, JSON.stringify(val)); return true; } catch (e) { return false; } }
  function pad2(n) { return String(n).padStart(2, '0'); }
  function ymd(d) { d = d || new Date(); return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); }
  function parseYmd(s) { var p = String(s || '').split('-'); if (p.length < 3) return null; var d = new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2])); return isNaN(d.getTime()) ? null : d; }
  function daysBetween(a, b) { var da = parseYmd(a), db = parseYmd(b); if (!da || !db) return 0; return Math.round((db - da) / 86400000); }
  function hashSeed(str) { var h = 2166136261; for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function now() { return performance.now(); }
  var DAY_KO = ['일', '월', '화', '수', '목', '금', '토'];
  function dateKR(d) { d = d || new Date(); return (d.getMonth() + 1) + '월 ' + d.getDate() + '일 (' + DAY_KO[d.getDay()] + ')'; }

  /* ---------- 편지 템플릿 (날짜 시드로 매일 바뀜 · 그날만 열림) ---------- */
  var LETTER_LINES = [
    '오늘은 어제보다 한 걸음만 가도 충분해. 내가 옆에서 기다릴게!',
    '틀린 문제는 네가 어디서 걸렸는지 알려 주는 지도야. 천천히 다시 가 보자.',
    '책상 위 코코아가 식기 전에 한 모금 마시고, 한 문제만 풀어 볼까?',
    '오늘 네 창밖은 어땠어? 나는 네가 앉을 자리를 계속 비워 뒀어.',
    '모르는 건 부끄러운 게 아니야. 물어보는 순간 이미 반은 이해한 거야!',
    '지금 이 속도면 충분해. 숨 한 번 쉬고, 다시 펜을 잡아 보자 ✏️',
    '어제의 네가 남긴 발자국 위에 오늘의 네가 또 한 걸음 얹는 거야.',
    '복습은 지루한 숙제가 아니라, 잊어버릴 뻔한 나를 구하는 작은 장치야.',
    '컴퍼스처럼 한 점을 딛고 원을 그리듯, 오늘은 한 단원만 제대로!',
    '목표까지 한 칸 남았어. 그 한 칸은 오늘 네가 채워 줄 거야!',
    '바람이 부는 날엔 창문을 한 번 더 봐. 세상은 늘 너를 응원해.',
    '오늘도 라운지 15의 불빛은 켜져 있어. 언제 와도 네 자리는 여기!'
  ];
  var LETTER_MOODS = ['🌤️ 포근한 하루', '✨ 반짝이는 하루', '🍀 운 좋은 날', '🌙 천천히 가도 좋은 날', '📚 책이 잘 읽히는 날', '🍫 달달한 하루', '🌟 별이 잘 보이는 밤', '🌱 새싹 같은 날'];
  var LETTER_GIFTS = ['초코 마시멜로 상자', '따뜻한 코코아 한 잔', '별 모양 쿠키', '레몬 사탕 주머니', '딸기 우유 한 병', '꿀 버터 토스트'];

  /* ---------- 모듈 상태 ---------- */
  var B = null, THREE = null, bridgeOk = false;
  var S = {
    waitCushion: 1, npc: null, book: null, gift: null, giftHit: null, giftIcon: null, steams: [],
    rainEl: null, bubble: null, nameEl: null, waitEl: null, dayBarEl: null, dayStateEl: null, weatherBtn: null, letterEl: null,
    entered: false, pendingGreet: false, greet: null,
    npcState: 'idle', since: 0, pathFrom: null, path: null, speed: 0, hopAt: 0, welcomed: false, welcomeUntil: 0,
    nextIdle: 0, idleIdx: 0, bubTimer: null, bubbleInfo: null,
    nameAnchor: null, waitAnchor: null, letterOpen: false, letterData: null, letterStale: false,
    seenMode: 'walk', seenId: null, lastRefresh: 0, lastNick: null, lastSeatSig: '',
    giftSeat: -1, dayKey: ''
  };

  /* ======================================================================
     방문 기록 (lounge15_last_visit_v1) · 인사 문구
     ====================================================================== */
  function ensureVisit() {
    var today = ymd();
    var v = lsGet(LS.visit, null);
    if (!v || typeof v !== 'object' || !v.lastVisit) {
      v = { firstVisit: today, lastVisit: today, prevVisit: '', gapDays: 0, daysTogether: 1, visits: 1 };
      lsSet(LS.visit, v); return v;
    }
    if (v.lastVisit !== today) {
      var gap = daysBetween(v.lastVisit, today);
      if (!(gap >= 1)) gap = 1;
      v.prevVisit = v.lastVisit; v.gapDays = gap; v.lastVisit = today;
      v.daysTogether = (Number(v.daysTogether) || 1) + 1;
      v.visits = (Number(v.visits) || 1) + 1;
      lsSet(LS.visit, v);
    }
    if (typeof v.gapDays !== 'number') v.gapDays = 0;
    return v;
  }
  function pendingReviewCount() {
    var today = ymd(); var n = 0;
    var rq = lsGet(LS.review, []);
    if (Array.isArray(rq)) rq.forEach(function (it) { if (it && typeof it.due === 'string' && it.due <= today) n++; });
    var wn = lsGet(LS.wrong, []);
    if (Array.isArray(wn)) n += wn.filter(function (w) { return w && !w.reviewDone; }).length;
    return n;
  }
  function buildGreeting() {
    var v = ensureVisit();
    var nick = bridgeNick();
    var first = (Number(v.visits) <= 1 && !v.prevVisit);
    var gap = Number(v.gapDays) || 0;
    var pending = pendingReviewCount();
    var who = nick ? nick + '야, ' : '';
    var g;
    if (first) {
      g = { kind: 'first', tag: '🌱 오늘 처음 만났지!', text: '오늘 처음 왔네, 편한 자리 앉아!', sub: '나는 네가 올 때까지 기다리던 모찌야' };
    } else if (pending > 0 && gap <= 1) {
      g = { kind: 'review', tag: '💌 어제 그 문제, 기다렸어!', text: '어제 그 문제, 오늘은 풀 수 있을 것 같아!', sub: who + '자리 비워 뒀어 · 기다린 문제 ' + pending + '개' };
    } else if (gap >= 2) {
      g = { kind: 'gap', tag: '🌙 ' + gap + '일 만이야!', text: gap + '일 만이네, 기다리고 있었어!', sub: pending > 0 ? '틀린 문제 ' + pending + '개도 챙겨 뒀어' : (nick ? nick + '야, 반가워!' : '반가워! 기다렸어') };
    } else if (pending > 0) {
      g = { kind: 'review', tag: '💌 기다린 문제가 있어!', text: '그 문제, 오늘은 풀 수 있을 것 같아!', sub: '복습 ' + pending + '개 기다리고 있었어' };
    } else if (gap === 1) {
      g = { kind: 'daily', tag: '☀️ 어제도 왔었지!', text: '어제도 왔었지, 오늘 또 왔구나!', sub: '오늘도 네 자리 해 둘게' };
    } else {
      g = { kind: 'same', tag: '😆 또 왔어!', text: (who ? who + '또 왔어! 기다렸어' : '또 왔어! 기다렸어'), sub: '오늘도 천천히 해도 돼' };
    }
    g.pending = pending;
    return g;
  }
  function bridgeNick() { return String((B && B.state && B.state.nickname) || '').trim(); }

  /* ======================================================================
     ④ 모찌의 하루 — 시간대 & 날씨(날짜 시드 확률 + UI 토글)
     ====================================================================== */
  function weatherOverride() {
    var w = lsGet(LS.weather, null);
    if (w && typeof w === 'object' && w.date === ymd() && (w.mode === 'rain' || w.mode === 'clear')) return w.mode;
    return 'auto';
  }
  function isRainyNow() {
    var o = weatherOverride();
    if (o !== 'auto') return o === 'rain';
    return (hashSeed(ymd()) % 7) < 2; // 주 2회 정도 비 오는 날
  }
  function dayInfo() {
    var h = new Date().getHours();
    if (isRainyNow()) return { key: 'rain', chip: '☔ 비 오는 날 · 창밖 보는 중', tag: '☔ 비 오는 날', text: '창밖에 비가 오네… 같이 빗소리 들을래?', idle: ['sway', 'sway'] };
    if (h >= 7 && h <= 11) return { key: 'morning', chip: '🌅 아침 · 꾸벅꾸벅', tag: '🌅 아침 · 꾸벅꾸벅', text: '하암… 아침이라 아직 꾸벅꾸벅 🌅', idle: ['sleepy', 'sleepy', 'sway'] };
    if (h >= 12 && h <= 18) return { key: 'afternoon', chip: '☀️ 오후 · 책 읽는 중', tag: '📖 오후 · 책 읽는 중', text: '책 읽으면서 네 올 때까지 기다리는 중 📖', idle: ['stretch', 'sway', 'warm'] };
    return { key: 'night', chip: '🌙 밤 · 모닥불 앞에서 꾸벅', tag: '🌙 밤 · 모닥불 앞', text: '모닥불이 따뜻해… 여기서 꾸벅 기다릴게 🔥', idle: ['warm', 'sleepy'] };
  }
  function refreshDayUI() {
    var info = dayInfo();
    S.dayInfo = info;
    if (S.dayStateEl) S.dayStateEl.textContent = info.chip;
    if (S.weatherBtn) {
      var rain = isRainyNow();
      S.weatherBtn.textContent = rain ? '☔ 비' : '☀️ 맑음';
      S.weatherBtn.setAttribute('aria-pressed', rain ? 'true' : 'false');
      S.weatherBtn.setAttribute('aria-label', rain ? '날씨를 맑음으로 바꾸기' : '날씨를 비로 바꾸기');
    }
    if (S.rainEl) S.rainEl.classList.toggle('on', isRainyNow());
  }
  function setWeather(mode, silent) {
    if (mode === 'auto') { try { localStorage.removeItem(LS.weather); } catch (e) { /* noop */ } }
    else lsSet(LS.weather, { date: ymd(), mode: mode === 'rain' ? 'rain' : 'clear' });
    refreshDayUI();
    if (!silent && S.dayInfo) {
      showNpcBubble({ tag: S.dayInfo.tag, text: S.dayInfo.text, sub: isRainyNow() ? '빗방울이 창밖을 타고 내려와 ☔' : '오늘은 맑은 날이야 ☀️' }, 4800);
    }
  }
  function toggleWeather() {
    if (!bridgeOk) return;
    setWeather(isRainyNow() ? 'clear' : 'rain');
    if (S.dayInfo && S.dayInfo.key !== 'rain') S.nextIdle = 0;
    S.hopAt = now();
  }

  /* ======================================================================
     DOM 오버레이 구축
     ====================================================================== */
  function buildDom() {
    if (document.getElementById('lwBubble')) return;
    var rain = document.createElement('div'); rain.id = 'lwRain'; rain.setAttribute('aria-hidden', 'true');
    var rh = '';
    for (var i = 0; i < 44; i++) {
      var left = (i * 37 + 11) % 100;
      var delay = -(((i * 53) % 160) / 100);
      var dur = 0.78 + ((i * 7) % 6) * 0.11;
      var hgt = 20 + ((i * 3) % 5) * 6;
      var op = 0.32 + ((i * 5) % 4) * 0.15;
      rh += '<i style="left:' + left + '%;animation-delay:' + delay.toFixed(2) + 's;animation-duration:' + dur.toFixed(2) + 's;height:' + hgt + 'px;opacity:' + op.toFixed(2) + '"></i>';
    }
    rain.innerHTML = rh;
    document.body.appendChild(rain);
    S.rainEl = rain;

    var bub = document.createElement('div');
    bub.id = 'lwBubble'; bub.className = 'lw-bubble'; bub.setAttribute('aria-live', 'polite');
    bub.innerHTML = '<span class="lw-bb-tag"></span><p class="lw-bb-text"></p><div class="lw-bb-sub"></div><i class="lw-bb-tail" aria-hidden="true"></i>';
    document.body.appendChild(bub);
    S.bubble = bub;

    var nt = document.createElement('div'); nt.id = 'lwNameTag'; nt.className = 'lw-nametag'; document.body.appendChild(nt); S.nameEl = nt;
    var wt = document.createElement('div'); wt.id = 'lwWaitTag'; wt.className = 'lw-waittag'; wt.textContent = '💗 비워 둔 자리'; document.body.appendChild(wt); S.waitEl = wt;

    var bar = document.createElement('div'); bar.id = 'lwDayBar';
    bar.innerHTML = '<span class="lw-db-state"></span><button class="lw-db-weather" type="button" aria-pressed="false"></button>';
    document.body.appendChild(bar); S.dayBarEl = bar;
    S.dayStateEl = bar.querySelector('.lw-db-state');
    S.weatherBtn = bar.querySelector('.lw-db-weather');
    S.weatherBtn.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); toggleWeather(); });

    var lm = document.createElement('div'); lm.id = 'lwLetterModal'; lm.setAttribute('role', 'dialog'); lm.setAttribute('aria-label', '오늘의 작은 편지');
    lm.innerHTML = '<div class="lw-lm-back"></div><div class="lw-lm-card"></div>';
    document.body.appendChild(lm); S.letterEl = lm;
    lm.addEventListener('click', function (e) {
      var t = e.target;
      if (t.closest('.lw-lm-back') || t.closest('.lw-lm-x') || t.closest('.lw-lm-close')) closeLetter();
    });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && S.letterOpen) closeLetter(); });
  }

  /* ======================================================================
     NPC (기다리는 모찌) · 책 · 책상 위 선물 세트
     ====================================================================== */
  function readSpot() {
    var c = B.cushionPos(S.waitCushion);
    var ang = c.a - 0.34; var r = 3.35;
    return { x: B.CIRCLE.x + Math.sin(ang) * r, z: B.CIRCLE.z + Math.cos(ang) * r, ry: Math.atan2(B.CIRCLE.x - (B.CIRCLE.x + Math.sin(ang) * r), B.CIRCLE.z - (B.CIRCLE.z + Math.cos(ang) * r)) };
  }
  function pickWaitCushion(lastSeat) {
    var friendCushions = [0, 3, 6];
    var free = [1, 2, 4, 5, 7].filter(function (i) { return friendCushions.indexOf(i) < 0; });
    if (lastSeat && lastSeat.type === 'cushion' && free.indexOf(lastSeat.id) >= 0) {
      var lc = B.cushionPos(lastSeat.id);
      var cand = free.filter(function (i) { return i !== lastSeat.id; });
      cand.sort(function (a, b) {
        var da = Math.cos(B.cushionPos(a).a - lc.a), db = Math.cos(B.cushionPos(b).a - lc.a);
        return db - da; // 각도가 가까운(cos 큰) 쪽이 옆자리
      });
      if (cand.length) return cand[0];
    }
    return 1;
  }
  function buildNpc() {
    var doll = B.buildDoll('mozzi');
    B.scene.add(doll.root);
    S.npc = doll;
    // 작은 책 (몸 앞에 들고 읽는 소품)
    var book = new THREE.Group();
    var cover = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.24, 0.035), new THREE.MeshStandardMaterial({ color: 0xC96A4E, roughness: 0.85 }));
    var pages = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.2, 0.047), new THREE.MeshStandardMaterial({ color: 0xFFF4DC, roughness: 0.9 }));
    var spine = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.24, 0.052), new THREE.MeshStandardMaterial({ color: 0x8E4433, roughness: 0.85 }));
    spine.position.x = -0.158;
    book.add(cover); book.add(pages); book.add(spine);
    book.position.set(0, 0.40, 0.53); book.rotation.x = -0.55;
    doll.bodyGroup.add(book);
    S.book = book;
    var rs = readSpot();
    doll.root.position.set(rs.x, 0, rs.z);
    doll.root.rotation.y = rs.ry;
    doll.rest.on = true;
    S.npcState = 'idle'; S.since = now(); S.nextIdle = now() + 1500; S.idleIdx = 0;
    S.pathFrom = { x: rs.x, z: rs.z };
    // 책을 읽는 자세(팔을 앞으로)로 시작
    B.startDollIdle(doll, 'sway', 3000);
  }

  function makeGiftIconSprite() {
    var c = document.createElement('canvas'); c.width = 128; c.height = 128;
    var g = c.getContext('2d');
    g.clearRect(0, 0, 128, 128);
    g.beginPath(); g.arc(64, 64, 54, 0, Math.PI * 2); g.fillStyle = 'rgba(255,248,232,.95)'; g.fill();
    g.lineWidth = 5; g.strokeStyle = 'rgba(230,179,108,.95)'; g.stroke();
    // 봉투
    g.fillStyle = '#FFFDF6'; g.strokeStyle = '#D98A9E'; g.lineWidth = 4;
    g.beginPath(); g.rect(32, 42, 64, 44); g.fill(); g.stroke();
    g.beginPath(); g.moveTo(32, 44); g.lineTo(64, 68); g.lineTo(96, 44); g.stroke();
    g.beginPath(); g.arc(64, 70, 7, 0, Math.PI * 2); g.fillStyle = '#F0668F'; g.fill();
    var tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding;
    var mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false });
    var sp = new THREE.Sprite(mat);
    sp.scale.set(0.24, 0.24, 1);
    return sp;
  }

  function buildGift() {
    var g = new THREE.Group();
    // 🎁 선물 상자
    var gb = new THREE.Group();
    var boxMat = new THREE.MeshStandardMaterial({ color: 0xF29AB8, roughness: 0.78 });
    var box = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.17, 0.22), boxMat); box.position.y = 0.085; gb.add(box);
    var lid = new THREE.Mesh(new THREE.BoxGeometry(0.29, 0.055, 0.25), new THREE.MeshStandardMaterial({ color: 0xE97FA4, roughness: 0.8 })); lid.position.y = 0.195; gb.add(lid);
    var ribMat = new THREE.MeshStandardMaterial({ color: 0xFFE08A, roughness: 0.55, metalness: 0.1 });
    var r1 = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.245, 0.252), ribMat); r1.position.y = 0.12; gb.add(r1);
    var r2 = new THREE.Mesh(new THREE.BoxGeometry(0.292, 0.245, 0.05), ribMat); r2.position.y = 0.12; gb.add(r2);
    var bowL = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 8), ribMat); bowL.scale.set(1.5, 0.7, 0.8); bowL.position.set(-0.055, 0.262, 0); gb.add(bowL);
    var bowR = bowL.clone(); bowR.position.x = 0.055; gb.add(bowR);
    gb.position.set(-0.24, 0, 0.2);
    g.add(gb);
    // ☕ 따뜻한 코코아 (김 모락모락)
    var mg = new THREE.Group();
    var mugMat = new THREE.MeshStandardMaterial({ color: 0xFFF1E0, roughness: 0.55 });
    var mug = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.05, 0.13, 16), mugMat); mug.position.y = 0.068; mg.add(mug);
    var handle = new THREE.Mesh(new THREE.TorusGeometry(0.038, 0.011, 8, 16), mugMat); handle.position.set(0.062, 0.07, 0); handle.rotation.y = Math.PI / 2; mg.add(handle);
    var cocoaTop = new THREE.Mesh(new THREE.CircleGeometry(0.05, 16), new THREE.MeshStandardMaterial({ color: 0x8A5A3C, roughness: 0.4 })); cocoaTop.rotation.x = -Math.PI / 2; cocoaTop.position.y = 0.1335; mg.add(cocoaTop);
    var saucer = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.09, 0.012, 18), new THREE.MeshStandardMaterial({ color: 0xF2DFC6, roughness: 0.6 })); saucer.position.y = 0.006; mg.add(saucer);
    mg.position.set(0.36, 0, 0.19);
    g.add(mg);
    S.steams = [];
    for (var i = 0; i < 4; i++) {
      var sm = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 6), new THREE.MeshBasicMaterial({ color: 0xFFFFFF, transparent: true, opacity: 0.4, depthWrite: false }));
      sm.position.set(0.36, 0.16, 0.19);
      g.add(sm); S.steams.push(sm);
    }
    // ✉️ 짧은 편지 봉투
    var eg = new THREE.Group();
    var env = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.014, 0.2), new THREE.MeshStandardMaterial({ color: 0xFFF8EC, roughness: 0.85 })); eg.add(env);
    var seal = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.014, 14), new THREE.MeshStandardMaterial({ color: 0xE0456F, roughness: 0.5 })); seal.position.y = 0.012; eg.add(seal);
    var band = new THREE.Mesh(new THREE.BoxGeometry(0.285, 0.015, 0.035), new THREE.MeshStandardMaterial({ color: 0xF6C97A, roughness: 0.6 })); band.position.y = 0.002; eg.add(band);
    eg.position.set(0.02, 0.014, 0.3); eg.rotation.y = 0.12;
    g.add(eg);
    // 다가오면 반짝이는 편지 아이콘
    S.giftIcon = makeGiftIconSprite();
    S.giftIcon.position.set(0.02, 0.36, 0.3);
    g.add(S.giftIcon);

    g.position.set(B.BOOTH_X[2], 0.79, -12.02);
    B.scene.add(g);
    S.gift = g;

    // 탭 판정용 투명 박스 (우리 레이캐스터에서만 사용)
    var hitMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, depthTest: false });
    var hit = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.56, 0.62), hitMat);
    hit.position.set(B.BOOTH_X[2] + 0.03, 0.79 + 0.26, -12.02 + 0.14);
    hit.renderOrder = -1;
    B.scene.add(hit);
    S.giftHit = hit;
    S.giftSeat = 2;
  }

  /* ---------- 이름표 / 비워 둔 자리 ---------- */
  function currentLastSeat() {
    var ls = lsGet(LS.lastSeat, null);
    if (ls && typeof ls === 'object' && (ls.type === 'cushion' || ls.type === 'desk')) return ls;
    return null;
  }
  function seatAnchor(ls) {
    if (!ls) return null;
    if (ls.type === 'cushion' && ls.id >= 0 && ls.id < 8) { var c = B.cushionPos(ls.id); return { x: c.x, y: 1.12, z: c.z }; }
    if (ls.type === 'desk' && ls.id >= 0 && ls.id <= 6) return { x: B.BOOTH_X[ls.id] + 0.5, y: 1.95, z: -12.15 };
    return null;
  }
  function refreshNameTags() {
    if (!bridgeOk) return;
    var ls = currentLastSeat();
    var nick = bridgeNick();
    var anchor = seatAnchor(ls);
    if (anchor) {
      S.nameEl.textContent = '🎀 ' + (nick || '내') + ' 자리';
      S.nameAnchor = anchor;
      S.nameEl.classList.add('show');
    } else { S.nameAnchor = null; S.nameEl.classList.remove('show'); }
    var wc = S.waitCushion;
    if (ls && ls.type === 'cushion' && ls.id === wc) {
      S.waitAnchor = null; S.waitEl.classList.remove('show');
    } else {
      var c = B.cushionPos(wc);
      S.waitAnchor = { x: c.x, y: 1.08, z: c.z };
      S.waitEl.classList.add('show');
    }
    S.lastSeatSig = ls ? (ls.type + ':' + ls.id + ':' + nick) : ('none:' + nick);
  }
  function setLastSeat(ls) {
    lsSet(LS.lastSeat, ls);
    refreshNameTags();
  }

  /* ======================================================================
     말풍선
     ====================================================================== */
  function showNpcBubble(g, ms) {
    var b = S.bubble; if (!b) return;
    b.querySelector('.lw-bb-tag').textContent = g.tag || '';
    b.querySelector('.lw-bb-text').textContent = g.text || '';
    var sub = b.querySelector('.lw-bb-sub');
    if (g.sub) { sub.textContent = g.sub; sub.style.display = 'block'; } else sub.style.display = 'none';
    b.classList.add('show');
    S.bubbleInfo = { tag: g.tag || '', text: g.text || '', sub: g.sub || '' };
    clearTimeout(S.bubTimer);
    S.bubTimer = setTimeout(function () { b.classList.remove('show'); }, ms || 5000);
  }
  function hideNpcBubble() { if (S.bubble) S.bubble.classList.remove('show'); }

  /* ======================================================================
     NPC 이동 · 상태
     ====================================================================== */
  function pathLen(from, path) {
    var len = 0, px = from.x, pz = from.z;
    for (var i = 0; i < path.length; i++) { len += Math.hypot(path[i].x - px, path[i].z - pz); px = path[i].x; pz = path[i].z; }
    return len;
  }
  function pathPos(from, path, dist) {
    var px = from.x, pz = from.z, left = dist;
    for (var i = 0; i < path.length; i++) {
      var dx = path[i].x - px, dz = path[i].z - pz; var d = Math.hypot(dx, dz);
      if (d <= 0.0001) { px = path[i].x; pz = path[i].z; continue; }
      if (left <= d) { var k = clamp(left / d, 0, 1); return { x: px + dx * k, z: pz + dz * k, dx: dx / d, dz: dz / d, done: false }; }
      left -= d; px = path[i].x; pz = path[i].z;
    }
    var last = path.length ? path[path.length - 1] : { x: px, z: pz };
    var ldx = last.x - px, ldz = last.z - pz; var ld = Math.hypot(ldx, ldz) || 1;
    return { x: last.x, z: last.z, dx: ldx / ld, dz: ldz / ld, done: true };
  }
  function approachAngle(cur, target, k) {
    var d = target - cur;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    return cur + d * clamp(k, 0, 1);
  }
  function lookTarget() {
    if (isRainyNow()) return { x: 0, z: -13.2 }; // 창밖을 바라봄
    var ls = currentLastSeat();
    if (ls && ls.type === 'cushion' && ls.id >= 0 && ls.id < 8) { var c = B.cushionPos(ls.id); return { x: c.x, z: c.z }; }
    if (ls && ls.type === 'desk' && ls.id >= 0 && ls.id <= 6) return { x: B.BOOTH_X[ls.id], z: -12.0 };
    var c2 = B.cushionPos(S.waitCushion); return { x: c2.x, z: c2.z };
  }

  function startGreetWalk() {
    if (!bridgeOk || !S.npc) return;
    if (!S.greet) S.greet = buildGreeting();
    var p = B.player.pos;
    /* 플레이어 바로 뒤(카메라 쪽)가 아니라, 카메라 화면에서 플레이어 옆·앞쪽에 보이도록 자리를 잡는다 */
    var cam = B.camera.position;
    var vx = p.x - cam.x, vz = p.z - cam.z; var vl = Math.hypot(vx, vz) || 1; vx /= vl; vz /= vl;
    var rx = -vz, rz = vx;
    var c1 = { x: p.x + vx * 1.2 + rx * 1.35, z: p.z + vz * 1.2 + rz * 1.35 };
    var c2 = { x: p.x + vx * 1.2 - rx * 1.35, z: p.z + vz * 1.2 - rz * 1.35 };
    var ok1 = (c1.x > -8.2 && c1.x < 8.2 && c1.z > -9.2 && c1.z < 13.6);
    var ok2 = (c2.x > -8.2 && c2.x < 8.2 && c2.z > -9.2 && c2.z < 13.6);
    var target = (ok1 && (!ok2 || Math.abs(c1.x) <= Math.abs(c2.x))) ? c1 : c2;
    target.x = clamp(target.x, -8.4, 8.4); target.z = clamp(target.z, -9.4, 13.9);
    var side = target.x >= 0 ? 1 : -1;
    var w1 = { x: clamp(5.3, -8.4, 8.4), z: clamp(p.z - 5.0, -8.5, 13.9) };
    var w2 = { x: clamp(target.x + side * 2.2, -8.4, 8.4), z: clamp(target.z + 0.3, -9.4, 13.9) };
    var rs = readSpot();
    S.greetPath = [w1, w2, target];
    S.returnPath = [w2, w1, { x: rs.x, z: rs.z }];
    S.pathFrom = { x: S.npc.root.position.x, z: S.npc.root.position.z };
    S.path = S.greetPath;
    S.speed = 3.9;
    S.npcState = 'toGreet';
    S.since = now();
    S.greetPoint = target;
    if (S.npc && S.npc.rest) { S.npc.rest.kind = null; S.npc.rest.on = false; }
    hideNpcBubble();
  }
  function onEntry(skipped) {
    if (!bridgeOk) { if (!boot()) { S.entered = true; S.pendingGreet = true; return; } }
    if (S.entered) return;
    S.entered = true;
    ensureVisit();
    S.greet = buildGreeting();
    refreshDayUI();
    startGreetWalk();
  }

  function enterIdle(showDayBubble) {
    S.npcState = 'idle'; S.since = now(); S.idleIdx = 0;
    var info = dayInfo();
    if (S.npc) {
      S.npc.rest.on = true;
      S.npc.rest.kind = null;
      /* 그 시간대·날씨에 맞는 자세로 바로 시작 */
      B.startDollIdle(S.npc, info.idle[0], info.key === 'night' ? 3.4 : 2.8);
      S.idleIdx = 1;
    }
    S.nextIdle = now() + 5200;
    if (showDayBubble) {
      showNpcBubble({ tag: info.tag, text: info.text, sub: '기다리는 중이야 · 언제든 편하게 불러 줘' }, 4200);
    }
  }

  function updateNpc(dt) {
    if (!S.npc) return;
    var doll = S.npc; var t = now(); var tSec = t / 1000;
    var st = B.state;
    var moving = false;
    /* 회전·호흡 보간은 프레임이 느린 기기(SwiftShader 등)에서도 실제 시간만큼 따라가도록 실측 dt 사용 */
    var rdt = S.lastFrameT ? Math.min(0.4, (t - S.lastFrameT) / 1000) : dt;
    S.lastFrameT = t;

    if (S.npcState === 'toGreet' || S.npcState === 'return') {
      var dist = ((t - S.since) / 1000) * S.speed;
      var pp = pathPos(S.pathFrom, S.path, dist);
      doll.root.position.x = pp.x; doll.root.position.z = pp.z;
      if (pp.done) {
        if (S.npcState === 'toGreet') {
          S.npcState = 'greet'; S.since = t; S.hopAt = t;
          var g = S.greet || buildGreeting();
          showNpcBubble({ tag: g.tag, text: g.text, sub: g.sub }, 6800);
          S.nextGreetEnd = t + 6900;
        } else {
          enterIdle(true);
        }
      } else {
        moving = true;
        var try_ = Math.atan2(pp.dx, pp.dz);
        doll.root.rotation.y = approachAngle(doll.root.rotation.y, try_, 1 - Math.exp(-9 * rdt));
      }
      doll.rest.on = false;
    } else if (S.npcState === 'greet') {
      // 플레이어 쪽을 바라보며 인사
      var p = B.player.pos;
      var ang = Math.atan2(p.x - doll.root.position.x, p.z - doll.root.position.z);
      doll.root.rotation.y = approachAngle(doll.root.rotation.y, ang, 1 - Math.exp(-7 * rdt));
      if (t >= S.nextGreetEnd) {
        S.pathFrom = { x: doll.root.position.x, z: doll.root.position.z };
        S.path = S.returnPath; S.speed = 3.1; S.npcState = 'return'; S.since = t;
        hideNpcBubble();
      }
    } else {
      // idle : 비워 둔 빈백 옆에서 책 읽으며 기다림
      var rs = readSpot();
      doll.root.position.x = rs.x; doll.root.position.z = rs.z;
      var lt = lookTarget();
      var ry = Math.atan2(lt.x - rs.x, lt.z - rs.z);
      doll.root.rotation.y = approachAngle(doll.root.rotation.y, ry, 1 - Math.exp(-4.0 * rdt));
      doll.rest.on = true;
      var rain = isRainyNow();
      if (S.book) S.book.visible = !rain;
      if (!doll.rest.kind && t > S.nextIdle) {
        var info = dayInfo();
        var kinds = info.idle;
        B.startDollIdle(doll, kinds[S.idleIdx % kinds.length], info.key === 'night' ? 3.4 : 2.8);
        S.idleIdx++;
        S.nextIdle = t + 4200 + ((S.idleIdx * 1373) % 2400);
      }
    }

    // 기다리던 빈백에 앉으면 "왔구나!" 반응
    var onWait = (st.mode === 'rest' && st.cushion === S.waitCushion);
    if (onWait && !S.welcomed) {
      S.welcomed = true; S.welcomeUntil = t + 5200; S.hopAt = t;
      showNpcBubble({ tag: '💗 왔구나!' , text: '왔구나! 기다렸어 😆', sub: '그 자리, 너를 위해 비워 뒀어' }, 5200);
      S.nextIdle = t + 5200;
    } else if (!onWait) {
      S.welcomed = false;
    }

    // 인형 애니메이션 (휴식 마이크로 모션 · 꾸벅 · 깜빡임 · 호흡)
    B.animateDoll(doll, tSec, dt, moving);
    if (S.npcState === 'idle' && isRainyNow()) {
      // 비 오는 날: 창밖을 바라보며 고개를 살짝 들어 빗줄기를 따라감
      doll.bodyGroup.rotation.x += -0.13;
      doll.bodyGroup.rotation.y += 0.2 + Math.sin(tSec * 0.7) * 0.05;
    }
    if (S.npcState === 'idle' && S.book && S.book.visible) {
      S.book.rotation.x = -0.55 + Math.sin(tSec * 1.4) * 0.04;
    }
    // 통통 점프 (인사 · 왔구나)
    if (S.hopAt && t - S.hopAt < 1000) {
      var hp = (t - S.hopAt) / 1000;
      doll.root.position.y = Math.abs(Math.sin(hp * Math.PI * 2)) * 0.12 * (1 - hp);
    } else {
      doll.root.position.y = 0;
    }
  }

  /* ======================================================================
     책상 위 선물 · 편지 · 이름표 · 하루 칩 · 빗방울
     ====================================================================== */
  function updateGift(dt) {
    if (!S.gift) return;
    var st = B.state;
    var gs = (st.seat !== null && st.seat !== undefined) ? st.seat : 2;
    if (gs !== S.giftSeat) {
      S.giftSeat = gs;
      S.gift.position.x = B.BOOTH_X[gs];
      S.giftHit.position.x = B.BOOTH_X[gs] + 0.03;
    }
    var tSec = now() / 1000;
    for (var i = 0; i < S.steams.length; i++) {
      var sm = S.steams[i];
      var p = ((tSec * 0.42 + i * 0.27) % 1);
      sm.position.set(0.36 + Math.sin(p * 6.2 + i) * 0.02, 0.17 + p * 0.26, 0.19);
      sm.scale.setScalar(0.7 + p * 1.0);
      sm.material.opacity = 0.5 * (1 - p) * Math.min(1, p * 6);
    }
    if (S.giftIcon) S.giftIcon.position.y = 0.36 + Math.sin(tSec * 1.7) * 0.03;
  }

  function updateSeatTracking() {
    var st = B.state;
    if ((st.mode === 'seated' || st.mode === 'deskZoom') && st.seat !== null && st.seat !== undefined) {
      if (S.seenMode !== 'desk' || S.seenId !== st.seat) {
        S.seenMode = 'desk'; S.seenId = st.seat;
        setLastSeat({ type: 'desk', id: st.seat, at: Date.now() });
      }
    } else if (st.mode === 'rest' && st.cushion !== null && st.cushion !== undefined) {
      if (S.seenMode !== 'cushion' || S.seenId !== st.cushion) {
        S.seenMode = 'cushion'; S.seenId = st.cushion;
        setLastSeat({ type: 'cushion', id: st.cushion, at: Date.now() });
      }
    } else { S.seenMode = 'walk'; S.seenId = null; }
  }

  function project(x, y, z) {
    var v = new THREE.Vector3(x, y, z).project(B.camera);
    return { x: (v.x * 0.5 + 0.5) * window.innerWidth, y: (-v.y * 0.5 + 0.5) * window.innerHeight, visible: v.z > -1 && v.z < 1 };
  }
  function placeEl(el, p, halfW, minY) {
    if (!p.visible) { el.style.visibility = 'hidden'; return; }
    el.style.visibility = 'visible';
    var x = clamp(p.x, Math.min(halfW, window.innerWidth / 2), Math.max(window.innerWidth - halfW, window.innerWidth / 2));
    el.style.left = x.toFixed(1) + 'px';
    el.style.top = Math.max(minY || 8, p.y).toFixed(1) + 'px';
  }
  function updateOverlays() {
    if (!S.npc) return;
    var t = now();
    if (S.bubble && S.bubble.classList.contains('show')) {
      var bp = project(S.npc.root.position.x, 1.56 + S.npc.root.position.y, S.npc.root.position.z);
      var bh = S.bubble.offsetHeight || 110;
      var bxx = clamp(bp.x, Math.min(152, window.innerWidth / 2), Math.max(window.innerWidth - 152, window.innerWidth / 2));
      var tail = S.bubble.querySelector('.lw-bb-tail');
      if (tail) tail.style.left = 'calc(50% + ' + clamp(bp.x - bxx, -118, 118).toFixed(0) + 'px)';
      placeEl(S.bubble, { x: bxx, y: Math.max(bp.y, 92 + bh), visible: bp.visible }, 152, 0);
    }
    if (S.nameAnchor && S.nameEl.classList.contains('show')) placeEl(S.nameEl, project(S.nameAnchor.x, S.nameAnchor.y, S.nameAnchor.z), 82, 70);
    if (S.waitAnchor && S.waitEl.classList.contains('show')) placeEl(S.waitEl, project(S.waitAnchor.x, S.waitAnchor.y, S.waitAnchor.z), 70, 70);
  }

  /* ======================================================================
     오늘의 편지 모달 (그날만 열림)
     ====================================================================== */
  function todayLetter() {
    var today = ymd();
    var seed = hashSeed(today.replace(/-/g, ''));
    return {
      date: today,
      line: LETTER_LINES[seed % LETTER_LINES.length],
      mood: LETTER_MOODS[(seed >>> 4) % LETTER_MOODS.length],
      gift: LETTER_GIFTS[(seed >>> 8) % LETTER_GIFTS.length]
    };
  }
  function openLetter() {
    if (!bridgeOk) return false;
    var cur = todayLetter();
    var stored = lsGet(LS.letter, null);
    var stale = false;
    if (!stored || typeof stored !== 'object' || stored.date !== cur.date) {
      if (stored && stored.date && stored.date !== cur.date) stale = true; // 지난 날의 편지는 열지 않는다
      lsSet(LS.letter, cur);
    }
    S.letterData = cur; S.letterStale = stale; S.letterOpen = true;
    var card = S.letterEl.querySelector('.lw-lm-card');
    var d = new Date();
    card.innerHTML =
      '<button class="lw-lm-x" type="button" aria-label="닫기">✕</button>' +
      '<div class="lw-lm-kicker">💌 오늘의 작은 편지</div>' +
      '<div class="lw-lm-date">' + dateKR(d) + ' · 오늘만 열 수 있어요</div>' +
      '<div class="lw-lm-gift">🎁 오늘의 선물 · <b>' + esc(cur.gift) + '</b></div>' +
      '<p class="lw-lm-text">“' + esc(cur.line) + '”</p>' +
      '<div class="lw-lm-mood">' + esc(cur.mood) + '</div>' +
      (stale ? '<div class="lw-lm-note">✉️ 지난 날의 편지는 접어 두었어요 — 오늘 온 편지를 열었어!</div>' : '') +
      '<div class="lw-lm-foot">🍡 모찌가 네 책상 위에 선물과 함께 두고 갔어</div>' +
      '<button class="lw-lm-close" type="button">다시 접어 두기</button>';
    S.letterEl.classList.add('open');
    return true;
  }
  function closeLetter() {
    if (!S.letterEl) return;
    S.letterEl.classList.remove('open');
    S.letterOpen = false;
  }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]); }); }

  /* 탭 판정: 책상 위 선물 상자·코코아·편지(투명 히트박스) → 편지 모달 */
  function tapCheck(cx, cy) {
    if (!bridgeOk || !S.giftHit || !THREE) return false;
    var st = B.state;
    if (st.fireGaze) return false;
    var v2 = new THREE.Vector2((cx / window.innerWidth) * 2 - 1, -(cy / window.innerHeight) * 2 + 1);
    var rc = new THREE.Raycaster();
    rc.setFromCamera(v2, B.camera);
    var hits = rc.intersectObject(S.giftHit, false);
    if (!hits.length) return false;
    var maxD = (st.mode === 'seated' || st.mode === 'deskZoom') ? 8.0 : 9.5;
    if (hits[0].distance > maxD) return false;
    openLetter();
    return true;
  }

  /* ======================================================================
     매 프레임 update · 부팅
     ====================================================================== */
  function update(dt) {
    if (!bridgeOk) { if (!boot()) return; }
    if (S.pendingGreet) { S.pendingGreet = false; startGreetWalk(); }
    var t = now();
    updateSeatTracking();
    if (t - S.lastRefresh > 600) {
      S.lastRefresh = t;
      var nick = bridgeNick();
      var ls = currentLastSeat();
      var sig = ls ? (ls.type + ':' + ls.id + ':' + nick) : ('none:' + nick);
      if (sig !== S.lastSeatSig) refreshNameTags();
      if (ymd() !== S.dayKey) { S.dayKey = ymd(); ensureVisit(); refreshDayUI(); }
    }
    var md = B.state.mode;
    var wantUp = (md === 'rest' || md === 'seated' || md === 'deskZoom');
    if (S.upClass !== wantUp) { S.upClass = wantUp; document.body.classList.toggle('lw-up1', wantUp); }
    updateNpc(dt);
    updateGift(dt);
    updateOverlays();
  }

  function boot() {
    var b = window.__lounge15Bridge;
    if (!b || !b.THREE) return false;
    B = b; THREE = b.THREE;
    buildDom();
    ensureVisit();
    ensureLastSeatLegacy();
    S.waitCushion = pickWaitCushion(currentLastSeat() || lsGet(LS.lastSeat, null));
    buildNpc();
    buildGift();
    refreshNameTags();
    refreshDayUI();
    S.dayKey = ymd();
    bridgeOk = true;
    return true;
  }
  function ensureLastSeatLegacy() {
    if (currentLastSeat()) return;
    var seat = B.state.seat;
    if (seat !== null && seat !== undefined) lsSet(LS.lastSeat, { type: 'desk', id: seat, at: Date.now() });
  }

  /* 부팅 폴링 (app.js init 이 브리지를 놓을 때까지) */
  var bootTimer = setInterval(function () {
    if (bridgeOk) { clearInterval(bootTimer); return; }
    try { boot(); } catch (e) { /* noop */ }
    if (bridgeOk) clearInterval(bootTimer);
  }, 80);
  window.addEventListener('DOMContentLoaded', function () {
    setTimeout(function () { try { if (!bridgeOk) boot(); } catch (e) { /* noop */ } }, 200);
  });

  /* 테스트/디버그 훅 */
  window.LoungeWaiting = {
    update: update,
    onEntry: onEntry,
    openLetter: openLetter,
    closeLetter: closeLetter,
    setWeather: function (m) { setWeather(m); },
    toggleWeather: toggleWeather,
    hideBubble: hideNpcBubble,
    tapCheck: tapCheck,
    info: function () {
      var v = ensureVisit();
      var bub = S.bubble && S.bubble.classList.contains('show');
      return {
        ready: bridgeOk, waitCushion: S.waitCushion, npcState: S.npcState,
        npc: S.npc ? { x: +S.npc.root.position.x.toFixed(2), y: +S.npc.root.position.y.toFixed(2), z: +S.npc.root.position.z.toFixed(2), ry: +S.npc.root.rotation.y.toFixed(2), restKind: S.npc.rest && S.npc.rest.kind } : null,
        bookVisible: !!(S.book && S.book.visible),
        giftSeat: S.giftSeat,
        gift: S.gift ? { x: +S.gift.position.x.toFixed(2), y: +S.gift.position.y.toFixed(2), z: +S.gift.position.z.toFixed(2) } : null,
        day: S.dayInfo ? { key: S.dayInfo.key, chip: S.dayInfo.chip } : null,
        rainy: isRainyNow(), weatherOverride: weatherOverride(), rainVisible: !!(S.rainEl && S.rainEl.classList.contains('on')),
        bubbleVisible: !!bub, bubble: S.bubbleInfo,
        nameTag: { visible: !!(S.nameEl && S.nameEl.classList.contains('show')), text: S.nameEl ? S.nameEl.textContent : '', x: S.nameEl ? parseFloat(S.nameEl.style.left) || 0 : 0, y: S.nameEl ? parseFloat(S.nameEl.style.top) || 0 : 0 },
        waitTag: { visible: !!(S.waitEl && S.waitEl.classList.contains('show')), text: S.waitEl ? S.waitEl.textContent : '' },
        letter: { open: S.letterOpen, data: S.letterData, stale: S.letterStale },
        visit: { gapDays: v.gapDays, prevVisit: v.prevVisit, daysTogether: v.daysTogether, visits: v.visits },
        lastSeat: currentLastSeat(),
        pendingReview: pendingReviewCount(),
        greeting: S.greet
      };
    }
  };
})();
