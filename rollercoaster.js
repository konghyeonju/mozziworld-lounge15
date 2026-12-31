/* =========================================================================
   🎢 모찌월드 롤러코스터 퀴즈 — rollercoaster.js
   - 실제 SVG <path> 위를 카트가 달린다 (getPointAtLength + atan2 접선 회전, 360° 루프)
   - 하늘·구름·해·초록 언덕(원경/중경/근경)·나무 지지대 패럴랙스 스크롤
   - 레일 위 역(깃발 + 역 간판): 도착(분홍) → 정답(초록 체크) / 오답(호박색)
   - 앱의 기존 퀴즈 은행·보상(코인/XP)·오답노트를 __mozziCoasterBridge 로 그대로 재사용
   ========================================================================= */
'use strict';
(function () {
  'use strict';

  var SVGNS = 'http://www.w3.org/2000/svg';
  var VB_W = 390, VB_H = 400;
  var BASE_Y = 292;           // 레일 기준 높이 (SVG 좌표)
  var ANCHOR_X = 125;         // 달리는 동안 카트가 화면에 고정되는 x
  var GAP = 500;              // 역 사이 월드 거리
  var LEAD = 170;             // 출발선 앞 리드인 레일 길이
  var LOOP_RX = 44, LOOP_RY = 62;
  var CRUISE = 330, ACCEL = 420, DECEL = 300;
  var BOOST_FACTOR = 2.4;
  var LENGTHS = [5, 8, 12];
  var GROUND_Y = 398;

  var SUBJECTS = [
    { id: 'mix', label: '🎲 전체 섞기' },
    { id: 'math', label: '📐 수학' },
    { id: 'english', label: '🔤 영어' },
    { id: 'science', label: '🔬 과학' },
    { id: 'social', label: '🗺️ 사회' },
    { id: 'economy', label: '💰 경제' },
    { id: 'coding', label: '💻 코딩' }
  ];
  var SUBJ_TAG = { math: '📐 수학', english: '🔤 영어', science: '🔬 과학', social: '🗺️ 사회', economy: '💰 경제', coding: '💻 코딩', mix: '🎲 전체' };

  /* ---------- 공통 유틸 ---------- */
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]); }); }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function mod(a, n) { return ((a % n) + n) % n; }
  function $(sel, root) { return (root || document).querySelector(sel); }
  function br() { return window.__mozziCoasterBridge || null; }

  /* ======================================================================
     1. 과목·단원 문제 은행
     - 기존 앱 QUIZ_BANK 문제는 __mozziCoasterBridge.quizBank 에서 그대로 가져오고(reuse),
     - 단원별로 12문항이 되도록 실제 단원 문제(extra)를 더했다. (중1 수학 중심)
     ====================================================================== */
  var UNIT_DEFS = [
    {
      id: 'm-prime', subject: 'math', emoji: '🧮', name: '소인수분해', desc: '소수 · 소인수분해 · 최대공약수 · 최소공배수',
      reuse: [['math', '12를 소인수분해'], ['math', '다음 중 소수'], ['math', '18과 24의 최대공약수'], ['math', '2⁴은']],
      extra: [
        { q: '60을 소인수분해하면?', opts: ['2²×3×5', '2×3×5', '2³×3×5', '2²×3²×5'], a: 0, ex: '60 = 2×2×3×5 = 2²×3×5예요.' },
        { q: '12의 약수의 개수는?', opts: ['4개', '5개', '6개', '8개'], a: 2, ex: '12 = 2²×3 → (2+1)×(1+1) = 6개예요. 약수는 1, 2, 3, 4, 6, 12!' },
        { q: '1부터 10까지의 자연수 중 소수는 모두 몇 개?', opts: ['3개', '4개', '5개', '6개'], a: 1, ex: '2, 3, 5, 7 → 4개예요. 1은 소수가 아니에요!' },
        { q: '두 수 8과 12의 최소공배수는?', opts: ['16', '24', '36', '48'], a: 1, ex: '8 = 2³, 12 = 2²×3 → 최소공배수는 2³×3 = 24예요.' },
        { q: '다음 중 36의 약수가 아닌 것은?', opts: ['6', '9', '12', '16'], a: 3, ex: '36 = 2²×3² → 약수는 1, 2, 3, 4, 6, 9, 12, 18, 36이에요. 16은 36을 나누어떨어지게 하지 못해요.' },
        { q: '2³ × 3² × 5로 나타내어지는 수는?', opts: ['90', '180', '360', '720'], a: 2, ex: '2³ = 8, 3² = 9 → 8×9×5 = 360이에요.' },
        { q: '42의 소인수는?', opts: ['2, 3, 7', '2, 3, 5', '3, 7, 14', '2, 6, 7'], a: 0, ex: '42 = 2×3×7 → 소인수는 2, 3, 7이에요. 6과 14는 소수가 아니에요!' },
        { q: '서로소인 두 수의 짝은?', opts: ['8과 12', '9와 15', '14와 25', '18과 27'], a: 2, ex: '14 = 2×7, 25 = 5×5 → 공약수가 1뿐이라 서로소예요!' }
      ]
    },
    {
      id: 'm-int', subject: 'math', emoji: '➖', name: '정수와 유리수', desc: '정수 · 유리수 · 수직선 · 사칙계산',
      reuse: [['math', '(-3) + (+7)'], ['math', '0.25를 분수로']],
      extra: [
        { q: '다음 중 가장 작은 수는?', opts: ['-5', '-2', '0', '3'], a: 0, ex: '음수는 0보다 작고, -5가 -2보다 더 작아요.' },
        { q: '(-6) × (+3)은?', opts: ['-18', '-9', '9', '18'], a: 0, ex: '음수 × 양수 = 음수 → (-6)×3 = -18이에요.' },
        { q: '(-12) ÷ (-4)는?', opts: ['-3', '3', '-8', '8'], a: 1, ex: '음수 ÷ 음수 = 양수 → (-12)÷(-4) = 3이에요.' },
        { q: '절댓값이 5인 수는?', opts: ['5만', '-5만', '5와 -5', '10과 -10'], a: 2, ex: '|5| = 5, |-5| = 5 → 절댓값이 5인 수는 5와 -5예요.' },
        { q: '3 - 7 + 2는?', opts: ['-2', '2', '6', '-6'], a: 0, ex: '3 - 7 = -4, -4 + 2 = -2예요.' },
        { q: '다음 중 정수가 아닌 것은?', opts: ['-3', '0', '7', '2.5'], a: 3, ex: '2.5는 유리수이지만 정수가 아니에요.' },
        { q: '(-2)³의 값은?', opts: ['-8', '-6', '6', '8'], a: 0, ex: '(-2)×(-2)×(-2) = -8이에요. 음수를 홀수 번 곱하면 음수!' },
        { q: '1/2과 1/3 중 더 큰 수는?', opts: ['1/2', '1/3', '같다', '비교할 수 없다'], a: 0, ex: '분자가 같으면 분모가 작은 수가 커요. 1/2 = 0.5, 1/3 ≈ 0.33!' },
        { q: '(-5)보다 큰 수는?', opts: ['-7', '-5', '-4', '-9'], a: 2, ex: '수직선에서 -5의 오른쪽에 있는 수가 더 커요 → -4!' },
        { q: '두 수 -3과 2의 합은?', opts: ['-5', '-1', '1', '5'], a: 1, ex: '-3 + 2 = -1이에요.' }
      ]
    },
    {
      id: 'm-eq', subject: 'math', emoji: '✏️', name: '문자와 식 · 일차방정식', desc: '문자의 사용 · 등식의 성질 · 일차방정식',
      reuse: [['math', '3x + 5 = 20'], ['math', '일차방정식 2x - 4 = 0']],
      extra: [
        { q: 'x = 3일 때, 2x + 1의 값은?', opts: ['5', '6', '7', '8'], a: 2, ex: '2×3 + 1 = 7이에요.' },
        { q: '방정식 x + 7 = 3의 해는?', opts: ['4', '-4', '10', '-10'], a: 1, ex: 'x = 3 - 7 = -4예요.' },
        { q: '5x = -15의 해는?', opts: ['3', '-3', '-10', '-75'], a: 1, ex: '양변을 5로 나누면 x = -15 ÷ 5 = -3이에요.' },
        { q: '다음 중 일차방정식이 아닌 것은?', opts: ['x + 2 = 5', '2x = 8', 'x² = 4', '3x - 1 = 0'], a: 2, ex: 'x² = 4는 차수가 2인 이차방정식이라 일차방정식이 아니에요.' },
        { q: '2(x + 3) = 14의 해는?', opts: ['4', '5', '7', '8'], a: 0, ex: '양변을 2로 나누면 x + 3 = 7 → x = 4예요.' },
        { q: '어떤 수 x에 5를 더했더니 12가 됐다. x는?', opts: ['5', '7', '9', '17'], a: 1, ex: 'x + 5 = 12 → x = 7이에요.' },
        { q: '등식의 성질: a = b일 때 a + 3 = b + ?', opts: ['0', '3', 'a', 'b'], a: 1, ex: '등식의 양변에 같은 수 3을 더해도 등식은 그대로 성립해요.' },
        { q: '4x - 3 = 2x + 5의 해는?', opts: ['1', '2', '4', '8'], a: 2, ex: '4x - 2x = 5 + 3 → 2x = 8 → x = 4예요.' },
        { q: '(x + 2) × 3을 바르게 나타낸 것은?', opts: ['x + 6', '3x + 2', '3x + 6', '3x + 5'], a: 2, ex: '분배법칙: 3×x + 3×2 = 3x + 6이에요.' },
        { q: 'x = 2가 해인 방정식은?', opts: ['x + 1 = 4', '3x = 6', 'x - 3 = 1', '2x + 1 = 2'], a: 1, ex: '3×2 = 6 → 3x = 6은 x = 2가 해예요!' }
      ]
    },
    {
      id: 'm-graph', subject: 'math', emoji: '📈', name: '좌표평면과 그래프', desc: '순서쌍 · 사분면 · 정비례 · 반비례',
      reuse: [],
      extra: [
        { q: '점 (3, -2)가 있는 사분면은?', opts: ['제1사분면', '제2사분면', '제3사분면', '제4사분면'], a: 3, ex: 'x가 양수, y가 음수인 점은 제4사분면에 있어요.' },
        { q: 'y = 3x에서 x = 2일 때 y는?', opts: ['5', '6', '8', '9'], a: 1, ex: 'y = 3×2 = 6이에요.' },
        { q: 'y가 x에 정비례하고 x = 4일 때 y = 12이다. x = 6일 때 y는?', opts: ['14', '16', '18', '24'], a: 2, ex: 'y = 3x이므로 x = 6일 때 y = 18이에요.' },
        { q: '다음 중 y가 x에 정비례하는 것은?', opts: ['y = x + 2', 'y = 5x', 'y = x²', 'y = 10 - x'], a: 1, ex: '정비례는 y = ax (a≠0) 꼴! y = 5x가 정비례예요.' },
        { q: '정비례 y = 2x의 그래프는?', opts: ['원점을 지나는 직선', '원점을 지나지 않는 직선', '곡선', 'x축'], a: 0, ex: '정비례 관계의 그래프는 원점 (0, 0)을 지나는 직선이에요.' },
        { q: 'y = 12/x에서 x = 3일 때 y는?', opts: ['3', '4', '6', '9'], a: 1, ex: 'y = 12 ÷ 3 = 4예요.' },
        { q: 'y가 x에 반비례하고 x = 2일 때 y = 10이다. x = 5일 때 y는?', opts: ['2', '4', '5', '25'], a: 1, ex: 'xy = 20으로 일정 → y = 20 ÷ 5 = 4예요.' },
        { q: '점 (-2, 5)는 어느 사분면에 있을까요?', opts: ['제1사분면', '제2사분면', '제3사분면', '제4사분면'], a: 1, ex: 'x가 음수, y가 양수 → 제2사분면이에요!' },
        { q: 'x축 위의 점은?', opts: ['(0, 3)', '(3, 0)', '(3, 3)', '(-3, -3)'], a: 1, ex: 'x축 위의 점은 y좌표가 0이에요 → (3, 0)!' },
        { q: '반비례 y = 12/x의 그래프는?', opts: ['원점을 지나는 직선', '원점을 지나지 않는 매끄러운 곡선', 'x축에 평행한 직선', '포물선'], a: 1, ex: '반비례 그래프는 원점을 지나지 않는 매끄러운 곡선(쌍곡선)이에요.' },
        { q: '원점에서 점 (3, 4)까지의 거리는?', opts: ['5', '6', '7', '12'], a: 0, ex: '3² + 4² = 25 = 5² → 거리는 5예요.' },
        { q: 'y = ax에서 x = 2일 때 y = 8이면 a는?', opts: ['2', '4', '6', '16'], a: 1, ex: '8 = 2a → a = 4예요.' }
      ]
    },
    {
      id: 'e-grammar', subject: 'english', emoji: '🔤', name: 'be동사 · 현재형', desc: 'be동사 · 3인칭 단수 · 부정문',
      reuse: [['english', 'She ___ a student'], ['english', 'child의 올바른 복수형'], ['english', 'I ___ breakfast at 7']],
      extra: [
        { q: 'They ___ my friends. 빈칸에 알맞은 be동사는?', opts: ['am', 'is', 'are', 'be'], a: 2, ex: 'They는 복수라서 are를 써요. They are my friends!' },
        { q: 'I ___ a middle school student. 빈칸에 알맞은 be동사는?', opts: ['am', 'is', 'are', 'be'], a: 0, ex: 'I에는 am을 써요. I am!' },
        { q: 'He ___ soccer every Sunday. 빈칸에 알맞은 것은?', opts: ['play', 'plays', 'playing', 'played'], a: 1, ex: 'He는 3인칭 단수라서 동사에 -s를 붙여 plays!' },
        { q: '다음 중 문장이 올바른 것은?', opts: ['She are happy.', 'They is happy.', 'We are happy.', 'He am happy.'], a: 2, ex: 'We는 복수 → We are happy가 맞아요!' },
        { q: 'The cat ___ on the sofa. 빈칸에 알맞은 be동사는?', opts: ['am', 'is', 'are', 'be'], a: 1, ex: 'The cat은 단수 → is를 써요.' },
        { q: 'I ___ not tired. 빈칸에 알맞은 것은?', opts: ['am', 'is', 'are', 'do'], a: 0, ex: 'I am not tired — I에는 am을 써요!' },
        { q: '다음 중 be동사가 아닌 것은?', opts: ['am', 'is', 'are', 'do'], a: 3, ex: 'do는 be동사가 아니에요. be동사는 am, is, are!' },
        { q: 'She doesn\'t ___ milk. 빈칸에 알맞은 것은?', opts: ['drinks', 'drink', 'drinking', 'drank'], a: 1, ex: 'doesn\'t 뒤에는 동사원형 drink가 와요!' },
        { q: '현재형 문장으로 올바른 것은?', opts: ['He go to school.', 'He goes to school.', 'He going to school.', 'He gone to school.'], a: 1, ex: '3인칭 단수 He + 현재형 → goes!'
        }
      ]
    },
    {
      id: 'e-word', subject: 'english', emoji: '📚', name: '기초 어휘', desc: '학교·가족·일상 단어와 뜻',
      reuse: [['english', '"사과"를 영어로'], ['english', '"happy"의 뜻'], ['english', '"delicious"의 뜻']],
      extra: [
        { q: '"학교"를 영어로 하면?', opts: ['school', 'scholar', 'study', 'student'], a: 0, ex: 'school = 학교, student = 학생이에요.' },
        { q: '"friend"의 뜻은?', opts: ['가족', '친구', '선생님', '이웃'], a: 1, ex: 'friend = 친구! 복수형은 friends예요.' },
        { q: '"big"의 반대말은?', opts: ['tall', 'small', 'long', 'fast'], a: 1, ex: 'big(큰)의 반대말은 small(작은)이에요.' },
        { q: '"water"의 뜻은?', opts: ['불', '물', '바람', '땅'], a: 1, ex: 'water = 물이에요.' },
        { q: '"도서관"을 영어로 하면?', opts: ['museum', 'library', 'station', 'hospital'], a: 1, ex: 'library = 도서관! 책(book)을 빌리는 곳이에요.' },
        { q: '"빠른"을 영어로 하면?', opts: ['slow', 'fast', 'late', 'quiet'], a: 1, ex: 'fast = 빠른, slow = 느린이에요.' },
        { q: '"mother"의 뜻은?', opts: ['아버지', '어머니', '할머니', '누나'], a: 1, ex: 'mother = 어머니, father = 아버지예요.' },
        { q: '"study"의 뜻은?', opts: ['공부하다', '운동하다', '요리하다', '자다'], a: 0, ex: 'study = 공부하다! study room은 공부방이에요.' },
        { q: '"I\'m sorry."의 뜻은?', opts: ['고마워!', '미안해!', '축하해!', '안녕!'], a: 1, ex: 'I\'m sorry = 미안해요! 고마워요는 Thank you!' }
      ]
    },
    {
      id: 's-life', subject: 'science', emoji: '🌱', name: '생물의 구조와 광합성', desc: '세포 · 광합성 · 호흡 · 증산',
      reuse: [['science', '식물이 빛을 이용해']],
      extra: [
        { q: '식물세포에 있지만 동물세포에는 없는 것은?', opts: ['세포막', '세포벽', '핵', '세포질'], a: 1, ex: '세포벽은 식물세포에만 있어요. 동물세포에는 없어요!' },
        { q: '광합성이 일어나는 세포 소기관은?', opts: ['미토콘드리아', '엽록체', '핵', '액포'], a: 1, ex: '엽록체에 있는 엽록소가 빛을 흡수해 광합성을 해요.' },
        { q: '광합성에 필요한 기체는?', opts: ['산소', '이산화탄소', '질소', '수소'], a: 1, ex: '광합성에는 이산화탄소와 물이 필요하고, 산소가 나와요.' },
        { q: '식물이 호흡할 때 쓰는 기체는?', opts: ['산소', '수소', '헬륨', '네온'], a: 0, ex: '호흡은 산소를 쓰고 이산화탄소를 내보내요.' },
        { q: '세포에서 호흡이 일어나는 곳은?', opts: ['엽록체', '미토콘드리아', '세포벽', '핵'], a: 1, ex: '미토콘드리아는 세포의 에너지 공장이에요.' },
        { q: '다음 중 식물세포에만 있는 구조는?', opts: ['핵', '세포막', '액포', '세포질'], a: 2, ex: '큰 액포와 세포벽, 엽록체는 식물세포에만 있어요. 핵·세포막·세포질은 둘 다 있어요!' },
        { q: '생물의 몸을 이루는 기본 단위는?', opts: ['기관', '세포', '조직', '기관계'], a: 1, ex: '세포가 모여 조직, 조직이 모여 기관, 기관이 모여 기관계를 이뤄요.' },
        { q: '대물렌즈가 10배, 접안렌즈가 10배일 때 현미경의 총배율은?', opts: ['20배', '100배', '1000배', '10배'], a: 1, ex: '총배율 = 대물렌즈 × 접안렌즈 = 10 × 10 = 100배!' },
        { q: '식물의 잎에서 물이 수증기가 되어 빠져나가는 작용은?', opts: ['증산 작용', '호흡 작용', '광합성', '소화 작용'], a: 0, ex: '증산 작용으로 물이 수증기가 되어 잎에서 빠져나가요.' },
        { q: '다음 중 포자로 번식하는 식물은?', opts: ['소나무', '고사리', '민들레', '장미'], a: 1, ex: '고사리와 이끼는 포자로 번식해요. 소나무는 씨(종자)로 번식!' },
        { q: '광합성의 결과로 만들어지는 것은?', opts: ['양분과 산소', '이산화탄소와 물', '양분과 이산화탄소', '물과 산소'], a: 0, ex: '광합성: 물 + 이산화탄소 → 양분(포도당) + 산소!' }
      ]
    },
    {
      id: 's-earth', subject: 'science', emoji: '🌍', name: '물질 · 힘 · 지구와 우주', desc: '상태 변화 · 자기 · 지구와 태양계',
      reuse: [['science', '물이 수증기로'], ['science', '지구에서 가장 가까운 별'], ['science', '자석의 같은 극'], ['science', '1기압에서 물의 끓는점'], ['science', '빛이 프리즘을 통과']],
      extra: [
        { q: '물이 얼음으로 변하는 현상은?', opts: ['기화', '응고', '융해', '승화'], a: 1, ex: '액체인 물이 고체인 얼음으로 변하는 것은 응고예요.' },
        { q: '공기 중 산소의 비율은 약 몇 %인가요?', opts: ['21%', '78%', '50%', '1%'], a: 0, ex: '공기는 질소 약 78%, 산소 약 21%로 되어 있어요.' },
        { q: '달의 모양이 바뀌는 주기는 약 얼마인가요?', opts: ['약 7일', '약 29.5일', '약 365일', '약 1일'], a: 1, ex: '달은 약 29.5일(한 달)을 주기로 모양이 바뀌어요.' },
        { q: '무게가 60N인 물체의 질량은? (중력이 10N/kg일 때)', opts: ['6kg', '60kg', '600kg', '0.6kg'], a: 0, ex: '무게(N) = 질량(kg) × 10 → 질량 = 60 ÷ 10 = 6kg이에요.' },
        { q: '소리의 세기(큰 소리·작은 소리)를 정하는 것은?', opts: ['진동의 크기(진폭)', '진동의 빠르기', '색깔', '무게'], a: 0, ex: '소리의 세기는 진폭, 높낮이는 진동수로 정해져요.' },
        { q: '태양계에서 가장 큰 행성은?', opts: ['지구', '목성', '화성', '토성'], a: 1, ex: '목성은 태양계에서 가장 큰 행성이에요.' },
        { q: '다음 중 화석 연료가 아닌 것은?', opts: ['석탄', '석유', '천연가스', '태양 에너지'], a: 3, ex: '태양 에너지는 화석 연료가 아닌 재생 에너지예요!' }
      ]
    },
    {
      id: 'so-history', subject: 'social', emoji: '🏯', name: '우리 역사 첫걸음', desc: '고조선 · 삼국 · 고려 · 조선',
      reuse: [['social', '고조선을 세운 사람'], ['social', '한글을 창제한 왕'], ['social', '고구려를 세운 사람'], ['social', '삼국을 통일한 나라'], ['social', '조선의 수도'], ['social', '임진왜란 때']],
      extra: [
        { q: '백제를 세운 사람은?', opts: ['주몽', '온조', '박혁거세', '김수로'], a: 1, ex: '백제는 온조, 신라는 박혁거세가 세웠어요!' },
        { q: '발해를 세운 사람은?', opts: ['대조영', '왕건', '이성계', '궁예'], a: 0, ex: '고구려 유민 대조영이 발해를 세웠어요.' },
        { q: '고려를 세운 사람은?', opts: ['왕건', '이성계', '대조영', '세종'], a: 0, ex: '왕건이 918년 고려를 세웠어요.' },
        { q: '조선을 세운 사람은?', opts: ['이성계', '왕건', '이순신', '정도전'], a: 0, ex: '이성계(태조)가 1392년 조선을 세웠어요.' },
        { q: '금속 활자로 인쇄한 고려의 책은?', opts: ['직지심체요절', '훈민정음', '삼국사기', '양반전'], a: 0, ex: '직지심체요절은 현존하는 가장 오래된 금속 활자본이에요.' },
        { q: '세종대왕 때 만든 과학 기구가 아닌 것은?', opts: ['앙부일구(해시계)', '측우기', '자격루(물시계)', '거북선'], a: 3, ex: '거북선은 임진왜란 때 이순신 장군이 사용했어요!' }
      ]
    },
    {
      id: 'ec-basic', subject: 'economy', emoji: '🪙', name: '경제 기초', desc: '수요와 공급 · 저축 · 현명한 소비',
      reuse: [['economy', '물건값이 계속 오르는'], ['economy', '은행에 돈을 맡기면'], ['economy', '수요와 공급이 만나'], ['economy', '용돈을 쓰지 않고'], ['economy', '주식을 가진 사람이']],
      extra: [
        { q: '수요가 공급보다 많아지면 가격은?', opts: ['오른다', '내린다', '변하지 않는다', '사라진다'], a: 0, ex: '살 사람이 더 많으면 가격이 올라가요! (수요 > 공급 → 가격 상승)' },
        { q: '나라와 나라 사이에 물건을 사고파는 것은?', opts: ['무역', '저축', '세금', '소비'], a: 0, ex: '나라와 나라 사이의 거래를 무역이라고 해요. 수출·수입!' },
        { q: '정부가 국민에게 걷는 돈은?', opts: ['세금', '이자', '배당', '용돈'], a: 0, ex: '세금은 정부가 공공 서비스를 위해 걷는 돈이에요.' },
        { q: '용돈 기입장(가계부)을 쓰면 좋은 점은?', opts: ['돈을 어디에 썼는지 알 수 있다', '용돈이 무조건 늘어난다', '세금을 없앨 수 있다', '일을 안 해도 된다'], a: 0, ex: '가계부를 쓰면 수입과 지출을 한눈에 알 수 있어요.' },
        { q: '용돈을 관리하는 첫걸음으로 알맞은 것은?', opts: ['쓰고 남은 돈을 모두 저금한다', '수입과 지출을 먼저 기록하고 계획을 세운다', '친구에게 모두 쓴다', '값이 비쌀수록 좋다고 생각한다'], a: 1, ex: '먼저 계획을 세우고 필요한 곳에 나눠 쓰는 것이 현명한 소비예요.' },
        { q: '가격이 오르면 보통 수요는 어떻게 될까요?', opts: ['늘어난다', '줄어든다', '변하지 않는다', '두 배가 된다'], a: 1, ex: '가격이 오르면 사려는 사람이 줄어드는 경우가 많아요.' },
        { q: '다음 중 현명한 소비로 알맞은 것은?', opts: ['광고만 보고 바로 산다', '필요한 것과 원하는 것을 구분해 산다', '비싼 것만 산다', '충동적으로 산다'], a: 1, ex: '필요한 것을 먼저 사고, 원하는 것은 계획을 세워서 사요.' }
      ]
    },
    {
      id: 'co-basic', subject: 'coding', emoji: '💻', name: '코딩 기초', desc: '프로그램 · 변수 · 조건문 · 반복문',
      reuse: [['coding', '컴퓨터에게 명령을 내리는'], ['coding', '같은 명령을 여러 번'], ['coding', '정보를 담아 두는'], ['coding', '"Hello"를 화면에'], ['coding', '조건이 참일 때만']],
      extra: [
        { q: '다음 중 반복문을 뜻하는 것은?', opts: ['if', 'for', 'var', 'print'], a: 1, ex: 'for와 while은 반복문, if는 조건문이에요.' },
        { q: '다음 중 "크다"를 비교하는 기호는?', opts: ['+', '>', '*', '='], a: 1, ex: '>는 왼쪽이 오른쪽보다 크다는 뜻이에요.' },
        { q: '문제를 해결하는 순서를 단계별로 적어 놓은 것은?', opts: ['알고리즘', '모니터', '키보드', '인터넷'], a: 0, ex: '알고리즘은 문제를 해결하는 순서(절차)예요.' },
        { q: '다음 중 버그(bug)의 뜻은?', opts: ['프로그램의 오류', '컴퓨터의 전원', '종이 인쇄', '음악'], a: 0, ex: '버그는 프로그램이 생각대로 동작하지 않게 만드는 실수(오류)예요.' },
        { q: '변수 score에 0을 저장하는 코드로 알맞은 것은?', opts: ['score = 0', '0 = score', 'score == 0', 'score + 0'], a: 0, ex: '변수에 값을 넣을 때는 score = 0 처럼 = 를 써요. == 는 "같은가?" 비교예요!' },
        { q: '1부터 5까지 더하는 작업에 알맞은 것은?', opts: ['조건문만 쓴다', '반복문을 쓴다', '변수를 쓰지 않는다', '화면을 끈다'], a: 1, ex: '1+2+3+4+5는 반복문으로 차례대로 더할 수 있어요.' },
        { q: 'if (x > 10) { ... } 에서 {...} 안의 코드는 언제 실행될까요?', opts: ['x가 10보다 클 때', 'x가 10보다 작을 때', '항상', '절대 실행되지 않는다'], a: 0, ex: '조건 x > 10이 참일 때만 중괄호 안의 코드가 실행돼요.' }
      ]
    }
  ];

  var UNITS = null;
  function ensureUnits() {
    if (UNITS) return UNITS;
    var B = br();
    var bank = (B && B.quizBank) ? B.quizBank : {};
    UNITS = UNIT_DEFS.map(function (def) {
      var qs = [];
      (def.reuse || []).forEach(function (pair) {
        var arr = bank[pair[0]] || [];
        var found = null;
        for (var i = 0; i < arr.length; i++) { if (String(arr[i].q).indexOf(pair[1]) === 0) { found = arr[i]; break; } }
        if (found) qs.push({ q: found.q, opts: found.opts.slice(), a: found.a, ex: found.ex, subjectKey: def.subject, unitId: def.id, unitName: def.name, reused: true });
      });
      (def.extra || []).forEach(function (x) {
        qs.push({ q: x.q, opts: x.opts.slice(), a: x.a, ex: x.ex, subjectKey: def.subject, unitId: def.id, unitName: def.name });
      });
      return { id: def.id, subject: def.subject, name: def.name, desc: def.desc, emoji: def.emoji, questions: qs };
    });
    return UNITS;
  }
  function validQ(q) {
    return !!(q && typeof q.q === 'string' && q.q.length && Array.isArray(q.opts) && q.opts.length === 4 &&
      typeof q.a === 'number' && q.a >= 0 && q.a < 4 && typeof q.ex === 'string' && q.ex.length);
  }
  function unitsOf(subject) { return ensureUnits().filter(function (u) { return u.subject === subject; }); }
  function unitById(id) { var us = ensureUnits(); for (var i = 0; i < us.length; i++) if (us[i].id === id) return us[i]; return null; }

  function normSel(sel) {
    sel = sel || {};
    var units = ensureUnits();
    var subject = sel.subject || 'mix';
    if (subject !== 'mix' && !units.some(function (u) { return u.subject === subject; })) subject = 'mix';
    var length = Number(sel.length); if (LENGTHS.indexOf(length) < 0) length = 5;
    var unit = sel.unit || 'all';
    if (subject === 'mix') unit = 'all';
    else if (unit !== 'all' && !units.some(function (u) { return u.id === unit && u.subject === subject; })) unit = 'all';
    return { subject: subject, unit: unit, length: length };
  }

  /* ---------- 코스 만들기 ---------- */
  function buildCourse(sel, n) {
    var units = ensureUnits();
    sel = normSel(sel);
    n = Number(n) || sel.length;
    var pool = [], mixedFrom = [];
    if (sel.subject === 'mix') {
      units.forEach(function (u) { pool = pool.concat(u.questions); });
    } else {
      var subjUnits = unitsOf(sel.subject);
      if (sel.unit !== 'all') {
        var u = unitById(sel.unit);
        if (u) {
          pool = pool.concat(u.questions);
          if (pool.length < n) {
            subjUnits.forEach(function (o) { if (o.id !== u.id) { mixedFrom.push(o.name); pool = pool.concat(o.questions); } });
          }
        }
      } else {
        subjUnits.forEach(function (o) { pool = pool.concat(o.questions); });
      }
    }
    var seen = {}, uniq = [];
    pool.forEach(function (q) {
      if (!validQ(q)) return;
      var k = q.subjectKey + '|' + q.q;
      if (seen[k]) return; seen[k] = 1; uniq.push(q);
    });
    if (uniq.length < n) {
      units.forEach(function (u) {
        u.questions.forEach(function (q) {
          var k = q.subjectKey + '|' + q.q;
          if (validQ(q) && !seen[k]) { seen[k] = 1; uniq.push(q); mixedFrom.push(u.name); }
        });
      });
    }
    var B = br();
    var shuffled = B && B.shuffle ? B.shuffle(uniq) : uniq.slice();
    var picked = shuffled.slice(0, Math.min(n, shuffled.length)).map(function (q) {
      var correct = q.opts[q.a];
      var opts = B && B.shuffle ? B.shuffle(q.opts) : q.opts.slice();
      return { subjectKey: q.subjectKey, unitId: q.unitId, unitName: q.unitName, q: q.q, opts: opts, a: opts.indexOf(correct), ex: q.ex };
    });
    return { subject: sel.subject, unit: sel.unit, length: picked.length, requested: n, questions: picked, mixedFrom: mixedFrom.filter(function (v, i, a) { return a.indexOf(v) === i; }) };
  }

  function courseLabel(course) {
    var subj = SUBJ_TAG[course.subject] || '🎲 전체';
    var unit = '전체 단원';
    if (course.unit && course.unit !== 'all') { var u = unitById(course.unit); if (u) unit = u.name; }
    if (course.subject === 'mix') unit = '여러 과목';
    return subj + ' · ' + unit + ' · ' + course.questions.length + '문항';
  }

  /* ======================================================================
     2. 학습 탭 코스 설정 카드 (앱의 renderLearn 에서 호출)
     ====================================================================== */
  function setupCardHTML(sel, stats) {
    sel = normSel(sel);
    stats = stats || {};
    var subjects = SUBJECTS.map(function (s) {
      return '<button class="qchip' + (sel.subject === s.id ? ' on' : '') + '" type="button" data-act="quiz-subject" data-subject="' + s.id + '">' + s.label + '</button>';
    }).join('');
    var unitHTML = '';
    if (sel.subject === 'mix') {
      unitHTML = '<span class="rc-unit-note">🎲 여러 과목 문제를 골고루 섞어요</span>';
    } else {
      unitHTML = '<button class="qchip' + (sel.unit === 'all' ? ' on' : '') + '" type="button" data-act="quiz-unit" data-unit="all">' + (SUBJ_TAG[sel.subject] || '') + ' 전체</button>' +
        unitsOf(sel.subject).map(function (u) {
          return '<button class="qchip' + (sel.unit === u.id ? ' on' : '') + '" type="button" data-act="quiz-unit" data-unit="' + u.id + '">' + u.emoji + ' ' + esc(u.name) + '</button>';
        }).join('');
    }
    var lenHTML = LENGTHS.map(function (n) {
      return '<button class="qchip rc-len-chip' + (Number(sel.length) === n ? ' on' : '') + '" type="button" data-act="quiz-length" data-length="' + n + '">' + n + '문항</button>';
    }).join('');
    var course = buildCourse(sel, sel.length);
    var unitDesc = '';
    if (sel.unit !== 'all') { var u = unitById(sel.unit); if (u) unitDesc = u.desc; }
    return '' +
      '<div class="card coaster-card rc-setup-card" id="coasterCard">' +
        '<div class="cc-head"><div><div class="kicker">🎢 모찌 롤러코스터 퀴즈</div><div class="cc-title">진짜 레일을 달리는 퀴즈 코스</div></div><span class="cc-emoji">🎢</span></div>' +
        '<div class="cc-stats"><span>🚂 탑승 ' + (stats.rides || 0) + '회</span><span>🏆 최고 ' + (stats.bestScore || 0) + '점</span><span>🔥 최고 콤보 ' + (stats.bestCombo || 0) + '</span></div>' +
        '<div class="rc-setup-row"><span class="rc-setup-label">과목</span><div class="chip-line rc-chip-wrap" id="quizSubjects">' + subjects + '</div></div>' +
        '<div class="rc-setup-row"><span class="rc-setup-label">단원</span><div class="chip-line rc-chip-wrap" id="quizUnits">' + unitHTML + '</div></div>' +
        (unitDesc ? '<div class="rc-setup-desc">' + esc(unitDesc) + '</div>' : '') +
        '<div class="rc-setup-row"><span class="rc-setup-label">코스 길이</span><div class="chip-line rc-chip-wrap" id="quizLengths">' + lenHTML + '</div></div>' +
        '<div class="rc-setup-summary"><span class="rc-sum-emoji">🚏</span><span>' + esc(courseLabel(course)) + '</span><b>' + course.questions.length + '문제 준비됨</b></div>' +
        '<button class="btn primary wide rc-enter-btn" type="button" data-act="quiz-start">🎢 롤러코스터 출발!</button>' +
      '</div>';
  }

  /* ======================================================================
     3. 코스터 상태
     ====================================================================== */
  function newTelemetry() {
    return {
      startedAt: Date.now(), course: null,
      samples: [], lastSampleT: 0, maxSamples: 1600,
      angleMin: null, angleMax: null, angleBins: {}, binCount: 0, invertedFrames: 0,
      loops: [], loopTrack: null, loopRot: 0, loopEntryAngle: 0, loopMaxAbs: 0, loopBins: {}, loopSamples: [],
      parallaxStart: null, parallaxEnd: null,
      boosts: 0, boostHeldMs: 0, boostStartAt: 0, boostMaxV: 0, jumpCount: 0, maxV: 0,
      arrivals: [], answers: [], rewards: { xp: 0, coin: 0, snack: 0, stamp: 0 },
      wrongNotes: { before: null, after: null },
      wallet: { before: null, after: null },
      stationStates: [],
      finished: null, statsAfter: null, closedAt: null, finalWallet: null
    };
  }
  var T = newTelemetry();
  var S = {
    booted: false, open: false, raf: 0, mode: 'ready',
    sel: { subject: 'mix', unit: 'all', length: 5 }, course: null, n: 5,
    s: LEAD, v: 0, stopIndex: 0, combo: 0, maxCombo: 0, correctCount: 0, wrongCount: 0,
    answered: false, chosen: -1, boost: false, jumping: false, jumpFrom: 0, jumpStart: 0, jumpDur: 420,
    lastT: 0, t0: 0, geo: null, el: {},
    rewards: { xp: 0, coin: 0, snack: 0, stamp: 0 }, levelUp: null, streakBonus: 0,
    runXp: 0, runCoin: 0, bonusXp: 0, bonusCoin: 0, comboBonus: 0, wrongItems: [],
    prevAngle: null, loopId: null, loopRot: 0, loopMaxAbs: 0, loopEntryAngle: 0, loopBins: {}, loopSamples: [],
    curAngle: 0, curPt: { x: ANCHOR_X, y: BASE_Y }, curCam: -ANCHOR_X,
    lastReward: null
  };

  var PRAISE = ['완벽해! 🎉', '정답! 모찌가 박수 쳐요 👏', '와, 멋지다! ✨', '척척척! 🎢'];
  var FLAG_COLORS = [
    ['#FF8FB1', '#E0578A'], ['#FFD36E', '#D9A534'], ['#8FE3C0', '#3FB58A'], ['#8FD3FF', '#3F9BD9'], ['#C5B4FF', '#8A72E0']
  ];

  /* ======================================================================
     4. 레일 경로 · 지지대 · 역 만들기
     ====================================================================== */
  function loopAtS(loops, s) {
    for (var i = 0; i < loops.length; i++) { if (s > loops[i].s0 + 0.5 && s < loops[i].s1 - 0.5) return loops[i]; }
    return null;
  }

  function buildGeometry(qs) {
    var svg = S.el.svg;
    var meas = document.createElementNS(SVGNS, 'path');
    meas.setAttribute('fill', 'none'); meas.setAttribute('stroke', 'none');
    svg.appendChild(meas);
    var d = 'M ' + (-LEAD) + ' ' + BASE_Y + ' L 0 ' + BASE_Y;
    function lenNow() { meas.setAttribute('d', d); return meas.getTotalLength(); }
    var stations = [], loops = [], crests = [];
    for (var i = 0; i < qs.length; i++) {
      var X = i * GAP;
      d += ' C ' + (X + 35) + ' ' + BASE_Y + ' ' + (X + 55) + ' ' + (BASE_Y - 74) + ' ' + (X + 95) + ' ' + (BASE_Y - 74);
      crests.push({ x: X + 95, y: BASE_Y - 74, c: FLAG_COLORS[i % FLAG_COLORS.length] });
      d += ' C ' + (X + 135) + ' ' + (BASE_Y - 74) + ' ' + (X + 150) + ' ' + BASE_Y + ' ' + (X + 185) + ' ' + BASE_Y;
      var s0 = lenNow();
      var LX = X + 185;
      d += ' A ' + LOOP_RX + ' ' + LOOP_RY + ' 0 0 0 ' + LX + ' ' + (BASE_Y - 2 * LOOP_RY);
      d += ' A ' + LOOP_RX + ' ' + LOOP_RY + ' 0 0 0 ' + LX + ' ' + BASE_Y;
      var s1 = lenNow();
      loops.push({ id: i, x: LX, s0: s0, s1: s1, rx: LOOP_RX, ry: LOOP_RY });
      d += ' C ' + (X + 220) + ' ' + BASE_Y + ' ' + (X + 255) + ' ' + (BASE_Y - 46) + ' ' + (X + 300) + ' ' + (BASE_Y - 46);
      if (i % 2 === 1) crests.push({ x: X + 300, y: BASE_Y - 46, c: FLAG_COLORS[(i + 2) % FLAG_COLORS.length] });
      d += ' C ' + (X + 345) + ' ' + (BASE_Y - 46) + ' ' + (X + 410) + ' ' + BASE_Y + ' ' + (X + 500) + ' ' + BASE_Y;
      var sSt = lenNow();
      stations.push({ x: X + 500, s: sSt, index: i });
    }
    var total = lenNow();

    /* 나무 지지대(기둥 + X 보강) */
    var posts = [], braces = [], prev = null;
    for (var s = 20; s < total - 6; s += 46) {
      if (loopAtS(loops, s)) { prev = null; continue; }
      var p = meas.getPointAtLength(s);
      if (p.y > BASE_Y + 1) continue;
      posts.push('M ' + p.x.toFixed(1) + ' ' + (p.y + 2).toFixed(1) + ' L ' + p.x.toFixed(1) + ' ' + GROUND_Y);
      if (prev) {
        braces.push('M ' + prev.x.toFixed(1) + ' ' + (prev.y + 12).toFixed(1) + ' L ' + p.x.toFixed(1) + ' ' + Math.min(GROUND_Y - 2, p.y + 56).toFixed(1));
        braces.push('M ' + p.x.toFixed(1) + ' ' + (p.y + 12).toFixed(1) + ' L ' + prev.x.toFixed(1) + ' ' + Math.min(GROUND_Y - 2, prev.y + 56).toFixed(1));
      }
      prev = p;
    }
    loops.forEach(function (lp) {
      var lx = lp.x - lp.rx, rx = lp.x + lp.rx, my = BASE_Y - lp.ry;
      posts.push('M ' + lp.x + ' ' + (BASE_Y + 2) + ' L ' + lp.x + ' ' + GROUND_Y);
      posts.push('M ' + lx + ' ' + (my + 2) + ' L ' + (lx - 16) + ' ' + GROUND_Y);
      posts.push('M ' + rx + ' ' + (my + 2) + ' L ' + (rx + 16) + ' ' + GROUND_Y);
      braces.push('M ' + (lx - 8) + ' ' + (my + 28) + ' L ' + (rx + 8) + ' ' + (my + 28));
    });

    svg.removeChild(meas);
    return { d: d, total: total, stations: stations, loops: loops, crests: crests, postsD: posts.join(' '), bracesD: braces.join(' ') };
  }

  function hillBand(period, baseY, amp, bottomY, phase) {
    var span = period * 4;
    function yAt(x) { var th = (x / period) * Math.PI * 2 + phase; return baseY - amp * (0.58 + 0.42 * Math.sin(th) + 0.16 * Math.sin(2 * th + 1.1)); }
    var d = 'M 0 ' + bottomY;
    for (var x = 0; x <= span; x += 8) d += ' L ' + x + ' ' + yAt(x).toFixed(1);
    d += ' L ' + span + ' ' + bottomY + ' Z';
    return d;
  }
  function cloudsHTML() {
    var P = 460, out = '';
    var defs = [{ x: 60, y: 66, s: 1.0, o: .96 }, { x: 210, y: 108, s: .78, o: .9 }, { x: 340, y: 52, s: .92, o: .95 }, { x: 120, y: 132, s: .62, o: .82 }];
    for (var k = -1; k <= 2; k++) {
      defs.forEach(function (c) {
        out += '<g transform="translate(' + (c.x + k * P) + ',' + c.y + ') scale(' + c.s + ')" opacity="' + c.o + '">' +
          '<ellipse cx="0" cy="0" rx="32" ry="13" fill="#FFFFFF"/>' +
          '<ellipse cx="-16" cy="-8" rx="17" ry="12" fill="#FFFFFF"/>' +
          '<ellipse cx="8" cy="-11" rx="21" ry="14" fill="#FFFFFF"/>' +
          '<ellipse cx="22" cy="-2" rx="14" ry="9" fill="#FFFFFF"/></g>';
      });
    }
    return out;
  }
  function sunHTML() {
    var rays = '';
    for (var i = 0; i < 10; i++) {
      var a = (i * 36) * Math.PI / 180;
      rays += '<line x1="' + (Math.cos(a) * 29).toFixed(1) + '" y1="' + (Math.sin(a) * 29).toFixed(1) + '" x2="' + (Math.cos(a) * 37).toFixed(1) + '" y2="' + (Math.sin(a) * 37).toFixed(1) + '"/>';
    }
    return '<g id="rcSun" transform="translate(322 62)">' +
      '<circle r="48" fill="url(#rcSunGlow)"/>' +
      '<g class="rc-sun-rays" stroke="#FFD25E" stroke-width="3.4" stroke-linecap="round">' + rays + '</g>' +
      '<circle r="22" fill="#FFE27A" stroke="#F6B93B" stroke-width="2.4"/>' +
      '<circle cx="-7" cy="-7" r="6" fill="#FFF6C9" opacity=".85"/>' +
      '</g>';
  }
  function stationSVG(st, i, n) {
    return '<g class="rc-station is-upcoming" data-station="' + i + '" transform="translate(' + st.x + ' ' + BASE_Y + ')">' +
      '<rect class="rc-sg-base" x="-12" y="-4" width="24" height="7" rx="3.5" fill="#C9A27A"/>' +
      '<rect x="5" y="-140" width="4.5" height="140" rx="2.2" fill="#B9814E"/>' +
      '<g class="rc-sg-flag">' +
        '<path d="M9.5 -137 L52 -126 L9.5 -114 Z" fill="#C9B6FF" stroke="#8A72E0" stroke-width="1.6" stroke-linejoin="round"/>' +
        '<circle cx="7.2" cy="-139" r="3.8" fill="#FFE07A" stroke="#D9A534" stroke-width="1.2"/>' +
      '</g>' +
      '<g class="rc-sg-board">' +
        '<rect class="rc-sg-plate" x="0" y="-112" width="88" height="56" rx="14" fill="#FFF8EA" stroke="#CBB08E" stroke-width="2.6"/>' +
        '<text class="rc-sg-label" x="44" y="-84" text-anchor="middle" font-size="22" font-weight="800" fill="#7C3AED">Q' + (i + 1) + '</text>' +
        '<text class="rc-sg-sub" x="44" y="-64" text-anchor="middle" font-size="11.5" font-weight="800" fill="#9C8878">예정</text>' +
        '<g class="rc-sg-check" style="display:none">' +
          '<circle cx="44" cy="-88" r="17" fill="#FFFFFF" opacity=".96"/>' +
          '<path d="M35 -88 L42 -81 L54 -95" fill="none" stroke="#2E9B6C" stroke-width="5.6" stroke-linecap="round" stroke-linejoin="round"/>' +
          '<text x="44" y="-63" text-anchor="middle" font-size="11.5" font-weight="800" fill="#FFFFFF">정답!</text>' +
        '</g>' +
      '</g>' +
    '</g>';
  }
  function startStationSVG() {
    return '<g class="rc-start-sign" transform="translate(-118 ' + BASE_Y + ')">' +
      '<rect x="-12" y="-4" width="24" height="7" rx="3.5" fill="#C9A27A"/>' +
      '<rect x="5" y="-118" width="4.5" height="118" rx="2.2" fill="#B9814E"/>' +
      '<path d="M9.5 -115 L46 -106 L9.5 -96 Z" fill="#FFD36E" stroke="#D9A534" stroke-width="1.6" stroke-linejoin="round"/>' +
      '<circle cx="7.2" cy="-117" r="3.8" fill="#FFE07A" stroke="#D9A534" stroke-width="1.2"/>' +
      '<rect x="0" y="-94" width="78" height="40" rx="12" fill="#E7F8EF" stroke="#7FD3B4" stroke-width="2.6"/>' +
      '<text x="39" y="-74" text-anchor="middle" font-size="16" font-weight="800" fill="#1F7A57">출발역</text>' +
      '<text x="39" y="-60" text-anchor="middle" font-size="9" font-weight="800" fill="#4FA98A" letter-spacing="1">START</text>' +
      '</g>';
  }
  function crestFlagSVG(f) {
    var dk = f.c[1];
    return '<g class="rc-crest-flag" transform="translate(' + f.x + ' ' + f.y + ')">' +
      '<line x1="0" y1="0" x2="0" y2="-32" stroke="#B9814E" stroke-width="3.4" stroke-linecap="round"/>' +
      '<path d="M1 -32 L28 -25 L1 -17 Z" fill="' + f.c[0] + '" stroke="' + dk + '" stroke-width="1.4" stroke-linejoin="round"/>' +
      '</g>';
  }
  function cartMarkup() {
    var B = br(), mozzi = '';
    try {
      if (B && B.mozziSVG) mozzi = B.mozziSVG({ cls: 'rc-mozzi', pet: (B.petEquip ? B.petEquip() : null) });
    } catch (e) { mozzi = ''; }
    if (mozzi) {
      /* 중첩 <svg> 는 width/height 속성이 사용자 단위로 확실히 먹는다 (40×44) */
      mozzi = mozzi.replace('<svg ', '<svg x="-20" y="-67" width="40" height="44" preserveAspectRatio="xMidYMid meet" ');
    } else {
      mozzi = '<circle cx="0" cy="-44" r="16" fill="#FFF8EE" stroke="#E8D5BC" stroke-width="2"/>';
    }
    return '' +
      '<g class="rc-cart-art">' +
        '<g class="rc-wheel"><circle cx="-14" cy="-6.5" r="6.5" fill="#4C3B86" stroke="#2F2360" stroke-width="2"/><circle cx="-14" cy="-6.5" r="2.2" fill="#FFE07A"/></g>' +
        '<g class="rc-wheel"><circle cx="14" cy="-6.5" r="6.5" fill="#4C3B86" stroke="#2F2360" stroke-width="2"/><circle cx="14" cy="-6.5" r="2.2" fill="#FFE07A"/></g>' +
        '<path d="M-24 -6.5 L24 -6.5" stroke="#2F2360" stroke-width="2.6" stroke-linecap="round"/>' +
        '<path d="M-25 -11 L-29 -48 Q-30 -55 -23 -55 L23 -55 Q30 -55 29 -48 L25 -11 Z" fill="#6D4FD8" stroke="#4B32AE" stroke-width="2.2" stroke-linejoin="round"/>' +
        '<g class="rc-cart-mozzi">' + mozzi + '</g>' +
        '<path d="M-27 -11 L-30 -24 Q-31 -30 -24 -30 L24 -30 Q31 -30 30 -24 L27 -11 Z" fill="url(#rcCartBody)" stroke="#4B32AE" stroke-width="2.2" stroke-linejoin="round"/>' +
        '<path d="M-29 -33 Q0 -25 29 -33" fill="none" stroke="#FFD36E" stroke-width="3.4" stroke-linecap="round"/>' +
        '<circle cx="0" cy="-22" r="4.2" fill="#FFE07A" stroke="#E0A82E" stroke-width="1.6"/>' +
        '<path d="M-17 -14 L17 -14" stroke="#C7B4FF" stroke-width="2" stroke-linecap="round" opacity=".85"/>' +
      '</g>';
  }

  function sceneSVG(geo, qs) {
    var stationHTML = geo.stations.map(function (st, i) { return stationSVG(st, i, qs.length); }).join('');
    var flagHTML = geo.crests.map(crestFlagSVG).join('');
    return '' +
      '<defs>' +
        '<linearGradient id="rcSkyGrad" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#6FC3FF"/><stop offset="48%" stop-color="#B5E4FF"/><stop offset="100%" stop-color="#FFF1D6"/></linearGradient>' +
        '<linearGradient id="rcHillFar" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#C2E8CC"/><stop offset="1" stop-color="#9CD5B0"/></linearGradient>' +
        '<linearGradient id="rcHillMid" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#93D999"/><stop offset="1" stop-color="#6FC37E"/></linearGradient>' +
        '<linearGradient id="rcHillNear" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6CC46F"/><stop offset="1" stop-color="#47A35A"/></linearGradient>' +
        '<linearGradient id="rcCartBody" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#A78BFA"/><stop offset="1" stop-color="#7C3AED"/></linearGradient>' +
        '<radialGradient id="rcSunGlow" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#FFF3B0" stop-opacity=".95"/><stop offset="60%" stop-color="#FFE27A" stop-opacity=".35"/><stop offset="100%" stop-color="#FFE27A" stop-opacity="0"/></radialGradient>' +
      '</defs>' +
      '<rect x="0" y="0" width="' + VB_W + '" height="' + VB_H + '" fill="url(#rcSkyGrad)"/>' +
      sunHTML() +
      '<g class="rc-layer" id="rcClouds">' + cloudsHTML() + '</g>' +
      '<g class="rc-layer" id="rcHillsFar"><path d="' + hillBand(540, 306, 34, VB_H, 0.3) + '" fill="url(#rcHillFar)"/></g>' +
      '<g class="rc-layer" id="rcHillsMid"><path d="' + hillBand(400, 332, 46, VB_H, 1.7) + '" fill="url(#rcHillMid)"/></g>' +
      '<g id="rcWorld">' +
        '<path class="rc-supports" d="' + geo.postsD + '" fill="none" stroke="#C58B55" stroke-width="5" stroke-linecap="round"/>' +
        '<path class="rc-braces" d="' + geo.bracesD + '" fill="none" stroke="#A9713F" stroke-width="2" stroke-linecap="round" opacity=".7"/>' +
        '<path class="rc-rail-base" d="' + geo.d + '" fill="none" stroke="#E6DBFA" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"/>' +
        '<path class="rc-rail" id="rcRail" d="' + geo.d + '" fill="none" stroke="#7C3AED" stroke-width="5.5" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="12 9"/>' +
        startStationSVG() +
        flagHTML +
        stationHTML +
        '<g id="rcCart">' + cartMarkup() + '</g>' +
      '</g>' +
      '<g class="rc-layer" id="rcHillsNear"><path d="' + hillBand(330, 370, 30, VB_H, 0.9) + '" fill="url(#rcHillNear)"/></g>';
  }

  /* ======================================================================
     5. 오버레이 DOM
     ====================================================================== */
  function ensureOverlay() {
    if (S.booted) return;
    var overlay = document.createElement('div');
    overlay.id = 'coasterOverlay';
    overlay.className = 'rc-overlay';
    overlay.hidden = true;
    overlay.innerHTML =
      '<div class="rc-shell" data-mode="ready" data-boost="0">' +
        '<header class="rc-top">' +
          '<button class="rc-close" type="button" data-rc="close" aria-label="롤러코스터 닫기">✕</button>' +
          '<div class="rc-top-title"><span class="rc-top-kicker">🎢 모찌월드</span><b>롤러코스터 퀴즈</b></div>' +
          '<div class="rc-wallet"><span class="rc-pill rc-pill-coin" id="rcCoinPill">🪙 0</span><span class="rc-pill rc-pill-xp" id="rcXpPill">✨ 0 XP</span></div>' +
        '</header>' +
        '<div class="rc-stage" id="rcStage">' +
          '<svg id="rcSvg" viewBox="0 0 390 400" preserveAspectRatio="xMidYMid meet" role="img" aria-label="롤러코스터 레일 위를 달리는 모찌"></svg>' +
          '<div class="rc-hud"><span class="rc-hud-pill" id="rcProgressPill">🚂 준비</span><span class="rc-hud-pill rc-hud-combo" id="rcComboPill" hidden>🔥 0콤보</span></div>' +
          '<div class="rc-speedlines" id="rcSpeedlines" aria-hidden="true">' +
            '<i style="top:12%;animation-delay:0s;animation-duration:.42s"></i><i style="top:24%;animation-delay:.12s;animation-duration:.5s"></i>' +
            '<i style="top:37%;animation-delay:.05s;animation-duration:.38s"></i><i style="top:50%;animation-delay:.2s;animation-duration:.46s"></i>' +
            '<i style="top:62%;animation-delay:.09s;animation-duration:.4s"></i><i style="top:73%;animation-delay:.26s;animation-duration:.52s"></i>' +
            '<i style="top:84%;animation-delay:.16s;animation-duration:.44s"></i>' +
          '</div>' +
          '<div class="rc-boost-flash" id="rcBoostFlash" aria-hidden="true">🚀 부스트!</div>' +
        '</div>' +
        '<section class="rc-panel" id="rcPanel" aria-live="polite"></section>' +
      '</div>';
    document.body.appendChild(overlay);
    S.el.overlay = overlay;
    S.el.shell = overlay.querySelector('.rc-shell');
    S.el.svg = overlay.querySelector('#rcSvg');
    S.el.panel = overlay.querySelector('#rcPanel');
    S.el.stage = overlay.querySelector('#rcStage');
    S.el.coinPill = overlay.querySelector('#rcCoinPill');
    S.el.xpPill = overlay.querySelector('#rcXpPill');
    S.el.progressPill = overlay.querySelector('#rcProgressPill');
    S.el.comboPill = overlay.querySelector('#rcComboPill');
    S.el.boostFlash = overlay.querySelector('#rcBoostFlash');
    overlay.addEventListener('click', onOverlayClick);
    /* 부스트: 누르고 있는 동안만 */
    S.el.panel.addEventListener('pointerdown', function (e) {
      var b = e.target.closest('[data-rc="boost"]');
      if (!b) return;
      e.preventDefault();
      try { b.setPointerCapture(e.pointerId); } catch (err) { /* noop */ }
      setBoost(true);
    });
    function releaseBoost() { if (S.boost) setBoost(false); }
    S.el.panel.addEventListener('pointerup', releaseBoost);
    S.el.panel.addEventListener('pointercancel', releaseBoost);
    window.addEventListener('pointerup', releaseBoost);
    window.addEventListener('pointercancel', releaseBoost);
    window.addEventListener('blur', releaseBoost);
    if (!window.PointerEvent) {
      S.el.panel.addEventListener('touchstart', function (e) { if (e.target.closest('[data-rc="boost"]')) { e.preventDefault(); setBoost(true); } }, { passive: false });
      S.el.panel.addEventListener('touchend', releaseBoost);
      S.el.panel.addEventListener('mousedown', function (e) { if (e.target.closest('[data-rc="boost"]')) { e.preventDefault(); setBoost(true); } });
      window.addEventListener('mouseup', releaseBoost);
    }
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && S.open) close();
    });
    S.booted = true;
  }

  /* ======================================================================
     6. 코스 시작 · 상태 초기화
     ====================================================================== */
  function resetRun() {
    S.mode = 'ready'; S.s = LEAD; S.v = 0; S.stopIndex = 0;
    S.combo = 0; S.maxCombo = 0; S.correctCount = 0; S.wrongCount = 0;
    S.answered = false; S.chosen = -1; S.boost = false; S.jumping = false;
    S.rewards = { xp: 0, coin: 0, snack: 0, stamp: 0 }; S.levelUp = null; S.streakBonus = 0;
    S.runXp = 0; S.runCoin = 0; S.bonusXp = 0; S.bonusCoin = 0; S.comboBonus = 0;
    S.wrongItems = []; S.prevAngle = null; S.loopId = null; S.loopRot = 0; S.loopMaxAbs = 0; S.loopBins = {}; S.loopSamples = []; S.lastReward = null; S.finished = false;
    S.lastT = 0;
  }

  function beginCourse(course) {
    var B = br();
    S.course = course; S.n = course.questions.length;
    resetRun();
    T = newTelemetry();
    T.course = { subject: course.subject, unit: course.unit, length: course.length, requested: course.requested, questions: course.questions.map(function (q) { return q.q; }), mixedFrom: course.mixedFrom };
    if (B) {
      T.wrongNotes.before = (B.lsGet(B.keys.wrongNotes, []) || []).length;
      T.wallet.before = B.getWallet();
    }
    /* 장면 */
    S.el.svg.innerHTML = '';
    var geo = buildGeometry(course.questions);
    S.geo = geo;
    S.el.svg.innerHTML = sceneSVG(geo, course.questions);
    S.el.world = S.el.svg.querySelector('#rcWorld');
    S.el.cart = S.el.svg.querySelector('#rcCart');
    S.el.rail = S.el.svg.querySelector('#rcRail');
    S.el.clouds = S.el.svg.querySelector('#rcClouds');
    S.el.hillsFar = S.el.svg.querySelector('#rcHillsFar');
    S.el.hillsMid = S.el.svg.querySelector('#rcHillsMid');
    S.el.hillsNear = S.el.svg.querySelector('#rcHillsNear');
    S.el.sun = S.el.svg.querySelector('#rcSun');
    S.el.stations = Array.prototype.slice.call(S.el.svg.querySelectorAll('.rc-station'));
    S.el.shell.setAttribute('data-mode', 'ready');
    S.el.shell.setAttribute('data-boost', '0');
    updateWalletUI();
    renderPanel();
    S.t0 = performance.now(); S.lastT = 0;
    cancelAnimationFrame(S.raf);
    S.raf = requestAnimationFrame(frame);
  }

  function open(sel, opts) {
    var B = br(); if (!B) return;
    ensureOverlay();
    var stored = null; try { stored = B.lsGet(B.keys.coasterSel, {}); } catch (e) { stored = {}; }
    S.sel = normSel(sel || stored);
    var course = buildCourse(S.sel, S.sel.length);
    if (!course.questions.length) { B.toast('문제를 불러오지 못했어요. 다시 시도해 주세요'); return; }
    S.open = true;
    S.el.overlay.hidden = false;
    S.el.overlay.classList.add('is-open');
    beginCourse(course);
  }

  function retryWrong() {
    if (!S.wrongItems.length || !S.course) return;
    var B = br();
    var qs = S.wrongItems.map(function (w) {
      var correct = w.opts[w.a];
      var opts = B.shuffle(w.opts);
      return { subjectKey: w.subjectKey, unitId: 'retry', unitName: w.unitName || '다시 풀기', q: w.q, opts: opts, a: opts.indexOf(correct), ex: w.ex };
    });
    var course = { subject: S.course.subject, unit: 'retry', length: qs.length, requested: qs.length, questions: B.shuffle(qs), mixedFrom: [] };
    beginCourse(course);
  }

  function close() {
    if (!S.open) return;
    S.open = false;
    cancelAnimationFrame(S.raf); S.raf = 0;
    S.boost = false; S.jumping = false;
    S.el.overlay.classList.remove('is-open');
    S.el.overlay.hidden = true;
    var B = br();
    if (B) {
      try { B.refresh(); } catch (e) { /* noop */ }
      if (window.__mozziCoasterLevelUp) {
        var info = window.__mozziCoasterLevelUp; window.__mozziCoasterLevelUp = null;
        setTimeout(function () { try { if (B.showLevelUp) B.showLevelUp(info); } catch (e) { /* noop */ } }, 140);
      }
    }
    T.closedAt = Date.now();
    T.finalWallet = B ? B.getWallet() : null;
    T.wrongNotes.after = B ? (B.lsGet(B.keys.wrongNotes, []) || []).length : null;
    saveTelemetrySnapshot();
  }
  function saveTelemetrySnapshot() {
    try { if (br() && br().lsSet) br().lsSet('mw_coaster_last_telemetry', { loopRot: T.loops.length ? T.loops[0].rotation : 0, loops: T.loops.slice(0, 3), answers: T.answers.length, finished: !!T.finished }); } catch (e) { /* noop */ }
  }

  /* ======================================================================
     7. 패널 렌더
     ====================================================================== */
  function updateWalletUI() {
    var B = br(); if (!B || !S.el.coinPill) return;
    var w = B.getWallet();
    S.el.coinPill.textContent = '🪙 ' + w.coins;
    S.el.xpPill.textContent = '✨ ' + w.xp + ' XP';
  }
  function updateHud() {
    if (!S.el.progressPill) return;
    if (S.mode === 'ready') S.el.progressPill.textContent = '🚂 ' + S.n + '개 역';
    else if (S.mode === 'riding' || S.mode === 'jump') S.el.progressPill.textContent = '➡️ ' + (S.stopIndex + 1) + '번째 역으로';
    else if (S.mode === 'arrived') S.el.progressPill.textContent = 'Q' + (S.stopIndex + 1) + ' / ' + S.n;
    else if (S.mode === 'correct' || S.mode === 'wrong') S.el.progressPill.textContent = 'Q' + (S.stopIndex + 1) + ' / ' + S.n + ' 완료';
    else if (S.mode === 'finished') S.el.progressPill.textContent = '🏁 완주!';
    if (S.combo >= 1) { S.el.comboPill.hidden = false; S.el.comboPill.textContent = '🔥 ' + S.combo + '콤보'; }
    else S.el.comboPill.hidden = true;
  }

  function readyHTML() {
    var c = S.course;
    var unitName = '전체 단원';
    if (c.unit !== 'all' && c.unit !== 'retry') { var u = unitById(c.unit); if (u) unitName = u.name; }
    if (c.subject === 'mix') unitName = '여러 과목';
    if (c.unit === 'retry') unitName = '틀린 문제 다시 타기';
    return '<div class="rc-panel-inner rc-panel-ready">' +
      '<div class="rc-course-chips">' +
        '<span class="rc-chip rc-chip-subj">' + (SUBJ_TAG[c.subject] || '🎲 전체') + '</span>' +
        '<span class="rc-chip">' + esc(unitName) + '</span>' +
        '<span class="rc-chip rc-chip-len">' + S.n + '문항</span>' +
      '</div>' +
      '<div class="rc-ready-title">🎢 코스 준비 완료!</div>' +
      '<p class="rc-hint">레일을 따라 언덕과 <b>360° 루프</b>를 지나 <b>' + S.n + '개 역</b>에서 문제를 풀어요.<br>달리는 동안 <b>⏩ 바로 도착</b>과 <b>🚀 부스트</b>(누르고 있기)를 쓸 수 있어요.</p>' +
      '<button class="rc-btn rc-btn-launch" type="button" data-rc="launch">🎢 앞으로!</button>' +
      '<button class="rc-btn rc-btn-ghost" type="button" data-rc="change">← 학습 탭에서 코스 바꾸기</button>' +
      '</div>';
  }
  function ridingHTML() {
    return '<div class="rc-panel-inner rc-panel-riding">' +
      '<div class="rc-riding-head"><span class="rc-riding-dot"></span><b>' + (S.stopIndex + 1) + '번째 역으로 달리는 중!</b><span class="rc-riding-dist" id="rcDistTxt"></span></div>' +
      '<div class="rc-ride-controls">' +
        '<button class="rc-btn rc-btn-jump" type="button" data-rc="jump">⏩ 바로 도착</button>' +
        '<button class="rc-btn rc-btn-boost" type="button" data-rc="boost" id="rcBoostBtn">🚀 부스트</button>' +
      '</div>' +
      '<p class="rc-hint">⏩ <b>바로 도착</b>은 다음 역까지 한 번에! <b>부스트</b>는 누르고 있는 동안 빨라져요.</p>' +
      '</div>';
  }
  function questionHTML(q) {
    var optsHtml = q.opts.map(function (o, i) {
      return '<button class="rc-opt" type="button" data-rc="opt" data-i="' + i + '"><span class="rc-opt-n">' + 'ABCD'[i] + '</span><span class="rc-opt-t">' + esc(o) + '</span></button>';
    }).join('');
    return '<div class="rc-panel-inner rc-panel-quiz">' +
      '<div class="rc-qhead">' +
        '<span class="rc-qtag">' + (SUBJ_TAG[q.subjectKey] || '🎓') + ' · Q' + (S.stopIndex + 1) + '/' + S.n + '</span>' +
        '<span class="rc-qstation">🚏 ' + esc(q.unitName || '') + ' 역</span>' +
      '</div>' +
      '<div class="rc-qtext">' + esc(q.q) + '</div>' +
      '<div class="rc-opts">' + optsHtml + '</div>' +
      '</div>';
  }
  function correctHTML(q) {
    var r = S.lastReward || { xp: 0, coin: 0, snack: 0, stamp: 0 };
    var praise = S.lastPraise || PRAISE[0];
    return '<div class="rc-panel-inner rc-panel-correct">' +
      '<div class="rc-fb-head">🎉 정답! <span class="rc-fb-praise">' + praise + '</span></div>' +
      '<div class="rc-fb-q">Q' + (S.stopIndex + 1) + '. ' + esc(q.q) + ' → <b>' + esc(q.opts[q.a]) + '</b></div>' +
      '<div class="rc-reward-row">' +
        '<span class="rc-rw rc-rw-xp">✨ +' + r.xp + ' XP</span>' +
        '<span class="rc-rw rc-rw-coin">🪙 +' + r.coin + '</span>' +
        '<span class="rc-rw rc-rw-snack">🍡 간식 +' + r.snack + '</span>' +
        '<span class="rc-rw rc-rw-stamp">🔖 도장 +' + r.stamp + '</span>' +
      '</div>' +
      '<div class="rc-combo-banner' + (S.combo === 1 ? ' rc-combo-1' : '') + '">' + (S.combo >= 2 ? '🔥 ' + S.combo + '콤보! ' + (S.combo >= 3 ? '불꽃이 달리고 있어요!' : '콤보가 쌓이고 있어요!') : '🔥 1콤보 · 연속으로 맞히면 콤보 보너스!') + '</div>' +
      (S.levelUp ? '<div class="rc-levelup">🎉 레벨 업! Lv.' + S.levelUp.newLv + ' ' + esc(S.levelUp.newName) + '</div>' : '') +
      (S.streakBonus ? '<div class="rc-streak-bonus">🔥 연승 보너스 🪙 +' + S.streakBonus + '</div>' : '') +
      '<button class="rc-btn rc-btn-go" type="button" data-rc="next">앞으로!</button>' +
      '</div>';
  }
  function wrongHTML(q) {
    return '<div class="rc-panel-inner rc-panel-wrong">' +
      '<div class="rc-fb-head rc-fb-head-no">💡 아깝다! 정답을 확인해요</div>' +
      '<div class="rc-fb-q">Q' + (S.stopIndex + 1) + '. ' + esc(q.q) + '</div>' +
      '<div class="rc-wrong-ans">정답은 <b>' + esc(q.opts[q.a]) + '</b> 이에요!</div>' +
      '<div class="rc-wrong-my">내가 고른 답: <span>' + esc(q.opts[S.chosen]) + '</span></div>' +
      '<div class="rc-wrong-ex">💡 ' + esc(q.ex) + '</div>' +
      '<div class="rc-wrong-note">🧰 오답노트에 저장했어요 — 학습 탭 오답노트에서 다시 볼 수 있어요.</div>' +
      '<button class="rc-btn rc-btn-go" type="button" data-rc="next">이해했어! 앞으로!</button>' +
      '</div>';
  }
  function finishHTML() {
    var total = S.n, correct = S.correctCount, pct = total ? Math.round(correct / total * 100) : 0;
    var stats = br() ? Object.assign({ bestScore: 0 }, br().lsGet(br().keys.coasterStats, {})) : { bestScore: 0 };
    var line = pct >= 100 ? '🏆 100점! 완벽해요!' : correct >= Math.ceil(total * 0.6) ? '🎉 잘했어요!' : '💪 다음엔 더 잘할 수 있어요!';
    var wrongList = S.wrongItems.length ? '<div class="rc-wrong-review"><div class="rc-wr-title">틀린 문제 다시 보기</div>' + S.wrongItems.map(function (w) {
      return '<div class="rc-wrong-item"><div class="rc-wq">' + esc(w.q) + '</div><div class="rc-wa">내 답: <b>' + esc(w.opts[w.chosen]) + '</b> · 정답: <i>' + esc(w.opts[w.a]) + '</i></div><div class="rc-wex">💡 ' + esc(w.ex) + '</div></div>';
    }).join('') + '</div>' : '';
    return '<div class="rc-panel-inner rc-panel-finish">' +
      '<div class="rc-finish-hero">🏁 코스 완주!</div>' +
      '<div class="rc-finish-score">' + line + '</div>' +
      '<div class="rc-finish-grid">' +
        '<div><span>정답</span><b>' + correct + ' / ' + total + '</b></div>' +
        '<div><span>정답률</span><b>' + pct + '%</b></div>' +
        '<div><span>최대 콤보</span><b>' + S.maxCombo + '</b></div>' +
        '<div><span>모은 코인</span><b>' + (S.runCoin + S.bonusCoin) + '</b></div>' +
        '<div><span>모은 XP</span><b>' + (S.runXp + S.bonusXp) + '</b></div>' +
        '<div><span>최고 점수</span><b>' + (stats.bestScore || 0) + '점</b></div>' +
      '</div>' +
      '<div class="rc-bonus-box">🎁 완주 보너스 ✨ +' + S.bonusXp + ' XP · 🪙 +' + S.bonusCoin + (S.comboBonus ? ' (콤보 보너스 🪙 +' + S.comboBonus + ' 포함)' : '') + '</div>' +
      wrongList +
      '<div class="rc-finish-btns">' +
        (S.wrongItems.length ? '<button class="rc-btn rc-btn-ghost" type="button" data-rc="retry-wrong">🔁 틀린 문제만 다시 타기</button>' : '') +
        '<button class="rc-btn rc-btn-ghost" type="button" data-rc="again">🎢 새 코스 타기</button>' +
        '<button class="rc-btn rc-btn-go" type="button" data-rc="close">📚 학습으로 돌아가기</button>' +
      '</div>' +
      '</div>';
  }

  function renderPanel() {
    if (!S.el.panel) return;
    var q = S.course ? S.course.questions[S.stopIndex] : null;
    var html = '';
    if (S.mode === 'ready') html = readyHTML();
    else if (S.mode === 'riding' || S.mode === 'jump') html = ridingHTML();
    else if (S.mode === 'arrived') html = questionHTML(q);
    else if (S.mode === 'correct') html = correctHTML(q);
    else if (S.mode === 'wrong') html = wrongHTML(q);
    else if (S.mode === 'finished') html = finishHTML();
    S.el.panel.innerHTML = html;
    S.el.panel.scrollTop = 0;
    S.el.shell.setAttribute('data-mode', S.mode);
    S.el.shell.setAttribute('data-boost', S.boost ? '1' : '0');
    var ob = S.el.panel.querySelector('#rcBoostBtn'); if (ob) ob.classList.toggle('is-boost', !!S.boost);
    updateHud();
  }

  /* ======================================================================
     8. 역 간판 상태
     ====================================================================== */
  function setStationState(i, state, flip) {
    var g = S.el.stations && S.el.stations[i];
    if (!g) return;
    g.classList.remove('is-upcoming', 'is-arrived', 'is-correct', 'is-wrong');
    g.classList.add('is-' + state);
    g.setAttribute('data-state', state);
    var label = g.querySelector('.rc-sg-label');
    var sub = g.querySelector('.rc-sg-sub');
    var check = g.querySelector('.rc-sg-check');
    var flag = g.querySelector('.rc-sg-flag path');
    if (state === 'arrived') { if (label) label.textContent = 'Q' + (i + 1); if (sub) sub.textContent = '도착!'; if (check) check.style.display = 'none'; if (flag) { flag.setAttribute('fill', '#FF8FB1'); flag.setAttribute('stroke', '#E0578A'); } }
    else if (state === 'correct') { if (label) label.style.display = 'none'; if (sub) sub.style.display = 'none'; if (check) check.style.display = ''; if (flag) { flag.setAttribute('fill', '#6FD3A3'); flag.setAttribute('stroke', '#2E9B6C'); } }
    else if (state === 'wrong') { if (label) { label.style.display = ''; label.textContent = 'Q' + (i + 1); } if (sub) { sub.style.display = ''; sub.textContent = '확인!'; } if (check) check.style.display = 'none'; if (flag) { flag.setAttribute('fill', '#FFB36B'); flag.setAttribute('stroke', '#D98634'); } }
    else { if (label) { label.style.display = ''; label.textContent = 'Q' + (i + 1); } if (sub) { sub.style.display = ''; sub.textContent = '예정'; } if (check) check.style.display = 'none'; if (flag) { flag.setAttribute('fill', '#C9B6FF'); flag.setAttribute('stroke', '#8A72E0'); } }
    if (flip) {
      var board = g.querySelector('.rc-sg-board');
      if (board) { board.classList.remove('rc-flip'); void board.getBoundingClientRect(); board.classList.add('rc-flip'); }
    }
    T.stationStates.push({ station: i, state: state, at: Date.now() });
  }

  /* ======================================================================
     9. 달리기 · 도착 · 정답 처리
     ====================================================================== */
  function launch() {
    if (S.mode !== 'ready') return;
    S.mode = 'riding'; S.v = 40; S.lastT = performance.now();
    renderPanel();
  }
  function setBoost(on) {
    on = !!on;
    if (on === S.boost) return;
    if (on && S.mode !== 'riding' && S.mode !== 'jump') return;
    S.boost = on;
    S.el.shell.setAttribute('data-boost', on ? '1' : '0');
    var ob = S.el.panel.querySelector('#rcBoostBtn');
    if (ob) ob.classList.toggle('is-boost', on);
    if (on) { T.boosts += 1; T.boostStartAt = performance.now(); }
    else if (T.boostStartAt) { T.boostHeldMs += Math.max(0, performance.now() - T.boostStartAt); T.boostStartAt = 0; }
  }
  function startJump() {
    if (S.mode !== 'riding' || S.jumping) return;
    var target = S.geo.stations[S.stopIndex].s;
    if (target - S.s < 4) { S.s = target; arrive(); return; }
    S.jumping = true;
    S.jumpFrom = S.s; S.jumpStart = performance.now();
    S.jumpDur = clamp((target - S.s) * 0.62, 280, 640);
    S.el.shell.setAttribute('data-boost', '1');
    T.jumpCount += 1;
  }
  function arrive() {
    S.mode = 'arrived'; S.answered = false; S.v = 0; S.jumping = false;
    if (S.boost) setBoost(false);
    S.el.shell.setAttribute('data-boost', '0');
    setStationState(S.stopIndex, 'arrived', true);
    T.arrivals.push({ index: S.stopIndex, at: Date.now(), s: +S.s.toFixed(1) });
    renderPanel();
  }
  function answer(i) {
    if (S.mode !== 'arrived' || S.answered) return;
    var q = S.course.questions[S.stopIndex];
    if (!q || i < 0 || i >= q.opts.length) return;
    S.answered = true; S.chosen = i;
    var B = br();
    if (i === q.a) {
      S.correctCount += 1; S.combo += 1; S.maxCombo = Math.max(S.maxCombo, S.combo);
      var res = B.applyReward('quiz'); /* +15 XP · 🍡 간식 1 · 🪙 5 · 🔖 도장 1 (기존 퀴즈와 동일) */
      S.rewards.xp += res.xp; S.rewards.coin += res.coin; S.rewards.snack += res.snack; S.rewards.stamp += res.stamp;
      S.runXp += res.xp; S.runCoin += res.coin;
      S.lastReward = res;
      if (res.leveled) S.levelUp = res;
      var act = null; try { act = B.recordActivityDay(); } catch (e) { act = null; }
      if (act && act.bonus) { S.rewards.coin += act.bonus; S.bonusCoin += act.bonus; S.streakBonus = act.bonus; } else S.streakBonus = 0;
      S.lastPraise = PRAISE[Math.floor(Math.random() * PRAISE.length)];
      S.mode = 'correct';
      setStationState(S.stopIndex, 'correct', true);
      try { B.playVoice('quiz_ok'); } catch (e) { /* noop */ }
      try { B.confetti(14); } catch (e) { /* noop */ }
      T.rewards.xp += res.xp; T.rewards.coin += res.coin; T.rewards.snack += res.snack; T.rewards.stamp += res.stamp;
      T.answers.push({ index: S.stopIndex, correct: true, chosen: i, combo: S.combo, xp: res.xp, coin: res.coin });
    } else {
      S.combo = 0; S.wrongCount += 1;
      try { B.addWrongNote(q.subjectKey, q, i); } catch (e) { /* noop */ }
      S.wrongItems.push({ q: q.q, opts: q.opts.slice(), a: q.a, chosen: i, ex: q.ex, subjectKey: q.subjectKey, unitName: q.unitName });
      S.mode = 'wrong';
      setStationState(S.stopIndex, 'wrong', true);
      try { B.playVoice('quiz_no'); } catch (e) { /* noop */ }
      T.answers.push({ index: S.stopIndex, correct: false, chosen: i, correctIndex: q.a });
      T.wrongNotes.after = (B.lsGet(B.keys.wrongNotes, []) || []).length;
    }
    updateWalletUI();
    renderPanel();
  }
  function nextAfterFeedback() {
    if (S.mode !== 'correct' && S.mode !== 'wrong') return;
    if (S.stopIndex >= S.n - 1) { finishCourse(); return; }
    S.stopIndex += 1; S.mode = 'riding'; S.v = 40; S.answered = false; S.chosen = -1;
    S.lastT = performance.now();
    S.el.shell.setAttribute('data-boost', '0');
    renderPanel();
  }
  function finishCourse() {
    if (S.mode === 'finished') return;
    S.mode = 'finished'; S.v = 0;
    if (S.boost) setBoost(false);
    S.el.shell.setAttribute('data-boost', '0');
    var B = br();
    var total = S.n, correct = S.correctCount, pct = total ? Math.round(correct / total * 100) : 0;
    var stats = Object.assign({ rides: 0, totalCorrect: 0, totalQ: 0, bestScore: 0, bestTotal: 0, bestPct: 0, bestCombo: 0 }, B.lsGet(B.keys.coasterStats, {}));
    stats.rides += 1; stats.totalCorrect += correct; stats.totalQ += total;
    if (correct > stats.bestScore || (correct === stats.bestScore && pct > (stats.bestPct || 0))) { stats.bestScore = correct; stats.bestTotal = total; stats.bestPct = pct; }
    stats.bestCombo = Math.max(stats.bestCombo || 0, S.maxCombo);
    stats.updatedAt = Date.now();
    B.lsSet(B.keys.coasterStats, stats);
    /* 완주 보너스 + 콤보 보너스 */
    S.comboBonus = S.maxCombo >= 2 ? Math.min(S.maxCombo, 6) * 3 : 0;
    S.bonusCoin += 10 + S.comboBonus;
    S.bonusXp += 20;
    try { B.addXpOnly(S.bonusXp); } catch (e) { /* noop */ }
    try { B.addCoins(S.bonusCoin); } catch (e) { /* noop */ }
    var summary = {
      at: Date.now(), subject: S.course.subject, unit: S.course.unit, length: total, correct: correct, pct: pct, maxCombo: S.maxCombo,
      xp: S.runXp + S.bonusXp, coin: S.runCoin + S.bonusCoin, snack: S.rewards.snack, stamp: S.rewards.stamp, wrong: S.wrongCount,
      bonusXp: S.bonusXp, bonusCoin: S.bonusCoin, comboBonus: S.comboBonus, stats: stats
    };
    B.lsSet('mw_coaster_last', summary);
    T.finished = summary;
    T.statsAfter = stats;
    T.wallet.after = B.getWallet();
    updateWalletUI();
    renderPanel();
    try { B.confetti(22); } catch (e) { /* noop */ }
    if (pct === 100) { try { B.playVoice('levelup'); } catch (e) { /* noop */ } }
  }

  /* ======================================================================
     10. 프레임 루프 (rAF)
     ====================================================================== */
  function updateRide(dt) {
    var G = S.geo;
    var target = G.stations[S.stopIndex].s;
    var inLoop = loopAtS(G.loops, S.s);
    if (S.jumping) {
      var k = clamp((performance.now() - S.jumpStart) / S.jumpDur, 0, 1);
      var e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
      var ns = S.jumpFrom + (target - S.jumpFrom) * e;
      S.v = clamp(dt > 0 ? Math.abs(ns - S.s) / dt : 0, 0, 1200);
      S.s = ns;
      if (k >= 1) { S.s = target; S.v = 0; arrive(); }
      return;
    }
    var cruise = CRUISE;
    var accel = ACCEL;
    var brake = DECEL;
    if (inLoop) {
      /* 루프 정점 부근은 실제 롤러코스터처럼 느려진다 (거꾸로 뒤집힌 장면을 잠깐 머금을 수 있게) */
      var frac = clamp((S.s - inLoop.s0) / Math.max(1, inLoop.s1 - inLoop.s0), 0, 1);
      var dTop = Math.abs(frac - 0.5) * 2;
      cruise = 290 * (0.48 + 0.52 * Math.min(1, dTop / 0.42));
      if (S.boost) { cruise *= 1.25; accel *= 1.6; }
      cruise = Math.min(cruise, 300);
    } else if (S.boost) { cruise *= BOOST_FACTOR; accel *= 2.2; brake *= 2.1; }
    var remaining = Math.max(0, target - S.s);
    var allowed = Math.sqrt(2 * brake * remaining + 30);
    if (inLoop) allowed = Math.min(allowed, cruise + 40);
    var v = S.v;
    if (v < cruise) v = Math.min(cruise, v + accel * dt);
    else v = Math.max(cruise, v - brake * 1.2 * dt);
    if (v > allowed) v = allowed;
    if (v < 30) v = Math.min(30, allowed + 18);
    S.s += v * dt;
    S.v = v;
    if (S.s >= target - 0.01) { S.s = target; S.v = 0; arrive(); }
  }

  function frame(now) {
    if (!S.open) return;
    S.raf = requestAnimationFrame(frame);
    if (!S.lastT) S.lastT = now;
    var dt = (now - S.lastT) / 1000; S.lastT = now;
    if (!(dt > 0)) dt = 0.016; if (dt > 0.05) dt = 0.05;
    var G = S.geo; if (!G || !S.el.rail) return;
    var tSec = (now - S.t0) / 1000;

    var wasRiding = (S.mode === 'riding' || S.mode === 'jump');
    if (wasRiding) updateRide(dt);

    var s = clamp(S.s, 0, G.total);
    var p = S.el.rail.getPointAtLength(s);
    var p2 = S.el.rail.getPointAtLength(Math.min(G.total, s + 1.4));
    var angle = Math.atan2(p2.y - p.y, p2.x - p.x) * 180 / Math.PI;
    var inLoop = loopAtS(G.loops, s);
    var camX = inLoop ? (inLoop.x - ANCHOR_X) : (p.x - ANCHOR_X);

    S.curPt = { x: p.x, y: p.y }; S.curAngle = angle; S.curCam = camX;

    if (S.el.cart) S.el.cart.setAttribute('transform', 'translate(' + p.x.toFixed(2) + ' ' + p.y.toFixed(2) + ') rotate(' + angle.toFixed(2) + ')');
    if (S.el.world) S.el.world.setAttribute('transform', 'translate(' + (-camX).toFixed(2) + ' 0)');

    var offClouds = mod(camX * 0.12 + tSec * 6, 460);
    var offFar = mod(camX * 0.26, 540);
    var offMid = mod(camX * 0.46, 400);
    var offNear = mod(camX * 0.86, 330);
    if (S.el.clouds) S.el.clouds.setAttribute('transform', 'translate(' + (-offClouds).toFixed(2) + ' 0)');
    if (S.el.hillsFar) S.el.hillsFar.setAttribute('transform', 'translate(' + (-offFar).toFixed(2) + ' 0)');
    if (S.el.hillsMid) S.el.hillsMid.setAttribute('transform', 'translate(' + (-offMid).toFixed(2) + ' 0)');
    if (S.el.hillsNear) S.el.hillsNear.setAttribute('transform', 'translate(' + (-offNear).toFixed(2) + ' 0)');
    if (S.el.sun) S.el.sun.setAttribute('transform', 'translate(' + (322 - camX * 0.02).toFixed(2) + ' 62)');

    /* --- 루프 회전(언랩) 누적 --- */
    if (inLoop) {
      if (S.loopId !== inLoop.id) {
        S.loopId = inLoop.id; S.loopRot = 0; S.loopEntryAngle = angle; S.loopMaxAbs = 0; S.loopBins = {}; S.loopSamples = [];
      }
      var delta = 0;
      if (S.prevAngle != null) {
        delta = angle - S.prevAngle;
        while (delta > 180) delta -= 360;
        while (delta < -180) delta += 360;
      }
      if (Math.abs(delta) < 70) S.loopRot += delta; /* 점프로 건너뛴 프레임은 누적에서 제외 */
      var absA = Math.abs(angle);
      if (absA > S.loopMaxAbs) S.loopMaxAbs = absA;
      var lb = Math.floor(((angle + 180) / 15)) % 24; S.loopBins[lb] = 1;
      if (S.loopSamples.length < 30) S.loopSamples.push({ s: +s.toFixed(1), x: +p.x.toFixed(1), y: +p.y.toFixed(1), angle: +angle.toFixed(1), rot: +S.loopRot.toFixed(1) });
    } else if (S.loopId != null) {
      var lp0 = G.loops[S.loopId];
      var rec = { index: S.loopId, s0: +lp0.s0.toFixed(1), s1: +lp0.s1.toFixed(1), rotation: Math.round(S.loopRot), absRotation: Math.round(Math.abs(S.loopRot)), maxAbsAngle: Math.round(S.loopMaxAbs), bins: Object.keys(S.loopBins).length, jumped: !!S.jumping, samples: S.loopSamples.slice(0, 12) };
      T.loops.push(rec);
      S.loopId = null; S.loopRot = 0;
    }
    S.prevAngle = angle;

    /* --- 전역 각도 통계 --- */
    if (T.angleMin == null || angle < T.angleMin) T.angleMin = angle;
    if (T.angleMax == null || angle > T.angleMax) T.angleMax = angle;
    var bin = Math.floor((((angle % 360) + 360) % 360) / 15) % 24;
    if (!T.angleBins[bin]) { T.angleBins[bin] = 1; T.binCount += 1; }
    if (Math.abs(angle) > 135) T.invertedFrames += 1;
    if (S.v > T.maxV) T.maxV = S.v;
    if (S.boost && S.v > T.boostMaxV) T.boostMaxV = S.v;

    /* --- 텔레메트리 샘플 --- */
    T.current = { mode: S.mode, s: +s.toFixed(1), x: +p.x.toFixed(1), y: +p.y.toFixed(1), angle: +angle.toFixed(1), camX: +camX.toFixed(1), v: Math.round(S.v), boost: !!S.boost, inLoop: !!inLoop, loopRot: Math.round(S.loopRot), jumping: !!S.jumping, stopIndex: S.stopIndex };
    if (now - T.lastSampleT > 60) {
      T.lastSampleT = now;
      if (!T.parallaxStart) T.parallaxStart = { far: +offFar.toFixed(1), mid: +offMid.toFixed(1), near: +offNear.toFixed(1), clouds: +offClouds.toFixed(1) };
      T.parallaxEnd = { far: +offFar.toFixed(1), mid: +offMid.toFixed(1), near: +offNear.toFixed(1), clouds: +offClouds.toFixed(1) };
      T.samples.push({ t: Date.now(), m: S.mode, s: +s.toFixed(1), x: +p.x.toFixed(1), y: +p.y.toFixed(1), a: +angle.toFixed(1), cam: +camX.toFixed(1), v: Math.round(S.v), b: S.boost ? 1 : 0, off: [+offFar.toFixed(1), +offMid.toFixed(1), +offNear.toFixed(1)] });
      if (T.samples.length > T.maxSamples) T.samples.shift();
    }

    /* --- 달리는 중 거리 표시 --- */
    if (wasRiding && S.mode === 'riding') {
      var el = S.el.panel.querySelector('#rcDistTxt');
      if (el) { var d = G.stations[S.stopIndex].s - s; el.textContent = '남은 레일 ' + Math.max(0, Math.round(d / 10)) + 'm'; }
    }
  }

  /* ======================================================================
     11. 클릭 처리
     ====================================================================== */
  function onOverlayClick(e) {
    var b = e.target.closest('[data-rc]');
    if (!b) return;
    var act = b.getAttribute('data-rc');
    if (act === 'close') { close(); return; }
    if (act === 'change') { close(); return; }
    if (act === 'launch') { launch(); return; }
    if (act === 'jump') { startJump(); return; }
    if (act === 'opt') { answer(Number(b.getAttribute('data-i'))); return; }
    if (act === 'next') { nextAfterFeedback(); return; }
    if (act === 'again') { open(S.sel); return; }
    if (act === 'retry-wrong') { retryWrong(); return; }
    if (act === 'boost') { /* pointerdown/up 에서 처리 */ return; }
  }

  /* ======================================================================
     12. 공개 API
     ====================================================================== */
  function validateBank() {
    var units = ensureUnits();
    var out = { ok: true, units: [], subjects: {} };
    units.forEach(function (u) {
      var valid = u.questions.filter(validQ).length;
      var distinct = {}; u.questions.forEach(function (q) { distinct[q.q] = 1; });
      var built = {};
      LENGTHS.forEach(function (n) {
        var c = buildCourse({ subject: u.subject, unit: u.id, length: n }, n);
        var uniq = {}; c.questions.forEach(function (q) { uniq[q.q] = 1; });
        var okAll = c.questions.length === n && Object.keys(uniq).length === n && c.questions.every(validQ);
        built[n] = okAll;
        if (!okAll) out.ok = false;
      });
      var row = { id: u.id, subject: u.subject, name: u.name, count: u.questions.length, valid: valid, distinct: Object.keys(distinct).length, reused: u.questions.filter(function (q) { return q.reused; }).length, built: built };
      if (valid < 12 || Object.keys(distinct).length < 12) out.ok = false;
      out.units.push(row);
    });
    SUBJECTS.forEach(function (s) {
      if (s.id === 'mix') return;
      var unit = units.filter(function (u) { return u.subject === s.id; });
      if (!unit.length) { out.ok = false; return; }
      unit.forEach(function (u) {
        var c12 = buildCourse({ subject: s.id, unit: u.id, length: 12 }, 12);
        if (c12.questions.length !== 12) out.ok = false;
      });
    });
    var mix = buildCourse({ subject: 'mix', unit: 'all', length: 12 }, 12);
    out.mix12 = mix.questions.length;
    if (mix.questions.length !== 12) out.ok = false;
    return out;
  }

  window.MozziCoaster = {
    setupCardHTML: setupCardHTML,
    open: open,
    close: close,
    isOpen: function () { return !!S.open; },
    getState: function () {
      var q = (S.course && S.course.questions[S.stopIndex]) || null;
      return {
        open: S.open, mode: S.mode, s: S.s, v: S.v, stopIndex: S.stopIndex, n: S.n, combo: S.combo, maxCombo: S.maxCombo,
        correct: S.correctCount, wrong: S.wrongCount, boost: S.boost, jumping: S.jumping, answered: S.answered, chosen: S.chosen,
        sel: S.sel, course: S.course ? { subject: S.course.subject, unit: S.course.unit, length: S.course.length, requested: S.course.requested, mixedFrom: S.course.mixedFrom } : null,
        question: q ? { q: q.q, opts: q.opts.slice(), a: q.a, ex: q.ex, subjectKey: q.subjectKey, unitName: q.unitName } : null,
        current: T.current || null,
        wallet: br() ? br().getWallet() : null
      };
    },
    getTelemetry: function () { var o = JSON.parse(JSON.stringify(T)); delete o.lastSampleT; return o; },
    validateBank: validateBank,
    units: function () { return ensureUnits().map(function (u) { return { id: u.id, subject: u.subject, name: u.name, count: u.questions.length }; }); }
  };
})();
